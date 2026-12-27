// 캠페인 프롤로그 '잔향의 항로': 6년 전, 비 내리는 밤의 전초기지. 소대장 레이스와 통신 담당 헤이즈 하사
//   책상 컷신 → 순찰 · 무전 → 서쪽 침공(조준 · 사격 · 재장전 · 엄폐) → 능선의 전차포가 통신동을 때림 → 통신동에서 발견(컷신) → 의무대까지 후송 → 의무대 · 병실 · 6년 후(컷신)
//   맵: world/zone/outpost.js (OP = 자리). 연출 도구: story.js · battle.js · act.js · cutscene.js · echoScenes.js(컷신) · carry.js(후송)
import * as THREE from 'three';
import { OP } from '../world/zone/outpost.js';
import { SQUAD, CAST, dressCast, sootFace, dressWounds, killed } from './echoCast.js';
import { Blood } from './echoGore.js';
import { Mist } from '../world/zone/mist.js';
import { gloveBlood, bloodyGloves } from '../assets/arms.js';
import { Cast, convoyCar } from './stage.js';
import { PovHands } from './povHands.js';
import { EchoScenes } from './echoScenes.js';
import { Carry } from './carry.js';
import { act } from './act.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, HP = PI / 2;
const ME = '레이스', HZ = '헤이즈', W = '휘태커 하사', PK = '파커 상병', OZ = '오티즈 병장', DY = '도일 일병', CO = '콜린스 이병';
export const SOUNDS = ['w_cover', 'w_hold', 'w_breathe', 'w_clear', 'w_west', 'w_medic', 'w_there', 'm_bleed', 'w_wait', 'h_stop', 'w_brief', 'b_new', 'u_quiet', 'w_breach', 'h_patrol', 'h_coffee', 'h_gasp1', 'h_gasp2', 'h_gasp3', 'h_scream1', 'h_scream2', 'h_sob', 'ring', 'w_no', 'h_sensor'];
// 순찰 때의 자리 [x, z, 바라보는 곳]
const POST = { whitaker: [-26.6, 6.4, [-46, 8]], parker: [-26.4, -3.4, [-46, -4]], collins: [21.4, 18.4, [10, 24]], ortiz: [25.4, -11.6, [10, -14]], doyle: [...OP.guard, [-60, 5]], rojas: [4.4, 26.4, [20, 30]], bennett: [11.4, -36.2, [8, -39]], mckay: [9.4, 45, [6, 60]] };

export function prologue1({ level, lite, phone, story }) {
  const L = level.story, y = L.floorAt, P = (x, z) => [x, y(x, z), z], M = (x, z, up = 1.4) => [x, y(x, z) + up, z], [lx, lz] = OP.line, [bx, bz] = OP.breach, WIN = [-16.2, -26.2];
  const pick = (list) => list.filter(u => !(u.x && lite) && !(u.xx && phone)), soft = { dmg: 5, burst: [2, 4], gap: 0.12, rest: [1.2, 2.3] }, hunt = (x, z, o = {}) => ({ p: P(x, z), hunt: true, hp: 80, gun: soft, ...o });
  const OUT = [[-51.6, -15], [-51.8, -21], [-51.8, 17], [-51.8, 23], [-57, -20], [-57, 27], [-60, 21]].map(([x, z]) => P(x, z));   // 방벽 뒤 (안 보이는 곳)
  const groups = {
    w1: pick([hunt(-51.6, -13, { wait: 1 }), hunt(-51.8, 16, { wait: 1.5 }), hunt(-51.8, -20, { wait: 3 }), hunt(-52, 22, { wait: 3.5 }), hunt(-57, 25, { wait: 6, x: 1 })]),
    front: pick([hunt(-41, -22, { wait: 2 }), hunt(-36.6, -19.4, { wait: 2.6 }), hunt(-15, -33.6, { wait: 3 }), hunt(-33.4, -33.4, { wait: 2.2 }), hunt(-43, -15, { wait: 4, x: 1 }), hunt(-10.6, -31, { wait: 5, xx: 1, x: 1 })]),
  };
  const st = () => def.live, B = () => st().battle, C = L.comms, inC = (x, z) => { const [a, b] = C.at(x, z); return V(a, C.y, b); };
  let sc = null, carry = null, tank = null, at = 0, flareT = 0, near = false;
  const kp = (id) => level.interactables.find(x => x.id === id);
  const def = {
    id: 'p1', no: 0, map: 'zone', story: 'p1', title: '잔향의 항로', sub: '프롤로그', place: '중대 전초기지 에코', time: '22:40',
    desc: '본편으로부터 6년 전. 비 내리는 밤, 소대장 레이스가 마지막 순찰을 나선다. 무전 너머에는 통신 담당 헤이즈 하사가 있다. 근무가 끝나면 같이 따뜻한 것을 마시기로 했다.',
    next: { t: '다음: 본편 1 · 항만 잠입', url: '?map=campaign&go=bt' },
    view: [24, 5.2, 41, 0.86, -0.12],
    start: [...P(...OP.start), HP], groups, squad: SQUAD, live: story,
    steps: [
      { cp: [...P(...OP.start), HP], act: [1, '잔향의 항로', 'ECHO ROUTE'], obj: '야간 순찰 — 정문 서쪽 초소 확인', marker: M(...OP.wp1), fx: ['walk1'], until: { reach: [...OP.wp1, 3.4] } },
      { obj: '통신동 쪽으로 순찰 계속', marker: M(...WIN), fx: ['walk2'], until: { reach: [...WIN, 1.8] } },
      { obj: '', fx: ['alarm'], until: { flag: 'alarm' } },
      { obj: '서쪽 방어선으로 이동', marker: M(lx + 1.4, lz), fx: ['line'], until: { flag: 'line' } },
      { cp: [...P(lx + 1.6, lz - 0.4), HP], obj: '서쪽 방벽으로 들어오는 적 저지', marker: M(bx, bz), front: OP.breach, env: { alarm: true }, fx: ['fight'], spawn: ['w1'], until: { kill: ['w1'] }, done: [[W, '첫 무리는 막았습니다! 더 옵니다, 소대장님!', 2.6]] },
      { obj: '방어선 사수', marker: M(bx, bz), front: OP.breach, fx: ['second'], until: { hold: { time: phone ? 34 : 42, label: '방어선 사수', spawn: { from: OUT, total: lite ? 6 : 9, maxAlive: phone ? 3 : 5, gap: 2.6, minD: 18, hp: 80, boost: 0.8 } } } },
      { obj: '', env: {}, fx: ['tank'], until: { flag: 'tank' } },
      { cp: [...P(-24, -5), 0], obj: '통신동 앞의 적 제압', marker: M(OP.door[0], OP.door[1] + 1.6), front: [-24, -20], fx: ['ruins'], spawn: ['front'], until: { kill: ['front'] } },
      { obj: '통신동으로 진입', marker: M(...OP.door, 1.3), fx: ['enter'], enable: ['comms'], until: { interact: 'comms' } },
      { cp: [...P(OP.door[0] + 1.2, OP.door[1] + 3.4), 2.4], act: [2, '후송', 'CARRY HER HOME'], obj: '헤이즈를 의무대로 후송', marker: M(...OP.aidIn), front: OP.breach, fx: ['found'], until: { reach: [...OP.aidIn, 3] } },
    ],
  };
  def.steps.forEach((s, i) => { s.dead = i > 3 ? ['doyle'] : []; });
  // ───── 자리 · 상태 (시작 · 체크포인트에서 다시) ─────
  def.onRestart = (i) => {
    at = i; near = false; carry?.end(); st().hands?.hide(); st().cast?.hide(); sc?.ops?.hide(); st().cut.black = 0; if (sc) { sc.room(null); sc.begin = null; } flareT = 0; L.ruin(i > 6); L.breach(i > 3); for (const [x, z, r] of [[bx, bz, 11], [OP.comms.x, OP.comms.z, 13]]) B().nav.forget(x, z, r);
    gloveBlood.value = i > 8 ? 1 : 0; st().blood?.clear(); st().dim = 1; { const w = st().cast?.by('wound'); if (w?.tq) w.tq.visible = i > 8; }
    if (tank) tank.visible = i > 6; st().o.audio.siren?.(false); st().o.weapons.banned = new Set(); st().o.player.locked = 0;
  };
  const hold = (x, z, front) => { const b = B(); b.hold = { x, z }; if (front) b.front = front; b.slots(true); };
  def.squadAt = (s) => {
    const b = s.battle; b.locked = true; const oz = b.by('ortiz');
    if (at < 4) { for (const [id, [x, z, look]] of Object.entries(POST)) { const a = b.by(id); if (!a || a.gone) continue; b.drop(a, V(x, 0, z), Math.atan2(-(look[0] - x), -(look[1] - z))); a.brain.script = { look }; } }
    else { if (at < 7) hold(lx + 2.4, lz, OP.breach); else hold(-26, -7, [-24, -20]); for (const a of b.allies) if (a !== oz && !a.gone) b.drop(a, a.brain.goal); if (at > 8) hold(-28, 0, OP.breach); }
    if (oz) { oz.safe = true; if (at > 3) { b.drop(oz, V(26.4, 0, -13), HP); oz.brain.script = { look: [0, -16] }; } }
    if (at < 7) window_(s);
  };
  // 통신동 창가의 헤이즈: 책상 앞에 앉아 무전을 봄
  const window_ = (s) => { const h = s.cast?.by('hayes'); if (!h) return; h.actor?.clear(); sc.pose('hayes', inC(2.84, 0.12), -HP, 'seat', { seatY: 0.47, hands: 'knee', lean: 0.12, ear: true }); };
  const gone = (id) => { const h = st().cast?.by(id); if (h) h.root.visible = false; };
  const send = (id, x, z, o) => st().send(id, [x, z], o);
  const flare = () => { const s = st(), o = s.o; flareT = 26; o.audio.flare?.(60); };
  // 적 한 발에 쓰러짐
  const shotDown = (id, dir) => { const s = st(), b = s.battle, a = b.by(id); if (!a?.alive || a.gone) return; const c = a.chest(V()).add(V(0, 0.1, 0)), d = V(-dir[0], -0.1, -dir[1]).normalize(); for (let i = 0; i < 3; i++) setTimeout(() => s.o.audio.enemyShot?.(30 + i * 3, -0.3), i * 95); s.o.effects.tracer(c.clone().addScaledVector(d, -28), c); s.o.effects.tracer(c.clone().addScaledVector(d, -28).add(V(0, 0.4, 1)), c.clone().add(V(0.2, 0.3, 0.7))); b.bleed(a, c, d); s.o.voice?.(a, 'hurt'); b.kill(id, { shot: d, quiet: true }); };
  // ───── 연출 ─────
  def.fx = {
    env: () => {},
    walk1: () => { const s = st(); window_(s); s.seq([
      [1.6, () => s.speak('echo/h_patrol', HZ, '투원, 순찰 나갔어?', { radio: true })],
      [5.4, () => s.say(ME, '방금 나왔어. 정문부터 서쪽으로 한 바퀴 돌게.', 2.8)],
      [9.4, () => s.say(HZ, '앞만 보지 말고 주변도 좀 봐. 너 피곤하면 시야 좁아지잖아.', 3.4)],
      [13.8, () => s.say(ME, '메모 봤어. 알았다니까.', 2)],
    ], 'talk'); s.tips([{ k: 'Shift', t: '스틱 끝까지', d: '달리기', ok: () => s.o.player.sprinting, max: 7 }]);
      s.ticks = [() => { const c = B().by('collins'); if (!near && c && c.root.position.distanceTo(s.o.player.position()) < 4.2) { near = true; c.brain.script = { look: [s.o.player.position().x, s.o.player.position().z] }; s.line(CO, '소대장님, 이 비가 그치기는 합니까?', 2.4); s.seq([[2.8, () => s.line(ME, '그치면 알려 줄게. 우비 여며.', 2.2)]], 'side'); } }]; },
    walk2: () => { const s = st(); if (!s.cast?.by('hayes')?.root.visible) window_(s); s.seq([
      [0.6, () => s.say(ME, '정문 이상 없음. 통신동 쪽으로 내려간다.', 2.4)],
      [4.2, () => s.speak('echo/h_coffee', HZ, '무사히 돌아와, 알았지? 믹스커피 하나 타 놓을게.', { radio: true })],
      [9.2, () => s.say(ME, '두 잔 타 놔. 금방 갈게.', 2)],
    ], 'talk'); s.ticks = [() => { const p = s.o.player.position(), h = s.cast?.by('hayes'); if (h?.actor && Math.hypot(p.x - WIN[0], p.z - WIN[1]) < 9 && !h.waved) { h.waved = true; s.glance(() => h.b.Head.getWorldPosition(V()), 2.6, 1.8); h.actor.o.look = s.o.camera.position; h.actor.o.wave = true; h.actor.o.ear = false; } }]; },
    // 창 너머로 손을 흔들다가, 화면으로 고개를 돌림
    alarm: () => { const s = st(), h = s.cast?.by('hayes'), hs = () => h.b.Head.getWorldPosition(V()); if (h?.actor) { h.waved = true; h.actor.o.look = s.o.camera.position; h.actor.o.wave = true; h.actor.o.ear = false; } s.ticks = [];
      s.seq([
        [0.1, () => h && s.glance(hs, 3.4, 2.6)],
        [3.0, () => { if (h?.actor) { h.actor.o.wave = false; h.actor.o.look = inC(3.8, 0).add(V(0, 1.0, 0.92)); h.actor.o.ear = true; } s.o.audio.timerBeep?.(true); }], [3.3, () => s.o.audio.timerBeep?.(true)], [3.6, () => s.o.audio.timerBeep?.(true)],
        [4.2, () => s.speak('echo/h_sensor', HZ, '투원, 대기해. 방금 외곽 감지기가 울렸어. 서쪽이야.', { radio: true })],
        [9.2, () => s.say(ME, '확인했다. 서쪽 방벽으로 간다. 자리 지켜.', 2.4)],
        [10.6, () => { s.flags.alarm = true; }],
      ], 'talk'); },
    // 경비병이 쓰러지고 서쪽 방벽이 터짐 → 사이렌 → 침공 전파
    line: () => { const s = st(), b = B(); let on = false, done = false; s.ticks = [() => {
      const p = s.o.player.position(), d = Math.hypot(p.x - lx, p.z - lz);
      if (!on && d < 17) { on = true; s.quietDeath = true; const g = b.by('doyle'), gp = () => (g?.root.position || V(...P(...OP.guard))).clone().add(V(0, 1.1, 0)); s.glance(gp, 2.2, 3.4);
        s.seq([
          [0.2, () => s.say(DY, '접촉! 서쪽 철조망! 적…', 1.4, true)], [1.1, () => shotDown('doyle', [-1, 0.1])],
          [2.0, () => s.say(PK, '도일이 맞았습니다! 서쪽 방벽!', 2)],
          [2.7, () => { s.boom([bx, 1.1, bz], 1.7); s.boom([bx - 0.6, 0.6, bz - 4], 1.1); L.breach(true); b.nav.forget(bx, bz, 11); b.hot = true; }],
          [3.4, () => { s.o.audio.siren?.(true); s.o.comms.setAlarm(true); for (const id of ['whitaker', 'parker', 'collins', 'rojas', 'bennett', 'mckay']) { const a = b.by(id); if (a && a.brain.script) a.brain.script = null; } hold(lx + 2.4, lz, OP.breach); for (const a of b.up) a.brain.rush = 5; const oz = b.by('ortiz'); if (oz) oz.brain.script = { p: [26.4, -13], run: true, look: [0, -16] }; }],
          [4.2, () => s.speak('echo/w_breach', ME, '전 병력, 여기는 투원. 서쪽 철조망이 뚫렸다. 훈련이 아니다.')],
          [8.6, () => s.say(W, '전원 위치로! 모래주머니에 붙어!', 2)], [9.0, () => { done = true; s.quietDeath = false; }],
        ], 'talk'); }
      if (on && done && d < 5.5) s.flags.line = true;
    }]; },
    fight: (m, re) => { const s = st(), o = s.o, w = o.weapons, k0 = { s: 0 }; if (re) { o.audio.siren?.(true); B().hot = true; }
      s.ticks = []; s.tips([
        { k: '우클릭', t: '조준', d: '조준하기', ok: () => w.adsAmount() > 0.7 },
        { k: '좌클릭', t: '사격', d: '적에게 사격', go: () => { k0.s = m.c.stats.shots; }, ok: () => m.c.stats.shots > k0.s + 2 },
        { k: 'R', t: '재장전', d: '재장전', ok: () => w.isReloading(), max: 18 },
        { k: 'C', t: '앉기', d: '모래주머니 뒤에 앉아 엄폐', ok: () => o.player.stance > 0, max: 18 },
      ]); s.seq([[1.0, () => s.say(W, '방벽 틈으로 들어옵니다! 사격 개시!', 2.2)], [14, () => s.say(PK, '장전할 땐 고개 숙이십시오, 소대장님!', 2.4)]], 'talk'); },
    second: () => { const s = st(); s.seq([[0.8, () => { flare(); }], [2.2, () => s.speak('echo/w_west', ME, '서쪽! 아직 서쪽에서 쏘고 있다!')], [9, () => s.say(HZ, '투원, 본부에 지원 요청 넣었어. 조금만 버텨.', 2.8)], [18, () => s.say(W, '계속 옵니다! 왼쪽 틈 조심하십시오!', 2.2)], [29, () => s.say(PK, '능선 쪽에서 엔진 소리가 납니다… 큰 겁니다!', 2.6)]], 'talk'); },
    // 능선의 전차포 → 통신동 직격
    tank: () => { const s = st(), o = s.o, b = B(), [rx, rz] = OP.ridge, ry = level.terrain.ground(rx, rz), R = V(rx + 3.6, ry + 2.1, rz), c = V(OP.comms.x - 1.4, 2.2, OP.comms.z); if (tank) tank.visible = true; s.shield = 14; flareT = Math.max(flareT, 9); o.audio.rumble?.(60, true);
      s.seq([
        [0.3, () => { s.say(W, '전차! 서쪽 능선에 전차다! 엎드려!', 2); s.glance(R, 2.3, 3); }],
        [2.3, () => { s.muzzle?.(R); o.audio.tankGun?.(70); o.effects.shake = Math.max(o.effects.shake, 0.5); o.light.flash(0.5); }],
        [2.55, () => { s.glance(c, 1.6, 7); }],
        [2.75, () => { for (const [dx, dz, k] of [[0, 0, 2.3], [-2.2, -1.4, 1.6], [1.6, 1.8, 1.3]]) s.boom([c.x + dx, c.y + (k > 2 ? 0.6 : 0), c.z + dz], k); L.ruin(true); gone('hayes'); b.nav.forget(OP.comms.x, OP.comms.z, 13); o.audio.siren?.(false); o.comms.setAlarm(false); debris(c); }],
        [2.95, () => { s.stun(5.2, 1.35); if (o.audio.ok) o.audio.play('echo/ring', { vol: 0.5 }); for (const f of o.foes.list) if (f.alive && f.root.visible && f.root.position.distanceTo(o.camera.position) > 9 && !b.sees(f.root.position)) o.foes.hide(f); }],
        [5.6, () => { o.audio.radio?.(); s.line(ME, '통신동… 헤이즈.', 2.2); s.glance(c, 3, 1.4); }],
        [8.2, () => { o.audio.squawk?.(false); s.say(ME, '헤이즈, 응답해. …헤이즈! 대답해!', 2.8); }], [10.4, () => { o.audio.one?.('fx/static', 0.5); }],
        [11.2, () => { s.say('통신', '… … …', 1.6); o.player.stanceQueued = 0; }],
        [12.6, () => { s.flags.tank = true; }],
      ], 'talk'); s.ticks = []; },
    ruins: (m, re) => { const s = st(), b = B(); flareT = Math.max(flareT, re ? 30 : 16); hold(-26, -7, [-24, -20]); for (const a of b.up) if (a.def.id !== 'ortiz') a.brain.rush = 3; b.hot = true; s.seq([[0.8, () => s.say(W, '무전이 전부 끊겼습니다! 통신동 앞에 적이 붙었습니다!', 2.8)], [4.2, () => s.line(ME, '비켜. 길부터 뚫는다!', 2)]], 'talk'); },
    enter: () => { const s = st(); flareT = Math.max(flareT, 20); s.seq([[0.5, () => s.say(W, '정리됐습니다! 소대장님, 안에 사람이…', 2.2)]], 'talk'); },
    // 발견 컷신 → 후송
    found: (m, re) => { const s = st(), o = s.o; hold(-28, 0, OP.breach); for (const a of B().up) if (a.def.id !== 'ortiz') a.brain.rush = 4; const go = () => {
        const g = sc.begin || { c: [OP.door[0] + 0.5, OP.door[1] + 2.6], dir: Math.atan2(0.62, 0.78) }; flareT = 60; if (re) { sc.pose('wound', V(g.c[0], y(...g.c), g.c[1]), g.dir, 'drag', {}); const p = o.player.position(), x = g.c[0] + Math.sin(g.dir) * 0.75, z = g.c[1] + Math.cos(g.dir) * 0.75; o.player.teleport(x - p.x, y(x, z) - y(p.x, p.z), z - p.z); o.player.yaw = g.dir; o.player.pitch = -0.25; }
        carry.mission = m; carry.begin(g.c, g.dir, 'drag'); s.quietDeath = true; let met = false;
        s.tips([{ k: 'S', t: '스틱 아래로', d: '뒷걸음으로 헤이즈 끌기', ok: () => carry.v > 0.7 }, { k: 'E', t: '부축', d: '부축으로 바꾸기 (빠르지만 조준 불가)', ok: () => carry.mode === 'prop', max: 10 }]);
        s.ticks = [() => { if (met) return; const p = o.player.position(); if (Math.hypot(p.x - OP.aidIn[0], p.z - OP.aidIn[1]) > 15) return; met = true; send('ortiz', 23.6, -13.4, { run: true, look: [p.x, p.z] }); setTimeout(() => s.line(OZ, '소대장님! 이쪽입니다! 들것 위로!', 2.4), 2600); }];
      }; if (re) go(); else o.playCine(sc.found(), go); },
  };
  // 통신동 파편: 벽돌 · 불씨
  const debris = (c) => { const E = st().o.effects, R = () => Math.random() - 0.5; for (let i = 0; i < (lite ? 24 : 60); i++) E.emit(c.clone().add(V(R() * 5, R() * 2, R() * 4)), { vel: [R() * 16, 4 + Math.random() * 11, R() * 16], life: 1.4 + Math.random() * 1.4, size: i % 3 ? [0.12, 0.1] : [0.05, 0.01], color: i % 3 ? 0x6c675c : 0xffa850, tex: i % 3 ? 'smoke' : 'spark', additive: !(i % 3), opacity: 1, gravity: 9.8, drag: 0.3 }); };
  // ───── 준비 ─────
  def.load = async (s) => {
    { const n = s.battle.nav; n.rise = 0.4; n.ground = y; n.st.fill(0); n.ed.fill(0); n.at = 0; } await dressCast(s); const o = s.o, C = s.cast = new Cast(s, Object.values(CAST)); await C.load(); C.make(); sootFace(C.by('wound')); dressWounds(C.by('wound')); for (const id of ['dead1', 'dead2', 'dead3']) if (C.by(id)?.def.look) killed(C.by(id)); bloodyGloves(); s.blood = new Blood(o.scene, y, lite); s.flare = (n) => { flareT = Math.max(flareT, n); }; s.hands = new PovHands(o.kit.lib, o.scene); sc = s.sc = new EchoScenes(s); await sc.loadOps(); sc.makeOps(); sc.desk0(); o.audio.loadSet('echo', SOUNDS);
    carry = s.carry = new Carry(s, { hayes: C.by('wound'), hands: s.hands, mission: null, aid: OP.aidIn, phone }); C.hide();
    try { tank = convoyCar('tank'); if (tank) { const [x, z] = OP.ridge; tank.position.set(x, level.terrain.ground(x, z), z); tank.rotation.y = -HP; tank.visible = false; o.scene.add(tank); } } catch (e) { console.warn('전차', e); }
    // 능선의 포구 화염
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); fl.scale.setScalar(9); fl.visible = false; o.scene.add(fl); let ft = 0; s.muzzle = (p) => { fl.position.copy(p); fl.visible = true; ft = 0.13; };
    // 조명탄: 천천히 떨어지며 흔들리는 빛
    const fs = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.flashTex, color: 0xfff0cc, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); fs.scale.setScalar(7); fs.visible = false; o.scene.add(fs); let k = 0, T = 0, fc = null; const FLARE = new THREE.Color(0.115, 0.12, 0.12); s.mist = new Mist(o.scene, { n: phone ? 18 : lite ? 26 : 52, color: o.scene.fog.color, roofs: level.roofs });
    let wetT = 0;
    (s.always ||= []).push((dt) => {
      // 지붕 아래 · 먼 건물 안에서는 빗소리가 작아짐
      if ((wetT -= dt) < 0) { wetT = 0.2; const G = o.audio.rainGain, p = o.camera.position; if (G) { const r = p.y > 40 ? 0.03 : (o.level.roofs || []).some(q => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1 && p.y < o.level.ground(p.x, p.z) + (q.h || 0)) ? 0.085 : 0.16; G.gain.setTargetAtTime(r, o.audio.ctx.currentTime, 0.35); } }
      T += dt; s.blood.update(dt); if (ft > 0 && (ft -= dt) <= 0) fl.visible = false; const eye = o.camera.position; C.update(dt, eye); sc.ops?.update(dt, eye); if (s.cut.on) s.hands.update(dt, o.camera); else carry.update(dt);
      flareT = Math.max(0, flareT - dt); k += ((flareT > 0 ? Math.min(1, flareT / 5) : 0) - k) * Math.min(1, dt * 1.6); if (eye.y < 40) { const q = s.dim ?? 1; o.light.sk = q * (1 + k * (4.6 + 0.4 * Math.sin(T * 23) * Math.sin(T * 7.1))); o.light.hk = q * (1 + k * 1.5); }
      const fg = o.scene.fog; if (fg) { fc ||= { c: fg.color.clone(), d: fg.density }; fg.color.copy(fc.c).lerp(FLARE, k * 0.8 * (s.dim ?? 1)); fg.density = eye.y < 40 ? fc.d : fc.d * 0.15; s.mist.mesh.visible = eye.y < 40; } fs.visible = k > 0.03 && eye.y < 40; if (fs.visible) { fs.position.set(-64 + Math.sin(T * 0.3) * 4, 62 + Math.min(1, flareT / 26) * 26, -34 + Math.cos(T * 0.23) * 3); fs.material.opacity = k * (0.85 + 0.15 * Math.sin(T * 31)); }
    });
  };
  def.intro = () => sc.desk();
  def.outro = () => { carry.end(); st().ticks = []; return sc.ending(); };
  def.cuts = { found: () => sc.found() };
  void kp;
  return def;
}
export { SQUAD };
export const STORY = { p1: prologue1 };
