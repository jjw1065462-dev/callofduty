// 캠페인: OPERATION BLACK TIDE (포트 발틱 · 캠페인 맵 ?map=campaign)
//   주인공 WRAITH(TF09 단독 침투) · 무전 OVERLORD · 적 CHARON PMC (지하 미사일 사일로 가동)
//   3막: ① 침묵의 상륙(서쪽 외곽 부두 → 제1 관제탑 재밍 해제) ② 붉은 안개(중앙 야적장 경보 → 벙커 입구) ③ 파도 위의 심판(지하 사일로 발사 저지 → 고속 침투정 탈출)
// 좌표: x 동쪽, z 북쪽, 안벽 z = -36. 지하 단지 바닥 y = UG. 아직 모델이 없는 곳은 blackTide.js 의 BT 상수와 아래 좌표만 고치면 됨
// 병사 yaw: 0 = 남쪽을 봄, π = 북쪽, π/2 = 서쪽, -π/2 = 동쪽
import { BT } from '../world/blackTide.js';
const N = Math.PI, W = Math.PI / 2, E = -Math.PI / 2, F = 0.12;   // F: 관제동(사무소) 바닥 높이
const UG = BT.UG, OV = 'OVERLORD', WR = 'WRAITH', CH = 'CHARON ACTUAL';

export const MISSIONS = [
  {
    id: 'bt', no: 1, map: 'campaign', title: '블랙 타이드 작전', en: 'OPERATION BLACK TIDE', sub: '포트 발틱 단독 침투 · 재밍 해제 · 미사일 발사 저지',
    place: '포트 발틱 · 북해', time: '02:40 작전 개시', weather: '비 · 짙은 해무',
    force: '카론 PMC 무장 용병 약 40명 (증원 포함)', loadout: '소음기 돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1',
    brief: '무장 용병 조직 카론 PMC가 북해 외곽의 산업 항구 포트 발틱을 점거했다. 놈들의 재밍 장치 때문에 위성 시야가 막혀 있다. 태스크포스 09의 WRAITH는 고무보트로 서쪽 외곽 부두에 상륙해 제1 관제탑의 재밍을 끄고, 중앙 야적장을 지나 지하 벙커로 들어가 미사일 발사를 막은 뒤 동쪽 부두의 고속 침투정으로 빠져나온다.',
    start: [BT.cover.x, 0, BT.cover.z, BT.cover.yaw],
    // 막: [번호, 제목, 영문, 시작 단계] — 로비의 막 선택 · 막 제목 카드
    acts: [[1, '침묵의 상륙', 'SILENT LANDFALL', 0], [2, '붉은 안개', 'RED FOG', 3], [3, '파도 위의 심판', 'FINAL TIDE', 7]],
    groups: {
      // ── 제1막: 서쪽 외곽 부두 ──
      sentries: [   // 인트로에서 보이는 정면 보초 2명 (서로 마주 보고 잡담)
        { p: [-114.5, 0, -22.6], yaw: E + 0.3 },
        { p: [-111.6, 0, -21.4], yaw: W + 0.3 },
      ],
      quayW: [{ p: [-104, 0, -31], patrol: [1, 0, 6] }],
      mazeW: [
        { p: [-125, 0, -11.3], yaw: 0 },
        { p: [-96.5, 0, -2], patrol: [0, 1, 4] },
        { p: [-88, 0, -21.5], yaw: N },
      ],
      towerOut: [
        { p: [-77.4, 0, 14.7], yaw: 0 },
        { p: [-85.4, 0, 15.3], yaw: 0.2 },
        { p: [-58.5, 0, 29.5], yaw: 0.4 },
      ],
      // 관제동 안 (로비 데스크 뒤, 복도, 남서 사무실, 장비실, 개방형 사무실)
      towerIn: [
        { p: [-81, F, 21.3], yaw: 0 },
        { p: [-89, F, 26], patrol: [1, 0, 4] },
        { p: [-90.5, F, 20.2], yaw: E },
        { p: [-89.6, F, 32.2], yaw: 0 },
        { p: [-78, F, 31.6], yaw: 0 },
        { p: [-74, F, 34.4], yaw: W },
      ],
      // 재밍 해제 뒤: 관제탑 확인하러 오는 수색조
      search: [
        { p: [-60, 0, 8], hunt: true },
        { p: [-70, 0, -4], hunt: true },
      ],
      // ── 제2막: 중앙 야적장 · 동쪽 벙커 ──
      yard: [
        { p: [-30, 0, 2], patrol: [1, 0, 6] },
        { p: [-5, 0, 19.5], yaw: 0 },
        { p: [5, 0, -15], yaw: W },
        { p: [22, 0, 1.5], yaw: W + 0.4 },
        { p: [38, 0, 18], patrol: [0, 1, 5] },
        { p: [0, 0, -27], patrol: [1, 0, 8] },
      ],
      east: [
        { p: [55, 0, 2.5], yaw: W },
        { p: [68, 0, -1], patrol: [1, 0, 5] },
        { p: [78.6, 0, 2.2], yaw: 0.3 },
        { p: [85.6, 0, 2.0], yaw: -0.3 },
      ],
      yardHunt: [
        { p: [10, 0, 40], hunt: true },
        { p: [-25, 0, 38], hunt: true },
        { p: [45, 0, -28], hunt: true },
        { p: [62, 0, 15], hunt: true },
      ],
      // ── 제3막: 지하 사일로 단지 ──
      ugCorr: [{ p: [82, UG, -3], patrol: [0, 1, 4] }],
      ugHub: [
        { p: [78.5, UG, -14.6], yaw: N },
        { p: [87.6, UG, -16], yaw: W },
        { p: [84, UG, -23.2], yaw: N },
      ],
      ugSilo: [
        { p: [66, UG, -10.8], yaw: 0 },
        { p: [59.2, UG, -18], yaw: E },
      ],
      ugCtrl: [
        { p: [94, UG, -19.2], yaw: W },
        { p: [99, UG, -22.8], yaw: N },
        { p: [97.5, UG, -13.4], yaw: 0 },
      ],
      // ── 탈출: 폭격 속 동쪽 부두 ──
      exfil: [
        { p: [100, 0, -15], hunt: true },
        { p: [120, 0, -24], hunt: true },
        { p: [110, 0, 14], hunt: true },
        { p: [92, 0, -22], hunt: true },
      ],
    },
    steps: [
      // ═════ 제1막: 침묵의 상륙 ═════ (인트로 무전 00:12 · 00:27 은 컷신에서)
      {
        act: [1, '침묵의 상륙', 'SILENT LANDFALL'], env: { alarm: false, under: false },
        spawn: ['sentries', 'quayW', 'mazeW', 'towerOut'],
        obj: '제1 관제탑 침투', marker: [BT.tower.x, BT.tower.H + 4, BT.tower.z],
        until: { reach: [-81, 12.5, 6] },
        triggers: [
          { after: 9, radio: [[OV, '보초 둘이 정면에 붙어 있다. 소음기를 써. 시체는 컨테이너 그늘에 남겨.']] },
          { reach: [-100, -12, 14], radio: [[CH, '서쪽 구역 이상 없음. 다음 교대는 0300.']] },
        ],
      },
      {
        cp: [-81, 0, 9, N],
        radio: [[OV, '관제동 1층이다. 재밍 콘솔은 북서쪽 장비실에 있다.']],
        spawn: ['towerIn'], enable: ['server'],
        obj: '관제 콘솔에서 재밍 장치 해제', marker: [-89, 1.4, 34.9],
        until: { interact: 'server' },
        done: [[WR, '재밍 해제. 위성 연결 확인 바란다.']],
      },
      {
        obj: '재밍 해제 확인 중', until: { delay: 4.5 },
        radio: [[OV, '위성 연결됐다… 잠깐. 열화상에 인질이 안 보인다.'], [OV, '젠장, 인질들은 이미 당했어. 적의 진짜 목적은 지하 미사일 사일로다!']],
      },
      // ═════ 제2막: 붉은 안개 ═════
      {
        cp: [-81, F, 22.5, 0],
        radio: [[CH, '관제탑 응답 없다. 수색조, 관제동 확인해.'], [OV, '레이스, 중앙 야적장을 지나 동쪽 벙커로 가라. 놈들이 깨어났다.']],
        spawn: ['search', 'yard'],
        obj: '중앙 야적장 돌파 · 지하 벙커 진입', marker: [82, 1.6, 4],
        until: { reach: [-30, 4, 16] },
      },
      {
        act: [2, '붉은 안개', 'RED FOG'], env: { alarm: true },
        fx: ['alarmOn'],
        radio: [[CH, '침입자다! 전 구역 경보! 야적장을 봉쇄해!'], [OV, '들켰다. 서치라이트를 피해 컨테이너 사이로 움직여.']],
        spawn: ['yard', 'east'],
        obj: '중앙 야적장 돌파 · 지하 벙커 진입', marker: [82, 1.6, 4],
        until: { reach: [82, 2.2, 3.4] },
        triggers: [
          { after: 2, spawn: ['yardHunt'] },
          { reach: [40, 0, 30], radio: [[OV, '벙커 출입 건물은 창고 앞 콘크리트 블록이다. 방폭문이 열려 있다.']] },
        ],
      },
      {
        cp: [82, 0, -1.2, N], env: { alarm: true },
        radio: [[OV, '레이스, 상층부 명령이다. 코드를 회수하고 벙커를 폭파해.'], [WR, '…인질 확인은요?'], [OV, '이미 늦었다. 명령대로 해. 승강기로 최하층까지 내려가.']],
        enable: ['liftDown'],
        obj: '지하 사일로 최하층 진입', marker: [BT.lift.x, 1.4, BT.lift.z],
        until: { interact: 'liftDown' },
      },
      { fx: ['liftDown'], obj: '지하 사일로 최하층 진입', until: { delay: 4.2 } },
      // ═════ 제3막: 파도 위의 심판 ═════
      {
        cp: [82, UG, 8.5, 0], env: { alarm: true, under: true },
        act: [3, '파도 위의 심판', 'FINAL TIDE'],
        spawn: ['ugCorr', 'ugHub', 'ugSilo', 'ugCtrl'],
        radio: [[OV, '최하층이다. 남쪽 복도 끝이 통제 구역, 발사 통제실은 그 동쪽이다.']],
        obj: '사일로 발사 통제실 확보', marker: [96, UG + 1.6, -18.5],
        until: { reach: [95, -18.5, 4.5, UG - 1, UG + 3] },
      },
      {
        radio: [[CH, '발사 절차 개시. 2분 뒤 발사한다. 통제실을 사수해!'], [OV, '발사 시퀀스가 시작됐다! 콘솔에 코드를 넣어 막아!']],
        fx: ['launchSeq'], enable: ['launchCon'],
        timer: { label: '미사일 발사까지', sec: 120, fail: '미사일이 발사됐습니다. 발사를 막지 못했습니다.' },
        obj: '발사 콘솔에서 미사일 발사 저지', marker: [99.4, UG + 1.4, -18.5],
        until: { interact: 'launchCon' },
      },
      {
        obj: '발사 코드 무력화 중 · 콘솔 사수',
        radio: [[OV, '코드 입력 중이다. 다 될 때까지 버텨!']],
        until: { hold: { time: 30, label: '코드 무력화', spawn: { from: [[82, UG, 2], [82, UG, -8], [78, UG, -20], [66, UG, -11], [60, UG, -20], [86, UG, -23]], minD: 6, total: 8, maxAlive: 4, gap: 3 } } },
        done: [[OV, '발사 중단 확인! 잘했다, 레이스.']],
      },
      {
        timerStop: true, fx: ['launchAbort'],
        radio: [[OV, '함대가 해상 폭격을 시작한다. 90초 안에 빠져나와. 동쪽 부두에 고속 침투정이 대기 중이다.']],
        enable: ['liftUp'],
        timer: { label: '해상 폭격까지', sec: 90, fail: '해상 폭격에 휘말렸습니다.' },
        obj: '승강기로 지상 복귀', marker: [BT.lift.x, UG + 1.4, BT.lift.z],
        until: { interact: 'liftUp' },
      },
      { fx: ['liftUp'], obj: '승강기로 지상 복귀', until: { delay: 4.2 } },
      {
        cp: [82, 0, 1.6, 0], env: { alarm: true, under: false },
        timer: { label: '해상 폭격까지', sec: 70, fail: '해상 폭격에 휘말렸습니다.' },
        fx: ['bombard', 'exfilGlow'], spawn: ['exfil'],
        radio: [[OV, '폭격이 시작됐다! 부두 끝까지 달려!']],
        obj: '탈출 · 고속 침투정 탑승', marker: [BT.boat.x, 1.4, -35.4],
        until: { reach: [BT.boat.x, -35.2, 3.2, -1, 3] },
        triggers: [{ reach: [118, -20, 14], radio: [[CH, '놈이 부두로 간다! 막아!']] }],
        done: [[OV, '탑승 확인. 레이스… 수고했다.']],
      },
    ],
  },
];
