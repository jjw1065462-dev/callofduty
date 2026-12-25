// 급습 튜토리얼 (처음 급습에 나갈 때 · 설정에서 다시 하기): 훈련 건물(world/raid/train.js)을 남쪽에서 북쪽으로
//   문 천천히 열기 → 바로 열기 → 잠긴 문 부수기 → 민간인 → 따르는 용의자 → 안 따르는 용의자 → 교전 규칙 → 부위 부상
import { DOOR_X, DOOR_Z } from '../world/raid/train.js';
import { judge, RAID_STIMS, RAID_STIMS_MP } from './raidRules.js';

const $id = (id) => document.getElementById(id), kt = (t, key) => (k) => k.touch ? t : `${t} ${k(key)}`;
// 감점표: 실제 규칙(judge)에서 숫자를 가져옴
const far = { threat: 99, calm: 99, hot: false, warned: false, armed: true, going: false };
const RULES = [{ kind: 'civ', st: 'idle' }, { kind: 'sus', st: 'cuffed' }, { kind: 'sus', st: 'comply' }, { kind: 'sus', st: 'free', armed: false }, { kind: 'sus', st: 'free' }].map(q => judge({ ...far, ...q }));

export class RaidCourse {
  // c: { raid, people, player, hud, injuries, weapons, level, audio }
  constructor(c) {
    this.c = c; this.gateI = 0; this.T = null; this.ev = {};
    const D = this.doors = DOOR_Z.map((z, i) => c.raid.doors.list.reduce((a, d) => { const p = c.raid.doors.center(d), k = Math.hypot(p.x - DOOR_X[i], p.z - z); return !a || k < a[0] ? [k, d] : a; }, null)[1]);
    c.raid.gate = (d) => { const i = D.indexOf(d); return i > this.gateI ? '이 방의 단계를 마치면 열 수 있습니다' : null; };
    c.raid.onDoor = (k, d) => this.door(k, D.indexOf(d));
    c.people.onBad = (P, bad, dead, pts) => this.bad(P, bad, dead, pts);
    c.people.startScript();
    this.civ = this.put('civ'); this.A = this.put('A'); this.B = this.put('B');
  }
  put(k) {
    const P = this.c.people;
    if (k === 'civ') return P.place('civ', { x: -0.6, y: 0, z: 0.6 }, Math.PI, {});
    if (k === 'A') return P.place('plain', { x: -1.2, y: 0, z: -7.6 }, Math.PI * 0.9, { hg: true, force: 'comply' });
    return P.place('armed', { x: 0.6, y: 0, z: -18.4 }, Math.PI, { hg: false, force: 'refuse', dmg: 6 });
  }
  // 문 조작 결과 (raid.js): 'open' | 'close' | 'locked' | 'nudge' | 'ram:break' | 'ram:kick' | 'ram:hold'
  door(k, i) {
    const T = this.T, id = T?.step?.id, D = this.doors[i]; if (!id || i < 0) return;
    if (id === 'slow' && i === 0 && !T.is(0) && k !== 'nudge') { if (k === 'open' || k.startsWith('ram')) { this.c.raid.doors.go(D, 0, 3); this.c.hud.toast('지금은 톡 누르지 말고, 누르고 있어 천천히 여세요', 2); } }
    if (id === 'fast' && i === 1 && (k === 'open' || k.startsWith('ram'))) T.done(0);
    if (id === 'ram' && i === 2) { T.done(0); if (k === 'ram:break') T.done(1); }
  }
  // 잘못 쏨: 지금 단계의 사람이 죽었으면 다시 세움
  bad(P, bad, dead, pts) {
    this.note = { t: 6, s: `<b class="tcBad">부당한 무력 사용</b> ${bad[0]} — 실제 작전이면 <b>${pts}점</b>${dead ? ` (다치기만 했으면 ${bad[1]}점)` : ''}` }; if (this.T) this.T.dirty = true;
    if (!dead) return;
    const k = P === this.civ ? 'civ' : P === this.A ? 'A' : P === this.B ? 'B' : null, live = { civ: 'civ', A: 'sus', B: 'sus2' }[k];
    if (k && this.T?.step?.id === live) this.again = { k, t: 3.2 };
  }
  update(dt) {
    if (this.note && (this.note.t -= dt) <= 0) { this.note = null; if (this.T) this.T.dirty = true; }
    if (this.again && (this.again.t -= dt) <= 0) {
      const k = this.again.k; this.again = null; this.c.people.unplace(this[k]); this[k] = this.put(k);
      if (this.T) { this.T.v = this.T.v.map(() => 0); this.T.dirty = true; } this.c.hud.toast('다시 해 봅시다 — 먼저 외치기', 2);
    }
  }
  dispose() { const r = this.c.raid; r.gate = r.onDoor = this.c.people.onBad = null; this.c.people.scripted = false; }
}

export function raidSteps(c, C) {
  const { player, injuries, people, hud, weapons } = c;
  const sp = (i) => ({ x: DOOR_X[i], z: DOOR_Z[i] + 1.6, yaw: 0 }), front = (i) => [DOOR_X[i], DOOR_Z[i] + 1.15], past = (z) => player.position().z < z - 0.5;
  const note = (s) => (k) => C.note ? C.note.s : s(k);
  // 사람 단계 공통: 외치기 → 수갑 → 보고
  const seen = (P) => P.st === 'comply' || P.st === 'cuffed';
  const calm = (T, P, w) => { if (seen(P)) T.done(0); if (P.cuffed) T.done(1); if (P.reported) T.done(2); if (w && P.weapon?.collected) T.done(3); };
  const gate = (i) => { C.gateI = Math.max(C.gateI, i); }, openDoor = (i) => { const d = C.doors[i]; if (d.locked && !d.broken) c.raid.doors.breakOpen(d); if (Math.abs(d.a) < 1) c.raid.doors.go(d, c.raid.doors.awaySign(d, player.position()) * 1.6, 3); };
  return [
    { id: 'slow', title: '문 천천히 열기', tasks: [{ t: kt('누르고 있어 조금씩 열기', 'F') }, { t: '안으로 들어가기' }], hl: ['tInteract'], spawn: { x: 0, z: DOOR_Z[0] + 3.6, yaw: 0 }, at: front(0), atName: '문', hold: 0.5,
      text: (k) => `문을 보고 ${k('F', '문')}를 <b>누르고 있으면</b> 조금씩 열립니다. 소리가 거의 안 나고, 벌어진 틈으로 안을 먼저 살필 수 있습니다.`,
      tick: (dt, T) => { if (Math.abs(C.doors[0].a) > 0.45) T.done(0); if (past(DOOR_Z[0])) { T.done(0); T.done(1); } }, onSkip: () => openDoor(0) },
    { id: 'fast', title: '문 바로 열기', tasks: [{ t: kt('톡 눌러 활짝 열기', 'F') }, { t: '다음 방으로' }], hl: ['tInteract'], spawn: sp(1), at: front(1), atName: '문', hold: 0.5,
      text: (k) => `${k('F', '문')}를 <b>톡</b> 누르면 문이 한 번에 활짝 열립니다. 빠르지만 소리가 나서 안에 있는 사람이 눈치챕니다. 다시 톡 누르면 닫힙니다.`,
      enter: () => gate(1), tick: (dt, T) => { if (past(DOOR_Z[1])) { T.done(0); T.done(1); } }, onSkip: () => openDoor(1) },
    { id: 'ram', title: '잠긴 문 부수기', tasks: [{ t: kt('문이 잠겼는지 확인', 'F') }, { t: kt('배터링 램으로 부수기', 'G') }, { t: '다음 방으로' }], hl: (T) => T.is(0) ? ['tMelee'] : ['tInteract'], spawn: sp(2), at: front(2), atName: '잠긴 문', hold: 0.5,
      text: (k) => `잠긴 문은 ${k('G', '램')} 배터링 램으로 부숩니다. 나무문은 한두 번, 철문은 몇 번 더 쳐야 합니다. 문이 터지면 안에 있던 용의자가 잠깐 기가 꺾이지만, 큰 소리에 모두 알아챕니다.`,
      enter: () => gate(2), tick: (dt, T) => { if (C.doors[2].broken) { T.done(0); T.done(1); } if (past(DOOR_Z[2])) T.done(2); }, onSkip: () => openDoor(2) },
    { id: 'civ', title: '민간인 확보', tasks: [{ t: kt('외치기', 'F') }, { t: kt('수갑 채우기 (길게)', 'F') }, { t: kt('본부에 보고', 'F') }], hl: ['tInteract'], spawn: { x: DOOR_X[2], z: DOOR_Z[2] - 1.2, yaw: 0 }, hold: 1.2,
      text: note((k) => `노란 테두리 안이 <b>남은 용의자 · 민간인 수</b>입니다. 사람을 보고 ${k('F', '외치기')}로 외치면 손을 듭니다. 가까이 가서 <b>길게</b> 눌러 묶고, 한 번 더 눌러 보고하세요. 민간인도 묶어야 안전합니다.`),
      enter: () => $id('raidLeft')?.classList.add('tutHl2'), tick: (dt, T) => calm(T, C.civ), leave: () => $id('raidLeft')?.classList.remove('tutHl2'), onSkip: () => people.settle(C.civ) },
    { id: 'sus', title: '용의자 체포', tasks: [{ t: kt('외치기', 'F') }, { t: kt('수갑 (길게)', 'F') }, { t: kt('보고', 'F') }, { t: kt('무기 회수 (길게)', 'F') }], hl: ['tInteract'], spawn: sp(3), at: front(3), atName: '용의자 방', hold: 1.2,
      text: note((k) => `사복 용의자는 민간인과 비슷해 보이니 <b>손과 허리</b>를 보세요. 먼저 ${k('F', '외치기')}로 경고합니다. 따르면 무기를 버리니 수갑을 채우고 보고한 뒤, 떨어진 무기도 회수하세요.`),
      enter: () => gate(3), tick: (dt, T) => { if (T.pt && past(DOOR_Z[3])) T.at(null); calm(T, C.A, true); }, onSkip: () => people.settle(C.A) },
    { id: 'sus2', title: '불응하는 용의자', tasks: [{ t: kt('외쳐서 경고', 'F') }, { t: '제압하기' }, { t: kt('보고', 'F') }, { t: kt('무기 회수 (길게)', 'F') }], hl: (T) => T.is(0) && !T.is(1) ? ['tFire', 'tAds'] : ['tInteract'], spawn: sp(4), at: front(4), atName: '용의자 방', hold: 1.4,
      text: note((k) => `경고를 듣고도 총을 들면 <b>불응</b>입니다. 이때는 <b>사살해도 됩니다</b>. 경고한 뒤 맞서면 ${k('클릭', '사격')}로 제압하고, 쓰러진 용의자도 보고와 무기 회수를 하세요. 체포와 정당한 사살은 점수가 거의 같습니다.`),
      enter: () => { gate(4); weapons.refill(); }, tick: (dt, T) => { const P = C.B; if (T.pt && past(DOOR_Z[4])) T.at(null); if (P.yells || (P.st === 'dead' && !P.killBad)) T.done(0); if (P.cuffed || (P.st === 'dead' && !P.killBad)) T.done(1); if (P.reported && !P.killBad) T.done(2); if (P.weapon?.collected && !P.killBad) T.done(3); }, onSkip: () => people.settle(C.B) },
    { id: 'roe', title: '교전 규칙', next: '알겠습니다',
      text: () => `쏘면 안 되는 사람을 쏘면 점수가 깎입니다. 하나라도 있으면 S 등급은 없습니다. 단, <b>적이 한 번이라도 발포하면(빗나가도) 그 뒤로는 항복했거나 중상이어도 사살할 수 있습니다</b>. 아래는 적이 아직 쏘지 않았을 때입니다.<span class="tcRoe"><i>쏜 상대</i><i>다침</i><i>사망</i>${RULES.map(r => `<b>${r[0].replace(' 사격', '').replace('경고 없이', '경고하지 않은 용의자')}</b><u>${r[1]}</u><u>${r[2]}</u>`).join('')}</span>` },
    { id: 'hurt', title: '부위 부상', tasks: [{ t: kt('주사기로 치료', 'X') }], hl: ['tHeal'], hold: 1.6,
      text: (k) => `체력 막대 옆 사람 그림에서 붉은 곳이 다친 부위이고, 심할수록 진합니다. <b>팔</b>: 재장전이 느려지고 반동이 커집니다. <b>다리</b>: 느려지고 점프를 못 합니다. ${k('X', '치료')} 주사기 하나면 모두 낫습니다. 주사기는 혼자 ${RAID_STIMS}개, 멀티에서는 한 사람에 ${RAID_STIMS_MP}개입니다.`,
      enter: () => { player.stims = Math.max(player.stims, RAID_STIMS); player.health = Math.min(player.health, player.healthMax * 0.55); injuries.reset(); injuries.v.armR = 0.9; injuries.v.legL = 0.3; injuries.apply(); hud.damage(0.4, 14); c.audio.hurt?.(); },
      tick: (dt, T) => { if (!injuries.any) T.done(0); }, onSkip: () => { injuries.reset(); player.health = player.healthMax; } },
  ];
}
