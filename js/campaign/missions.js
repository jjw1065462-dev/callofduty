// 캠페인 임무 정의 (좌표는 캠페인 맵 기준: x 동쪽, z 북쪽, 남쪽 끝이 안벽)
// 병사 yaw: 0 = 남쪽을 봄, π = 북쪽, π/2 = 서쪽, -π/2 = 동쪽
const N = Math.PI, W = Math.PI / 2, E = -Math.PI / 2, F = 0.12;   // F: 사무소 바닥 높이

export const MISSIONS = [
  {
    id: 'm1', no: 1, title: '검은 밀물', sub: '항만운영사무소 서버의 화물 기록 확보',
    place: '제3부두 · 항만운영사무소', time: '02:40 작전 개시', weather: '비 · 짙은 안개',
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
        until: { hold: { time: 55, label: '다운로드', spawn: { from: [[-110, 2], [-108, 18], [-60, 2], [-96.2, -3], [-61, 36], [-104, 35], [-81, 2]], total: 8, maxAlive: 4, gap: 3.5 } } },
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
];
