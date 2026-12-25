// 급습 맵 목록 (로비 · 작전 지도 · 불러오기에서 같이 씀). 배치는 js/world/raid/<맵>.js 를 고를 때만 받음
export const RAID_MAPS = [
  { id: 'office', name: '항만 물류 사무동', sub: 'BLACK TIDE 회계 거점', size: '지하 1층 ~ 지상 2층', feel: '사무실 · 서버실 · 지하 유치실', level: '보통',
    story: '무장조직 BLACK TIDE 가 이 사무동을 돈세탁 장부 거점으로 씁니다. 안에 직원과 인질이 섞여 있습니다.', load: () => import('./raid/office.js') },
  { id: 'apt', name: '해안가 낡은 아파트', sub: 'BLACK TIDE 은신처', size: '지상 3층 · 12세대', feel: '긴 복도 · 세대마다 방 여러 개 · 모퉁이 많음', level: '어려움',
    story: '재개발을 앞둔 복도식 아파트에 BLACK TIDE 조직원들이 숨어 지냅니다. 아직 떠나지 못한 주민들이 같은 층에 삽니다.', load: () => import('./raid/apt.js') },
  { id: 'motel', name: '부두 옆 모텔', sub: 'BLACK TIDE 거래 장소', size: '지상 2층 · 바깥 복도', feel: '문마다 바깥으로 열림 · 진입구 많음', level: '쉬움',
    story: 'BLACK TIDE 가 모텔을 통째로 빌려 물건을 넘기고 있습니다. 직원과 손님 몇 명이 방에 갇혀 있습니다.', load: () => import('./raid/motel.js') },
  { id: 'cold', name: '폐쇄 냉동 창고', sub: 'BLACK TIDE 밀수 창고', size: '냉동실 2 · 가공장 · 사무 2층', feel: '넓고 어두움 · 긴 사선 · 안개', level: '어려움',
    story: '문 닫은 냉동 창고에서 BLACK TIDE 가 밀수품을 다시 포장합니다. 붙잡힌 인부들이 안에서 일하고 있습니다.', load: () => import('./raid/cold.js') },
];
// 급습 튜토리얼 건물: 고르는 목록에는 안 넣음 (?map=raid&rm=train&op=rtut)
const TRAIN = { id: 'train', name: '급습 훈련장', sub: 'TF-09 훈련 건물', size: '단층 · 방 5개', feel: '', level: '', story: '', load: () => import('./raid/train.js') };
export const raidMapById = (id) => id === 'train' ? TRAIN : RAID_MAPS.find(m => m.id === id) || RAID_MAPS[0];
const KEY = 'cf.raidMap';
export const getRaidMap = () => { try { return raidMapById(localStorage.getItem(KEY)).id; } catch (e) { return RAID_MAPS[0].id; } };
export const setRaidMap = (id) => { if (id === 'train') return; try { localStorage.setItem(KEY, id); } catch (e) {} };
