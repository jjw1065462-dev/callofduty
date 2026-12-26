// 해방 전쟁의 서버 쪽: 모두가 함께 쓰는 문서 war/now 를 읽고, 내가 깬 임무를 반영함 (규칙 계산은 war.js)
//   · 읽기: 로그인하지 않아도 누구나 (문서 하나라 가벼움). 마지막으로 본 전황은 이 기기에도 남겨 바로 보여 줌
//   · 쓰기: 로그인한 대원만. 읽은 판(updateTime)이 그대로일 때만 저장하고, 다른 대원이 먼저 저장했으면 다시 읽어 그 위에 더함
//     같은 저장 안에서 warriors/{uid} (내 참전 기록: 마지막 시각 · 하루 횟수 · 최근 보고 번호)도 함께 고침 → 같은 임무가 두 번 더해지지 않고, 서버 규칙이 너무 잦은 보고를 막음
//   · 못 보낸 보고는 이 기기에 남아 있다가 다시 보냄 (게스트가 깬 임무도 계정을 만들면 반영)
//   · 이름 · 이메일 같은 개인 정보는 이 문서에 넣지 않음
import { FIREBASE } from './firebaseConfig.js';
import { advance, apply, clean, unborn, look, tally, impact, share, fighters, DEF_K, DAY, HOUR } from './war.js';

const K_SEEN = 'cf_war', K_Q = 'cf_war_q';
const GAP = 185e3, Q_MAX = 20, Q_KEEP = 7 * DAY;   // 보고 사이 간격(서버 규칙은 3분) · 쌓아 두는 수 · 기간
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const enc = (v) => v === null || v === undefined ? { nullValue: null } : typeof v === 'number' ? { integerValue: String(Math.round(v)) } : typeof v === 'string' ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: fields(v) } };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = (v) => 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'stringValue' in v ? v.stringValue : 'timestampValue' in v ? Date.parse(v.timestampValue)
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'mapValue' in v ? obj(v.mapValue.fields) : null;
const obj = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
const dayOf = (t) => Math.floor((t + 9 * HOUR) / DAY);
const wait = (ms) => new Promise(r => setTimeout(r, ms));

export class WarNet {
  constructor(account) {
    this.acc = account; this.srv = account.srv; this.onChange = null;
    const c = ls.get(K_SEEN, null), W = c && clean(c.W);
    this.W = W; this.off = W ? c.off | 0 : 0;   // off: 서버 시각 - 이 기기 시각 (이 기기 시계가 틀려도 모두 같은 전황을 봄)
    this.state = !this.srv ? 'off' : 'wait';     // off 서버 없음 · wait 읽는 중 · on · offline · shut (서버 규칙이 아직 게시되지 않음)
    this.at = 0; this._run = null; this._t = 0; this._memo = null;
    if (!this.srv) return;
    addEventListener('online', () => this.sync(true));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - this.at > 60000) this.sync(true); });
    addEventListener('storage', (e) => { if (e.key === K_SEEN) { const v = ls.get(K_SEEN, null), x = v && clean(v.W); if (x && x.at >= (this.W?.at || 0)) { this.W = x; this.off = v.off | 0; this._memo = null; this.onChange?.(); } } });
  }
  get now() { return Date.now() + this.off; }
  // 전황을 보여 줄 수 있는지 · 지금 서버와 이어져 있는지
  get ready() { return this.state === 'on' || (this.state !== 'off' && this.state !== 'shut' && !!this.W); }
  estimate(st, diff, k, n) { const L = this.look(st), a = Math.round(impact(diff, k >= n) * share(fighters(this.view, this.now))); return L.atk ? a * DEF_K / L.atk.hp * 100 : a / L.hp * 100; }
  get canReport() { return !!this.acc.user?.cloud; }
  get view() { const n = this.now; if (!this._memo || n - this._memo.n > 1000 || n < this._memo.n) this._memo = { n, W: advance(this.W || unborn(n), n) }; return this._memo.W; }
  look(st) { return look(this.view, st, this.now); }
  tally() { return tally(this.view, this.now); }
  get queue() { return ls.get(K_Q, []).filter(c => c && Date.now() - c.t < Q_KEEP); }

  _name(p) { return `projects/${this.srv.pid}/databases/(default)/documents/${p}`; }
  _set(s) { const ch = this.state !== s; this.state = s; return ch; }
  _take(r, t0) {   // 받은 문서들 → 전쟁 · 서버 시각 맞추기
    const read = Date.parse(r.find(x => x.readTime)?.readTime || ''), t1 = Date.now(); if (read) this.off = Math.round(read - (t0 + t1) / 2);
    const d = r.find(x => (x.found?.name || x.missing || '').endsWith('/war/now')), W = d?.found ? clean(obj(d.found.fields)) : null;
    this.W = W || unborn(this.now); this._memo = null; this.at = Date.now(); ls.set(K_SEEN, { W: this.W, off: this.off });
    return { W: this.W, ver: d?.found?.updateTime || null, broken: !!d?.found && !W };
  }
  // 전황 다시 읽기 + 쌓인 보고 보내기. 여러 번 불러도 한 번에 하나만
  sync(force = false) {
    if (!this.srv) return Promise.resolve();
    if (this._run) return this._run;
    if (!force && Date.now() - this.at < 30000 && !this.queue.length) return Promise.resolve();
    return this._run = (async () => {
      const was = JSON.stringify(this.W); let ch = false;
      try {
        const sent = this.canReport && this.queue.length ? await this._flush() : false;
        if (!sent) { const t0 = Date.now(), r = await this.srv.batchGet([this._name('war/now')], false); this._take(r, t0); }
        ch = this._set('on');
      } catch (e) { ch = this._set(e.code === 'PERMISSION_DENIED' ? 'shut' : this.state === 'shut' ? 'shut' : 'offline'); }
      this._run = null; if (ch || JSON.stringify(this.W) !== was) this.onChange?.();
    })();
  }
  // 임무를 깼을 때: 기다리지 않고 어림값을 바로 돌려주고, 서버에는 뒤에서 보냄
  report(c) {
    if (!this.srv || this.state === 'shut') return null;
    c = { ...c, mo: this.view.mo.id, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), t: Date.now() };
    const { W, out } = apply(this.W || unborn(this.now), c, this.now, this.canReport && ls.get(K_SEEN + '_d', 0) !== dayOf(this.now));
    ls.set(K_Q, [...this.queue, c].slice(-Q_MAX)); out.sent = this.canReport;
    if (this.canReport) { this.W = W; this._memo = null; const p = this._run; Promise.resolve(p).then(() => this.sync(true)); }
    return out;
  }
  // 쌓인 보고를 차례로 (3분에 하나). 반환: 서버의 전황을 새로 받았는지
  async _flush() {
    const uid = this.acc.user.id, me = this._name('warriors/' + uid), war = this._name('war/now'); let got = false, no = '';
    for (let i = 0; i < 12; i++) {
      const c = this.queue[0]; if (!c) return got;
      const drop = () => ls.set(K_Q, this.queue.filter(x => x.id !== c.id));
      const t0 = Date.now(), r = await this.srv.batchGet([war, me], true), T = this._take(r, t0); got = true;
      if (this.acc.user?.id !== uid) return got;
      const f = r.find(x => (x.found?.name || '').endsWith('/' + uid))?.found, mine = f ? obj(f.fields) : null;
      if (mine?.ids?.includes(c.id)) { drop(); this.onSent?.(c); continue; }   // 답을 못 받았지만 이미 저장된 보고
      const left = mine ? mine.t + GAP - this.now : 0;
      if (left > 0) { this._later(left); return got; }
      const now = this.now, d = dayOf(now), isNew = mine?.d !== d, { W } = apply(T.W, c, now, isNew);
      const res = await this.srv.commitRaw([
        { update: { name: war, fields: fields(W) }, currentDocument: T.ver ? { updateTime: T.ver } : { exists: false } },
        { update: { name: me, fields: fields({ d, c: isNew ? 1 : (mine.c | 0) + 1, ids: [...(mine?.ids || []), c.id].slice(-8) }) }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }], currentDocument: f ? { updateTime: f.updateTime } : { exists: false } },
      ]);
      if (res.ok) {
        drop(); ls.set(K_SEEN + '_d', d); this.W = W; this._memo = null; ls.set(K_SEEN, { W, off: this.off }); this.onSent?.(c);
        if (this.queue.length) this._later(GAP); return got;
      }
      if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED', 'NOT_FOUND'].includes(res.code)) { await wait(120 + Math.random() * 500 * (i + 1)); continue; }   // 다른 대원이 먼저 저장함 → 다시 읽고 그 위에
      // 읽고 쓰는 사이에 다른 대원이 저장했으면 규칙 위반으로 거절되기도 함 → 다시 읽어 보고, 그사이 바뀐 것이 없는데도 거절되면 정말 규칙에 걸린 것
      if (res.code === 'PERMISSION_DENIED' && no !== (T.ver || '-')) { no = T.ver || '-'; await wait(120 + Math.random() * 500 * (i + 1)); continue; }
      if (res.code === 'PERMISSION_DENIED') {   // 몇 번 더 해 보고 버림 (하루 횟수를 넘겼거나 예전 규칙)
        ls.set(K_Q, this.queue.map(x => x.id === c.id ? { ...x, bad: (x.bad | 0) + 1 } : x).filter(x => (x.bad | 0) < 4)); this._later(10 * 60e3); return got;
      }
      this._later(60e3); return got;
    }
    this._later(20e3); return got;
  }
  _later(ms) { clearTimeout(this._t); this._t = setTimeout(() => this.sync(true), Math.max(1000, ms)); }
}
