// 계정 서버(Firebase) 통신: 구글 라이브러리를 내려받지 않고 REST 로 직접 (가볍고, 로비가 서버를 기다리지 않음)
//   · 로그인: Identity Toolkit (이메일/비밀번호) · 로그인 유지: securetoken 의 새로고침 토큰
//   · 저장: Firestore players/{uid} 문서 하나 { data(JSON 글자), name, lv, upd }
//   비밀번호는 로그인 요청에만 쓰고 어디에도 저장하지 않음. 기기에는 토큰만 남김
const K_TOK = 'cf_token';
const HOSTS = { auth: 'https://identitytoolkit.googleapis.com', token: 'https://securetoken.googleapis.com', db: 'https://firestore.googleapis.com' };

const MSG = {
  EMAIL_EXISTS: '이미 가입된 이메일입니다. 로그인하세요.',
  INVALID_EMAIL: '이메일 형식이 올바르지 않습니다.',
  MISSING_EMAIL: '이메일을 입력하세요.',
  WEAK_PASSWORD: '비밀번호가 너무 약합니다. 6자 이상으로 하세요.',
  PASSWORD_DOES_NOT_MEET_REQUIREMENTS: '비밀번호 조건에 맞지 않습니다. 더 길게, 숫자와 글자를 섞어 보세요.',
  MISSING_PASSWORD: '비밀번호를 입력하세요.',
  INVALID_PASSWORD: '이메일 또는 비밀번호가 틀렸습니다.',
  EMAIL_NOT_FOUND: '이메일 또는 비밀번호가 틀렸습니다.',
  INVALID_LOGIN_CREDENTIALS: '이메일 또는 비밀번호가 틀렸습니다.',
  USER_DISABLED: '사용이 멈춘 계정입니다.',
  TOO_MANY_ATTEMPTS_TRY_LATER: '시도가 너무 많습니다. 잠시 후 다시 해 보세요.',
  RESET_PASSWORD_EXCEED_LIMIT: '재설정 메일을 너무 많이 보냈습니다. 내일 다시 해 보세요.',
  OPERATION_NOT_ALLOWED: '서버에서 이메일 로그인이 꺼져 있습니다. (Firebase 설정 필요)',
  CONFIGURATION_NOT_FOUND: '서버에서 로그인 기능이 아직 켜지지 않았습니다. (Firebase 설정 필요)',
  offline: '서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요.',
  expired: '로그인이 만료됐습니다. 다시 로그인하세요.',
};
export class CloudError extends Error {
  constructor(code, detail = '') { super(MSG[code] || `로그인 서버 오류 (${detail || code})`); this.code = code; }
}
// 새로고침 토큰이 더는 쓸 수 없는 경우 (비밀번호를 바꿨거나 계정이 지워짐)
const DEAD = ['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'MISSING_REFRESH_TOKEN'];

async function call(url, opt = {}, ms = 12000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { ...opt, signal: ac.signal }), j = await r.json().catch(() => null);
    return { ok: r.ok, status: r.status, j };
  } catch (e) { throw new CloudError('offline'); } finally { clearTimeout(t); }
}
const json = (b) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });

export class Cloud {
  constructor(cfg) {
    this.key = cfg.apiKey; this.pid = cfg.projectId; this.h = { ...HOSTS, ...(cfg.hosts || {}) };
    try { this.t = JSON.parse(localStorage.getItem(K_TOK)); } catch (e) { this.t = null; }
  }
  _keep(t) { this.t = t; try { t ? localStorage.setItem(K_TOK, JSON.stringify(t)) : localStorage.removeItem(K_TOK); } catch (e) {} }
  async _auth(what, body) {
    const r = await call(`${this.h.auth}/v1/accounts:${what}?key=${this.key}`, json(body));
    if (r.ok) return r.j || {};
    const m = String(r.j?.error?.message || r.status), code = m.split(/[ :]/)[0];
    throw new CloudError(code, m);
  }
  _in(j) { this._keep({ uid: j.localId, rt: j.refreshToken, id: j.idToken, exp: Date.now() + j.expiresIn * 1000 }); return { uid: j.localId, email: j.email }; }
  async signUp(email, password) { return this._in(await this._auth('signUp', { email, password, returnSecureToken: true })); }
  async signIn(email, password) { return this._in(await this._auth('signInWithPassword', { email, password, returnSecureToken: true })); }
  // 없는 이메일이어도 알려 주지 않음 (누가 가입했는지 떠보는 것 막기)
  async reset(email) { try { await this._auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }); } catch (e) { if (e.code !== 'EMAIL_NOT_FOUND') throw e; } }
  async remove() { await this._auth('delete', { idToken: await this.token() }); this._keep(null); }
  signOut() { this._keep(null); }

  // 한 시간짜리 토큰: 1분 안에 끝나면 새로 받음 (동시에 여러 번 불러도 한 번만)
  async token(force) {
    if (!this.t?.rt) throw new CloudError('expired');
    if (!force && this.t.id && this.t.exp - Date.now() > 60000) return this.t.id;
    return this._ref ??= (async () => {
      const was = this.t;
      try {
        const r = await call(`${this.h.token}/v1/token?key=${this.key}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(was.rt)}` });
        if (!r.ok) { const m = String(r.j?.error?.message || r.status).split(/[ :]/)[0]; throw new CloudError(DEAD.includes(m) ? 'expired' : m); }
        if (this.t === was) this._keep({ uid: was.uid, rt: r.j.refresh_token, id: r.j.id_token, exp: Date.now() + r.j.expires_in * 1000 });
        return r.j.id_token;
      } finally { this._ref = null; }
    })();
  }

  _doc(uid) { return `projects/${this.pid}/databases/(default)/documents/players/${uid}`; }
  async _db(path, body, opt = {}) {
    for (let k = 0; ; k++) {
      const r = await call(`${this.h.db}/v1/${path}`, { ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), headers: { authorization: 'Bearer ' + await this.token(k > 0), ...(body ? { 'content-type': 'application/json' } : {}) }, ...opt });
      if (r.status === 401 && k === 0) continue;   // 토큰이 막 끝난 경우 한 번만 다시
      return r;
    }
  }
  // → { data, ver } · 아직 없으면 null
  async get(uid) {
    const r = await this._db(this._doc(uid));
    if (r.status === 404 && r.j?.error?.status === 'NOT_FOUND' && !/does not exist/i.test(r.j.error.message || '')) return null;
    if (!r.ok) throw this._dbErr(r);
    let data = null; try { data = JSON.parse(r.j.fields.data.stringValue); } catch (e) {}
    return { data, ver: r.j.updateTime };
  }
  // ver(마지막으로 본 판)가 서버와 같을 때만 저장. 다른 기기가 먼저 저장했으면 'conflict'
  async put(uid, { data, name, lv }, ver) {
    const text = JSON.stringify(data);
    const w = { update: { name: this._doc(uid), fields: { data: { stringValue: text }, name: { stringValue: name }, lv: { integerValue: String(lv) }, upd: { integerValue: String(Date.now()) } } }, currentDocument: ver ? { updateTime: ver } : { exists: false } };
    const r = await this._db(`projects/${this.pid}/databases/(default)/documents:commit`, { writes: [w] }, text.length < 20000 ? { keepalive: true } : {});   // keepalive: 페이지를 옮겨도 끝까지 보냄
    if (r.ok) return r.j.writeResults[0].updateTime;
    const s = r.j?.error?.status;
    if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED'].includes(s) || (s === 'NOT_FOUND' && ver)) throw new CloudError('conflict');
    throw this._dbErr(r);
  }
  async del(uid) { const r = await this._db(`projects/${this.pid}/databases/(default)/documents:commit`, { writes: [{ delete: this._doc(uid) }] }); if (!r.ok) throw this._dbErr(r); }
  // 여러 문서를 한 번에 읽기 (서버 시각 readTime 도 같이 옴). login 이 아니면 토큰 없이
  async batchGet(names, login) {
    const path = `projects/${this.pid}/databases/(default)/documents:batchGet`, body = { documents: names };
    const r = login ? await this._db(path, body) : await call(`${this.h.db}/v1/${path}?key=${this.key}`, json(body));
    if (r.ok && Array.isArray(r.j)) return r.j;
    throw this._dbErr({ ...r, j: Array.isArray(r.j) ? r.j[0] : r.j });
  }
  async commitRaw(writes) {
    const text = JSON.stringify({ writes }), r = await this._db(`projects/${this.pid}/databases/(default)/documents:commit`, { writes }, text.length < 40000 ? { keepalive: true } : {});
    return { ok: r.ok, code: r.ok ? '' : r.status >= 500 || r.status === 429 ? 'offline' : r.j?.error?.status || String(r.status) };
  }
  _dbErr(r) { return new CloudError(r.status >= 500 || r.status === 429 ? 'offline' : r.j?.error?.status || String(r.status), `저장소 ${r.j?.error?.status || r.status}`); }
}
