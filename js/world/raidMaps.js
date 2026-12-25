// 급습 맵 목록 (로비 · 작전 지도 · 불러오기에서 같이 씀). 배치는 js/world/raid/<맵>.js 를 고를 때만 받음
export const RAID_MAPS = [
  { id: 'office', name: '항만 물류 사무동', loc: '메릴랜드주 그레이헤이븐', sub: 'BLACK TIDE 회계 거점', size: '지하 1층 ~ 지상 2층', feel: '사무실 · 서버실 · 지하 유치실', level: '보통',
    story: '무장조직 BLACK TIDE 가 이 사무동을 돈세탁 장부 거점으로 씁니다. 안에 직원과 인질이 섞여 있습니다.', load: () => import('./raid/office.js') },
  { id: 'apt', name: '해안가 낡은 아파트', loc: '메릴랜드주 그레이헤이븐', sub: 'BLACK TIDE 은신처', size: '지상 3층 · 12세대', feel: '긴 복도 · 세대마다 방 여러 개 · 모퉁이 많음', level: '어려움',
    story: '철거를 앞둔 낡은 임대 아파트에 BLACK TIDE 조직원들이 숨어 지냅니다. 아직 떠나지 못한 주민들이 같은 층에 삽니다.', load: () => import('./raid/apt.js') },
  { id: 'motel', name: '부두 옆 모텔', loc: '메릴랜드주 그레이헤이븐', sub: 'BLACK TIDE 거래 장소', size: '지상 2층 · 바깥 복도', feel: '문마다 바깥으로 열림 · 진입구 많음', level: '쉬움',
    story: 'BLACK TIDE 가 모텔을 통째로 빌려 물건을 넘기고 있습니다. 직원과 손님 몇 명이 방에 갇혀 있습니다.', load: () => import('./raid/motel.js') },
  { id: 'cold', name: '폐쇄 냉동 창고', loc: '메릴랜드주 그레이헤이븐', sub: 'BLACK TIDE 밀수 창고', size: '냉동실 2 · 가공장 · 사무 2층', feel: '넓고 어두움 · 긴 사선 · 안개', level: '어려움',
    story: '문 닫은 냉동 창고에서 BLACK TIDE 가 밀수품을 다시 포장합니다. 붙잡힌 인부들이 안에서 일하고 있습니다.', load: () => import('./raid/cold.js') },
  // 큰 맵 (co: 협동 권장 — 넓고 사람이 많음)
  { id: 'school', co: 1, name: '애시그로브 중학교', loc: '오하이오주 애시그로브', sub: '무장 테러 단체 점거', size: '지상 2층 · 방 50여 개 · 체육관', feel: '긴 복도 두 줄 · 교실 앞뒤로 문 · 두 층 높이 체육관', level: '매우 어려움',
    story: '소총으로 무장한 테러 단체가 학교를 점거했습니다. 대부분 대피했지만, 교직원과 어린이 몇 명이 빠져나오지 못하고 교실에 숨어 있습니다.', load: () => import('./raid/school.js') },
  { id: 'club', co: 1, name: '클럽 루미나', loc: '플로리다주 산벨로', sub: '마약 조직 점거', size: '지하 1층 ~ 지상 2층 · 방 60여 개', feel: '2층 난간에서 내려다보는 메인 홀 · 색 조명 · 지하 제조실', level: '매우 어려움',
    story: '마약 조직이 클럽을 통째로 차지하고 지하에서 약을 만들어 포장합니다. 직원 몇 명이 빠져나오지 못했습니다.', load: () => import('./raid/club.js') },
  { id: 'desert', co: 1, name: '카디라 안뜰 건물', loc: '중동 · 카디라', sub: '무장 집단 ‘모래칼 여단’ 점거', size: '지하 땅굴 ~ 지상 3층 · 방 60여 개', feel: '트인 안뜰을 둘러싼 회랑 · 층마다 마주 보는 난간 · 땅굴', level: '매우 어려움',
    story: '사막 마을 카디라의 옛 여관을 무장 집단 ‘모래칼 여단’이 차지했습니다. 이곳에 살던 주민 몇 명이 안에 붙잡혀 있습니다.', load: () => import('./raid/desert.js') },
  { id: 'plaza', co: 1, name: '브래닉 플라자', loc: '일리노이주 브래닉', sub: '도주하던 무장 강도단이 점거', size: '지하 1층 ~ 지상 4층 · 방 60여 개', feel: '층마다 긴 복도 하나 · 트인 로비 · 사복 용의자가 가장 많음', level: '매우 어려움',
    story: '달아나던 무장 강도단이 영업 중이던 플라자 건물로 숨어들었습니다. 옷차림만으로는 손님과 구별되지 않습니다.', load: () => import('./raid/plaza.js') },
];
// 급습 튜토리얼 건물: 고르는 목록에는 안 넣음 (?map=raid&rm=train&op=rtut)
const TRAIN = { id: 'train', name: '급습 훈련장', loc: '미국', sub: 'TF-09 훈련 건물', size: '단층 · 방 5개', feel: '', level: '', story: '', load: () => import('./raid/train.js') };
export const raidMapById = (id) => id === 'train' ? TRAIN : RAID_MAPS.find(m => m.id === id) || RAID_MAPS[0];
const KEY = 'cf.raidMap';
export const getRaidMap = () => { try { return raidMapById(localStorage.getItem(KEY)).id; } catch (e) { return RAID_MAPS[0].id; } };
export const setRaidMap = (id) => { if (id === 'train') return; try { localStorage.setItem(KEY, id); } catch (e) {} };
