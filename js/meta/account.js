// 계정 · 진행도(경험치 · 재화 · 급습 기록) 저장
//   · Firebase 설정이 있으면: 이메일/비밀번호 계정을 서버에 만들고 진행도를 서버에도 저장 → 다른 기기에서 같은 계정으로 로그인
//   · 없으면: 이 기기 안에만 계정을 만듦 (비밀번호는 PBKDF2 해시로만 저장, 평문 저장 안 함)
//   · 진행도는 항상 이 기기에 먼저 저장하고 서버에는 뒤에서 맞춤 → 로비가 서버를 기다리지 않고, 인터넷이 끊겨도 플레이 가능 (연결되면 자동으로 합침: merge.js)
//   · 한 번 로그인한 기기는 다음에 다시 묻지 않음. 게스트를 고르면 그것도 기억
import { FIREBASE } from './firebaseConfig.js';
import { Cloud, CloudError } from './cloud.js';
import { merge, same } from './merge.js';
import { levelOf, oldLevel, XP_MAX, betterRaid } from './progress.js';

const K_USERS = 'cf_users', K_SESS = 'cf_session', K_GUEST = 'cf_guest', K_ASKED = 'cf_upgrade_asked';
const kProg = (id) => 'cf_prog_' + id;     // 진행도
const kBase = (id) => 'cf_base_' + id;     // 서버와 마지막으로 맞춘 값 { ver, prog }
const kPend = (id) => 'cf_pend_' + id;     // 보냈지만 답을 아직 못 받은 저장들
const kLv = (id) => 'cf_lv100_' + id;     // 새 레벨 표(만렙 100) 안내를 봤는지
const LV_RULE = 80;   // 서버 문서의 lv 는 참고용 숫자 (게임은 경험치로만 레벨을 셈). 지금 서버 규칙이 80까지만 받으므로 잘라 보냄 — docs/firestore.rules 를 새로 올리면 100으로
const ls = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const blank = () => ({ xp: 0, plays: 0, kills: 0, heads: 0, wins: 0, upd: 0 });
const copy = (o) => JSON.parse(JSON.stringify(o));
const norm = (e) => String(e || '').trim().toLowerCase();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PW_MIN = 6, NAME_MAX = 12;
// 대원 이름: 글자 · 숫자 · 빈칸 · _ - 만
export const cleanName = (s) => String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function pbkdf2(pw, salt, iter) {
  if (!crypto?.subtle) throw new Error('이 브라우저는 안전한 비밀번호 저장을 지원하지 않습니다 (https 로 접속하세요).');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}

export class Account {
  constructor() {
    this.user = null;          // { email, id, cloud }
    this.cloud = !!FIREBASE;   // 서버 계정 사용 여부
    this.srv = FIREBASE ? new Cloud(FIREBASE) : null;
    this.sync = 'idle';        // idle · busy · saved · offline · expired · error (서버 저장 상태)
    this.prog = ls.get(kProg('guest')) || blank();
    this.onChange = null; this.onSync = null;
    this._t = 0; this._run = null; this._pulled = 0;
  }
  get id() { return this.user ? this.user.id : 'guest'; }
  get needsLogin() { return !this.user && !ls.get(K_GUEST); }
  // 서버가 켜지기 전에 이 기기에 만든 계정 → 서버 계정으로 옮겨야 다른 기기에서도 됨
  get canUpgrade() { return this.cloud && !!this.user && !this.user.cloud; }
  askUpgrade() { if (!this.canUpgrade || ls.get(K_ASKED)) return false; ls.set(K_ASKED, 1); return true; }   // 창은 한 번만 저절로 띄움
  get level() { return levelOf(this.prog.xp); }
  // 레벨 표가 바뀜 (v0.57): 예전에 모은 경험치로 레벨을 다시 셌다는 것을 계정마다 한 번만 알려 줌 → { from, to, xp } · 알릴 것이 없으면 null
  lvNews() {
    if (ls.get(kLv(this.id))) return null;
    ls.set(kLv(this.id), 1);
    const xp = this.prog.xp | 0, from = oldLevel(xp), to = this.level;
    return xp > 0 && from !== to.lv ? { from, to, xp } : null;
  }
  get nick() { return cleanName(this.prog.name); }
  get callsign() { return this.nick || (this.user ? cleanName(this.user.email.split('@')[0]).toUpperCase() || '대원' : 'GUEST'); }
  get stateShort() { return !this.user?.cloud ? '' : this.sync === 'expired' ? ' · 다시 로그인 필요' : this.sync === 'offline' ? ' · 오프라인' : ''; }
  get stateText() {
    if (!this.user?.cloud) return '이 기기에만 저장';
    return { idle: '서버 저장', busy: '서버에 저장 중…', saved: '서버에 저장됨', offline: '오프라인 · 연결되면 자동 저장', expired: '로그인 만료 · 다시 로그인하세요', error: '서버 저장 실패 · 이 기기에는 저장됨' }[this.sync];
  }

  // 지난번 로그인 상태로 바로 시작하고, 서버와 맞추기는 뒤에서
  async init() {
    const s = ls.get(K_SESS);
    if (s && (s.cloud ? this.cloud : ls.get(K_USERS, {})[s.email])) { this.user = s; this.prog = ls.get(kProg(s.id)) || blank(); }
    this._oldRaid();
    if (this.user?.cloud) this._sync(true);
    addEventListener('online', () => this._sync(true));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (this._t) this._sync(); }                       // 나가기 직전: 미루던 저장을 바로
      else if (Date.now() - this._pulled > 60000) this._sync(true);              // 돌아왔을 때: 다른 기기에서 한 것 받아 오기
    });
    addEventListener('pagehide', () => { if (this._t) this._sync(); });
    addEventListener('storage', (e) => {   // 같은 기기의 다른 탭
      if (e.key === kProg(this.id) && e.newValue) { try { this.prog = JSON.parse(e.newValue); } catch (x) {} this.onChange?.(); }
    });
  }

  _check(email, pw) {
    if (!EMAIL_RE.test(email)) throw new Error('이메일 형식이 올바르지 않습니다.');
    if (String(pw).length < PW_MIN) throw new Error(`비밀번호는 ${PW_MIN}자 이상이어야 합니다.`);
  }
  async signUp(email, pw, name = '') {
    email = norm(email); name = cleanName(name); this._check(email, pw);
    const from = await this._carry(email, pw);
    if (this.cloud) {
      const u = await this.srv.signUp(email, pw); await this._run;
      this._enter({ email, id: u.uid, cloud: true }, from, name);
      await this._sync(true);
    } else {
      const users = ls.get(K_USERS, {});
      if (users[email]) throw new Error('이 기기에 이미 있는 계정입니다. 로그인하세요.');
      const salt = crypto.getRandomValues(new Uint8Array(16)), iter = 120000;
      users[email] = { salt: b64(salt), iter, hash: await pbkdf2(pw, salt, iter), made: Date.now() };
      ls.set(K_USERS, users);
      this._enter({ email, id: 'local:' + email, cloud: false }, from, name);
    }
  }
  async signIn(email, pw) {
    email = norm(email); this._check(email, pw);
    if (this.cloud) {
      const from = (await this._carry(email, pw)).filter(x => x !== 'guest');   // 원래 있던 계정에는 게스트 기록을 섞지 않음
      const u = await this.srv.signIn(email, pw); await this._run;
      this._enter({ email, id: u.uid, cloud: true }, from);
      await this._sync(true);
    } else {
      if (!await this._localOk(email, pw)) throw new Error(ls.get(K_USERS, {})[email] ? '이메일 또는 비밀번호가 틀렸습니다.' : '이 기기에 없는 계정입니다. (아직 서버 연결 전이라 계정은 만든 기기에서만 쓸 수 있습니다)');
      this._enter({ email, id: 'local:' + email, cloud: false });
    }
  }
  async _localOk(email, pw) { const u = ls.get(K_USERS, {})[email]; return !!u && await pbkdf2(pw, unb64(u.salt), u.iter) === u.hash; }
  // 새 계정으로 옮길 기록: 지금 게스트면 게스트 것, 이 기기 계정이면 그 계정 것 (같은 이메일의 이 기기 계정은 비밀번호가 맞을 때)
  async _carry(email, pw) {
    if (!this.user) return ['guest', ...(this.cloud && await this._localOk(email, pw) ? ['local:' + email] : [])];
    return this.canUpgrade ? [this.user.id] : [];
  }
  async resetPassword(email) {
    email = norm(email);
    if (!this.cloud) throw new Error('비밀번호 재설정 메일은 서버 계정에서만 됩니다. 이 기기 계정은 새로 만들어야 합니다.');
    if (!EMAIL_RE.test(email)) throw new Error('재설정 메일을 받을 이메일을 먼저 입력하세요.');
    await this.srv.reset(email);
  }
  setName(name) { this.prog.name = cleanName(name); this._save(); this.onChange?.(); }
  async signOut() {
    if (this.user?.cloud) { clearTimeout(this._t); await Promise.race([this._sync(), new Promise(r => setTimeout(r, 4000))]); this.srv.signOut(); }   // 못 보낸 기록은 이 기기에 남아 다음 로그인 때 합쳐짐
    this._leave();
  }
  // 계정 삭제: 비밀번호를 다시 확인하고 서버 기록 → 계정 순서로 지움
  async remove(pw) {
    const u = this.user; if (!u) return;
    if (u.cloud) {
      const r = await this.srv.signIn(u.email, pw);
      if (r.uid !== u.id) throw new Error('다른 계정입니다.');
      this._gone = true; clearTimeout(this._t);
      try { await this._run; await this.srv.commitRaw([{ delete: this.srv._doc(u.id).replace('/players/', '/warriors/') }]).catch(() => {}); await this.srv.del(u.id); await this.srv.remove(); } finally { this._gone = false; }
    } else {
      if (!await this._localOk(u.email, pw)) throw new Error('비밀번호가 틀렸습니다.');
      const users = ls.get(K_USERS, {}); delete users[u.email]; ls.set(K_USERS, users);
    }
    for (const k of [kProg, kBase, kPend]) ls.del(k(u.id));
    this._leave();
  }
  _leave() {
    clearTimeout(this._t); this._t = 0; this.sync = 'idle';
    this.user = null; ls.del(K_SESS); ls.del(K_GUEST);
    this.prog = ls.get(kProg('guest')) || blank();
    this.onChange?.();
  }
  guest() { ls.set(K_GUEST, 1); this.onChange?.(); }

  _enter(user, from = [], name = '') {
    this.user = user; ls.set(K_SESS, user); ls.del(K_GUEST); this.sync = 'idle';
    let p = ls.get(kProg(user.id)) || blank();
    for (const id of from) {   // 게스트 · 이 기기 계정의 기록을 통째로 더함 (경험치 · 재화 · 산 것 · 기록)
      const g = ls.get(kProg(id)); if (!g) continue;
      p = merge(blank(), g, p);
      if (id === 'guest') ls.set(kProg(id), blank());
      else { ls.del(kProg(id)); const users = ls.get(K_USERS, {}); delete users[id.slice(6)]; ls.set(K_USERS, users); }
    }
    if (name) { p.name = name; if (ls.get(kLv('guest'))) ls.set(kLv(user.id), 1); }   // 새 계정: 레벨 표 안내는 이미 본 것
    this.prog = p; this._save(); this.onChange?.();
  }
  _save() {
    this.prog.upd = Date.now();
    ls.set(kProg(this.id), this.prog);
    if (this.user?.cloud && this.srv) { clearTimeout(this._t); this._t = setTimeout(() => this._sync(), 1200); }
  }
  _state(s) { if (this.sync !== s) { this.sync = s; this.onSync?.(); } }

  // 서버와 맞추기. pull: 서버 값을 먼저 받아 합침. 한 번에 하나만 돌고, 도는 중에 또 부르면 끝나고 한 번 더
  _sync(pull = false) {
    if (!this.user?.cloud || !this.srv || this._gone) return Promise.resolve();
    clearTimeout(this._t); this._t = 0;
    if (this._run) { this._more = { pull: pull || this._more?.pull }; return this._run; }
    this._state('busy');
    return this._run = this._syncOnce(pull).then(() => this._state('saved'), (e) => {
      if (e.code === 'left') return;   // 맞추는 사이 로그아웃 · 계정 삭제
      if (e.code === 'offline') { clearTimeout(this._t); this._t = setTimeout(() => this._sync(true), 30000); }
      this._state({ offline: 'offline', expired: 'expired' }[e.code] || 'error');
      if (e.code !== 'offline' && e.code !== 'expired') console.warn('진행도 저장 실패', e);
    }).then(() => { this._run = null; const m = this._more; this._more = null; if (m && this.sync === 'saved') return this._sync(m.pull); });
  }
  async _syncOnce(pull) {
    const id = this.user.id, here = () => { if (this.user?.id !== id || this._gone) throw new CloudError('left'); };
    for (let i = 0; i < 6; i++) {
      let B = ls.get(kBase(id));
      if (pull || !B) {
        const r = await this.srv.get(id); if (!r && B?.ver) await this.srv.token(true);   // 있던 기록이 없어짐: 다른 기기에서 계정을 지웠는지 확인
        here(); this._pulled = Date.now(); pull = false;
        const pend = ls.get(kPend(id), []);
        if (r?.data) {
          // 답을 못 받았지만 실제로는 저장된 것이 있으면 그것을 기준으로 (두 번 더해지지 않게)
          const got = pend.filter(x => r.data.ws?.includes(x.w)).pop();
          const next = merge(got?.prog || B?.prog || blank(), this.prog, r.data.prog);
          B = { ver: r.ver, prog: r.data.prog, ws: r.data.ws };
          const ch = !same(next, this.prog);
          this.prog = next; ls.set(kProg(id), next); ls.set(kBase(id), B); ls.del(kPend(id));
          if (ch) this.onChange?.();
        } else { B = { ver: r?.ver || null, prog: null, ws: [] }; ls.set(kBase(id), B); ls.del(kPend(id)); }
      }
      const cur = copy(this.prog); if (B.prog && same(cur, B.prog)) return;
      const w = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), ws = [...(B.ws || []), w].slice(-12);
      ls.set(kPend(id), [...ls.get(kPend(id), []), { w, prog: cur }].slice(-4));
      try {
        const ver = await this.srv.put(id, { data: { v: 1, prog: cur, ws }, name: cleanName(cur.name), lv: Math.min(LV_RULE, levelOf(cur.xp).lv) }, B.ver);
        ls.set(kBase(id), { ver, prog: cur, ws }); ls.del(kPend(id)); here();
      } catch (e) { if (e.code !== 'conflict') throw e; pull = true; await new Promise(r => setTimeout(r, 100 + Math.random() * 300)); here(); }
    }
    throw new CloudError('busy');
  }

  // 판이 끝날 때: 경험치 더하고 { before, after, gained } 돌려줌
  award(xp, st = {}) {
    const before = levelOf(this.prog.xp);
    const p = this.prog;
    p.xp = Math.min(XP_MAX, (p.xp | 0) + Math.max(0, xp | 0));
    p.plays = (p.plays | 0) + 1; p.kills = (p.kills | 0) + (st.kills | 0); p.heads = (p.heads | 0) + (st.heads | 0); if (st.win) p.wins = (p.wins | 0) + 1;
    this._save();
    return { before, after: levelOf(p.xp), gained: xp };
  }
  // 급습 맵별 최고 기록 { grade, total, time }
  raidBest(map) { return this.prog.raid?.[map || 'office'] || null; }
  saveRaid(map, rec) { if (!betterRaid(rec, this.raidBest(map))) return false; (this.prog.raid ??= {})[map || 'office'] = rec; this._save(); return true; }
  // 예전에 기기에만 저장하던 급습 기록 → 지금 쓰는 기록으로 한 번 옮김
  _oldRaid() {
    try {
      for (const k of Object.keys(localStorage)) if (k === 'cf.raidBest' || k.startsWith('cf.raidBest.')) { const r = ls.get(k); if (r?.grade) this.saveRaid(k.slice(12) || 'office', r); ls.del(k); }
    } catch (e) {}
  }
}
