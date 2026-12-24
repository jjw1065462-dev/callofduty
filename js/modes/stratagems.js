// 스트라타젬 (강습 작전 지원 요청): 방향 코드(↑↓←→)를 입력한 뒤 사격(K)으로 조준한 곳에 호출
//   한 판에 4개를 '출격 준비' 화면에서 고름 + 보급 투하는 항상 있음. 호출하면 재사용 대기(쿨타임)
//   코드 규칙: 지원 무기는 ← 로, 공중 지원은 ↑ 로, 포탑은 → 로, 보급 · 차량은 ↓ 로 시작
export const STRATAGEMS = {
  // ─ 지원 무기: 포드로 떨어지고(부른 뒤 7초: dropPod.js POD_DELAY), 가서 E 로 꺼내기 (지원 무기 칸은 하나) ─
  sniper:   { name: '저격소총', cat: 'weapon', code: 'LDUDR', cd: 150, color: 0x47a8ff, weapon: 'sniper' },
  launcher: { name: '유탄발사기', cat: 'weapon', code: 'LDRUU', cd: 150, color: 0x47a8ff, weapon: 'launcher' },
  flamer:   { name: '화염방사기', cat: 'weapon', code: 'LUUDL', cd: 150, color: 0x47a8ff, weapon: 'flamer' },
  mg:       { name: '기관총', cat: 'weapon', code: 'LDDRU', cd: 150, color: 0x47a8ff, weapon: 'mg' },
  lmg:      { name: '경기관총', cat: 'weapon', code: 'LDUUR', cd: 120, color: 0x47a8ff, weapon: 'lmg' },
  minigun:  { name: '미니건', cat: 'weapon', code: 'LDLUR', cd: 180, color: 0x47a8ff, weapon: 'minigun' },
  rocket:   { name: '로켓발사기', cat: 'weapon', code: 'LRDLU', cd: 180, color: 0x47a8ff, weapon: 'rocket' },
  dhe:      { name: '일회용 고폭탄 발사기', cat: 'weapon', code: 'LRDRU', cd: 170, color: 0x47a8ff, weapon: 'dhe' },   // 두 개가 한 번에 · 한 발씩 쏘고 버림
  // Volume 1: 전장의 화신
  crocket:  { name: '집속탄 로켓 발사기', cat: 'weapon', code: 'LRLUD', cd: 180, color: 0x47a8ff, weapon: 'crocket' },
  stickygl: { name: '점착 유탄 발사기', cat: 'weapon', code: 'LDRDL', cd: 150, color: 0x47a8ff, weapon: 'stickygl' },
  athe:     { name: '대전차 고폭탄 발사기', cat: 'weapon', code: 'LURRD', cd: 70, color: 0x47a8ff, weapon: 'athe' },   // 한 발짜리 두 발 · 쿨타임 짧음
  // ─ 공중 지원: 전투기가 조준점 위를 쓸고 지나가며 폭탄을 줄지어 떨굼 (플레이어 쪽 → 조준 방향으로 날아옴). 위험 반경 안이면 나도 다침 ─
  //   bombs: 폭탄 수, gap: 폭탄 간격(m), jets: 전투기 수(옆으로 나란히), blast: 폭발 종류 (strike.js BLAST)
  strike:   { pen: 3, name: '공중 정밀 타격', cat: 'air', code: 'ULDU', cd: 75, delay: 3.5, color: 0xff4630, bombs: 3, gap: 7, jets: 1, blast: 'airbomb', danger: 16 },
  gunrun:   { pen: 3, name: '공중 기총 소사', cat: 'air', code: 'URUL', cd: 45, delay: 2.8, color: 0xff4630, bombs: 20, gap: 2.3, strafe: true, blast: 'gunrun', danger: 24 },
  cluster:  { pen: 1, name: '공중 집속탄 폭격', cat: 'air', code: 'UDLLR', cd: 110, delay: 4, color: 0xff4630, bombs: 3, gap: 14, per: 10, spread: 12, cluster: true, blast: 'clusterb', danger: 30 },
  barrage:  { pen: 3, name: '공중 융단 폭격', cat: 'air', code: 'UULDRD', cd: 170, delay: 4.5, color: 0xff4630, bombs: 8, gap: 8, jets: 2, blast: 'carpet', danger: 40 },
  napalm:   { pen: 2, name: '공중 네이팜 폭격', cat: 'air', code: 'ULLDU', cd: 130, delay: 4, color: 0xff7a20, bombs: 6, gap: 6.5, jets: 1, blast: 'napalm', napalm: true, danger: 22 },
  // 공중 전술핵: 아주 넓은 범위 · 가운데는 기가 워커도 빈사 · 쿨타임 15분 (한 판에 사실상 한 번)
  nuke:     { pen: 3, name: '공중 전술핵', cat: 'air', code: 'UDUDLRU', cd: 900, delay: 6, color: 0xffe040, bombs: 1, gap: 1, jets: 1, blast: 'nuke', nuke: true, danger: 46 },
  // 공중 대인 지뢰 투하: 전투기가 지나가며 지뢰를 넓게 뿌림 · 밟으면 넓고 강하게 터짐 (중장갑엔 거의 안 들어감) · 나도 밟으면 터짐
  apmines:  { pen: 1, name: '공중 대인 지뢰 투하', cat: 'air', code: 'URDLD', cd: 150, delay: 3.5, color: 0xffb020, bombs: 16, gap: 2.6, jets: 2, mines: true, danger: 0 },
  // ─ 차량 (Volume 2: 산업혁명): 수송기가 낙하산으로 떨어뜨림 → E 로 타기 ─
  bike:     { name: '경량 오토바이', cat: 'vehicle', code: 'DLLUR', cd: 150, delay: 3, color: 0xffc040, veh: 'bike' },
  lav:      { name: '경량 공수 차량', cat: 'vehicle', code: 'DLDRU', cd: 300, delay: 3.5, color: 0xffc040, veh: 'lav' },
  tav:      { name: '전술 공수 차량', cat: 'vehicle', code: 'DLDRL', cd: 360, delay: 3.5, color: 0xffc040, veh: 'tav' },
  ltank:    { pen: 3, name: '경량 공수 전차', cat: 'vehicle', code: 'DLURDD', cd: 540, delay: 3.5, color: 0xffc040, veh: 'ltank' },
  // ─ 포탑 ─
  sentry:   { pen: 1, name: '기관총 포탑', cat: 'sentry', code: 'RDLU', cd: 140, color: 0x5dff8a },
  gsentry:  { pen: 1, name: '개틀링 센트리', cat: 'sentry', code: 'RDLRD', cd: 170, color: 0x5dff8a },
  rsentry:  { pen: 3, name: '로켓 포탑', cat: 'sentry', code: 'RDUUL', cd: 180, color: 0x5dff8a },
  // ─ 보급 (항상 있음, 4칸에 안 들어감) ─
  supply:   { name: '보급 투하', cat: 'supply', code: 'DRUD', cd: 100, color: 0x47a8ff, fixed: true },
};
// 해금 규칙 (docs/progression-plan.md): 처음엔 기관총·공중 정밀 타격만, 나머지는 재화로 하나씩.
//   테스트 버전이라 지금은 꺼 둠 (enabled: false → 전부 열림)
export const UNLOCK = {
  enabled: true,   // v0.17: 실제 잠금 (js/meta/economy.js). 설정 '테스트: 전부 해제'로 풀 수 있음
  start: { stratagems: ['mg', 'strike'], primaries: ['rifle'] },
  cost: { shotgun: 400, dmr: 600, napalm: 500, sentry: 500, launcher: 600, flamer: 700, sniper: 700, minigun: 900, barrage: 900, rocket: 1000, rsentry: 1100 },
};
export const PICKABLE = Object.keys(STRATAGEMS).filter(k => !STRATAGEMS[k].fixed);
export const CAT_NAME = { weapon: '지원 무기', air: '공중 지원', sentry: '포탑', supply: '보급', vehicle: '차량' };
export const ARROW = { U: '↑', D: '↓', L: '←', R: '→' };
export const arrows = (code) => [...code].map(c => ARROW[c]).join('');

// 아이콘: 같은 부류는 같은 색 테두리 + 같은 바탕 모양
//   공중 지원 = 전투기 + 아래에 떨구는 것(흰색)만 다름 · 차량 = 차체 · 포탑 = 삼각대
export const CAT_COLOR = { weapon: '#47a8ff', air: '#ff5a40', sentry: '#5dff8a', supply: '#dcc79c', vehicle: '#ffc040' };   // supply: 공통 지급(증원 · 보급) = 베이지
// 상점 · 패스 · 장비 카드에 모델 그림이 있는지 (공중 지원은 아이콘만)
export const hasModel = (id) => STRATAGEMS[id]?.cat !== 'air';
export const colorOf = (id) => id === 'reinf' ? CAT_COLOR.supply : CAT_COLOR[STRATAGEMS[id]?.cat] || CAT_COLOR.weapon;
// 지원 무기 = 무기 옆모습(무기마다 다름) + 아래에 쏘는 것(흰색)
const gun = (body, ammo) => `<svg viewBox="0 0 24 24">${body}<g fill="#fff">${ammo}</g></svg>`;
const air = (add) => `<svg viewBox="0 0 24 24"><path d="M12 .3l1.300 2.700.4 2.500 9 3.700v1.700l-8.700-.7-.3 1.100 2.500 1.400v1L12 13l-4.200.7v-1l2.500-1.400-.3-1.100-8.700.7V9.200l9-3.700.4-2.500z"/><g fill="#fff">${add}</g></svg>`;
export const SICON = {
  sniper: gun('<path d="M.5 5.300L6 4.600h8.500v1.200h9v1.500h-9v.9H10l-1 3.500H6.700l.6-3.300L.5 10zM7 1.200h7.500v2H7zM8.200 3.200h1.200v1.400H8.200zM12 3.200h1.200v1.400H12zM17 7.300h1.500l1.900 4.900h-1.500l-1.200-3-1.200 3H15z"/>', '<path transform="translate(2.8 15.6) scale(1.27)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/>'),
  launcher: gun('<path d="M.5 4.300h5.700v4.200H4L.5 9.800zM6.900 2.200h1.700v8.200H6.900zM9.300 1.600h1.700v9.400H9.300zM11.700 2.200h1.700v8.200h-1.700zM14.100 3.700h7.300v5h-7.300zM22 3h1.700v6.400H22zM3.600 9.200h2.600L5.600 13H3zM15.500 9.400H18l-.4 3.400h-2z"/>', '<path d="M8.500 23.500v-4.300h7v4.300zM8.500 18.400v-.9a3.500 3.500 0 0 1 7 0v.9z"/>'),
  flamer: gun('<path d="M.5 3.500c0-1 .7-1.500 1.500-1.500h6c.8 0 1.500.5 1.500 1.500V5h8v-.8h4.300V5h2v1.500h-2v.8h-4.300v-.5H14l-.8 2h-2.700L10 12.500H7.700l.4-3.500H2C1.200 9 .5 8.500.5 7.500zM16 8.500h5.500v1.500H16z"/>', '<g transform="translate(6.300 13.200) scale(.475)"><path fill-rule="evenodd" d="M12.600 1.500c.6 4 6.900 6.700 6.900 13a7.500 7.500 0 0 1-15 0c0-3.100 1.600-5.300 3.200-6.900.1 1.900.8 3.100 2 3.700C9.200 7.600 10.200 4 12.600 1.5zM12.300 12.500c-.6 2-2.900 2.900-2.900 5a2.700 2.700 0 0 0 5.400 0c0-2-1.900-2.900-2.500-5z"/></g>'),
  mg: gun('<path d="M.5 4.200h4.500V3h9.5v1.200H18v-.7h1.200v.7h4.300v1.700h-4.300v.8H14.500V8h-1v4.500H8.800V8H7.500l-.8 3.500H4.500L5 8H4L.5 9.300zM8 .8h5v1.200H8zM18.300 6.700h1.400l1.600 5h-1.400L19 8.900l-.9 2.800h-1.400z"/>', '<path transform="translate(1.4 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(5.9 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(10.4 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(14.9 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(19.4 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/>'),
  lmg: gun('<path d="M.5 3.900L5 3.300V2.600h9.800v1.100H19v-.9h1.100v.9h3.400v1.300h-3.400v.7h-5.300V7H12v4.600c0 .6-.4 1-1 1H7.600c-.6 0-1-.4-1-1V7H5.800L.5 9zM8.500.7h4v1h-4zM15.600 6.200h6.900v1h-6.900z"/>', '<path transform="translate(1.2 15.4) scale(.78)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(5.0 15.4) scale(.78)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(8.8 15.4) scale(.78)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(12.6 15.4) scale(.78)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(16.4 15.4) scale(.78)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(20.2 15.4) scale(.78)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/>'),
  dhe: gun('<path d="M.5 3.700h2.400v6H.5zM3.600 4.500h8.100v4.400H3.600zM12.400 4.900h8.200v3.600h-8.200zM21.300 3.700h2.200v6h-2.200zM5.300 1.200h1.300v2.600H5.300zM17.200 1.600h1.300v2.600h-1.300zM8.300 9.600h4.200v1.400H8.300z"/>', '<path fill="none" stroke="#fff" stroke-width="1.700" stroke-dasharray="2.600 1.500" d="M1.500 22.500C5 14.500 13 12.800 17.600 17.600"/><path d="M19 15.600l.8 2.300 2.700-.6-1.400 2.200 2 1.500-2.500.3.2 2.400-1.900-1.500-1.900 1.500.2-2.500-2.400-.3 2.100-1.400-1.300-2.100 2.500.5z"/>'),
  minigun: gun('<path d="M1 3.400h1.700V.6h6v2.800H10v7.400H5.200V13H2.700v-2.200H1zM4.200 2v1.400h3V2zM11 2.800h12.500v1.700H11zM11 5.900h12.500v1.700H11zM11 9h12.500v1.700H11zM13.500 2.200H15v9.100h-1.5zM19.5 2.200H21v9.100h-1.5z"/>', '<path transform="translate(0.8 15) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(8.6 15) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(16.4 15) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(0.8 18.3) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(8.6 18.3) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(16.4 18.3) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(0.8 21.6) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(8.6 21.6) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(16.4 21.6) scale(0.5)" d="M0 0h6.5v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/>'),
  rocket: gun('<path d="M.5 2.800l3 1.700h12.700v3.300H3.500l-3 1.700zM6 8.500h2l-.6 4H5.400zM11 8.500h2l-.6 3.500h-2zM8.500 2h3v1.700h-3zM17 4l2.500-1.300c1.700.5 3.200 2 4.200 3.450-1 1.450-2.500 2.950-4.200 3.450L17 8.300z"/>', '<path transform="translate(3.9 15.4) scale(1)" d="M0 0h2.200l1.600 1.500h7.200c2.300 0 4 .9 5.300 2-1.300 1.100-3 2-5.300 2H3.800L2.200 7H0l1-3.500z"/>'),
  crocket: gun('<path d="M.5 3.500h2v6.200h-2zM3.200 4.300h11v4.600h-11zM15 2h5.500l3 1.800v5.600l-3 1.800H15zM5.500 9.600h2.200l-.6 3.400H5zM5 1.800h4.500v1.800H5z"/>', '<path transform="translate(0.6 15.7) scale(0.78)" d="M0 0h2.200l1.600 1.500h7.200c2.300 0 4 .9 5.300 2-1.300 1.100-3 2-5.300 2H3.800L2.200 7H0l1-3.500z"/><circle cx="17" cy="16.3" r="1.700"/><circle cx="21.5" cy="15.9" r="1.700"/><circle cx="16.9" cy="21.7" r="1.700"/><circle cx="21.6" cy="21.5" r="1.700"/><circle cx="20" cy="18.8" r="1.700"/>'),
  stickygl: gun('<path d="M.5 3.500h4.700l1.300-.7H23.500v2.300H12v.7h11.500V8.100H12v1.700H8.700L7.800 13H5.500l.8-3.600H3.800L.5 10zM13 8.900h7v1.800h-7z"/>', '<path d="M4.200 15.600h4.200v7H4.200zM9.200 15.600h1.600a3.500 3.500 0 0 1 0 7H9.200zM18.300 14.200h2v9.600h-2zM17.500 14.200v9.600c-1.700 0-1.200-1.600-2.700-2.100 1-1.700 1-3.700 0-5.400 1.500-.5 1-2.100 2.700-2.100z"/>'),
  athe: gun('<path d="M.5 3.200h2.700v6.600H.5zM4 4.200h15.800v4.600H4zM20.600 3.200h2.900v6.600h-2.900zM11 .6h3.500v2.800H11zM7 9.600h2.200v3.200H7zM13 9.600h2.200v3.200H13z"/>', '<path d="M1.500 17.600h8.600l1.400-1.700v6.700l-1.400-1.700H1.5zM13.500 14.700H16v3.300h-2.500zM13.500 20.500H16v3.300h-2.500zM12.500 18.500h7l-1-1.900 4.500 2.650-4.500 2.650 1-1.900h-7z"/>'),
  strike: air('<path transform="translate(12 18.7) scale(0.8 -0.8)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/>'),
  barrage: air('<path transform="translate(3.4 17) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/><path transform="translate(7.7 19.7) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/><path transform="translate(12 17.6) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/><path transform="translate(16.3 19.7) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/><path transform="translate(20.6 17) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/>'),
  napalm: air('<g transform="translate(6.3 13.700) scale(.475)"><path fill-rule="evenodd" d="M12.600 1.500c.6 4 6.900 6.700 6.900 13a7.500 7.500 0 0 1-15 0c0-3.100 1.600-5.300 3.200-6.900.1 1.900.8 3.100 2 3.700C9.200 7.600 10.200 4 12.600 1.5zM12.300 12.500c-.6 2-2.900 2.900-2.900 5a2.700 2.700 0 0 0 5.400 0c0-2-1.900-2.900-2.500-5z"/></g><g transform="translate(1.3 16.400) scale(.34)"><path fill-rule="evenodd" d="M12.600 1.500c.6 4 6.900 6.700 6.900 13a7.500 7.500 0 0 1-15 0c0-3.100 1.600-5.300 3.200-6.900.1 1.900.8 3.100 2 3.700C9.200 7.600 10.200 4 12.600 1.5zM12.300 12.500c-.6 2-2.900 2.900-2.900 5a2.700 2.700 0 0 0 5.400 0c0-2-1.900-2.900-2.500-5z"/></g><g transform="translate(14.540 16.400) scale(.34)"><path fill-rule="evenodd" d="M12.600 1.500c.6 4 6.900 6.700 6.900 13a7.500 7.500 0 0 1-15 0c0-3.100 1.600-5.300 3.200-6.900.1 1.900.8 3.100 2 3.700C9.200 7.600 10.200 4 12.600 1.5zM12.300 12.500c-.6 2-2.900 2.900-2.900 5a2.700 2.700 0 0 0 5.400 0c0-2-1.900-2.900-2.500-5z"/></g>'),
  nuke: air('<g transform="translate(6.120 13) scale(.49)"><circle cx="12" cy="12" r="2.3"/><path d="M10.15 8.80L6.70 2.82A10.6 10.6 0 0 1 17.30 2.82L13.85 8.80A3.7 3.7 0 0 0 10.15 8.80zM15.70 12.00L22.60 12.00A10.6 10.6 0 0 1 17.30 21.18L13.85 15.20A3.7 3.7 0 0 0 15.70 12.00zM10.15 15.20L6.70 21.18A10.6 10.6 0 0 1 1.40 12.00L8.30 12.00A3.7 3.7 0 0 0 10.15 15.20z"/></g>'),
  apmines: air('<g transform="translate(4.560 10.400) scale(.62)"><path d="M11.200 6.5h1.600V10h-1.600zM7.400 7.600l1.400-.8 1.700 3-1.400.8zM16.600 7.600l-1.400-.8-1.700 3 1.400.8zM5.500 14.200C5.500 11.900 8.400 10.500 12 10.500s6.5 1.400 6.5 3.700v.6h-13zM2.500 16h19v3.200c0 .7-.6 1.300-1.300 1.300H3.800c-.7 0-1.300-.6-1.300-1.300z"/></g>'),
  gunrun: air('<path d="M8.4 14.2h1.5v3.6h-1.5z"/><path d="M14.1 14.2h1.5v3.6h-1.5z"/><path d="M8.4 18.4h1.5v2.6h-1.5z"/><path d="M14.1 18.4h1.5v2.6h-1.5z"/><path d="M5 23.600l1.700-2 1.500 1 .9-1.700.9 1.700 1.500-1 .5 1.100.5-1.100 1.500 1 .9-1.700.9 1.700 1.500-1 1.700 2z"/>'),
  cluster: air('<path d="M10.300 13.900h3.400l.9 3h-1.500l-.5-1.500h-1.200l-.5 1.500H9.400z"/><circle cx="12" cy="19.2" r="1.35"/><circle cx="8.4" cy="19.9" r="1.3"/><circle cx="15.6" cy="19.9" r="1.3"/><circle cx="4.9" cy="21.2" r="1.25"/><circle cx="19.1" cy="21.2" r="1.25"/><circle cx="10.2" cy="22.6" r="1.2"/><circle cx="13.8" cy="22.6" r="1.2"/>'),
  weapon: '<svg viewBox="0 0 24 24"><path d="M3 10h12l2-2h4v4h-4l-2 2h-3v5H9v-5H3z"/></svg>',
  sentry: '<svg viewBox="0 0 24 24"><path d="M3 5.500h10.500v1.200H22v2h-8.500V11H10.800v2.200h1.700l4.800 8.300h-2.600L11 15.300V21.500H8.800V15.300L5.100 21.500H2.500l4.800-8.300H9V11H3z"/><path d="M4.500 3h4.500v1.500H4.500z"/></svg>',
  gsentry: '<svg viewBox="0 0 24 24"><path d="M1.500 3.200h7.800v7.600H1.5zM10 2.800h1.700v8.400H10zM12.400 3.200h10.100v1.700H12.400zM12.400 6.150h10.100v1.700H12.400zM12.400 9.100h10.100v1.700H12.400zM18.300 2.500h1.500v9h-1.5zM8.800 12h2v1.400h1.700l4.800 8.100h-2.600L11 15.400v6.100H8.800v-6.100L5.100 21.500H2.500l4.800-8.100h1.5z"/></svg>',
  rsentry: '<svg viewBox="0 0 24 24"><path d="M2.500 2.500h11.500v3.600H2.500zM2.500 7.100h11.500v3.600H2.500zM15 2.900h3.200L21.500 4.300 18.200 5.700H15zM15 7.500h3.200l3.300 1.400-3.300 1.400H15zM8.800 11.700h2v1.700h1.700l4.800 8.100h-2.600L11 15.400v6.100H8.800v-6.100L5.100 21.500H2.500l4.800-8.100h1.5z"/></svg>',
  vehicle: '<svg viewBox="0 0 24 24"><path d="M3 13l2-5h9l3 4h4v4h-2a2.5 2.5 0 0 0-5 0H9a2.5 2.5 0 0 0-5 0H3z"/><circle cx="6.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M7 8l1-3h5l1 3" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>',
  bike: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M4.800 12.200a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zm0 2.300a2.400 2.400 0 1 0 0 4.800 2.400 2.400 0 0 0 0-4.800zM19.200 12.200a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zm0 2.300a2.400 2.400 0 1 0 0 4.800 2.400 2.400 0 0 0 0-4.800z"/><path d="M1.800 7.600h7.400l1.600 1.300 1.500-2.100h3.200l-.9-2.700h-2V2.500h3.200l.7 2.100 2.300-.5v2.700l-1.500.2 2.900 9.200-1.700.6-1.900-5.700-2.300 6.300H9.700l-2.300-4-2.300 3.900-1.500-.9 2.800-5.200L1.800 9.400z"/></svg>',
  tav: '<svg viewBox="0 0 24 24"><path d="M3 13l2-5h9l3 4h4v4h-2a2.5 2.5 0 0 0-5 0H9a2.5 2.5 0 0 0-5 0H3z"/><circle cx="6.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M5 7h3V3h1v4M9 4h8" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>',
  ltank: '<svg viewBox="0 0 24 24"><path d="M2 15h20l-2 4H4z"/><path d="M4 11h16v4H4zM8 7h7l1 4H7z"/><path d="M14 8.5h8v1.4h-8z"/></svg>',
  reinf: '<svg viewBox="0 0 24 24"><path d="M12 1.5a9.5 6.5 0 0 1 9.5 6.5H2.5A9.5 6.5 0 0 1 12 1.5z"/><path d="M4 9.5l6 5M20 9.5l-6 5M12 9.5v3" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="14.6" r="2.3"/><path d="M8.3 23v-2.6a3.7 3.7 0 0 1 7.4 0V23z"/></svg>',
  supply: '<svg viewBox="0 0 24 24"><path d="M3 8l9-5 9 5v9l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v9" stroke="#0008" stroke-width="1.4" fill="none"/></svg>',
};
// 설명 (상점 · 패스 · 장비 · 출격 준비): 무엇인지 → 좋은 점 · 아쉬운 점
const DESC = {
  sniper: '먼 거리에서 한 발로 적을 눕히는 볼트액션 소총입니다. 고배율 조준경 덕에 정밀하고 탄이 적을 뚫고 지나가지만, 한 발마다 노리쇠를 당겨야 해서 가까이 몰려드는 무리에는 약합니다.',
  launcher: '유탄 네 발을 넣고 쏘는 펌프식 발사기입니다. 무리 한가운데를 통째로 날리고 일반 장갑도 뚫지만, 유탄을 한 발씩 채워야 하고 발밑에서 터지면 자신도 다칩니다.',
  flamer: '가까운 거리를 불바다로 만드는 분사형 무기입니다. 여럿을 한꺼번에 태우고 불이 붙은 적은 계속 피해를 입지만, 사거리가 짧고 장갑에는 통하지 않습니다.',
  mg: '100발 드럼 탄창을 쓰는 묵직한 기본형 기관총입니다. 한 발 한 발이 강해 일반 장갑까지 뚫지만, 무겁고 반동이 있으며 재장전이 오래 걸립니다.',
  lmg: '일반적인 기관총보다 높은 연사율과 많은 탄창 수를 지닌 특화형 모델입니다. 가볍고 인체공학적인 설계 덕에 재장전이 빠르지만, 다소 약한 단발 화력을 지니고 있습니다.',
  minigun: '여러 총열이 돌며 분당 1,800발을 쏟아붓는 회전식 기관총입니다. 탄창 하나에 500발이 들어 화력이 끊기지 않지만, 쏘기 전에 예열이 필요하고 들고 있으면 걸음이 크게 느려집니다.',
  rocket: '중장갑까지 뚫는 로켓을 곧게 쏘아 보내는 발사기입니다. 차저 워커처럼 단단한 적을 상대하기 좋지만, 한 발마다 재장전해야 하고 탄이 모두 여섯 발뿐입니다.',
  dhe: '한 발 쏘고 버리는 일회용 발사기 두 개가 한 번에 떨어집니다. 포물선으로 빠르게 날아가 넓은 범위에 강한 피해를 입히고 일반 장갑도 뚫지만, 대기 시간이 조금 깁니다.',
  crocket: '맞은 자리에서 자탄을 옆으로 흩뿌리는 특화형 로켓 발사기입니다. 직격하면 중장갑까지 뚫고 주변 무리도 함께 쓸어 내지만, 재장전하는 동안 움직일 수 없습니다.',
  stickygl: '맞은 자리에 붙었다가 잠시 뒤 터지는 유탄을 쏘는 발사기입니다. 적의 몸이나 벽에 정확히 붙여 터뜨릴 수 있지만, 바로 터지지 않아 달려드는 적에게는 한 박자 늦습니다.',
  athe: '가장 단단한 적을 노리는 대전차 발사기입니다. 직격하면 엄청난 피해를 주고 대기 시간도 짧지만, 한 번에 두 발뿐이라 빗나가면 손해가 큽니다.',
  strike: '전투기 한 대가 조준한 곳에 폭탄 세 발을 떨어뜨립니다. 중장갑까지 뚫고 대기 시간도 짧아 어디에나 쓰기 좋지만, 떨어지기까지 시간이 걸려 달리는 무리는 놓치기 쉽습니다.',
  gunrun: '전투기가 기관포로 땅을 한 줄로 길게 훑고 지나갑니다. 중장갑도 뚫고 대기 시간이 아주 짧아 자주 부를 수 있지만, 폭이 좁고 한 발의 위력은 폭탄보다 약합니다.',
  cluster: '공중에서 열린 통이 작은 폭탄을 넓게 흩뿌립니다. 넓게 퍼진 무리를 한 번에 정리하기 좋지만, 경장갑까지만 뚫어 단단한 적에게는 통하지 않습니다.',
  barrage: '전투기 두 대가 나란히 날며 폭탄을 줄지어 떨어뜨립니다. 넓고 긴 구역을 중장갑째로 갈아엎지만, 위험 범위가 아주 넓어 충분히 물러나 있어야 합니다.',
  napalm: '떨어진 자리를 한동안 불바다로 만드는 소이 폭탄입니다. 길목을 막고 무리를 태우는 데 뛰어나지만, 불길은 아군을 가리지 않고 중장갑에는 통하지 않습니다.',
  nuke: '작전의 흐름을 한 번에 바꾸는 전술핵 한 발을 떨어뜨립니다. 아주 넓은 범위를 쓸어버리고 가운데에서는 기가 워커도 버티기 어렵지만, 대기 시간이 15분이라 사실상 한 판에 한 번입니다.',
  apmines: '전투기가 지나가며 대인 지뢰를 넓게 뿌립니다. 밟은 적을 큰 폭발로 날려 길목을 지키기 좋지만, 중장갑에는 거의 통하지 않고 대원이 밟아도 터집니다.',
  bike: '혼자 타는 가벼운 오토바이입니다. 어떤 차량보다 빠르고 대기 시간도 짧지만, 장갑이 없어 쉽게 부서지고 빠른 속도로 부딪히면 탑승자가 튕겨 나가 제법 다칩니다.',
  lav: '네 명이 타는 빠른 공수 차량입니다. 빠르게 달릴수록 세게 들이받아 하이 워커까지 치어 넘기지만, 지붕이 없고 달린 무기도 없습니다.',
  tav: '뒤에 중기관총을 단 전투용 공수 차량입니다. 달리면서 일반 장갑을 뚫는 사격을 퍼붓지만, 사수가 따로 있어야 하고 탄이 정해져 있습니다.',
  ltank: '주포와 기관총을 갖춘 2인용 궤도 전차입니다. 튼튼하고 주포가 중장갑까지 뚫으며 부딪혀도 탑승자가 다치지 않지만, 느리고 대기 시간이 깁니다.',
  sentry: '스스로 적을 찾아 쏘는 기본형 기관총 포탑입니다. 등 뒤나 길목을 맡기기 좋지만, 탄이 넉넉하지 않고 단단한 적에게는 힘이 부족합니다.',
  gsentry: '미니건을 얹은 포탑입니다. 700발을 엄청난 속도로 쏟아부어 몰려드는 무리를 막아 내지만, 한 발의 위력이 약하고 쏘기 전에 총열이 도는 시간이 필요합니다.',
  rsentry: '크고 단단한 적을 로켓으로 노리는 포탑입니다. 중장갑도 뚫고 사거리가 길지만, 로켓이 열두 발뿐이고 가까이 있는 아군도 폭발에 휘말립니다.',
  supply: '보급 상자 네 개를 실은 포드를 떨어뜨립니다. 상자 하나마다 탄약 절반, 수류탄과 주사기 두 개씩, 방탄판 일부를 채워 줍니다. 모든 대원에게 기본으로 지급되며 칸을 차지하지 않습니다.',
};
// 무기가 아닌 스트라타젬의 표시용 수치 [이름, 값] (실제 값: strike.js BLAST · SENTRY, playerVehicles.js PVEH)
const veh = (hp, armor, kmh, seats) => [['차체', hp], ['장갑', armor], ['최고 속도', `${kmh}km/h`], ['탑승', `${seats}명`]];
const FACTS = {
  strike: [['폭탄', '3발'], ['폭발 반경', '13m']],
  gunrun: [['기관포', '20발'], ['훑는 길이', '45m']],
  cluster: [['자탄', '30발'], ['범위', '약 50 × 25m']],
  barrage: [['폭탄', '16발'], ['폭발 반경', '10.5m']],
  napalm: [['소이탄', '6발'], ['불타는 시간', '14초']],
  nuke: [['폭탄', '1발'], ['폭발 반경', '46m']],
  apmines: [['지뢰', '32개'], ['폭발 반경', '7m']],
  bike: veh(320, '없음', 120, 1), lav: veh(900, '경', 85, 4), tav: veh(1100, '경', 80, 4), ltank: veh(2600, '일반', 45, 2),
  sentry: [['탄약', '180발'], ['사거리', '48m'], ['작동 시간', '60초']],
  gsentry: [['탄약', '700발'], ['사거리', '46m'], ['작동 시간', '55초']],
  rsentry: [['로켓', '12발'], ['사거리', '70m'], ['작동 시간', '75초']],
};
export const factsOf = (id) => FACTS[id] || [];
export const descOf = (id) => DESC[id] || '';
export const iconOf = (id) => SICON[id] || SICON[STRATAGEMS[id]?.cat] || SICON.weapon;

// 고른 4개 (로비에서 바꾸면 저장)
const KEY = 'cityfront.stratagems';
const DEFAULT = ['mg', 'strike', 'napalm', 'sentry'];
export const stratLoadout = {
  list: (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(v)) { const ok = v.filter(k => PICKABLE.includes(k)).slice(0, 4); if (ok.length) return ok; } } catch (e) {} return DEFAULT.slice(); })(),
  set(L) { this.list = L.filter((k, i) => PICKABLE.includes(k) && L.indexOf(k) === i).slice(0, 4); try { localStorage.setItem(KEY, JSON.stringify(this.list)); } catch (e) {} },
  owns: () => true,   // 해금 검사 (economy 가 바꿔 끼움)
  // 이번 판에 쓸 목록: 고른 4개 중 가진 것 + 보급 (가진 게 없으면 기본 지급)
  active() { let l = this.list.filter(k => this.owns(k)); if (!l.length) l = PICKABLE.filter(k => this.owns(k)).slice(0, 4); return [...l, 'supply']; },
};
