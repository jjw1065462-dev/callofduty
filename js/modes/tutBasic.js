// 기본 훈련의 순서와 글: 훈련소(world/zone/camp.js)를 한 바퀴 돎. 움직이는 것은 tutCourse.js
//   정문 → 앉아 지나가기 → 단 오르기 → 장애물 넘기 → 달리기 → 포화 속 포복 → 부상 치료 → 권총 → 표적 → 감염체 → 수류탄과 둥지
//   → 공중 지원 → 증원 → 소총 → 표적과 무리 → 기관총 투하 → 재보급 → 최종 시험(단말기 · 깃발 · 방어) → 수료식
//   T.tele: 건너뛰었거나 이어서 시작함 → 그 단계 자리(spawn)로 옮기고, 그때까지 받았어야 할 것(outfit)을 채워 줌
import { SLOT_ORDER, WEAPONS } from '../weapons/config.js';
import { LITE } from '../settings.js';
import { PT } from '../world/zone/camp.js';
import { arrows, STRATAGEMS } from './stratagems.js';

const PI = Math.PI, HP = PI / 2, WHO = '교관 앤빌';
export const TUT_AT = 'cf_tutAt';   // 새로고침해도 하던 단계부터 (이 탭에서만)
export const START = (C) => C.spot(PT.start[0], PT.start[1], 0);

// C: CampCourse · c: { player, weapons, strike, zombies, hud, audio, effects, comms }
export function basicSteps(c, C) {
  const { player, weapons, strike, hud, audio, comms } = c, P = SLOT_ORDER, st = {}, pos = () => player.position(), gun = (k) => weapons.state[k];
  const say = (t, sec, keep) => { if (!keep) comms.clearRadio(); comms.triggerRadioComms(WHO, t, sec); };
  const code = (id) => arrows(id === 'reinf' ? 'UDRLU' : STRATAGEMS[id].code), kt = (t, key, tb) => (k) => k.touch ? tb || t : `${t} ${k(key)}`;
  const GO = ['gate', 'lane', 'hut', 'range', 'deck', 'rifle', 'drop', 'final'], open = (n) => C.openTo(GO.slice(0, n));
  const loaded = (k) => gun(k).mag > 0 && !(weapons.reloadT > 0);
  // 부르기: 목록 → 코드 → 던지기 (할 일 b ~ b+2)
  const callTick = (id, b = 0) => (T) => {
    const i = strike.calls.findIndex(q => q.id === id); if (i < 0) return;
    if (strike.menu || strike.aimCall >= 0) T.done(b); if (strike.aimCall === i) { T.done(b); T.done(b + 1); }
    if (strike.thrown.some(q => q.i === i) || strike.nCalls > st.n && strike.lastCall === id) { T.done(b); T.done(b + 1); T.done(b + 2); }
  };
  const callHl = () => strike.aimCall >= 0 ? 'tFire' : strike.menu ? 'pvPad' : 'pvCalls';
  const calls = [{ t: kt('목록 열기', 'Z', '스트라타젬 목록 누르기') }, { t: '화살표 코드 입력' }, { t: kt('신호기 던지기', '클릭') }];
  const how = (k) => k.or('<kbd>Z</kbd>로 목록을 열고 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>나 방향키로 코드를 넣은 뒤 <kbd>클릭</kbd>', '목록을 누르고 화살표로 코드를 넣은 뒤 <b class="tKey">사격</b>');
  // 무리 세기: 우리마다 몇이 남았나
  const herd = (T, i, ids, n) => { const left = C.alive(...ids); T.v[i] = Math.max(T.v[i], n - left); if (left === 0) T.done(i); };
  const S = (id, title, o) => ({ id, title, ...o });
  const L = [
    // ═════ 정문 ═════
    S('gate', '훈련소 입소', { spawn: START(C), at: [...PT.gate.map((v, i) => i ? v + 3.2 : v), C.Y], atName: '정문', hl: 'joyBase', gear: [0], gates: 0, tasks: [{ t: '주위 둘러보기' }, { t: '정문까지 걷기' }],
      text: (k) => k.or('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>로 걷고 마우스로 둘러봅니다. 마우스가 없으면 <kbd>J</kbd> <kbd>;</kbd>로 시점을 돌립니다.', '왼손 엄지로 화면 왼쪽을 끌면 걷고, 오른쪽을 끌면 둘러봅니다.'),
      enter: () => { st.yaw = player.yaw; st.turn = 0; C.coach.M.look = true; C.place(C.coach, PT.coach, PI); say('신병! 여기는 캠프 스톤 메사, 나는 네 교관 앤빌이다. 살아서 나갈 방법은 하나, 내 말대로 하는 것. 정문까지 걸어와라.', 8); },
      tick: (dt, T) => { st.turn += Math.abs(player.yaw - st.yaw); st.yaw = player.yaw; if (st.turn > 0.7) T.done(0); if (T.near([0, 73.2], 2.4)) T.done(1); } }),
    // ═════ 장애물 코스 ═════
    S('low', '장애물 ① 낮은 틀', { spawn: C.spot(0, 67.4), at: [0, PT.low[1] - 1.1, C.Y], hl: 'tCrouch', gear: [0], gates: 1, tasks: [{ t: '앉아서 틀 밑으로 지나가기' }],
      text: (k) => `${k('C', '앉기')}를 한 번 누르면 앉습니다. 다시 누르면 일어섭니다. 앉으면 몸이 작아지고 발소리도 줄어듭니다.`,
      enter: () => say('차단봉 열어. 첫 관문은 낮은 틀이다. 머리를 아끼고 싶으면 앉아서 지나가라.', 5), tick: (dt, T) => { if (pos().z < PT.low[1] - 0.4) T.done(0); } }),
    S('climb', '장애물 ② 높은 단', { spawn: C.spot(0, 53.9), at: [0, PT.step[1] + 1.4, C.Y + 1.6], hl: 'tJump', gear: [0], gates: 1, tasks: [{ t: '단 두 개 뛰어오르기' }, { t: '반대쪽으로 내려가기' }],
      text: (k) => `앞으로 가면서 ${k('Space', '점프')}를 누르면 단 위로 올라섭니다. 두 번 이어서 뛰면 꼭대기입니다.`,
      enter: () => say('일어서! 이번에는 위로 간다. 두 단을 뛰어올라라.', 4), tick: (dt, T) => { if (player.feetY() > C.Y + 1.45) { T.done(0); T.at([0, 44.6, C.Y]); } if (pos().z < 46.4) { if (T.is(0)) T.done(1); } } }),
    S('hurdle', '장애물 ③ 방호벽', { spawn: C.spot(0, 44.8), at: [0, PT.hurdle[1] - 1.8, C.Y], hl: 'tJump', gear: [0], gates: 1, tasks: [{ t: '방호벽 뛰어넘기', n: 2 }],
      text: (k) => `낮은 방호벽은 달려가며 ${k('Space', '점프')}로 넘습니다. 전투에서는 같은 벽이 엄폐물이 됩니다.`,
      enter: () => say('다음, 방호벽 두 개. 돌아갈 생각 말고 넘어라.', 4), tick: (dt, T) => { const z = pos().z; if (z < PT.hurdle[0] - 0.6) T.v[0] = Math.max(T.v[0], 1); if (z < PT.hurdle[1] - 0.6) T.done(0); } }),
    S('sprint', '전력 질주', { spawn: C.spot(0, 35), at: [0, PT.sprint[1], C.Y], atName: '결승선', hl: 'joyRun', gear: [0], gates: 1, tasks: [{ t: '달려서 결승선 넘기' }],
      text: (k) => k.or('<kbd>Shift</kbd>를 누른 채 앞으로 가면 달립니다.', '이동 조이스틱을 앞으로 끌어 <b>달리기 원</b> 위에 올리면 달리고, 내리면 걷습니다.') + ' 달리면 왼쪽 파란 막대(스태미나)가 줄고, 쉬면 다시 찹니다.',
      enter: () => { st.run = 0; st.back = 0; say('뛰어! 결승선까지 전력 질주!', 3); },
      tick: (dt, T) => { if (player.sprinting) st.run += dt; if (st.back) { if (pos().z > 33.6) { st.back = 0; st.run = 0; T.at([0, PT.sprint[1], C.Y], '결승선'); } } else if (pos().z < PT.sprint[1] + 0.6) { if (st.run > 0.5) T.done(0); else { st.back = 1; T.at([0, 34.6, C.Y], '출발선'); say('산책하나? 출발선으로 돌아가서 다시 뛰어라.', 4); } } } }),
    // ═════ 포화 속 포복 ═════
    S('prone', '포화 속 포복', { spawn: C.spot(2.9, 22.4), at: [PT.lane.out[0] - 1, PT.lane.out[1], C.Y], atName: '출구', hl: ['tCrouch', 'tDive'], gear: [0], gates: 2, hold: 1.2, tasks: [{ t: '엎드려서 사격 구역에 들어가기' }, { t: '포복으로 끝까지 가기' }],
      text: (k) => `<b>실탄입니다.</b> 서거나 앉아 있으면 맞습니다. 달리다 ${k('Alt', '다이브')}로 몸을 날려 엎드리거나, ${k('C', '앉기')}를 빠르게 두 번 눌러 엎드리세요. 쓰러지면 출발선에서 다시 합니다.`,
      enter: () => { C.fails = 0; C.fire(true); st.pr = 0; say('저건 진짜 총알이다. 몸을 날려 엎드리고 끝까지 기어라. 엉덩이 들면 후회한다.', 6);
        C.onFail = (n) => { hud.toast('쓰러졌습니다 · 출발선에서 다시', 2.2); if (n === 1) say('의무병! …아니, 됐다. 살아 있군. 다시 엎드려!', 4); else if (n === 3) say('탄은 무릎 높이가 아니라 허리 높이로 날아온다. 엎드리면 안 맞는다.', 5); else if (n === 5) say('다섯 번째다. 의무실에서 네 이름을 단골로 적어 뒀다더군. 배를 땅에 붙여라!', 6); }; },
      tick: (dt, T) => { const p = pos(); if (player.prone && p.z < PT.lane.z0 + 0.4) T.done(0); if (p.x < -4.4 && p.z < 0 && p.z > -9.4) { T.done(0); T.done(1); } }, leave: () => { C.fire(false); C.onFail = null; }, onSkip: () => {} }),
    // ═════ 부상 훈련장 ═════
    S('hurt', '부상과 치료', { spawn: C.spot(-6.6, -5, HP), at: [...PT.hut.plate, C.Y + 0.08], atName: '발판', hl: (T) => T.is(1) ? 'tHeal' : 'tInteract', gear: [0], gates: 2, hold: 1.8, tasks: [{ t: '발판 위에 서기' }, { t: '보관함에서 주사기 챙기기' }, { t: kt('치료 주사기 쓰기', 'X') }],
      text: (k, T) => T.is(0) ? `다쳤습니다! 체력은 <b>저절로 차지 않습니다.</b> 벽의 보관함에서 주사기를 챙기고 ${k('X', '치료')}로 놓으세요. 방탄(파란 막대)이 남아 있으면 피해를 나눠 막습니다.` : '줄무늬 발판에 서면 장치가 모의탄을 쏩니다. 다쳤을 때 할 일을 몸으로 익히는 훈련입니다.',
      enter: () => { st.cd = -1; player.stims = 0; C.stims[1].visible = true; C.lid.on = false; C.lid.k = 0; C.lid.g.rotation.x = 0; C.stimIt.enabled = false; C.showNum('--', '#ffb84a'); if (player.health < player.healthMax) player.health = player.healthMax; say('살아서 기어 나왔군. 이제 총에 맞는 법을 배운다. 농담 아니다. 발판에 서라.', 5); },
      tick: (dt, T) => {
        const on = T.near(PT.hut.plate, 0.85);
        if (!T.is(0)) {
          if (on && st.cd < 0) { st.cd = 3.2; st.cs = 4; } if (!on && st.cd > 0) { st.cd = -1; C.showNum('--', '#ffb84a'); }
          if (st.cd > 0) { st.cd -= dt; const n = Math.ceil(st.cd); if (n !== st.cs && n > 0 && n < 4) { st.cs = n; C.showNum(String(n)); audio.timerBeep?.(n === 1); } if (st.cd <= 0) { C.blastPlate(); C.showNum('!!'); T.done(0); C.stimIt.enabled = true; C.onStim = () => T.done(1); T.at([PT.hut.stim[0], PT.hut.stim[1] + 0.9, C.Y], '주사기'); say('그게 부상이다. 벽 보관함에서 주사기를 꺼내 스스로 놔라. 전장에서는 아무도 대신해 주지 않는다.', 6); } } }
        else { if (T.is(1)) T.at(null); if (T.is(1) && (player.healT > 0 || st.sn > player.stims)) T.done(2); st.sn = player.stims; } },
      leave: () => { C.onStim = null; }, onSkip: () => { player.health = player.healthMax; } }),
    // ═════ 권총 사격장 ═════
    S('pistol', '권총 지급', { spawn: C.spot(-19.6, -4, HP), at: [PT.range.table[0], PT.range.table[1] + 0.9, C.Y], atName: '권총', hl: (T) => T.is(1) ? 'tReload' : 'tInteract', gear: [0], gates: 3, tasks: [{ t: '권총 집기' }, { t: '탄창 챙기기' }, { t: kt('장전하기', 'R', '재장전하기') }],
      text: (k) => `탁자 앞에서 ${k('E', '집기')}로 물건을 집습니다. 총 옆의 그림은 탄창에 남은 탄, 숫자는 남은 탄창 수입니다. 탄창을 챙겼으면 ${k.or('<kbd>R</kbd>로', '<b class="tKey">재장전</b>으로')} 끼우세요.`,
      enter: (T) => { C.offer('pistol'); const A = [PT.range.ammo[0], PT.range.ammo[1] + 0.9, C.Y]; C.onPick = (k) => { if (k === 'gun') { T.done(0); C.offer('pistolAmmo'); T.at(A, '탄창'); } if (k === 'ammo') { T.done(1); T.at(null); } }; say('붉은 뒷문으로 나가면 사격장이다. 이제 총을 준다. 권총부터. 잃어버리면 월급에서 깐다.', 6); },
      tick: (dt, T) => { if (T.is(1) && loaded(P[1])) T.done(2); }, leave: () => { C.onPick = null; C.shelf.pistol.it.enabled = C.shelf.pistolAmmo.it.enabled = false; } }),
    S('aim', '표적 사격', { spawn: C.spot(-25.4, -13.4), hl: ['tFire', 'tAds'], gear: [1], gates: 3, tasks: [{ t: '표적 맞히기', n: 6 }],
      text: (k) => `${k('클릭', '사격')}으로 쏘고 ${k('우클릭', '조준')}으로 정조준합니다.${k.touch ? '' : ' 키보드만 쓰면 <kbd>K</kbd> 사격 · <kbd>L</kbd> 조준.'} 정조준하고 서서 쏘면 가장 정확하고, 걷거나 연달아 쏘면 탄이 퍼집니다.`,
      enter: (T) => { C.standUp('pistol'); C.onHit = () => T.add(0); say('표적 올려! 숨 고르고, 겨누고, 쏴라. 여섯 발 명중시킬 때까지 못 나간다.', 5); }, tick: () => { const s = gun(P[1]); if (s.mag + s.reserve < 4) { C.giveAmmo(P[1], 3); hud.toast('탄창을 더 받았습니다', 1.6); } }, leave: () => { C.onHit = null; C.standUp('pistol', false); } }),
    S('walker', '살아 있는 표적', { spawn: C.spot(-25.4, -13.4), hl: ['tFire', 'tAds'], gear: [1], gates: 3, hold: 1.6, tasks: [{ t: '감염체 쓰러뜨리기' }],
      text: () => '감염체는 머리가 약점입니다. 몸을 맞으면 버티며 다가오고, 가까워지면 할퀴니 물러서며 쏘세요.',
      enter: () => { C.fill('one', ['walker']); st.rel = 2.6; say('종이는 물지 않지. 저 우리 안의 놈은 문다. 머리를 노려라. 문 연다!', 5); },
      tick: (dt, T) => { if (st.rel > 0 && (st.rel -= dt) <= 0) C.release('one'); if (gun(P[1]).mag + gun(P[1]).reserve < 4) C.giveAmmo(P[1], 3); if (!(st.rel > 0) || !C.alive('one')) herd(T, 0, ['one'], 1); }, onSkip: () => C.clearZ() }),
    S('nade', '수류탄과 둥지', { spawn: C.spot(-28.4, -13.2), at: [PT.range.nade[0], PT.range.nade[1] + 0.9, C.Y], atName: '수류탄', hl: (T) => T.is(0) ? ['tWeapon', 'tFire'] : 'tInteract', gear: [1], gates: 3, hold: 2.4, tasks: [{ t: '수류탄 챙기기' }, { t: '둥지 부수기' }],
      text: (k) => `둥지는 총으로 부술 수 없습니다. ${k('4', '무기')}로 수류탄을 들고 ${k('클릭', '사격')}을 누르고 있으면 날아갈 길이 보입니다. 놓으면 던집니다.`,
      enter: (T) => { C.offer('nade'); C.onPick = () => { T.done(0); const [x, z] = PT.range.nest; T.at([x, z, C.gy(x, z)], '둥지'); }; if (C.nest.done) T.done(1); st.site = (s) => { if (s === C.nest) T.done(1); }; say('저 구덩이에 있는 덩어리가 둥지다. 놈들은 거기서 기어 나온다. 총알은 아까우니 수류탄으로 날려라.', 6); },
      tick: () => { if (gun(P[3]).count <= 0 && !C.shelf.nade.it.enabled && !C.nest.done) { C.offer('nade'); hud.toast('수류탄 상자를 다시 채웠습니다', 2); } }, leave: () => { C.onPick = null; st.site = null; C.shelf.nade.it.enabled = false; } }),
    // ═════ 화력 지원 관측대 ═════
    S('strike', '공중 지원 요청', { spawn: C.spot(-41, -7, HP), at: [PT.deck.x, PT.deck.z - 0.6, C.Y + PT.deck.y], atName: '관측대', hl: (T) => T.is(0) ? callHl() : null, gear: [1, 1], gates: 4, hold: 2.2, tasks: [{ t: '관측대에 오르기' }, ...calls, { t: '감염체 무리 쓸어버리기', n: 6 }],
      text: (k) => `<b>스트라타젬</b>은 하늘에서 부르는 지원입니다. ${how(k)}으로 신호기를 무리 쪽에 던지세요. 공중 정밀 타격 코드는 <b class="tCode">${code('strike')}</b>, 붉은 빛기둥 자리에 폭탄이 떨어집니다.`,
      enter: () => { st.n = strike.nCalls | 0; strike.addTutCall('strike'); C.herdAt(PT.deck.field, 6); say('관측대로 올라가라. 저 아래 무리가 보이나? 권총으로 잡을 생각 마라. 하늘에 전투기가 떠 있다.', 6); },
      tick: (dt, T) => { if (player.feetY() > C.Y + 0.8 && pos().x < -44 && pos().x > -58) { T.done(0); if (!T.is(3)) T.at(null); } callTick('strike', 1)(T); const n = C.wild.filter(z => z.alive).length; T.v[4] = Math.max(T.v[4], 6 - n); if (!n) { for (let i = 0; i < 5; i++) T.done(i); } }, onSkip: () => { C.clearZ(); } }),
    S('reinf', '증원 요청', { spawn: C.spot(PT.deck.x, PT.deck.z, 0, PT.deck.y), hl: callHl, gear: [1, 1], gates: 4, hold: 2.4, tasks: [{ t: '증원 부르기' }, { t: '동료가 내려올 때까지 기다리기' }],
      text: () => `훈련병 데커가 쓰러졌습니다! 증원 코드 <b class="tCode">${code('reinf')}</b>를 넣고 던진 자리로 동료가 다시 내려옵니다. 남은 증원이 0이면 못 부릅니다.`,
      enter: (T) => { st.n = strike.nCalls | 0; strike.addTutCall('reinf'); C.mateFall(); C.onLand = () => { T.done(0); T.done(1); say('데커, 복귀를 환영한다. 다음에는 파편 쪽으로 걸어가지 마라.', 4); }; const M = C.mate.M; T.at([M.x, M.z, M.y], '쓰러진 동료'); say('이런, 데커가 쓰러졌다! 동료를 두고 가는 분대는 없다. 증원을 불러라.', 5); },
      tick: (dt, T) => { if (C.mate.M.st === 'drop' || strike.thrown.some(q => strike.calls[q.i].id === 'reinf') || strike.lastCall === 'reinf') { T.done(0); T.at(null); } }, leave: () => { C.onLand = null; }, onSkip: () => { if (C.mate.M.st === 'down') { C.mate.s.reset?.(false); C.mate.s.ring.visible = false; C.mate.M.st = 'up'; } } }),
    // ═════ 소총 사격장 ═════
    S('rifle', '소총 지급', { spawn: C.spot(-65.8, -9.4, HP), at: [PT.rifle.table[0] + 0.9, PT.rifle.table[1], C.Y], atName: '소총', hl: (T) => T.is(1) ? 'tReload' : 'tInteract', gear: [1, 1], gates: 5, tasks: [{ t: '소총 집기' }, { t: '탄창 챙기기' }, { t: kt('장전하기', 'R', '재장전하기') }],
      text: (k) => `재장전하면 <b>쓰던 탄창을 버리므로</b> 남은 탄도 사라집니다. 거의 비었을 때 갈아 끼우세요. ${k.or('<kbd>1</kbd> 소총 · <kbd>2</kbd> 권총 · <kbd>Q</kbd> 방금 쓰던 무기', '무기 버튼을 누르면 소총과 권총을 바꿉니다')}.`,
      enter: (T) => { C.offer('rifle'); const A = [PT.rifle.ammo[0] + 0.9, PT.rifle.ammo[1], C.Y]; C.onPick = (k) => { if (k === 'gun') { T.done(0); C.offer('rifleAmmo'); T.at(A, '탄창'); } if (k === 'ammo') { T.done(1); T.at(null); } }; say('권총은 졸업이다. 탁자 위의 소총을 들어라. 앞으로 네 가장 친한 친구다.', 5); },
      tick: (dt, T) => { if (T.is(1) && loaded(P[0])) T.done(2); }, leave: () => { C.onPick = null; C.shelf.rifle.it.enabled = C.shelf.rifleAmmo.it.enabled = false; } }),
    S('burst', '반동 다스리기', { spawn: C.spot(-71, -1, HP), hl: ['tFire', 'tAds'], gear: [2, 1], gates: 5, tasks: [{ t: '표적 맞히기', n: 8 }],
      text: () => '소총은 쏠수록 총구가 위로 튑니다. 정조준하고 서너 발씩 끊어 쏘거나, 시점을 아래로 살짝 끌어내리며 쏘세요. 앉거나 엎드리면 흔들림이 줄어듭니다.',
      enter: (T) => { C.standUp('rifle'); C.onHit = () => T.add(0); say('표적 네 개, 거리는 제각각이다. 끊어 쏴라. 난사하는 놈은 탄창부터 떨어진다.', 5); }, tick: () => { const s = gun(P[0]); if (s.mag + s.reserve < 10) { C.giveAmmo(P[0], 4); hud.toast('탄창을 더 받았습니다', 1.6); } }, leave: () => { C.onHit = null; C.standUp('rifle', false); } }),
    S('pack', '무리 상대하기', { spawn: C.spot(-71, 2, HP), hl: ['tFire', 'tAds', 'tReload'], gear: [2, 1], gates: 5, hold: 1.8, tasks: [{ t: '감염체 무리 쓰러뜨리기', n: 7 }, { t: '둥지 부수기' }],
      text: (k) => `두 우리에서 한꺼번에 나옵니다. 가까운 놈부터 쏘고, 탄창이 비면 ${k('2', '무기')}로 권총을 뽑는 쪽이 재장전보다 빠릅니다. 수류탄 상자는 오른쪽 탁자에 있습니다.`,
      enter: (T) => { C.fill('rifle0', ['walker', 'walker', 'walker', 'walker']); C.fill('rifle1', ['walker', 'walker', 'hunter']); C.offer('nade2'); C.onPick = () => T.at([...PT.rifle.nest, C.gy(...PT.rifle.nest)], '둥지'); st.rel = 3; st.site = (s) => { if (s === C.nest2) { T.done(1); T.at(null); } }; if (C.nest2.done) T.done(1); T.at([PT.rifle.nade[0] + 0.9, PT.rifle.nade[1], C.Y], '수류탄'); say('이제 여럿이다. 가까운 놈부터 눕히고, 놈들이 나오는 둥지도 수류탄으로 없애라. 개방!', 5); },
      tick: (dt, T) => { if (st.rel > 0 && (st.rel -= dt) <= 0) { C.release('rifle0'); C.release('rifle1'); } herd(T, 0, ['rifle0', 'rifle1'], 7); if (gun(P[0]).mag + gun(P[0]).reserve < 20) C.giveAmmo(P[0], 4); if (gun(P[3]).count <= 0 && !C.shelf.nade2.it.enabled && !C.nest2.done) C.offer('nade2'); },
      leave: () => { C.onPick = null; st.site = null; C.shelf.nade2.it.enabled = false; }, onSkip: () => C.clearZ() }),
    // ═════ 지원 투하장 ═════
    S('mg', '지원 무기 투하', { spawn: C.spot(-66.4, 18.6, PI), at: [PT.drop.x, PT.drop.z, C.Y], atName: '투하장', hl: (T) => T.is(2) ? 'tInteract' : callHl(), gear: [2, 1], gates: 6, hold: 1.8, tasks: [...calls, { t: kt('기관총 꺼내기', 'E') }, { t: '감염체 무리 쓸어버리기', n: 10 }],
      text: (k) => `센 무기도 하늘에서 받습니다. 기관총 코드는 <b class="tCode">${code('mg')}</b>. ${how(k)}으로 신호기를 던지면 푸른 빛기둥 자리에 포드가 떨어지니 비켜서세요. 기관총은 ${k.or('<kbd>3</kbd>번 칸에 들어갑니다', '무기 버튼으로 다시 고를 수 있습니다')}.`,
      enter: () => { st.n = strike.nCalls | 0; st.rel = 0; strike.addTutCall('mg'); C.fill('drop0', ['walker', 'walker', 'walker']); C.fill('drop1', ['walker', 'walker', 'walker', 'walker']); C.fill('drop2', ['walker', 'hunter', 'walker']); say('소총으로 부족할 때가 온다. 기관총을 불러라. 포드에 깔리면 서류가 복잡해지니 물러서 있어라.', 6); },
      tick: (dt, T) => { if (T.near([PT.drop.x, PT.drop.z], 4)) T.at(null); callTick('mg')(T); if (P[2] === 'mg') { for (let i = 0; i < 4; i++) T.done(i); if (!st.rel) { st.rel = 1; st.rt = 2.2; T.at(null); say('좋다. 이제 써 봐라. 서쪽 우리 전부 개방!', 4); } }
        if (st.rt > 0 && (st.rt -= dt) <= 0) for (const i of [0, 1, 2]) C.release('drop' + i); if (st.rel) herd(T, 4, ['drop0', 'drop1', 'drop2'], 10); }, leave: () => { st.rt = 0; }, onSkip: () => C.clearZ() }),
    S('supply', '재보급', { spawn: C.spot(-62, 28, HP), hl: (T) => T.is(2) ? 'tInteract' : callHl(), gear: [2, 1], gates: 6, hold: 1.6, tasks: [...calls, { t: kt('상자 챙기기', 'E') }],
      text: () => `탄약과 주사기가 모자라면 보급 <b class="tCode">${code('supply')}</b>을 부릅니다. 상자 네 개가 오고, 하나가 탄약 절반 · 수류탄 2 · 주사기 2 · 방탄 일부를 채웁니다. 분대원과 나눠 쓰세요.`,
      enter: () => { st.n = strike.nCalls | 0; strike.addTutCall('supply'); for (const k of P.slice(0, 2)) { const s = gun(k); s.reserve = Math.min(s.reserve, WEAPONS[k].mag); } gun(P[3]).count = Math.min(gun(P[3]).count, 1); player.stims = Math.min(player.stims, 1); player.armor *= 0.4; st.box = strike.supTaken | 0; say('다 쏟아부었군. 탄약은 저절로 생기지 않는다. 보급을 불러 채워라.', 5); },
      tick: (dt, T) => { callTick('supply')(T); if ((strike.supTaken | 0) > st.box) for (let i = 0; i < 4; i++) T.done(i); } }),
    // ═════ 최종 시험 ═════
    S('term', '최종 시험 ① 단말기', { spawn: C.spot(-60, 47.6, PI), at: [PT.final.term[0], PT.final.term[1] - 1.5, C.Y + 0.1], atName: '단말기', hl: (T) => T.is(0) ? 'pvPad' : 'tInteract', gear: [2, 1], gates: 7, tasks: [{ t: kt('단말기 켜기', 'E') }, { t: '화살표 코드 세 줄 입력' }],
      text: (k) => `마지막 시험은 실제 작전과 같습니다. 단말기 앞에서 ${k('E', '조작')}을 누르고, 화면에 뜨는 화살표를 ${k.or('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>나 방향키로', '화살표 버튼으로')} 그대로 넣으세요.`,
      enter: (T) => { C.term.it.enabled = !C.term.done; if (C.term.done) { T.done(0); T.done(1); } st.site = (s) => { if (s === C.term) { T.done(0); T.done(1); } }; say('최종 시험이다. 지금부터는 손잡아 주지 않는다. 먼저 단말기를 살려 언덕 진지의 봉인을 풀어라.', 6); },
      tick: (dt, T) => { if (strike.term === C.term) { T.done(0); T.at(null); } }, leave: () => { st.site = null; if (strike.term) strike.closeTerm(); C.term.it.enabled = false; } }),
    S('flag', '최종 시험 ② 깃발', { spawn: C.spot(-54, 58.4, PI), at: [PT.final.flag[0], PT.final.flag[1] - 1.2, C.Y], atName: '깃발', hl: 'tInteract', gear: [2, 1], gates: 7, tasks: [{ t: '부대 깃발 꺼내기' }, { t: () => C.raise ? `깃발 올리는 중 ${Math.round(Math.min(1, Math.max(0, (C.raise.t - 0.8) / 3.4)) * 100)}%` : '언덕에 깃발 세우기' }],
      text: (k) => `깃발을 ${k('E', '집기')}로 꺼내 언덕 위 깃대 받침에 세우세요. 무거운 물건을 드는 동안에는 달리거나 몸을 날릴 수 없습니다. 다 올라갈 때까지 곁을 지키세요.`,
      enter: (T) => { C.flagIt.enabled = true; C.flagRoll.visible = true; const [x, z] = PT.final.hill; C.onFlag = (n) => { if (n === 1) { T.done(0); C.poleIt.enabled = true; T.at([x, z, C.gy(x, z)], '깃대'); } else T.done(1); }; say('좋아. 이제 상자에서 우리 부대 깃발을 꺼내 언덕에 세워라. 떨어뜨리면 팔굽혀펴기 이백 개다.', 6); },
      tick: () => {}, leave: () => { C.onFlag = null; C.flagIt.enabled = C.poleIt.enabled = false; player.carrying = false; }, onSkip: () => { C.raise = null; C.flagRoll.visible = false; C.pole.visible = true; C.pole.scale.y = 1; C.flag.position.y = 5.7; } }),
    S('defend', '최종 시험 ③ 진지 사수', { spawn: C.spot(PT.final.hill[0] + 6.5, PT.final.hill[1] + 1, HP), gear: [2, 1], gates: 7, hold: 2.4, tasks: [{ t: '몰려오는 감염체 모두 쓰러뜨리기', n: LITE ? 14 : 18 }],
      text: () => '깃발을 본 감염체가 서쪽에서 세 번에 나눠 몰려옵니다. 지금까지 배운 것을 모두 쓰세요. 공중 지원 · 기관총 · 보급은 언제든 다시 부를 수 있습니다.',
      enter: () => { const A = LITE ? [4, 5, 5] : [5, 6, 7]; st.wv = 0; st.wt = 2.6; st.N = A; st.tot = A[0] + A[1] + A[2]; st.dn = 0; player.stims = Math.max(2, player.stims); A.forEach((n, i) => C.fill('final' + i, Array.from({ length: n }, (_, j) => i === 2 && j === 0 && !LITE ? 'bruiser' : j % 4 === 3 ? 'hunter' : 'walker'))); say('깃발이 올라갔다! 놈들도 봤을 거다. 진지를 지켜라. 한 놈도 언덕에 못 올라오게 해!', 5); },
      tick: (dt, T) => {
        // 쓰러졌다 돌아오면 · 탄을 다 쓰면 다시 채워 줌
        if (player.dead) st.dn = 1; else if (st.dn) { st.dn = 0; player.stims = 2; C.giveAmmo(P[0], 4); C.giveAmmo(P[1], 3); say('일어나! 아직 안 끝났다. 거리를 벌리면서 쏴라.', 3); }
        if ([P[0], P[1]].every(k => !gun(k).mag && !gun(k).reserve)) { C.giveAmmo(P[0], 3); C.giveAmmo(P[1], 3); hud.toast('탄창을 더 받았습니다', 1.8); }
        const ids = ['final0', 'final1', 'final2'], left = C.alive(...ids), out = ids.slice(0, st.wv), near = out.length ? C.alive(...out) : 0; T.v[0] = Math.max(T.v[0], st.tot - left);
        if (st.wv < 3) { if ((st.wt -= dt) <= 0 || (st.wv && near === 0 && st.wt > 2)) { C.release(ids[st.wv]); st.wv++; st.wt = 14; if (st.wv === 2) say('두 번째 무리다! 탄창 확인해라!', 3); if (st.wv === 3) say('마지막이다. 큰 놈이 섞여 있을지 모른다. 끝까지 쏟아부어!', 4); } }
        else if (!left) T.done(0); }, onSkip: () => C.clearZ() }),
    // ═════ 수료 ═════
    S('grad', '수료식', { spawn: C.spot(-37.4, 86, -HP), at: [...PT.grad.at, C.Y], atName: '수료식장', hl: 'joyBase', gear: [2, 1], gates: 8, hold: 3.6, tasks: [{ t: '수료식장으로 가기' }],
      text: () => '모든 훈련을 마쳤습니다. 동쪽 문으로 나가 단상 앞에 서세요.',
      enter: () => { C.clearZ(); C.party = true; const [x, z] = PT.grad.stage; C.place(C.coach, [x - 0.6, z], HP, 0.6); C.coach.M.look = true; C.place(C.mate, [x - 6.4, z + 3.4], -HP); C.mate.M.look = false; say('사격 중지! …인정한다. 신병, 해냈군. 단상 앞으로 와라.', 5); },
      tick: (dt, T) => { if (T.near(PT.grad.at, 2.6) && !st.fin) { st.fin = 1; T.done(0); say('오늘부로 너는 태스크 포스 09의 대원이다. 배운 것을 잊지 마라. 축하한다. 가서 놈들에게 보여 줘라.', 6); } }, leave: () => {} }),
  ];
  C.site = (s) => st.site?.(s);
  // 모든 단계 공통: 문 · 무장 · (건너뛰었으면) 자리 옮기기
  const CALLS = { strike: 1, reinf: 1, mg: 1, supply: 1 };   // 그 단계에서 배우는 스트라타젬
  for (const [n, s] of L.entries()) {
    const { enter } = s;
    s.enter = (T) => {
      try { sessionStorage.setItem(TUT_AT, s.id); } catch (e) {}
      open(s.gates); const [arm, nd] = s.gear; if (T.tele) { if (arm) C.outfit(arm, !!nd); else if (C.level !== 0) C.arm(0); player.respawn(); player.stims = s.gear[0] ? 2 : 0; for (const q of L.slice(0, n)) if (CALLS[q.id]) strike.addTutCall(q.id); }
      enter?.(T);
    };
  }
  return L;
}
