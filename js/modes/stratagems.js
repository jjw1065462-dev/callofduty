// 스트라타젬 (강습 작전 지원 요청): 방향 코드(↑↓←→)를 입력한 뒤 사격(K)으로 조준한 곳에 호출
//   한 판에 4개를 로비 '장비'에서 고름 + 보급 투하는 항상 있음. 호출하면 재사용 대기(쿨타임)
//   코드 규칙: 지원 무기는 ← 로, 공중 지원은 ↑ 로, 포탑은 → 로, 보급 · 차량은 ↓ 로 시작
export const STRATAGEMS = {
  // ─ 지원 무기: 포드로 떨어지고, 가서 E 로 줍기 (지원 무기 칸은 하나) ─
  sniper:   { name: '저격소총', cat: 'weapon', code: 'LDUDR', cd: 150, color: 0x47a8ff, weapon: 'sniper' },
  launcher: { name: '유탄발사기', cat: 'weapon', code: 'LDRUU', cd: 150, color: 0x47a8ff, weapon: 'launcher' },
  flamer:   { name: '화염방사기', cat: 'weapon', code: 'LUUDL', cd: 150, color: 0x47a8ff, weapon: 'flamer' },
  mg:       { name: '기관총', cat: 'weapon', code: 'LDDRU', cd: 150, color: 0x47a8ff, weapon: 'mg' },
  minigun:  { name: '미니건', cat: 'weapon', code: 'LDLUR', cd: 180, color: 0x47a8ff, weapon: 'minigun' },
  rocket:   { name: '로켓발사기', cat: 'weapon', code: 'LRDLU', cd: 180, color: 0x47a8ff, weapon: 'rocket' },
  // Volume 1: 전장의 화신
  crocket:  { name: '집속탄 로켓 발사기', cat: 'weapon', code: 'LRLUD', cd: 180, color: 0x47a8ff, weapon: 'crocket' },
  stickygl: { name: '점착 유탄 발사기', cat: 'weapon', code: 'LDRDL', cd: 150, color: 0x47a8ff, weapon: 'stickygl' },
  athe:     { name: '대전차 고폭탄 발사기', cat: 'weapon', code: 'LURRD', cd: 70, color: 0x47a8ff, weapon: 'athe' },   // 한 발짜리 두 발 · 쿨타임 짧음
  // ─ 공중 지원: 전투기가 조준점 위를 쓸고 지나가며 폭탄을 줄지어 떨굼 (플레이어 쪽 → 조준 방향으로 날아옴). 위험 반경 안이면 나도 다침 ─
  //   bombs: 폭탄 수, gap: 폭탄 간격(m), jets: 전투기 수(옆으로 나란히), blast: 폭발 종류 (strike.js BLAST)
  strike:   { pen: 3, name: '공중 정밀 타격', cat: 'air', code: 'ULDU', cd: 75, delay: 3.5, color: 0xff4630, bombs: 3, gap: 7, jets: 1, blast: 'airbomb', danger: 16 },
  barrage:  { pen: 3, name: '공중 융단 폭격', cat: 'air', code: 'UULDRD', cd: 170, delay: 4.5, color: 0xff4630, bombs: 8, gap: 8, jets: 2, blast: 'carpet', danger: 40 },
  napalm:   { pen: 2, name: '공중 네이팜 폭격', cat: 'air', code: 'ULLDU', cd: 130, delay: 4, color: 0xff7a20, bombs: 6, gap: 6.5, jets: 1, blast: 'napalm', napalm: true, danger: 22 },
  // 공중 전술핵: 아주 넓은 범위 · 가운데는 기가 워커도 빈사 · 쿨타임 15분 (한 판에 사실상 한 번)
  nuke:     { pen: 3, name: '공중 전술핵', cat: 'air', code: 'UDUDLRU', cd: 900, delay: 6, color: 0xffe040, bombs: 1, gap: 1, jets: 1, blast: 'nuke', nuke: true, danger: 46 },
  // 공중 대인 지뢰 투하: 전투기가 지나가며 지뢰를 넓게 뿌림 · 밟으면 넓고 강하게 터짐 (중장갑엔 거의 안 들어감) · 나도 밟으면 터짐
  apmines:  { pen: 1, name: '공중 대인 지뢰 투하', cat: 'air', code: 'URDLD', cd: 150, delay: 3.5, color: 0xffb020, bombs: 16, gap: 2.6, jets: 2, mines: true, danger: 0 },
  // ─ 차량 (Volume 2: 산업혁명): 수송기가 낙하산으로 떨어뜨림 → E 로 타기 ─
  lav:      { name: '경량 공수 차량', cat: 'vehicle', code: 'DLDRU', cd: 300, delay: 3.5, color: 0xffc040, veh: 'lav' },
  tav:      { name: '전술 공수 차량', cat: 'vehicle', code: 'DLDRL', cd: 360, delay: 3.5, color: 0xffc040, veh: 'tav' },
  ltank:    { pen: 3, name: '경량 공수 전차', cat: 'vehicle', code: 'DLURDD', cd: 540, delay: 3.5, color: 0xffc040, veh: 'ltank' },
  // ─ 포탑 ─
  sentry:   { pen: 1, name: '기관총 포탑', cat: 'sentry', code: 'RDLU', cd: 140, delay: 3.5, color: 0x5dff8a },
  rsentry:  { pen: 3, name: '로켓 포탑', cat: 'sentry', code: 'RDUUL', cd: 180, delay: 3.5, color: 0x5dff8a },
  // ─ 보급 (항상 있음, 4칸에 안 들어감) ─
  supply:   { name: '보급 투하', cat: 'supply', code: 'DRUD', cd: 100, delay: 3.5, color: 0x47a8ff, fixed: true },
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
export const CAT_COLOR = { weapon: '#47a8ff', air: '#ff5a40', sentry: '#5dff8a', supply: '#47a8ff', vehicle: '#ffc040' };
export const colorOf = (id) => CAT_COLOR[STRATAGEMS[id]?.cat] || CAT_COLOR.weapon;
// 지원 무기 = 무기 옆모습(무기마다 다름) + 아래에 쏘는 것(흰색)
const gun = (body, ammo) => `<svg viewBox="0 0 24 24">${body}<g fill="#fff">${ammo}</g></svg>`;
const air = (add) => `<svg viewBox="0 0 24 24"><path d="M12 .3l1.300 2.700.4 2.500 9 3.700v1.700l-8.700-.7-.3 1.100 2.500 1.400v1L12 13l-4.200.7v-1l2.500-1.400-.3-1.100-8.700.7V9.200l9-3.700.4-2.500z"/><g fill="#fff">${add}</g></svg>`;
export const SICON = {
  sniper: gun('<path d="M.5 5.300L6 4.600h8.500v1.200h9v1.500h-9v.9H10l-1 3.500H6.700l.6-3.300L.5 10zM7 1.200h7.500v2H7zM8.200 3.200h1.200v1.400H8.200zM12 3.200h1.200v1.400H12zM17 7.300h1.500l1.900 4.900h-1.500l-1.200-3-1.200 3H15z"/>', '<path transform="translate(2.8 15.6) scale(1.27)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/>'),
  launcher: gun('<path d="M.5 4.300h5.700v4.200H4L.5 9.800zM6.900 2.200h1.700v8.200H6.900zM9.300 1.600h1.700v9.400H9.300zM11.700 2.200h1.700v8.200h-1.700zM14.100 3.700h7.300v5h-7.300zM22 3h1.700v6.400H22zM3.600 9.200h2.600L5.600 13H3zM15.500 9.400H18l-.4 3.400h-2z"/>', '<path d="M8.500 23.500v-4.300h7v4.300zM8.500 18.400v-.9a3.500 3.500 0 0 1 7 0v.9z"/>'),
  flamer: gun('<path d="M.5 3.500c0-1 .7-1.500 1.500-1.500h6c.8 0 1.500.5 1.500 1.500V5h8v-.8h4.300V5h2v1.500h-2v.8h-4.300v-.5H14l-.8 2h-2.700L10 12.500H7.700l.4-3.500H2C1.200 9 .5 8.500.5 7.500zM16 8.500h5.500v1.500H16z"/>', '<g transform="translate(6.300 13.200) scale(.475)"><path fill-rule="evenodd" d="M12.600 1.500c.6 4 6.900 6.700 6.900 13a7.500 7.500 0 0 1-15 0c0-3.100 1.600-5.300 3.200-6.900.1 1.900.8 3.100 2 3.700C9.200 7.600 10.200 4 12.600 1.500zM12.300 12.500c-.6 2-2.900 2.900-2.900 5a2.700 2.700 0 0 0 5.400 0c0-2-1.900-2.900-2.500-5z"/></g>'),
  mg: gun('<path d="M.5 4.200h4.500V3h9.500v1.200H18v-.7h1.200v.7h4.300v1.700h-4.300v.8H14.500V8h-1v4.500H8.800V8H7.500l-.8 3.500H4.500L5 8H4L.5 9.300zM8 .8h5v1.200H8zM18.300 6.700h1.400l1.600 5h-1.400L19 8.900l-.9 2.800h-1.400z"/>', '<path transform="translate(1.4 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(5.9 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(10.4 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(14.9 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/><path transform="translate(19.4 14.6) scale(1)" d="M0 9V4.300h3.200V9zM0 3.600V2.600C0 1.400.8.500 1.600 0c.8.5 1.600 1.400 1.600 2.600v1z"/>'),
  minigun: gun('<path d="M1 3.400h1.700V.6h6v2.800H10v7.400H5.200V13H2.700v-2.200H1zM4.200 2v1.400h3V2zM11 2.800h12.500v1.700H11zM11 5.900h12.500v1.700H11zM11 9h12.500v1.700H11zM13.500 2.200H15v9.100h-1.500zM19.500 2.200H21v9.100h-1.500z"/>', '<path transform="translate(0.8 15) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(8.6 15) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(16.4 15) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(0.8 18.3) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(8.6 18.3) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(16.4 18.3) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(0.8 21.6) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(8.6 21.6) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/><path transform="translate(16.4 21.6) scale(0.5)" d="M0 0h6.500v3.600H0zM7.200 0H10c2 0 3.500.9 4.500 1.800-1 .9-2.500 1.800-4.500 1.800H7.200z"/>'),
  rocket: gun('<path d="M.5 2.800l3 1.700h12.700v3.300H3.500l-3 1.700zM6 8.500h2l-.6 4H5.400zM11 8.500h2l-.6 3.500h-2zM8.500 2h3v1.700h-3zM17 4l2.500-1.300c1.700.5 3.200 2 4.200 3.450-1 1.450-2.500 2.950-4.200 3.450L17 8.300z"/>', '<path transform="translate(3.9 15.4) scale(1)" d="M0 0h2.200l1.600 1.500h7.200c2.300 0 4 .9 5.300 2-1.300 1.100-3 2-5.300 2H3.800L2.200 7H0l1-3.500z"/>'),
  crocket: gun('<path d="M.5 3.500h2v6.200h-2zM3.200 4.300h11v4.600h-11zM15 2h5.500l3 1.800v5.600l-3 1.800H15zM5.500 9.600h2.200l-.6 3.400H5zM5 1.800h4.500v1.800H5z"/>', '<path transform="translate(0.6 15.7) scale(0.78)" d="M0 0h2.200l1.600 1.500h7.200c2.300 0 4 .9 5.300 2-1.300 1.100-3 2-5.300 2H3.800L2.200 7H0l1-3.500z"/><circle cx="17" cy="16.3" r="1.700"/><circle cx="21.5" cy="15.9" r="1.700"/><circle cx="16.9" cy="21.7" r="1.700"/><circle cx="21.6" cy="21.5" r="1.700"/><circle cx="20" cy="18.8" r="1.700"/>'),
  stickygl: gun('<path d="M.5 3.500h4.700l1.300-.7H23.500v2.300H12v.7h11.500V8.100H12v1.700H8.700L7.800 13H5.500l.8-3.600H3.800L.5 10zM13 8.900h7v1.800h-7z"/>', '<path d="M4.200 15.600h4.200v7H4.200zM9.200 15.600h1.600a3.500 3.500 0 0 1 0 7H9.200zM18.300 14.200h2v9.600h-2zM17.500 14.200v9.600c-1.700 0-1.200-1.600-2.700-2.100 1-1.700 1-3.700 0-5.400 1.500-.5 1-2.100 2.700-2.100z"/>'),
  athe: gun('<path d="M.5 3.200h2.700v6.600H.5zM4 4.200h15.800v4.600H4zM20.600 3.200h2.900v6.600h-2.900zM11 .6h3.500v2.800H11zM7 9.600h2.200v3.200H7zM13 9.600h2.200v3.200H13z"/>', '<path d="M1.500 17.600h8.600l1.400-1.700v6.700l-1.400-1.700H1.500zM13.500 14.700H16v3.300h-2.500zM13.500 20.500H16v3.300h-2.500zM12.500 18.500h7l-1-1.900 4.500 2.650-4.500 2.650 1-1.900h-7z"/>'),
  strike: air('<path transform="translate(12 18.7) scale(0.8 -0.8)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/>'),
  barrage: air('<path transform="translate(3.4 17) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/><path transform="translate(7.7 19.7) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/><path transform="translate(12 17.6) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/><path transform="translate(16.3 19.7) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/><path transform="translate(20.6 17) scale(0.56 -0.56)" d="M0-5.6C1.9-4.3 2.300-2.5 2.300-.8 2.3 1.2 1.5 2.700.9 3.700H-.9C-1.5 2.700-2.3 1.200-2.300-.8-2.300-2.500-1.900-4.3 0-5.600zM-2.3 6.600V4.300L-.9 3.400H.9L2.3 4.300V6.600L.7 5.600H-.7z"/>'),
  napalm: air('<g transform="translate(6.3 13.700) scale(.475)"><path fill-rule="evenodd" d="M12.600 1.500c.6 4 6.900 6.700 6.900 13a7.500 7.500 0 0 1-15 0c0-3.100 1.600-5.300 3.200-6.900.1 1.900.8 3.100 2 3.700C9.200 7.600 10.200 4 12.600 1.500zM12.300 12.500c-.6 2-2.900 2.900-2.900 5a2.700 2.700 0 0 0 5.400 0c0-2-1.900-2.900-2.500-5z"/></g><g transform="translate(1.3 16.400) scale(.34)"><path fill-rule="evenodd" d="M12.600 1.500c.6 4 6.900 6.700 6.900 13a7.500 7.500 0 0 1-15 0c0-3.100 1.600-5.300 3.200-6.900.1 1.900.8 3.100 2 3.700C9.200 7.600 10.200 4 12.600 1.500zM12.300 12.500c-.6 2-2.900 2.900-2.900 5a2.700 2.700 0 0 0 5.400 0c0-2-1.900-2.900-2.500-5z"/></g><g transform="translate(14.540 16.400) scale(.34)"><path fill-rule="evenodd" d="M12.600 1.500c.6 4 6.900 6.700 6.900 13a7.500 7.500 0 0 1-15 0c0-3.100 1.600-5.300 3.200-6.900.1 1.900.8 3.100 2 3.700C9.200 7.600 10.200 4 12.600 1.500zM12.300 12.500c-.6 2-2.900 2.900-2.900 5a2.700 2.700 0 0 0 5.400 0c0-2-1.900-2.900-2.500-5z"/></g>'),
  nuke: air('<g transform="translate(6.120 13) scale(.49)"><circle cx="12" cy="12" r="2.300"/><path d="M10.15 8.80L6.70 2.82A10.6 10.6 0 0 1 17.30 2.82L13.85 8.80A3.7 3.7 0 0 0 10.15 8.80zM15.70 12.00L22.60 12.00A10.6 10.6 0 0 1 17.30 21.18L13.85 15.20A3.7 3.7 0 0 0 15.70 12.00zM10.15 15.20L6.70 21.18A10.6 10.6 0 0 1 1.40 12.00L8.30 12.00A3.7 3.7 0 0 0 10.15 15.20z"/></g>'),
  apmines: air('<g transform="translate(4.560 10.400) scale(.62)"><path d="M11.200 6.500h1.600V10h-1.600zM7.400 7.600l1.400-.8 1.700 3-1.400.8zM16.600 7.600l-1.400-.8-1.700 3 1.400.8zM5.500 14.200C5.500 11.900 8.400 10.500 12 10.500s6.500 1.400 6.500 3.700v.6h-13zM2.500 16h19v3.200c0 .7-.6 1.300-1.300 1.300H3.800c-.7 0-1.300-.6-1.300-1.300z"/></g>'),
  weapon: '<svg viewBox="0 0 24 24"><path d="M3 10h12l2-2h4v4h-4l-2 2h-3v5H9v-5H3z"/></svg>',
  sentry: '<svg viewBox="0 0 24 24"><path d="M3 5.500h10.500v1.200H22v2h-8.500V11H10.800v2.200h1.700l4.800 8.300h-2.600L11 15.300V21.500H8.800V15.300L5.100 21.500H2.500l4.800-8.300H9V11H3z"/><path d="M4.500 3h4.500v1.500H4.500z"/></svg>',
  rsentry: '<svg viewBox="0 0 24 24"><path d="M2.500 2.500h11.500v3.600H2.500zM2.500 7.100h11.500v3.600H2.500zM15 2.900h3.200L21.500 4.300 18.200 5.700H15zM15 7.500h3.200l3.300 1.400-3.300 1.400H15zM8.800 11.700h2v1.700h1.700l4.800 8.100h-2.600L11 15.400v6.100H8.800v-6.100L5.100 21.500H2.500l4.800-8.100h1.500z"/></svg>',
  vehicle: '<svg viewBox="0 0 24 24"><path d="M3 13l2-5h9l3 4h4v4h-2a2.5 2.5 0 0 0-5 0H9a2.5 2.5 0 0 0-5 0H3z"/><circle cx="6.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M7 8l1-3h5l1 3" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>',
  tav: '<svg viewBox="0 0 24 24"><path d="M3 13l2-5h9l3 4h4v4h-2a2.5 2.5 0 0 0-5 0H9a2.5 2.5 0 0 0-5 0H3z"/><circle cx="6.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M5 7h3V3h1v4M9 4h8" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>',
  ltank: '<svg viewBox="0 0 24 24"><path d="M2 15h20l-2 4H4z"/><path d="M4 11h16v4H4zM8 7h7l1 4H7z"/><path d="M14 8.5h8v1.4h-8z"/></svg>',
  supply: '<svg viewBox="0 0 24 24"><path d="M3 8l9-5 9 5v9l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v9" stroke="#0008" stroke-width="1.4" fill="none"/></svg>',
};
export const iconOf = (id) => SICON[id] || SICON[STRATAGEMS[id]?.cat] || SICON.weapon;

// 고른 4개 (로비에서 바꾸면 저장)
const KEY = 'cityfront.stratagems';
const DEFAULT = ['mg', 'strike', 'napalm', 'sentry'];
export const stratLoadout = {
  list: (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(v)) { const ok = v.filter(k => PICKABLE.includes(k)).slice(0, 4); if (ok.length) return ok; } } catch (e) {} return DEFAULT.slice(); })(),
  toggle(id) {
    if (!PICKABLE.includes(id)) return false;
    const i = this.list.indexOf(id);
    if (i >= 0) { if (this.list.length > 1) this.list.splice(i, 1); }
    else { if (this.list.length >= 4) this.list.shift(); this.list.push(id); }
    try { localStorage.setItem(KEY, JSON.stringify(this.list)); } catch (e) {}
    return true;
  },
  owns: () => true,   // 해금 검사 (economy 가 바꿔 끼움)
  // 이번 판에 쓸 목록: 고른 4개 중 가진 것 + 보급 (가진 게 없으면 기본 지급)
  active() { let l = this.list.filter(k => this.owns(k)); if (!l.length) l = PICKABLE.filter(k => this.owns(k)).slice(0, 4); return [...l, 'supply']; },
};
