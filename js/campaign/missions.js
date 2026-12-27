// 캠페인 임무 정의 (좌표는 캠페인 맵 기준: x 동쪽, z 북쪽, 남쪽 끝이 안벽)
// 병사 yaw: 0 = 남쪽을 봄, π = 북쪽, π/2 = 서쪽, -π/2 = 동쪽
const N = Math.PI, W = Math.PI / 2, E = -Math.PI / 2, F = 0.12;   // F: 사무소 바닥 높이
import { BT } from '../world/blackTide.js';
const D = 5.4, B = D + 5.6, H = -0.6;   // 임무 2 화물선: 갑판 · 선교 · 2번 화물칸 바닥 높이 (ship.js 의 SHIP 과 같음)

export const MISSIONS = [
  // ── 본편 1 '항만 잠입': 블랙 타이드 인트로(35초 컷신, intro.js) → 엄폐물 옆에서 조작 시작 → 제1 관제탑 앞까지 ──
  //   캠페인 본편(3막)은 아직 시나리오 구상 단계 — 보관 브랜치 wip/black-tide-campaign 에 초안
  {
    id: 'bt', no: 0, map: 'campaign', chapter: '본편 1', title: '항만 잠입', en: 'OPERATION BLACK TIDE', sub: '포트 그레이헤이븐 상륙 · 제1 관제탑 접근',
    place: '포트 그레이헤이븐 · 메릴랜드주', time: '02:40 상륙', weather: '비 · 짙은 해무',
    force: '카론 PMC 경계병 약 10명', loadout: '소음기 돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1',
    brief: '무장 용병 조직 카론 PMC가 미국 메릴랜드주의 산업 항구 포트 그레이헤이븐을 점거했다. 놈들의 재밍 때문에 위성 시야가 막혀 있다. 태스크포스 09의 레이스 대위는 고무보트로 서쪽 외곽 부두에 상륙해, 보초를 피해 컨테이너 사이로 제1 관제탑까지 접근한다. (작전 시작 시 35초 인트로 — Space / Esc 길게 눌러 건너뛰기)',
    start: [BT.cover.x, 0, BT.cover.z, BT.cover.yaw],
    groups: {
      sentries: [   // 인트로에서 보이는 정면 보초 2명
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
    },
    steps: [
      {
        spawn: ['sentries', 'quayW', 'mazeW', 'towerOut'],
        obj: '제1 관제탑 침투', marker: [BT.tower.x, BT.tower.H + 4, BT.tower.z],
        until: { reach: [-75, 10, 8] },
        triggers: [
          { after: 9, radio: [['OVERLORD', '보초 둘이 정면에 붙어 있다. 소음기를 써. 시체는 컨테이너 그늘에 남겨.']] },
          { reach: [-100, -12, 14], radio: [['CHARON ACTUAL', '서쪽 구역 이상 없음. 다음 교대는 0300.']] },
        ],
        done: [['OVERLORD', '관제탑 도착 확인. 다음 지시를 기다려라, 레이스.']],
      },
    ],
  },
  {
    id: 'm1', no: 1, map: 'campaign', title: '검은 밀물', sub: '항만운영사무소 서버의 화물 기록 확보',
    place: '포트 그레이헤이븐 · 제3부두', time: '02:40 작전 개시', weather: '비 · 짙은 안개',
    force: 'BLACK TIDE 무장대원 약 30명 (증원 포함)', loadout: '돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1',
    brief: '불법 무장조직 BLACK TIDE가 밤사이 제3부두를 장악하고 밀수 화물을 빼돌리고 있다. 시가지의 검문소와 항만 정문을 지나 서쪽 끝 항만운영사무소 서버에서 화물 기록을 확보한 뒤, 서쪽 안벽의 보트로 빠져나온다. 들키지 않고 다가가면 훨씬 수월하다.',
    start: [0, 0, 121, 0],
    groups: {
      // 교차로 검문소: 컨테이너·방벽 뒤, 대부분 딴 데를 보고 있음
      checkpoint: [
        { p: [-3.6, 0, 89.3], yaw: N },
        { p: [3.6, 0, 87.4], yaw: E },
        { p: [-4.6, 0, 82.6], yaw: 0 },
        { p: [-10.2, 0.15, 77.6], yaw: -Math.PI / 4 },
        { p: [-18, 0, 85.5], patrol: [1, 0, 5] },
      ],
      // 정문: 초소 옆, 방벽 뒤, 물 방벽 뒤, 차 옆, 울타리 안쪽 순찰
      gate: [
        { p: [6.4, 0, 40.6], yaw: N },
        { p: [-2.4, 0, 21.0], yaw: N },
        { p: [3.4, 0, 29.4], yaw: N },
        { p: [-17.6, 0, 33.4], yaw: N + 0.4 },
        { p: [12, 0, 44.6], patrol: [1, 0, 4] },
      ],
      // 야적장 순찰조 (정문 ~ 사무소 사이)
      yard: [
        { p: [-22, 0, 4], patrol: [1, 0, 6] },
        { p: [-42, 0, 14], yaw: W },
        { p: [-58, 0, 22], patrol: [0, 1, 5] },
      ],
      // 사무소 앞 모래주머니
      officeOut: [
        { p: [-77.4, 0, 14.7], yaw: 0 },
        { p: [-85.4, 0, 15.3], yaw: 0.2 },
      ],
      // 사무소 안 (로비 데스크 뒤, 복도, 남서 사무실, 서버실, 개방형 사무실)
      office: [
        { p: [-81, F, 21.3], yaw: 0 },
        { p: [-89, F, 26], patrol: [1, 0, 4] },
        { p: [-90.5, F, 20.2], yaw: E },
        { p: [-89.6, F, 32.2], yaw: 0 },
        { p: [-78, F, 31.6], yaw: 0 },
        { p: [-74, F, 34.4], yaw: W },
      ],
      // 탈출로 매복 (컨테이너 미로)
      ambush: [
        { p: [-128, 0, -24], hunt: true },
        { p: [-140, 0, -11], hunt: true },
        { p: [-90, 0, -28], hunt: true },
        { p: [-121.8, 0, 6], hunt: true },
      ],
    },
    steps: [
      {
        radio: [
          ['LIGHTHOUSE', 'RED HAWK, 여기는 LIGHTHOUSE. BLACK TIDE가 제3부두를 통째로 장악했다.'],
          ['LIGHTHOUSE', '정규군이 아니다. 밀수와 무기 거래로 먹고사는 불법 무장조직이다.'],
          ['LIGHTHOUSE', '항만운영사무소 서버에 놈들 화물 기록이 있다. 그걸 가져와야 한다.'],
          ['LIGHTHOUSE', '대로를 따라 남쪽으로. 교차로에 검문소가 있다. 소음 권총과 대거로 조용히 처리해도 된다.'],
        ],
        spawn: ['checkpoint'],
        obj: '교차로 검문소 제압', marker: [0, 1.6, 86],
        until: { kill: ['checkpoint'] },
        done: [['LIGHTHOUSE', '검문소 정리 확인. 정문은 대로 끝이다. 초소에 경비가 붙어 있다.']],
      },
      {
        cp: [0, 0, 93, 0],
        spawn: ['gate'],
        obj: '정문 경비 제거', marker: [0, 1.6, 44],
        until: { kill: ['gate'] },
      },
      {
        cp: [0, 0, 40, W],
        radio: [
          ['LIGHTHOUSE', '정문 확보. 사무소는 서쪽 끝, 주차장 뒤 건물이다.'],
          ['LIGHTHOUSE', '야적장에 순찰조가 돈다. 조용히 지나가든 정리하든 네 판단이다.'],
        ],
        spawn: ['yard', 'officeOut'],
        obj: '항만운영사무소로 이동',
        until: { reach: [-81, 12, 6] },
      },
      {
        radio: [['LIGHTHOUSE', '건물 안에 놈들이 있다. 방 하나씩 확실히 정리해.']],
        spawn: ['office'],
        obj: '사무소 제압', marker: [-81, 1.6, 26],
        until: { kill: ['office', 'officeOut'] },
      },
      {
        cp: [-81, F, 22.5, N],
        radio: [['LIGHTHOUSE', '서버실은 북서쪽 구석이다. 단말에 연결해.']],
        enable: ['server'],
        obj: '서버실 단말에서 자료 내려받기', marker: [-89, 1.4, 34.9],
        until: { interact: 'server' },
      },
      {
        radio: [
          ['LIGHTHOUSE', '연결됐다. 다 받으려면 1분쯤 걸린다.'],
          ['LIGHTHOUSE', 'BLACK TIDE 증원이 몰려온다. 버텨, RED HAWK!'],
        ],
        obj: '자료를 받는 동안 사무소 사수',
        until: { hold: { time: 55, label: '다운로드', spawn: { from: [[-110, 2], [-108, 18], [-60, 2], [-96.2, -3], [-61, 36], [-104, 35], [-81, 2]], total: 13, maxAlive: 6, gap: 3 } } },
        done: [['LIGHTHOUSE', '자료 확보 확인. 잘했다.']],
      },
      {
        cp: [-84, F, 26, W],
        radio: [['LIGHTHOUSE', '서쪽 안벽 끝에 보트가 기다린다. 컨테이너 사이로 빠져나가.']],
        obj: '탈출 지점으로 이동 (서쪽 안벽 보트)',
        until: { reach: [-137, -33, 4.5] },
        triggers: [{ reach: [-100, -8, 16], spawn: ['ambush'], radio: [['LIGHTHOUSE', '매복이다! 컨테이너 사이를 조심해.']] }],
        done: [['LIGHTHOUSE', '탑승 확인. 수고했다, RED HAWK.']],
      },
    ],
  },
  // ───── 임무 2: 화물선 급습 (화물선 맵, ?map=ship) ─────
  //   층: 부두 y 0 · 갑판 D · 거주구 바깥 계단 층참 D+2.8 · 선교 B · 2번 화물칸 H
  {
    id: 'm2', no: 2, map: 'ship', title: '유령 화물선', sub: '밀수선 SEA WRAITH 장악 · 무기 화물 확인',
    place: '포트 그레이헤이븐 · 화물선 SEA WRAITH', time: '04:10 작전 개시', weather: '비 · 바다 안개',
    force: 'BLACK TIDE 무장대원 약 25명 (증원 포함)', loadout: '돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1',
    brief: '사무소에서 빼낸 화물 기록이 한 척의 배를 가리킨다. 안벽에 붙은 화물선 SEA WRAITH가 오늘 새벽 무기를 싣고 출항한다. 부두 경비를 지우고 현문 계단으로 올라가 갑판을 제압한 뒤, 선교에서 항해 기록을 받고 2번 화물칸의 화물을 확인해 폭약을 설치한다. 폭약이 자리 잡을 때까지 화물칸을 지키고 배에서 내려 부두 동쪽 차량으로 빠져나온다.',
    start: [40, 0, -30, W],
    groups: {
      // 부두: 현문 계단 아래 · 안벽 순찰 · 모래주머니 옆 · 불탄 차 옆
      quay: [
        { p: [-12.4, 0, -33.6], yaw: E },
        { p: [-6, 0, -29.5], patrol: [1, 0, 7] },
        { p: [6.8, 0, -32.6], yaw: E },
        { p: [-27, 0, -24.5], yaw: E + 0.4 },
        { p: [18, 0, -31.5], patrol: [0, 1, 4] },
      ],
      // 갑판: 현문 위 · 북쪽 통로 순찰 · 남쪽 통로 · 해치 사이 · 뱃머리 · 선미 쪽 남쪽 통로
      deck: [
        { p: [-20.5, D, -41.2], yaw: N },
        { p: [-6, D, -41.1], patrol: [1, 0, 7] },
        { p: [12, D, -56], yaw: E },
        { p: [21, D, -48.5], yaw: N },
        { p: [34.5, D, -48.5], yaw: W },
        { p: [-26, D, -55.6], patrol: [1, 0, 4] },
      ],
      stairGuard: [{ p: [-31.9, D + 2.8, -48.1], yaw: E }],
      // 선교 안 두 명 + 남쪽 날개
      bridge: [
        { p: [-35.2, B, -48], yaw: E },
        { p: [-40.2, B, -51], yaw: N },
        { p: [-36, B, -56.2], yaw: E },
      ],
      // 2번 화물칸
      hold: [
        { p: [-8.2, H, -48.6], yaw: E },
        { p: [3.1, H, -43.6], yaw: W },
        { p: [-0.8, H, -50], yaw: N },
        { p: [-8, H, -51.4], yaw: N + 0.5 },
        { p: [-4.4, H, -45], yaw: 0 },
      ],
      // 화물칸에서 올라오면: 갑판 사냥조
      exitDeck: [
        { p: [35, D, -48.5], hunt: true },
        { p: [30, D, -56], hunt: true },
        { p: [-28, D, -55.8], hunt: true },
        { p: [22, D, -41.2], hunt: true },
      ],
      // 부두로 내려오면: 차량 쪽에서 몰려옴
      quay2: [
        { p: [30, 0, -20], hunt: true },
        { p: [-35, 0, -18], hunt: true },
        { p: [10, 0, -19], hunt: true },
      ],
    },
    steps: [
      {
        radio: [
          ['LIGHTHOUSE', 'RED HAWK, 사무소 자료가 맞았다. 무기는 안벽의 화물선 SEA WRAITH에 실렸다.'],
          ['LIGHTHOUSE', '날이 밝기 전에 출항한다. 그 전에 배를 잡아야 한다.'],
          ['LIGHTHOUSE', '현문 계단은 안벽 서쪽이다. 계단 아래와 부두에 경비가 있다.'],
        ],
        spawn: ['quay'],
        obj: '부두 경비 제거', marker: [-12.4, 1.6, -33.6],
        until: { kill: ['quay'] },
        done: [['LIGHTHOUSE', '부두 정리 확인. 계단으로 올라가.']],
      },
      {
        cp: [-4, 0, -30, W],
        spawn: ['deck', 'stairGuard'],
        obj: '현문 계단으로 승선', marker: [-23.6, D + 1.4, -38.6],
        until: { reach: [-23.6, -39.2, 2.2, 4.4] },
      },
      {
        cp: [-23.6, D, -40.6, 0],
        radio: [['LIGHTHOUSE', '갑판에 올랐다. 컨테이너와 해치 턱을 엄폐물로 써. 선교에서 내려다보고 있을 수 있다.']],
        obj: '갑판 제압',
        until: { kill: ['deck', 'stairGuard'] },
      },
      {
        cp: [-28.5, D, -41.2, W],
        radio: [['LIGHTHOUSE', '선교는 선미 거주구 꼭대기다. 바깥 계단으로 올라가 항해 기록을 받아.']],
        spawn: ['bridge'], enable: ['shiplog'],
        obj: '선교에서 항해 기록 내려받기', marker: [-39.2, B + 1.2, -45.9],
        until: { interact: 'shiplog' },
        done: [['LIGHTHOUSE', '기록 수신. 목적지가 찍혀 있다… 좋아.']],
      },
      {
        cp: [-36.5, B, -44.5, 0],
        radio: [['LIGHTHOUSE', '화물은 2번 화물칸. 열린 해치의 북쪽 끝에 내려가는 계단이 있다.']],
        spawn: ['hold'],
        obj: '2번 화물칸으로 내려가기', marker: [-10.3, D + 1.2, -42.3],
        until: { reach: [-4, -48.5, 8, -9, 2.5] },
      },
      {
        obj: '화물칸 제압', marker: [-4, H + 1.4, -49],
        until: { kill: ['hold'] },
      },
      {
        cp: [-1.4, H, -44.6, 0],
        enable: ['cargo'],
        obj: '밀수 화물 확인', marker: [-2.3, H + 1.0, -53.4],
        until: { interact: 'cargo' },
        done: [['RED HAWK', '군용 소총이다. 상자 수백 개.'], ['LIGHTHOUSE', '확인했다. 폭약을 설치해. 놈들이 수밀문으로 몰려온다!']],
      },
      {
        obj: '폭약이 자리 잡을 때까지 화물칸 사수',
        until: { hold: { time: 40, label: '폭약 설치', spawn: { from: [[-11.3, H, -49.4], [3.4, H, -49.5], [-11.3, H, -47.6], [3.4, H, -44.4]], minD: 4, total: 11, maxAlive: 5, gap: 3.2 } } },
        done: [['LIGHTHOUSE', '폭약 준비 완료. 배에서 내려, 지금!']],
      },
      {
        cp: [-2.3, H, -52.3, N],
        obj: '하선 후 부두 동쪽 차량으로 탈출', marker: [27, 1.4, -27.5],
        until: { reach: [27, -27.5, 3.6, -1, 3] },
        triggers: [
          { reach: [-10.3, -42, 3.5, 4.4], spawn: ['exitDeck'], radio: [['LIGHTHOUSE', '갑판에 증원! 현문 계단까지 뚫고 나가!']] },
          { reach: [-14.6, -34, 5, -1, 3], spawn: ['quay2'], radio: [['LIGHTHOUSE', '부두에도 놈들이다. 차까지 달려!']] },
        ],
        done: [['LIGHTHOUSE', '탑승 확인. 3, 2, 1…'], ['LIGHTHOUSE', 'SEA WRAITH는 오늘 아무 데도 못 간다. 수고했다, RED HAWK.']],
      },
    ],
  },
];
