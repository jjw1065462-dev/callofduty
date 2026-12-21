// 계정 · 진행도(경험치) 저장
//   · Firebase 설정이 있으면: 이메일/비밀번호 계정을 서버에 만들고, 진행도를 서버(players/{uid})에 저장 → 다른 기기에서 같은 계정으로 로그인
//   · 없으면: 이 기기 안에만 계정을 만듦 (비밀번호는 PBKDF2 해시로만 저장, 평문 저장 안 함)
//   · 한 번 로그인한 기기는 다음에 다시 묻지 않음 (로그인 상태 기억). 게스트를 고르면 그것도 기억
import { FIREBASE } from './firebaseConfig.js';
import { levelOf, XP_MAX } from './progress.js';

const FB_VER = '10.12.2';
const K_USERS = 'cf_users', K_SESS = 'cf_session', K_GUEST = 'cf_guest';
const kProg = (id) => 'cf_prog_' + id;
const ls = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const blank = () => ({ xp: 0, plays: 0, kills: 0, heads: 0, wins: 0, upd: 0 });
const norm = (e) => String(e || '').trim().toLowerCase();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function pbkdf2(pw, salt, iter) {
  if (!crypto?.subtle) throw new Error('이 브라우저는 안전한 비밀번호 저장을 지원하지 않습니다 (https 로 접속하세요).');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}

const FB_ERR = {
  'auth/email-already-in-use': '이미 가입된 이메일입니다. 로그인하세요.',
  'auth/invalid-email': '이메일 형식이 올바르지 않습니다.',
  'auth/weak-password': '비밀번호는 6자 이상이어야 합니다.',
  'auth/wrong-password': '이메일 또는 비밀번호가 틀렸습니다.',
  'auth/user-not-found': '이메일 또는 비밀번호가 틀렸습니다.',
  'auth/invalid-credential': '이메일 또는 비밀번호가 틀렸습니다.',
  'auth/invalid-login-credentials': '이메일 또는 비밀번호가 틀렸습니다.',
  'auth/too-many-requests': '시도가 너무 많습니다. 잠시 후 다시 해 보세요.',
  'auth/network-request-failed': '인터넷 연결을 확인하세요.',
};
const fbMsg = (e) => FB_ERR[e?.code] || ('로그인 서버 오류: ' + (e?.code || e?.message || e));

export class Account {
  constructor() {
    this.user = null;          // { email, id, cloud }
    this.cloud = !!FIREBASE;   // 서버 계정 사용 여부
    this.fb = null;
    this.prog = ls.get(kProg('guest')) || blank();
    this.onChange = null;
    this._push = 0;
  }
  get id() { return this.user ? this.user.id : 'guest'; }
  get needsLogin() { return !this.user && !ls.get(K_GUEST); }
  get level() { return levelOf(this.prog.xp); }
  get callsign() { return this.user ? this.user.email.split('@')[0].toUpperCase().slice(0, 16) : 'GUEST'; }

  async init() {
    if (this.cloud) {
      try {
        const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
        const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000));
        const [app, auth, fs] = await Promise.race([Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]), timeout]);
        const a = app.initializeApp(FIREBASE);
        this.fb = { auth, fs, A: auth.getAuth(a), D: fs.getFirestore(a) };
        const u = await Promise.race([new Promise(res => { const off = auth.onAuthStateChanged(this.fb.A, (x) => { off(); res(x); }); }), timeout]);
        if (u) await this._enter({ email: u.email, id: u.uid, cloud: true });
        return;
      } catch (e) {
        console.warn('계정 서버 연결 실패 — 이 기기 계정으로 진행', e);
        this.fb = null; this.offline = true;
        const last = ls.get(K_SESS);   // 서버에 못 붙어도 지난번 로그인한 계정의 진행도는 이 기기에서 계속 씀
        if (last?.cloud) this.user = last, this.prog = ls.get(kProg(last.id)) || blank();
        return;
      }
    }
    const s = ls.get(K_SESS);
    if (s && !s.cloud && ls.get(K_USERS, {})[s.email]) await this._enter(s);
  }

  async signUp(email, pw) {
    email = norm(email);
    if (!EMAIL_RE.test(email)) throw new Error('이메일 형식이 올바르지 않습니다.');
    if (String(pw).length < 6) throw new Error('비밀번호는 6자 이상이어야 합니다.');
    const guest = this.user ? null : this.prog;   // 게스트로 쌓은 경험치는 새 계정으로 옮김
    if (this.fb) {
      let c; try { c = await this.fb.auth.createUserWithEmailAndPassword(this.fb.A, email, pw); } catch (e) { throw new Error(fbMsg(e)); }
      await this._enter({ email, id: c.user.uid, cloud: true }, guest);
    } else {
      const users = ls.get(K_USERS, {});
      if (users[email]) throw new Error('이 기기에 이미 있는 계정입니다. 로그인하세요.');
      const salt = crypto.getRandomValues(new Uint8Array(16)), iter = 120000;
      users[email] = { salt: b64(salt), iter, hash: await pbkdf2(pw, salt, iter), made: Date.now() };
      ls.set(K_USERS, users);
      await this._enter({ email, id: 'local:' + email, cloud: false }, guest);
    }
  }
  async signIn(email, pw) {
    email = norm(email);
    if (!EMAIL_RE.test(email)) throw new Error('이메일 형식이 올바르지 않습니다.');
    if (this.fb) {
      let c; try { c = await this.fb.auth.signInWithEmailAndPassword(this.fb.A, email, pw); } catch (e) { throw new Error(fbMsg(e)); }
      await this._enter({ email, id: c.user.uid, cloud: true });
    } else {
      const u = ls.get(K_USERS, {})[email];
      if (!u) throw new Error(this.cloud ? '로그인 서버에 연결할 수 없습니다. 인터넷 연결을 확인하세요.' : '이 기기에 없는 계정입니다. (아직 서버 연결 전이라 계정은 만든 기기에서만 쓸 수 있습니다)');
      if (await pbkdf2(pw, unb64(u.salt), u.iter) !== u.hash) throw new Error('이메일 또는 비밀번호가 틀렸습니다.');
      await this._enter({ email, id: 'local:' + email, cloud: false });
    }
  }
  async resetPassword(email) {
    email = norm(email);
    if (!this.fb) throw new Error('비밀번호 재설정 메일은 서버 계정에서만 됩니다. 이 기기 계정은 새로 만들어야 합니다.');
    try { await this.fb.auth.sendPasswordResetEmail(this.fb.A, email); } catch (e) { throw new Error(fbMsg(e)); }
  }
  async signOut() {
    if (this.fb) { try { await this.fb.auth.signOut(this.fb.A); } catch (e) {} }
    this.user = null; ls.del(K_SESS); ls.del(K_GUEST);
    this.prog = ls.get(kProg('guest')) || blank();
    this.onChange?.();
  }
  guest() { ls.set(K_GUEST, 1); this.onChange?.(); }

  async _enter(user, carry = null) {
    this.user = user; ls.set(K_SESS, user); ls.del(K_GUEST);
    let p = ls.get(kProg(user.id)) || blank();
    if (user.cloud && this.fb) {   // 서버 기록과 이 기기 기록 중 경험치가 많은 쪽
      try {
        const snap = await this.fb.fs.getDoc(this.fb.fs.doc(this.fb.D, 'players', user.id));
        const r = snap.exists() ? snap.data()?.prog : null;
        if (r && (r.xp | 0) > (p.xp | 0)) p = { ...blank(), ...r };
      } catch (e) { console.warn('진행도 불러오기 실패', e); }
    }
    if (carry && carry.xp > 0) {
      for (const k of ['xp', 'plays', 'kills', 'heads', 'wins']) p[k] = (p[k] | 0) + (carry[k] | 0);
      ls.set(kProg('guest'), blank());
    }
    this.prog = p; this._save();
    this.onChange?.();
  }
  _save() {
    this.prog.upd = Date.now();
    ls.set(kProg(this.id), this.prog);
    if (this.user?.cloud && this.fb) {
      clearTimeout(this._push);
      this._push = setTimeout(() => {
        const { fs, D } = this.fb;
        fs.setDoc(fs.doc(D, 'players', this.user.id), { email: this.user.email, prog: this.prog, lv: levelOf(this.prog.xp).lv, upd: Date.now() }, { merge: true })
          .catch(e => console.warn('진행도 저장 실패', e));
      }, 400);
    }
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
}
