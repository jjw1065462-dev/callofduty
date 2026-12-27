// 캠페인 프롤로그 1부 '해로 크릭': 소위 레이스와 2소대
//   집결지 → 들판 돌격 → 1차 방어선 → 마을에서 1차 매복(소대 대부분 전사, 부소대장 헤이즈 가슴 총상) → 다리 → 장벽에 폭약 → 다리 위 2차 매복(로하스 · 그랜트 · 헤이즈 전사, 남은 사람 셋) → 폭파 · 본대 통과 → 지휘소에서 적 우두머리 사살
//   맵: world/zone/front.js (FT = 자리). 연출 도구: story.js · battle.js · act.js · cutscene.js
import * as THREE from 'three';
import { FT, roadX } from '../world/zone/front.js';
import { act } from './act.js';
import { Scenes1 } from './scenes1.js';
import { PLAYER_QUERY } from '../physics.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
// 2소대 1분대 (key: 이야기 끝까지 살아 있어야 하는 사람)
// 헤이즈의 뼈대: 캐릭터 시트에서 잰 관절 자리 (키 1.70m, T포즈, 왼쪽만)
const HAYES = { hk: 0.94, hand: 0.94, pocket: [-0.075, 0, -0.125], J: {
  Hips: [0, 0.915, -0.018], Spine: [0, 0.998, -0.016], Spine1: [0, 1.105, -0.016], Spine2: [0, 1.232, -0.008], Neck: [0, 1.412, -0.006], Head: [0, 1.549, -0.046], HeadTop_End: [0, 1.72, -0.02],
  LeftShoulder: [-0.06, 1.388, 0.008], LeftArm: [-0.16, 1.352, 0.016], LeftForeArm: [-0.422, 1.352, 0.016], LeftHand: [-0.662, 1.352, 0.016],
  LeftUpLeg: [-0.094, 0.865, -0.014], LeftLeg: [-0.106, 0.476, -0.01], LeftFoot: [-0.112, 0.092, 0.03], LeftToeBase: [-0.132, 0.013, -0.098], LeftToe_End: [-0.143, 0.014, -0.16] } };
//   체격: h 키 · sh 어깨 너비 · girth 몸통 너비/두께 · 팔 · 다리 · 목 굵기, habit: 서 있는 버릇과 총 드는 법 (soldier.js habitPose)
export const SQUAD = [
  { id: 'hayes', name: '헤이즈', full: '헤이즈 중사', role: '부소대장', face: 's07+s21', hair: true, bare: true, woman: true, key: true, hp: 130, dmg: 1.1, h: 1, sh: 1, girth: { head: 1 }, frame: HAYES,   // 레이스의 부관: 허리를 곧게 펴고 늘 앞을 살핌, 총은 허리 앞에 낮게
    habit: { lean: -0.02, turn: 0.08, head: [0, 0.05, 0], look: 0.75, hip: [-0.02, 0.015], feet: [-0.05, -0.08, 0.04, 0.05], carry: { down: 0.68, yaw: 0.7, roll: 0.3, at: [0, -0.1, 0] } } },
  { id: 'whitaker', name: '휘태커', full: '휘태커 하사', role: '분대장', face: 's01', key: true, hp: 130, dmg: 1.15, h: 0.995, sh: 1.06, girth: { w: 1.09, d: 1.13, arm: 1.12, leg: 1.07, neck: 1.08 },   // 다부진 고참: 발을 넓게, 총구를 낮게
    habit: { lean: -0.03, head: [0.02, 0, 0], look: 0.35, hip: [0, 0.03], feet: [-0.07, -0.02, 0.07, 0.03], carry: { down: 0.82, yaw: 0.42, roll: 0.2 } } },
  { id: 'parker', name: '파커', full: '파커 상병', role: '정찰병', face: 's03', h: 1.03, sh: 0.98, girth: { w: 0.93, d: 0.93, arm: 0.92, leg: 0.94, neck: 0.95 },   // 마르고 큰 정찰병: 짝다리, 총구를 위로
    habit: { lean: 0.02, side: 0.05, turn: 0.1, head: [-0.04, 0.15, -0.05], look: 0.6, hip: [0.055, 0.02], feet: [-0.09, -0.16, 0.02, 0.02], carry: { down: -0.55, yaw: 0.62, roll: 0.3, at: [0.02, -0.2, -0.02] } } },
  { id: 'collins', name: '콜린스', full: '콜린스 이병', role: '소총수', face: 's03+m16', bare: true, h: 0.955, sh: 0.93, girth: { w: 0.89, d: 0.9, arm: 0.87, leg: 0.89, neck: 0.9 },   // 작고 마른 막내: 움츠린 어깨, 총을 가슴에 끌어안음
    habit: { lean: 0.13, turn: -0.06, head: [-0.05, 0, 0.03], look: 0.95, hip: [0, 0.035], feet: [0.03, -0.03, -0.03, 0.04], carry: { down: 0.2, yaw: 0.78, roll: 0.45, at: [-0.02, -0.02, 0] } } },
  { id: 'ortiz', name: '오티즈', full: '오티즈 병장', role: '의무병', face: 's01+o01', medic: true, key: true, hp: 110, h: 0.98, sh: 1, girth: { w: 1.02, d: 1.08, arm: 0.99, leg: 1.02 },   // 보통 체격: 총은 늘 아래로 늘어뜨림
    habit: { lean: 0.06, side: -0.03, head: [0.06, -0.08, 0.04], look: 0.4, hip: [-0.05, 0.015], feet: [-0.02, 0.02, 0.09, -0.12], carry: { down: 1.12, yaw: 0.3, roll: 0.1, at: [0.02, -0.05, 0.02] } } },
  { id: 'rojas', name: '로하스', full: '로하스 상병', role: '소총수', face: 's04', h: 0.96, sh: 1.07, girth: { w: 1.08, d: 1.06, arm: 1.2, leg: 1.1, neck: 1.1 },   // 작지만 근육질: 가슴을 펴고 총을 가로로
    habit: { lean: -0.05, head: [-0.03, 0.1, 0], look: 0.45, hip: [0, 0.045], feet: [-0.1, 0, 0.1, 0], carry: { down: 0.2, yaw: 0.86, roll: 0.2, at: [-0.02, -0.12, -0.02] } } },
  { id: 'grant', name: '그랜트', full: '그랜트 일병', role: '통신병', face: 's01+m11', h: 1.01, sh: 0.95, girth: { w: 0.94, d: 0.96, arm: 0.9, leg: 0.93, neck: 0.93 },   // 호리호리한 통신병: 구부정하게 고개를 기울여 무전을 들음
    habit: { lean: 0.12, side: 0.03, head: [0.08, -0.12, 0.12], look: 0.25, hip: [0.045, 0.02], feet: [-0.01, 0.05, 0.05, -0.14], carry: { down: 0.6, yaw: 0.62, roll: 0.4, at: [0, -0.06, 0.01] } } },
  { id: 'bennett', name: '베넷', full: '베넷 상병', role: '유탄수', face: 's04+m08', bare: true, dmg: 1.1, h: 1.04, sh: 1.05, girth: { w: 1.03, d: 1, arm: 1.07, leg: 1.02 },   // 크고 느긋함: 뒤로 기댄 듯 서서 총을 배 앞에 걸쳐 둠
    habit: { lean: -0.09, side: -0.04, turn: -0.1, head: [0.04, 0.12, -0.03], look: 0.5, hip: [-0.055, 0.02], feet: [-0.03, 0.04, 0.1, -0.15], carry: { down: 0.92, yaw: 0.95, roll: 0.5, at: [0.03, -0.14, 0.01] } } },
  { id: 'mckay', name: '맥케이', full: '맥케이 일병', role: '기관총 사수', face: 's01+o03', dmg: 1.2, lite: 0, h: 1.075, sh: 1.12, girth: { w: 1.16, d: 1.15, arm: 1.22, leg: 1.14, neck: 1.14 },   // 소대에서 가장 큰 덩치: 다리를 벌리고 앞으로 숙임
    habit: { lean: 0.07, head: [-0.02, 0, 0], look: 0.3, hip: [0, 0.05], feet: [-0.12, -0.05, 0.12, 0.04], carry: { down: 0.5, yaw: 0.2, roll: 0.05, at: [0.02, -0.16, 0.02] } } },
  ...[['doyle', '도일', 's04+m16', 1.0], ['harper', '하퍼', 's01+m08', 0.97], ['webb', '웹', 's03+o01', 1.03], ['reed', '리드', 's04+m11', 0.99]].map(([id, name, face, h], i) => ({ id, name, full: name + ' 일병', role: '2분대', face, lite: 0, pc: true, h, sh: 1 + (i % 2) * 0.05, girth: { w: 1 + (i - 1.5) * 0.05, d: 1, arm: 1 + (i % 2) * 0.08, leg: 1 },
    habit: { lean: [0.05, -0.04, 0.02, 0.09][i], look: 0.5, feet: [-0.05, 0.04 * i - 0.06, 0.06, 0], carry: { down: [0.7, 0.45, 0.95, 0.6][i], yaw: [0.5, 0.8, 0.35, 0.9][i], roll: 0.2 } } })),
];
const HQ = '대대 본부', H = '헤이즈 중사', W = '휘태커 하사', ME = '레이스', OZ = '오티즈 병장', CO = '콜린스 이병', GR = '그랜트 일병', EN = '콜드웰';

export function prologue1({ level, lite, phone, story }) {
  const G = level.ground, y = (x, z) => G(x, z), P = (x, z) => [x, y(x, z), z], M = (x, z, up = 1.4) => [x, y(x, z) + up, z];
  const g = (x, z, o = {}) => ({ p: P(x, z), yaw: PI, ...o });   // 적: 남쪽(+z)을 봄
  const pick = (list) => list.filter(u => !(u.x && lite) && !(u.xx && phone));
  const nest = level.story.nests, mg = (i, o = {}) => ({ p: P(nest[i].x, nest[i].z), yaw: PI, mg: i, hp: 90, ...o });
  const hunt = (x, z, o = {}) => ({ p: P(x, z), hunt: true, ...o });
  const [bx, bz] = FT.block, [gx, gz] = FT.gate, [cx, cz] = FT.cp, mx = level.story.bridgeY;
  const groups = {
    line: pick([mg(0), mg(1), g(-34, 45.6, { leash: 7 }), g(-14, 44.6, { leash: 7 }), g(17, 43.6, { leash: 7 }), g(33, 45.4, { leash: 7 }), g(-46, 46.6, { leash: 5, x: 1 }), g(49, 46.2, { leash: 5, x: 1 }), g(roadX(38) + 6.6, 37.2, { leash: 6 }), g(-28, 38, { leash: 10, x: 1 })]),
    ambush: pick([hunt(-20, 17, { wait: 8.8 }), hunt(-21, 1, { wait: 9.4 }), hunt(-18, -14, { wait: 9 }), hunt(22, 13, { wait: 9.2 }), hunt(21, -3, { wait: 8.6 }), hunt(22, -19, { wait: 9.6 }), hunt(2, -34, { wait: 8.4 }), hunt(-9, -36, { wait: 9.4, x: 1 })]),
    bank: pick([mg(3), g(-20.6, -80.6, { leash: 1.5 }), g(-15.6, -80.2, { leash: 1.5 }), g(33, -80, { leash: 6 }), g(22, -82, { leash: 6 }), g(-42, -82, { leash: 5, x: 1 }), g(-28, -82, { leash: 6 }), g(4.4, -80, { leash: 6 }), g(-9.4, -80.6, { leash: 5, x: 1 })]),
    reserve: pick([mg(4), g(-35, -121, { leash: 8 }), g(-15, -121, { leash: 8 }), g(14, -121, { leash: 8 }), g(roadX(-126) + 6.2, -128, { leash: 7 }), g(28, -128, { leash: 10, x: 1 })]),
    yard: pick([g(gx - 5, -152, { leash: 8 }), g(gx + 6, -153, { leash: 8 }), g(-14, -166, { leash: 12, patrol: [1, 0, 4] }), g(12, -164, { leash: 12, patrol: [1, 0, 4] }), g(24, -170, { leash: 12 }), g(-3, -178.6, { leash: 8 }), g(11, -178, { leash: 8, x: 1 })]),
    ambush2: pick([hunt(-27, -46, { wait: 5.4 }), hunt(25, -45, { wait: 5.8 }), hunt(-24, -79, { wait: 5.6 }), hunt(24, -80, { wait: 6 }), hunt(-36, -70, { wait: 6.6 }), hunt(34, -66, { wait: 7, x: 1 })]),
    boss: [{ p: [cx - 2.6, level.story.hqY + 0.1, cz - 2.2], yaw: PI, leash: 10, vip: true, name: '에즈라 콜드웰', role: '무장 조직 카론 · 지휘관', hp: 460, gun: { dmg: 10, burst: [4, 6], gap: 0.1, rest: [0.7, 1.3] } }, { p: [cx + 3.4, level.story.hqY + 0.1, cz + 2.4], yaw: PI, leash: 9 }, { p: [cx - 4.6, level.story.hqY + 0.1, cz + 2.4], yaw: PI, leash: 9 }],
    rear: pick([hunt(-14, -196), hunt(22, -194, { x: 1 })]),
  };
  const col = () => { const s = def.live.battle.by('collins'), p = s ? s.root.position : V(...P(roadX(4), 4)); return [p.x, p.y + 0.9, p.z]; };
  const def = {
    id: 'p1', no: 0, map: 'zone', story: 'p1', title: '해로 크릭', sub: '프롤로그 1부', place: '버지니아주 해로 크릭', time: '05:52',
    desc: '갓 임관한 레이스 소위가 부소대장 헤이즈 중사와 함께 2소대를 이끌고 첫 전투에 나선다. 본대가 지나갈 길을 여덟 시까지 열어야 한다. 돌아올 거라고 생각하는 사람은 아무도 없다.',
    view: [0.5, y(0.5, 172) + 4.4, 172, 0, -0.03],   // 첫 화면 시점
    start: [...P(...FT.start), 0], groups, squad: SQUAD, live: story,
    steps: [
      { cp: [...P(...FT.start), 0], act: [1, '해로 크릭', 'HARROW CREEK'], obj: '소대를 이끌고 출발선까지 전진', marker: M(roadX(114), 114), front: [roadX(100), 100], until: { reach: [roadX(114), 114, 7] },
        radio: [[H, '소대, 레이스 소위님 뒤로 붙어! 간격 벌리고!'], [H, '소위님, H 를 누르면 저희를 원하는 자리로 보내실 수 있습니다. 한 번 더 누르면 다시 따라붙습니다.']] },
      { cp: [...P(roadX(114), 113), 0], obj: '들판을 건너 1차 방어선의 적 제압', marker: M(roadX(48), 47), front: [roadX(48), 46], fx: ['shells'], until: { kill: ['line'] }, spawn: ['line'],
        radio: [[H, '왼쪽 참호에 기관총 하나, 오른쪽에 하나. 포탄 구덩이랑 잔해를 타고 가야 합니다. 큰길로 뛰면 다 죽습니다.'], [ME, '두 조로 나눈다. 한 조가 쏘면 한 조가 뛴다. 출발!']],
        triggers: [{ reach: [0, 84, 16], radio: [[H, '절반 왔습니다! 멈추지 마십시오!']] }, { reach: [0, 62, 18], radio: [[ME, '수류탄! 참호 안으로 던져!']] }], done: [[H, '1차 방어선 확보! …처음치고는 나쁘지 않으십니다, 소위님.']] },
      { cp: [...P(roadX(34) + 1, 33), 0], obj: '마을 큰길로 진입', marker: M(roadX(12), 12), front: [roadX(-10), -10], fx: ['march'], until: { flag: 'mine' },
        radio: [[HQ, '2소대, 본대가 출발했다. 여덟 시까지 해로 크릭 다리 북쪽 장벽을 치워라. 지원 병력은 없다.', 6], [CO, '너무 조용한데요, 소위님. 새소리도 안 들려요.'], [H, '콜린스, 입은 닫고 창문을 봐. …소위님은 제 옆에서 떨어지지 마십시오.']] },
      { obj: '매복에서 살아남기', front: [roadX(-10), -10], fx: ['ambush'], spawn: ['ambush'], until: { kill: ['ambush'] }, done: [[W, '사격 중지! 사격 중지! …정리됐습니다. 소대, 인원 보고!']] },
      { obj: '콜린스에게 가기', marker: col, front: [roadX(-10), -10], fx: ['calm'], until: { flag: 'collins' } },
      { cp: [...P(roadX(-8), -8), 0], obj: '마을 북쪽 다리로 이동', marker: M(FT.bridge.x, -45), front: [FT.bridge.x, -60], until: { reach: [FT.bridge.x, -40, 9] },
        radio: [[GR, '소위님, 본부입니다. 매복은 예상했던 일이라고… 계속 진행하랍니다.'], [ME, '…예상했는데 말을 안 했다는 거군. 알았다고 전해.']], triggers: [{ after: 13, fx: ['name'] }] },
      { cp: [...P(FT.bridge.x, -39), 0], obj: '개울 건너편 진지 제압', marker: M(-6, -78), front: [FT.bridge.x, -78], spawn: ['bank'], until: { kill: ['bank'] },
        radio: [[H, '건너편 콘크리트 벙커, 다리 오른쪽에 기관총! 다리 위는 숨을 데가 없습니다. 먼저 눌러 놓고 건너야 합니다.'], [ME, '여기서 화력으로 누른다. 기관총이 조용해지면 내가 먼저 건너겠다.']] },
      { cp: [...P(roadX(-78), -77), 0], obj: '장벽에 폭약 설치', marker: M(bx, bz + 0.8, 1.6), front: [bx, bz - 6], enable: ['charge'], until: { interact: 'charge' }, radio: [[H, '장벽만 치우면 본대가 지나갈 수 있습니다. 폭약을 붙여 주십시오. 연결은 제가 합니다, 뛰지는 못해도 손은 멀쩡합니다.']] },
      { obj: '헤이즈가 폭약을 연결할 때까지 장벽 지키기', fx: ['wire'], marker: M(bx, bz + 0.8, 1.6), front: [bx, bz - 14], until: { hold: { time: 38, label: '폭약 연결', spawn: { from: [P(-34, -108), P(30, -106), P(-10, -112), P(16, -113), P(44, -100), P(-46, -99)], total: lite ? 8 : 11, maxAlive: phone ? 4 : 6, gap: 2.4, minD: 18 } } }, radio: [[H, '적 예비대가 내려옵니다! 제가 연결하는 동안 앞을 막아 주십시오!']], done: [[H, '연결됐습니다! 소위님, 먼저 다리로 가십시오! 바로 따라갑니다!']] },
      { obj: '장벽에서 물러나기', marker: [FT.bridge.x, mx + 1.4, -57], front: [FT.bridge.x, -62], fx: ['back'], until: { reach: [FT.bridge.x, -57, 5.5] }, triggers: [{ after: 9, radio: [[H, '소위님! 다리로 물러나셔야 터뜨립니다!']] }] },
      { obj: '2차 매복에서 살아남기', fx: ['ambush2'], spawn: ['ambush2'], until: { kill: ['ambush2'] }, done: [[W, '정리됐습니다! 소위님, 부소대장님이…']] },
      { obj: '헤이즈에게 가기', marker: () => { const s = def.live.battle.by('hayes'), p = s ? s.root.position : V(FT.bridge.x, mx, -66); return [p.x, p.y + 0.9, p.z]; }, fx: ['last'], until: { flag: 'hayes' } },
      { obj: '격발기를 눌러 장벽 폭파', fx: ['trigger'], enable: ['detonate'], front: [bx, bz - 10], until: { interact: 'detonate' } },
      { obj: '', fx: ['blow'], front: [bx, bz], until: { flag: 'column' } },
      { cp: [...P(roadX(-90), -91), 0], act: [2, '남은 표적', 'HIGH-VALUE TARGET'], obj: '예비 진지 돌파', marker: M(roadX(-118), -118), front: [roadX(-120), -120], fx: ['opened'], spawn: ['reserve'], until: { kill: ['reserve'] },
        radio: [[HQ, '2소대, 지휘소는 특수부대 표적이다. 그 자리에서 대기하라. 반복한다, 대기하라.'], [ME, '본부, 감도가 나쁩니다. 다시 말해 주십시오.'], [W, '…소위님, 감도는 다섯에 다섯입니다.']], done: [[W, '예비 진지 정리. 다음이 마지막입니다.']] },
      { cp: [...P(roadX(-134), -133), 0], obj: '적 지휘소로 진입', marker: M(gx, gz), front: [gx, gz - 10], until: { reach: [gx, -146, 7] }, radio: [[EN, '전 병력, 헬기가 올 때까지 농장을 지켜라. 저 소대는 이제 세 명뿐이다.', null, true], [ME, '세 명이나 남았지.']] },
      { cp: [...P(gx, -143), 0], obj: '농장의 호위 병력 제압', marker: M(4, -170), front: [4, -172], spawn: ['yard'], until: { kill: ['yard'] }, triggers: [{ after: 14, radio: [[W, '왼쪽은 헛간, 오른쪽은 망루! 한꺼번에 들어가지 마십시오!']] }] },
      { cp: [...P(4, -172), 0], obj: '본채에서 콜드웰 사살', marker: [cx, level.story.hqY + 1.6, cz], front: [cx, cz + 7], spawn: ['boss', 'rear'], until: { kill: ['boss'] },
        radio: [[ME, '내가 본채로 들어간다. 둘은 앞뒤 문을 막아. 아무도 내보내지 마라.'], [W, '…조심하십시오, 소위님.']], done: [[ME, '표적 사살. 콜드웰은 죽었다.'], [W, '…해내셨습니다. 정말로 해내셨어요.']] },
      { obj: '', fx: ['quiet'], until: { delay: 7 } },
    ],
  };
  // 체크포인트 · 연습으로 단계를 건너뛸 때: 장벽 상태와 이미 전사한 대원
  const iBlow = def.steps.findIndex(s => s.fx?.includes('blow')), iAmb = def.steps.findIndex(s => s.fx?.includes('ambush'));
  const idx = (f) => def.steps.findIndex(s => s.fx?.includes(f)), iTwo = idx('ambush2'), iLast = idx('last'), D1 = ['parker', 'doyle', 'harper', 'webb', 'mckay', 'collins', 'bennett', 'reed'];
  def.steps.forEach((s, i) => { s.dead = i <= iAmb ? [] : [...D1, ...(i > iTwo ? ['rojas', 'grant'] : []), ...(i > iLast ? ['hayes'] : [])]; });
  // 격발기: 헤이즈에게서 받아 손에 듦 (어디서든 바로 앞에서 누를 수 있게 레이스를 따라다님)
  const deto = { type: 'terminal', id: 'detonate', pos: V(...P(bx, bz + 14)), enabled: false, label: '격발기 누르기', act: '폭파' }; if (!level.interactables.some(x => x.id === 'detonate')) level.interactables.push(deto);
  def.onRestart = (i) => { const [bx, bz] = FT.block; if (i > iBlow) level.story.blow(); else level.story.unblow(); def.live.battle.nav.forget(bx, bz, 10); for (const c of sc?.covers || []) c.visible = i > iBlow; def.bad = i > iAmb && i <= iLast; };
  def.squadAt = (s) => { const hy = s.battle.by('hayes'); if (hy) { hy.bad = false; hy.slow = 1; if (def.bad && !hy.gone) wounded(hy); } };
  // ───── 연출 ─────
  let sc = null; const st = () => def.live, B = () => st().battle;
  // 총에 맞아 쓰러짐(from: 총알이 날아온 쪽 [x, z] 방향) · 폭발에 날아감
  const fall = (id, dir, blast = null) => {
    const s = st(), b = B(), a = b.by(id); if (!a?.alive || a.gone) return false; if (blast) { b.kill(id, { blast, force: 5.5, quiet: true }); return true; }
    const c = a.chest(V()).add(V(0, 0.12, 0)), d = V(-dir[0], -0.12, -dir[1]).normalize(); s.o.audio.enemyShot?.(24 + Math.random() * 16, Math.random() * 0.8 - 0.4); s.o.effects.tracer(c.clone().addScaledVector(d, -26), c); b.bleed(a, c, d); s.o.voice?.(a, 'hurt'); b.kill(id, { shot: d, quiet: true }); return true;
  };
  // 쓰러진 사람 곁에 왔나 (몸 어디든 2.6m 안)
  const close = (a) => { const p = st().o.player.position(), h = a.b.Head.getWorldPosition(V()), r = a.root.position; return Math.min(Math.hypot(p.x - h.x, p.z - h.z), Math.hypot(p.x - r.x, p.z - r.z), Math.hypot(p.x - (h.x + r.x) / 2, p.z - (h.z + r.z) / 2)) < 2.6; };
  // 나머지는 둘레를 지킴 (장면을 가리지 않게)
  const guard = (ids) => { const s = st(), b = B(), p = s.o.player.position(); ids.forEach((id, i) => { const a = b.by(id); if (!a?.alive || a.gone || a.brain.downed) return; const an = Math.atan2(a.root.position.x - p.x, a.root.position.z - p.z) + (i - 1) * 0.35, q = [p.x + Math.sin(an) * 6.4, p.z + Math.cos(an) * 6.4], j = b.nav.near(q[0], q[1], 5); if (j >= 0) s.send(id, [b.nav.px(j), b.nav.pz(j)], { sp: 2.6, crouch: true, aim: 0.55, look: [p.x + Math.sin(an) * 40, p.z + Math.cos(an) * 40] }); }); };
  // 레이스 코앞이면 조금 떨어질 때까지 기다렸다가 쓰러짐 (화면을 가리지 않게)
  const fallOff = (id, dir, far = 3.6) => { const s = st(), a = B().by(id), T = (n) => { if (!a?.alive || a.gone) return; if (n > 0 && a.root.position.distanceTo(s.o.player.position()) < far) { s.seq([[0.25, () => T(n - 1)]]); return; } fall(id, dir); }; T(10); };
  // 헤이즈: 가슴에 총상. 왼손으로 상처를 누른 채 느리게 움직임 (다시 다치지 않고, 이야기에서만 쓰러짐)
  const wounded = (hy) => { hy.bad = true; hy.slow = 0.74; hy.plot = hy.safe = true; if (!hy.actor?.name) act(hy).to('hurt', { rifle: true }, 3); };
  def.fx = {
    // 들판: 적 박격포가 가까이 떨어짐 (다치지 않음)
    shells: (m) => { const s = st(), { player } = s.o; s.seq(Array.from({ length: 16 }, (_, i) => [3 + i * 3.6 + Math.random() * 2, () => { if (m.step !== def.steps[1]) return; const p = player.position(), a = Math.random() * 6.28, r = 15 + Math.random() * 20, x = p.x + Math.cos(a) * r, z = Math.max(56, p.z + Math.sin(a) * r); s.boom([x, y(x, z) + 0.1, z], 1.15); }]), 'shells'); },
    // 마을로: 파커 · 콜린스와 2분대 둘이 앞장섬
    march: () => {
      const s = st(), pk = B().by('parker'), cl = B().by('collins'), dy = B().by('doyle'), hp = B().by('harper'), pl = s.o.player; for (const a of [pk, cl, dy, hp]) if (a) a.plot = true; let t = 0, late = 0;
      // 레이스보다 몇 걸음 앞에서 걷고, 뒤처지면 뛰어서 앞지름
      const lead = (a, dz, end, off, sp) => { if (!a?.alive || a.gone || a.brain.downed) return; const z = Math.max(end, pl.position().z - dz), x = roadX(z) + off, q = a.root.position, d = q.z - z, S = a.brain.script ||= {}; S.p = [x, z]; S.run = d > 2.5; S.sp = d > 2.5 ? 5.4 : sp; S.aim = 0.45; S.look = [roadX(z - 20), z - 20]; if (Math.abs((a.lz ?? 99) - z) > 1.2) { a.lz = z; a.brain.pathT = 0; } };
      s.ticks = [(dt) => { t += dt; if (t < 1.2) return; lead(pk, 9, 1.5, 0.4, 1.9); lead(dy, 10.4, 0.2, -2.3, 1.9); lead(hp, 8.2, 2.6, 2.9, 1.9); lead(cl, 4.6, 6.4, 2.2, 1.8); const z = pl.position().z; if (z > 15.5) return; late += dt; if (z < 3 || late > 5 || !pk || pk.root.position.z < z - 5.5) s.flags.mine = true; }];
    },
    // 1차 매복: 폭발(파커와 앞장선 둘) → 양쪽 창문의 기관총에 소대 대부분이 쓰러짐 → 콜린스가 레이스를 깨우다 맞음 → 헤이즈가 끌어내다 가슴을 맞음
    ambush: () => {
      const s = st(), { player, camera, audio, effects, weapons } = s.o, b = B(), pk = b.by('parker'), cl = b.by('collins'), oz = b.by('ortiz'), hy = b.by('hayes'); s.quietDeath = true; b.hot = true; s.shield = 10.5;
      const pp = player.position(), at = pk?.alive ? pk.root.position.clone() : V(...P(roadX(0), 0)); at.x += 0.5; at.z -= 0.5; at.y = y(at.x, at.z);
      s.boom([at.x, at.y + 0.2, at.z], 1.35); for (const id of ['parker', 'doyle', 'harper']) { const a = b.by(id); if (a?.alive) fall(id, [0, -1], a.root.position.distanceTo(at) < 7.5 ? at.clone() : null); } s.stun(3.6, 1); weapons.cineDown = 1;
      if (!cl?.alive) return;
      cl.safe = true; if (oz) oz.safe = true; const yw = player.yaw, f = V(-Math.sin(yw), 0, -Math.cos(yw)), r = V(Math.cos(yw), 0, -Math.sin(yw)), near = (fw, sx, k = 0.6) => { const q = pp.clone().addScaledVector(f, fw).addScaledVector(r, sx), j = b.nav.near(q.x, q.z, 4); return j >= 0 ? [b.nav.px(j) * (1 - k) + q.x * k, b.nav.pz(j) * (1 - k) + q.z * k] : [q.x, q.z]; }, spot = near(2.5, 0.2);
      const side = yw + PI / 2; s.glance(() => cl.actor ? cl.b.Spine1.getWorldPosition(V()).setY(cl.root.position.y + 0.1) : cl.chest(V()), 5, 2.6);
      // 나머지는 길 양옆 엄폐물로 흩어짐 (쓰러진 콜린스 앞을 가리지 않게)
      const away = [['whitaker', -5.6, 2.6], ['rojas', 6, 2.6], ['grant', -6.4, -3.4], ['bennett', 6.2, 5.6], ['mckay', -3.6, 7.4], ['webb', 4.6, 8.4], ['reed', -5.4, 6.2]], keep = () => { for (const [id, sx, fw] of away) { const p = pp.clone().addScaledVector(r, sx).addScaledVector(f, fw), j = b.nav.near(p.x, p.z, 5); if (j >= 0) s.send(id, [b.nav.px(j), b.nav.pz(j)], { run: true, sp: 4.6, crouch: true, aim: 0.9, look: [pp.x + f.x * 30 + r.x * sx * 2, pp.z + f.z * 30 + r.z * sx * 2] }); } };
      // 안 보이는 쪽에서 곧 달려올 수 있게 당겨 놓음
      const pull = (a, to, side0) => { if (!a?.alive || Math.hypot(a.root.position.x - to[0], a.root.position.z - to[1]) <= 9) return; for (const d of [5, 7, 9]) { const p = pp.clone().addScaledVector(r, side0 * 4).addScaledVector(f, -d), j = b.nav.near(p.x, p.z, 4); if (j >= 0) { b.drop(a, V(b.nav.px(j), 0, b.nav.pz(j))); return; } } };
      pull(cl, spot, 1);
      // 헤이즈가 달려와 앉을 자리: 레이스에게서 가로막힌 것 없이 보이는 곳 (부서진 차 뒤 등은 뺌), 달려올 길도 트인 쪽
      const phys = s.o.physics, seen = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0) || 1, d = { x: (x1 - x0) / L, y: 0, z: (z1 - z0) / L }; return [0.45, 1].every(u => !phys.ray({ x: x0, y: y(x0, z0) + u, z: z0 }, d, L, player.collider, PLAYER_QUERY)); };
      const hs = [[1.35, -0.75], [1.5, 0.1], [1.35, 0.85], [1.9, -0.4], [2.1, 0.6], [0.3, -1.5], [0.3, 1.5]].map(([fw, sx]) => { const q = pp.clone().addScaledVector(f, fw).addScaledVector(r, sx), j = b.nav.near(q.x, q.z, 2); if (j < 0) return [99, [q.x, q.z]]; const x = b.nav.px(j), z = b.nav.pz(j); return [Math.hypot(x - q.x, z - q.z) * 2 + Math.abs(fw - 1.35) + (Math.hypot(x - spot[0], z - spot[1]) < 1.1 ? 3 : 0) + (Math.hypot(x - pp.x, z - pp.z) < 1 ? 2 : 0) + (seen(pp.x, pp.z, x, z) ? 0 : 6), [x, z]]; }).sort((a, c) => a[0] - c[0])[0][1];
      if (hy?.alive && !seen(hy.root.position.x, hy.root.position.z, hs[0], hs[1])) for (const [d, sx] of [[4.5, -1.5], [4.5, 1.5], [3.5, 0], [6, -2.5], [6, 2.5], [3, -2]]) { const p = pp.clone().addScaledVector(r, sx).addScaledVector(f, -d), j = b.nav.near(p.x, p.z, 1.5); if (j >= 0 && seen(b.nav.px(j), b.nav.pz(j), hs[0], hs[1])) { b.drop(hy, V(b.nav.px(j), 0, b.nav.pz(j))); break; } }
      pull(hy, hs, -1); if (hy) { hy.plot = hy.safe = true; }
      const E = [r.x, r.z], WW = [-r.x, -r.z];   // 오른쪽 · 왼쪽 건물에서 날아오는 총알
      s.seq([
        [0.5, keep], [11, () => s.free(...away.map(a => a[0]))],
        [0.7, () => s.send('collins', spot, { run: true, sp: 4.8, look: [pp.x, pp.z] })],
        [1.4, () => s.say(CO, '소위님! 소위님, 일어나세요! 여기 있으면…')],
        [1.5, () => fallOff('webb', E)], [2.6, () => fallOff('mckay', WW)],
        [3.4, () => { cl.brain.script = { p: spot, stop: 1.2, face: side, aim: 0.6 }; }],
        [3.6, () => hy?.alive && s.send('hayes', hs, { run: true, sp: 5.4, look: [pp.x, pp.z], stop: 0.3 })],
        [3.9, () => {   // 콜린스: 가슴 위쪽을 맞음
          const c = cl.b.Neck.getWorldPosition(V()).add(V(0, -0.1, 0)), d = V(-Math.sin(side), 0, -Math.cos(side)).multiplyScalar(-1).addScaledVector(r, 0.25).normalize(); audio.enemyShot?.(18, 0.3); effects.tracer(c.clone().addScaledVector(d, -24).add(V(0, 1.5, 0)), c); b.bleed(cl, c, d); s.o.voice?.(cl, 'hurt');
          cl.flinchT = 0; cl.flinchK = 1.5; cl.flinchF = -1; cl.stun = 0.3; cl.disarm(d); cl.brain.script = {}; cl.brain.downed = true; act(cl).to('lie', { wound: [0.05, 1.33, -0.16], ground: y, knee: 'Right', turn: 0.5, left: null }, 2.7); effects.blood(c, d, c.clone().addScaledVector(d, 0.15)); }],
        [4.3, () => { player.stanceQueued = 1; player.locked = Math.max(player.locked, 5.4); }],
        [4.6, () => s.say(W, '매복이다! 양쪽 건물! 엄폐해! 엄폐!')],
        [5.0, () => { if (!hy?.alive) return; s.glance(() => hy.b.Head.getWorldPosition(V()), 4.8, 4); hy.brain.script = { face: Math.atan2(-(pp.x - hy.root.position.x), -(pp.z - hy.root.position.z)), crouch: true, aim: 0 }; s.line(H, '레이스! …레이스, 나 봐! 정신 차려!', 2.2); }],
        [5.4, () => effects.bloodPool(cl.b.Spine2.getWorldPosition(V()))], [5.8, () => fallOff('bennett', E)],
        [6.9, () => {   // 헤이즈: 레이스를 붙잡아 일으키다 가슴을 맞음
          if (!hy?.alive) return; const c = hy.b.Spine2.getWorldPosition(V()).add(V(0, 0.02, 0)), d = V(-r.x, -0.1, -r.z).addScaledVector(f, -0.5).normalize(); audio.enemyShot?.(20, 0.4); effects.tracer(c.clone().addScaledVector(d, -24).add(V(0, 1.2, 0)), c); b.bleed(hy, c, d); effects.blood(c, d, c.clone().addScaledVector(d, 0.18)); s.o.voice?.(hy, 'hurt'); hy.flinchT = 0; hy.flinchK = 1.5; hy.flinchF = -1; effects.shake = Math.max(effects.shake, 0.8); wounded(hy); }],
        [7.5, () => s.line(ME, '헤이즈! 맞았어?', 1.6)], [7.6, () => fallOff('reed', WW)],
        [9.2, () => { s.line(H, '…스친 겁니다. 움직이십시오, 소위님. 어서!', 2.6); }],
        [9.8, () => { player.locked = 0; weapons.cineDown = 0; if (!hy?.alive) return; const p = near(-0.6, -4.4, 0.5); s.send('hayes', p, { sp: 2.6, crouch: true, aim: 0.5, look: [pp.x + f.x * 30, pp.z + f.z * 30] }); }],
        [8.0, () => { const h = cl.b.Spine2.getWorldPosition(V()); oz && s.send('ortiz', [h.x + f.x * 0.75, h.z + f.z * 0.75], { run: true, sp: 5, look: [h.x, h.z], stop: 0.3 }); }],
        [11.4, () => { if (!oz) return; oz.brain.script = {}; act(oz).to('treat', { at: cl.b.Spine2.getWorldPosition(V()).add(V(0, 0.12, 0)) }, 3.4); s.lay(oz); s.hug = { m: oz, p: () => cl.b.Spine2.getWorldPosition(V()).add(V(0, 0.12, 0)), d: 0.52 }; s.say(OZ, '콜린스! 나 봐, 눈 감지 마! 지혈하고 있어, 괜찮아!'); }],
        [13.5, () => effects.bloodPool(cl.b.Hips.getWorldPosition(V()))],
        [16, () => s.say(GR, '맥케이! 베넷! …대답이 없습니다! 2분대도 안 보입니다!')],
        [22, () => s.say(CO, '숨이… 숨이 안 쉬어져요…')],
      ], 'amb');
      let bl = 0; s.ticks = [(dt) => { if (cl.gone || !cl.actor) return; bl += dt; if (bl > 0.95) { bl = 0; if (cl.root.position.distanceTo(camera.position) < 25) b.ooze(cl.b.Spine2.getWorldPosition(V()).add(V(0, 0.13, 0)), 0.8); } }];
    },
    // 콜린스의 마지막 (레이스가 곁에 오면) → 오티즈가 헤이즈의 상처를 봄
    calm: () => {
      const s = st(), { player, camera, effects } = s.o, b = B(), cl = b.by('collins'), oz = b.by('ortiz'), hy = b.by('hayes'); b.contact = 0; if (!cl || cl.gone) { s.flags.collins = true; return; } let on = false; const old = s.ticks || [];
      s.say(OZ, '소위님! 여기로 와 주십시오! 콜린스가…');
      const face = () => cl.b.Head.getWorldPosition(V()), hf = () => hy.b.Head.getWorldPosition(V()), hand = V();
      s.ticks = [...old, () => {
        hand.copy(camera.position).lerp(face(), 0.42).y -= 0.18; if (on || !close(cl)) return; on = true; b.noTags = true; s.shield = 45; player.locked = 15.5; s.o.weapons.cineDown = 1; s.glance(face, 15.4, 3); s.beside(cl, { lie: true, medic: oz }); cl.actor.o.eye = camera.position; guard(['whitaker', 'rojas', 'grant']); const c = face(); hy?.alive && s.send('hayes', [c.x + 1.9, c.z + 1.5], { sp: 2.2, look: [c.x, c.z] });
        s.seq([
          [0.6, () => s.line(CO, '소위님… 다들… 괜찮습니까?', 3)],
          [3.8, () => s.line(ME, '다 괜찮아. 말하지 마, 콜린스. 후송차가 오고 있다.', 3.2)],
          [7.0, () => { cl.actor.o.reach = hand; cl.actor.cough = 0.3; s.line(CO, '동생한테… 졸업식… 못 가서 미안하다고…', 3.6); }],
          [10.4, () => { cl.actor.to('lie', { ...cl.actor.o, limp: true, reach: null }, 2); effects.bloodPool(cl.b.Spine2.getWorldPosition(V())); }],
          [11.8, () => { s.hug = null; oz?.actor?.to(null, {}, 2.4); if (oz) oz.brain.script = { crouch: true, aim: 0, look: [face().x, face().z] }; s.line(OZ, '…맥이 없습니다. 전사했습니다.', 2.8); }],
          [14.8, () => { b.kill('collins', { quiet: true }); const L = b.allies.filter(a => b.lost.includes(a.def.id)), n = L.filter(a => a.def.role === '2분대').length; s.o.hud.toast('전사 · ' + L.filter(a => a.def.role !== '2분대').map(a => a.def.name).join(' · ') + (n ? ` 외 2분대 ${n}명` : ''), 6); }],
          [15.6, () => { if (!hy?.alive || !oz) return; s.glance(hf, 15, 2.4); player.locked = 15; player.stanceQueued = 0; const h = hy.root.position, o = oz.root.position, d = V(o.x - h.x, 0, o.z - h.z).normalize(); void d; hy.brain.script = { aim: 0, look: [player.position().x, player.position().z] }; act(hy).to('sit', { chest: true, look: camera.position }, 2.2); hy.rifle.visible = false; s.beside(hy, { d: 1.05, sec: 1.8 }); player.stanceQueued = 1; { const v = V(player.position().x - h.x, 0, player.position().z - h.z).normalize(), sd = Math.sign(v.z * (o.x - h.x) - v.x * (o.z - h.z)) || 1; oz.at = V(v.z * sd, 0, -v.x * sd).addScaledVector(v, -0.42).normalize(); const q = [h.x + oz.at.x * 0.8, h.z + oz.at.z * 0.8]; s.send('ortiz', q, { sp: 2.4, look: [h.x, h.z], stop: 0.3 }); } s.line(OZ, '중사님… 가슴이 피투성이입니다. 보여 주십시오.', 2.8); }],
          [17.6, () => { if (!hy?.alive || !oz) return; oz.brain.script = { look: [hy.root.position.x, hy.root.position.z], aim: 0 }; act(oz).to('treat', { at: hy.b.Spine2.getWorldPosition(V()) }, 3); s.lay(oz); s.hug = { m: oz, p: () => hy.b.Spine2.getWorldPosition(V()).add(V(-Math.sin(hy.root.rotation.y), 0, -Math.cos(hy.root.rotation.y)).multiplyScalar(0.15)), d: 0.56, side: () => oz.at }; }],
          [18.8, () => { if (hy?.actor) hy.actor.cough = 0.1; s.line(H, '스친 거라니까. 콜린스나 덮어 줘, 오티즈.', 2.8); }],
          [22, () => s.line(OZ, '소위님… 폐를 뚫었습니다. 지금 후송하지 못하면… 한 시간도 어렵습니다.', 4)],
          [26.4, () => { if (hy?.actor) hy.actor.cough = 0.2; s.line(H, '다 들립니다. …걸을 수 있습니다. 사십 분 뒤면 본대가 이 길로 들어옵니다.', 4); }],
          [29.2, () => { s.hug = null; oz?.actor?.to(null, {}, 3); if (oz) oz.brain.script = { aim: 0 }; if (hy?.alive) { hy.rifle.visible = true; act(hy).to('hurt', { rifle: true }, 2); player.stanceQueued = 0; } }],
          [30.6, () => { player.locked = 0; s.o.weapons.cineDown = 0; b.noTags = false; s.line(ME, '…내 옆에서 떨어지지 마.', 2.4); }],
          [33.2, () => s.line(H, '그거, 제가 하려던 말입니다.', 2.4)],
          [35, () => { s.ticks = []; if (oz) oz.safe = false; s.free('ortiz', 'hayes', 'whitaker', 'rojas', 'grant'); s.quietDeath = false; s.flags.collins = true; }],
        ], 'last');
      }];
    },
    // 다리로 가는 길: 아까 부른 이름
    name: () => { const s = st(), hy = B().by('hayes'); if (!hy?.alive) return; s.seq([[0.5, () => s.line(H, '아까… 이름으로 부른 건 잊어 주십시오.', 2.8)], [3.8, () => s.line(ME, '싫은데.', 1.6)], [6, () => { if (hy.actor) hy.actor.cough = 0.15; s.line(H, '…명령 불복종으로 적어 두겠습니다.', 2.8); }]], 'talk'); },
    // 장벽 앞에 무릎 꿇고 폭약을 연결하는 헤이즈
    wire: () => {
      const s = st(), hy = B().by('hayes'); if (!hy?.alive || hy.gone) return; hy.safe = true; const at = [bx + 1.5, bz + 1.35], h = V(bx + 1.5, y(bx + 1.5, bz) + 0.62, bz + 0.72); s.send('hayes', at, { run: true, sp: 4.6, look: [h.x, h.z], stop: 0.3 }); let on = false;
      s.ticks = [() => { if (on) return; const q = hy.root.position; if (Math.hypot(q.x - at[0], q.z - at[1]) > 0.5) return; on = true; hy.brain.script = { look: [h.x, h.z], aim: 0 }; act(hy).to('treat', { at: h }, 3); s.lay(hy); }];
    },
    // 물러나기: 로하스가 앞장서고 그랜트가 옆에서, 헤이즈는 맨 뒤에서 따라옴
    back: () => {
      const s = st(), b = B(), hy = b.by('hayes'), rj = b.by('rojas'), gr = b.by('grant'), pl = s.o.player; for (const a of [rj, gr]) if (a) a.plot = true; let go = false; const X = (z) => (z > -76 && z < -48 ? FT.bridge.x : roadX(z)), lead = (a, z, off) => { if (a?.alive && !a.gone && !a.brain.downed) a.brain.script = { p: [X(z) + off, z], run: true, sp: 4.8, aim: 0.2, look: [X(z + 12), z + 12] }; };
      s.ticks = [() => { const z = pl.position().z; lead(rj, Math.min(-51, z + 9), 0.8); lead(gr, Math.min(-54, z + 5.4), -1.7); if (!hy?.alive || hy.gone || !go && z < bz + 8.5) return; if (!go) { go = true; hy.actor?.to('hurt', { rifle: true }, 4); } const hz = Math.max(bz + 1, z - 6.5); hy.brain.script = { p: [X(hz), hz], run: true, sp: 4.6 }; }];
    },
    // 2차 매복 (다리 위): 로켓에 로하스, 기관총에 그랜트, 그리고 헤이즈
    ambush2: (m) => {
      { const L = m.groups.get('ambush2') || [], b = B(), pp = st().o.player.position(), rest = b.foes.list.filter(d => d.alive && d.root.visible && !L.includes(d)).sort((a, c) => a.root.position.distanceToSquared(pp) - c.root.position.distanceToSquared(pp));   // 장벽을 지킬 때 남은 적: 두 명만 함께 싸우고 나머지는 물러남
        rest.forEach((d, i) => { if (i > 1 && !b.inView(d.root.position)) b.foes.hide(d); else { d.brain.hunt = true; L.push(d); } }); }
      const s = st(), { player, camera, audio, effects, weapons } = s.o, b = B(), hy = b.by('hayes'), oz = b.by('ortiz'), rj = b.by('rojas'); s.ticks = []; s.quietDeath = true; b.hot = true; s.shield = 9; const pp = player.position().clone(), N = V(0, 0, -1), G0 = level.story.floorAt || G;
      const at = rj?.alive && rj.root.position.distanceTo(pp) < 16 && rj.root.position.distanceTo(pp) > 4 ? rj.root.position.clone() : V(FT.bridge.x + 1, 0, pp.z + 8); at.y = G0(at.x, at.z) + 0.1; at.x += 0.6; at.z += 0.5;
      s.boom([at.x, at.y + 0.2, at.z], 1.3); fall('rojas', [0, 1], at.clone()); s.stun(2.4, 0.9); weapons.cineDown = 1; player.locked = 6;
      const near = (dx, dz) => { const j = b.nav.near(pp.x + dx, pp.z + dz, 3); return j >= 0 ? [b.nav.px(j), b.nav.pz(j)] : [pp.x + dx, pp.z + dz]; }, spot = near(0.3, -2.9), belly = () => hy.b.Spine1.getWorldPosition(V());
      if (hy?.alive) { hy.actor?.clear(); act(hy).to('hurt', { rifle: true }, 6); if (Math.hypot(hy.root.position.x - pp.x, hy.root.position.z - pp.z) > 12) { const p = near(0, -9); b.drop(hy, V(p[0], 0, p[1]), PI); } hy.brain.script = null; }
      const E = [1, 0.3], WW = [-1, 0.2];
      s.seq([
        [0.9, () => s.say(GR, '본부! 본부! 2차 매복이다! 지원을…', 2)], [2.5, () => fallOff('grant', WW, 2.6)],
        [1.6, () => { if (!hy?.alive) return; s.glance(() => hy.brain.downed ? belly().setY(hy.root.position.y + 0.3) : hy.chest(V()), 5, 3.6); s.send('hayes', spot, { run: true, sp: 5, stop: 0.35 }); s.line(H, '레이스!', 1.4); }],
        [3.5, () => {   // 헤이즈: 레이스에게 달려오다 배를 맞음
          if (!hy?.alive) return; const c = belly(), d = V(1, -0.05, 0.35).normalize(); for (let i = 0; i < 3; i++) setTimeout(() => audio.enemyShot?.(26, -0.4 + i * 0.1), i * 90); effects.tracer(c.clone().addScaledVector(d, -30).add(V(0, 1.4, 0)), c); effects.tracer(c.clone().addScaledVector(d, -30).add(V(0.6, 1.8, 0.8)), c.clone().add(V(0.5, 0.5, 0.6))); b.bleed(hy, c, d); effects.blood(c, d, c.clone().addScaledVector(d, 0.2)); s.o.voice?.(hy, 'hurt');
          hy.flinchT = 0; hy.flinchK = 1.5; hy.flinchF = 1; hy.disarm(d); hy.brain.script = {}; hy.brain.downed = true; act(hy).to('lie', { wound: [0.05, 1.12, -0.17], ground: (x, z) => G0(x, z), knee: 'Left', turn: 0.35, left: null }, 2.3); }],
        [4.4, () => { s.line(ME, '헤이즈!!', 1.6); player.stanceQueued = 1; }],
        [5.2, () => { const h = belly(); oz && s.send('ortiz', [h.x + 0.85, h.z], { run: true, sp: 5.2, look: [h.x, h.z], stop: 0.3 }); if (oz) oz.safe = true; effects.bloodPool(h); }],
        [5.9, () => { player.locked = 0; weapons.cineDown = 0; s.say(W, '양쪽 둑이다! 개울 밑에서 올라온다! 소위님, 응사하십시오!'); }],
        [8.4, () => { if (!oz || !hy?.alive) return; oz.brain.script = {}; act(oz).to('treat', { at: belly().add(V(0, 0.12, 0)) }, 3.4); s.lay(oz); s.hug = { m: oz, p: () => belly().add(V(0, 0.12, 0)), d: 0.52 }; s.say(OZ, '중사님! 제가 누르고 있습니다! 소위님, 놈들을 막아 주십시오!'); }],
        [12, () => hy?.alive && effects.bloodPool(hy.b.Hips.getWorldPosition(V()))],
      ], 'amb2');
      let drip = 0; s.ticks = [(dt) => { if (!hy?.actor || hy.gone || !hy.brain.downed) return; drip += dt; if (drip > 0.9) { drip = 0; if (hy.root.position.distanceTo(camera.position) < 25) b.ooze(belly().add(V(0, 0.13, 0)), 0.8); } }];
    },
    // 헤이즈의 마지막: 격발기를 넘겨줌
    last: () => {
      const s = st(), { player, camera, audio, effects, weapons } = s.o, b = B(), hy = b.by('hayes'), oz = b.by('ortiz'); b.contact = 0; if (!hy?.alive || hy.gone) { s.flags.hayes = true; return; } let on = false; const old = s.ticks || [], face = () => hy.b.Head.getWorldPosition(V()), belly = () => hy.b.Spine1.getWorldPosition(V()), hand = V();
      if (hy.actor?.name !== 'lie') { hy.disarm(V(0, 0, 1)); hy.brain.script = {}; hy.brain.downed = true; act(hy).to('lie', { wound: [0.05, 1.12, -0.17], knee: 'Left', turn: 0.35 }, 9); }
      s.say(OZ, '소위님… 중사님이 찾으십니다.');
      s.ticks = [...old, () => {
        hand.copy(camera.position).lerp(face(), 0.42).y -= 0.18; if (on || !close(hy)) return; on = true; b.noTags = true; s.shield = 50; player.locked = 34; weapons.cineDown = 1; s.glance(face, 32.5, 3); s.beside(hy, { lie: true, medic: oz }); hy.actor.o.eye = camera.position; const c = face(); s.send('whitaker', [c.x - 1.6, c.z + 2.4], { look: [c.x, c.z], sp: 2 });
        s.seq([
          [0.8, () => s.line(H, '오티즈… 됐어. 그만해.', 2.4)],
          [3.6, () => { hy.actor.o.reach = hand; sc?.clacker?.(hy); hy.actor.cough = 0.3; s.line(H, '격발기… 여기요. 직접 누르셔야 합니다.', 3.2); }],
          [6.2, () => { sc?.clacker?.(null); audio.pickup?.(); hy.actor.o.reach = null; }],
          [7.2, () => s.line(ME, '받았어. 이제 버텨, 헤이즈. 명령이야.', 2.8)],
          [10.6, () => { hy.actor.cough = 0.2; s.line(H, '…그 명령은 못 지키겠습니다.', 2.8); }],
          [14.0, () => s.line(H, '커피… 두 잔 산다고 하셨는데.', 2.8)],
          [17.2, () => { hy.actor.o.reach = hand; s.line(ME, '살게. 몇 잔이든 살 테니까… 눈 감지 마.', 3); }],
          [21.0, () => { hy.actor.cough = 0.4; s.line(H, '…살아서 가요, 레이스.', 3); }],
          [24.4, () => { hy.actor.to('lie', { ...hy.actor.o, limp: true, reach: null }, 1.7); effects.bloodPool(belly()); }],
          [27.0, () => { s.hug = null; oz?.actor?.to(null, {}, 2.2); if (oz) oz.brain.script = { crouch: true, aim: 0, look: [face().x, face().z] }; s.line(OZ, '…중사님. 중사님!', 2.2); }],
          [30.2, () => { b.kill('hayes', { quiet: true }); s.o.hud.toast('전사 · 로하스 · 그랜트 · 헤이즈 중사 — 남은 사람 셋', 6); s.say(W, '소위님… 본대가 다리 앞까지 왔습니다.'); }],
          [33, () => { player.locked = 0; weapons.cineDown = 0; b.noTags = false; if (oz) oz.safe = false; s.free('ortiz', 'whitaker'); s.quietDeath = false; s.ticks = []; s.flags.hayes = true; }],
        ], 'last');
      }];
    },
    trigger: () => { const s = st(), pl = s.o.player, c = s.o.camera; s.say(ME, '…모두 엎드려.'); s.glance(V(bx, y(bx, bz) + 1.6, bz), 2.6, 3); { const p = pl.position(); [['whitaker', -2.3, 3], ['ortiz', 2.3, 3.6]].forEach(([id, dx, dz]) => { const j = B().nav.near(p.x + dx, p.z + dz, 3); if (j >= 0) s.send(id, [B().nav.px(j), B().nav.pz(j)], { run: true, sp: 4, crouch: true, aim: 0.1, look: [bx, bz] }); }); } s.ticks = [() => { const p = pl.position(); deto.pos.set(p.x - Math.sin(pl.yaw) * 0.8, c.position.y - 0.35, p.z - Math.cos(pl.yaw) * 0.8); }]; },
    // 장벽 폭파 → 본대 통과 컷신
    blow: () => {
      const s = st(), { effects } = s.o; s.ticks = []; s.glance(V(bx, y(bx, bz) + 1.8, bz), 3.6, 5);
      s.seq([[0.35, () => { for (const d of [-4.5, 0, 4.5]) s.boom([bx + d, y(bx, bz) + 0.9, bz], 1.4); level.story.blow(); B().nav.forget(bx, bz, 10); effects.shake = 2.2; s.o.audio.muffle?.(1.6, 0.12); for (let i = 0; i < 26; i++) effects.emit(V(bx + (Math.random() - 0.5) * 12, y(bx, bz) + 1, bz), { vel: [(Math.random() - 0.5) * 9, 4 + Math.random() * 7, (Math.random() - 0.3) * 10], life: 1.6 + Math.random(), size: [0.12, 0.09], color: 0x8a867c, opacity: 1, gravity: 9.8, drag: 0.2 }); }],
        [4.4, () => s.free('whitaker', 'ortiz')], [4.4, () => s.o.playCine(def.cuts?.column?.(s), () => { s.flags.column = true; })]], 'blow');
    },
    opened: () => { level.story.blow(); B().nav.forget(bx, bz, 10); },
    quiet: () => { const s = st(); B().contact = 0; s.o.audio.siren?.(false); },
    env: () => {},
  };
  void mx;
  // 컷신: 수송차 안 → (게임) → 본대 통과 → (게임) → 훈장 수여
  def.load = async (s) => { sc = s.sc = await new Scenes1(s, def).load();
    // 다친 헤이즈: 다른 자세가 없으면 늘 상처를 누르고 있고, 가끔 피가 배어 나옴
    let q = 0; (s.always ||= []).push((dt) => { const hy = s.battle.by('hayes'); if (!hy?.bad || hy.gone || !hy.alive || !hy.root.visible) return; if (!hy.brain.downed && !hy.actor?.name) act(hy).to('hurt', { rifle: true }, 3); q += dt; if (q > 2.3) { q = 0; if (!hy.brain.downed && !s.cut.on && hy.root.position.distanceTo(s.o.camera.position) < 14) s.battle.ooze(hy.b.Spine2.getWorldPosition(V()).add(V(0, 0, 0)).addScaledVector(V(-Math.sin(hy.root.rotation.y), 0, -Math.cos(hy.root.rotation.y)), 0.15), 0.5); } }); };
  def.intro = () => sc?.truck(); def.cuts = { column: () => sc?.column() }; def.outro = () => sc?.medal();
  return def;
}

export const STORY = { p1: prologue1 };
