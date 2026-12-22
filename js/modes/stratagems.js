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
  // 대인 지뢰 매설: 전투기가 지나가며 지뢰를 넓게 뿌림 · 밟으면 넓고 강하게 터짐 (중장갑엔 거의 안 들어감) · 나도 밟으면 터짐
  apmines:  { pen: 1, name: '대인 지뢰 매설', cat: 'air', code: 'URDLD', cd: 150, delay: 3.5, color: 0xffb020, bombs: 16, gap: 2.6, jets: 2, mines: true, danger: 0 },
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

// 아이콘 (작은 그림, 무기는 실루엣)
export const SICON = {
  weapon: '<svg viewBox="0 0 24 24"><path d="M3 10h12l2-2h4v4h-4l-2 2h-3v5H9v-5H3z"/></svg>',
  air: '<svg viewBox="0 0 24 24"><path d="M12 1.5l1.6 6.5 8.4 5v2l-8.4-2.2-.6 5.2 2.6 2v1.5l-3.6-1-3.6 1V20l2.6-2-.6-5.2L2 15v-2l8.4-5z"/></svg>',
  napalm: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3-1-3 0-6 1-9.5z"/></svg>',
  barrage: '<svg viewBox="0 0 24 24"><circle cx="6" cy="8" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="12" cy="14" r="3"/><circle cx="5" cy="18" r="2"/><circle cx="18" cy="17" r="2.5"/></svg>',
  sentry: '<svg viewBox="0 0 24 24"><path d="M8 8h9v5H8zM17 10h5v1.5h-5zM12 13v3M7 22l5-6 5 6" stroke="currentColor" stroke-width="1.6" fill="currentColor"/></svg>',
  rsentry: '<svg viewBox="0 0 24 24"><path d="M5 7h10v6H5zM15 8.5h5l2 1.5-2 1.5h-5zM10 13v3M5 22l5-6 5 6" stroke="currentColor" stroke-width="1.6" fill="currentColor"/></svg>',
  nuke: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.6"/><path d="M12 9.4L8.2 2.8a10 10 0 0 1 7.6 0zM14.3 13.3l7.6.1a10 10 0 0 1-3.8 6.6zM9.7 13.3l-3.8 6.7a10 10 0 0 1-3.8-6.6z"/></svg>',
  apmines: '<svg viewBox="0 0 24 24"><ellipse cx="6" cy="17" rx="4" ry="2"/><ellipse cx="17" cy="19" rx="4" ry="2"/><ellipse cx="13" cy="11" rx="4" ry="2"/><path d="M2 5l9 2-9 2z"/></svg>',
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
