// 대원 3명 (레이스 · 베어 · 불워크, 캐릭터 시트 그대로): 선택 화면은 정면 그림을 레이어로 나눠 움직이고, 게임 안에서는 1인칭 팔만 대원 모습으로 바뀜
// 그림 · 레이어 · 팔뚝 문신: tools/op_layers.py 가 assets/ops 에 만듦
import * as THREE from 'three';
import { setPlayerLook } from '../assets/arms.js';

// 오퍼레이터 설정집 (OPERATION BLACK TIDE): 이름 · 계급 · 방어구 등급 · 능력 · 배경
// id 는 그림 · 팔 파일 이름 (base / heavy / colossal) 그대로
// stats: 방어력(아머 최대치) · 이동 속도(500 = 기본) · 스태미나 회복(100 = 기본)
// fx: 게임 안 효과 (applyOperatorStats 가 플레이어 · 무기 · 적 AI 에 적용)
export const OPERATORS = [
  {
    id: 'base', code: 'WRAITH', name: '레이스', rank: '대위', rankEn: 'CPT', cls: '경량', clsEn: 'LIGHT', height: 180,
    age: '20대 후반 ~ 30대 초반 · 원칙주의자 팀장', look: '탄탄한 체격 · 문신 없음 · 단정한 복장', role: '은신 · 정찰 · 기동',
    stats: { armor: 50, speed: 550, stamina: 125 }, sleeve: 'long', build: { thick: 1.0, upper: 1.0, shoulder: 0.19, reach: 1.0, bare: 0, muscle: 0.3 },
    perks: [
      ['은밀 침투', '적의 감지 범위가 30% 줄어듦 — 경비병의 시야 · 발각 거리, 잠든 좀비 떼가 깨어나는 거리'],
      ['전술 스캔', '12초마다 주변 40m 안의 적 위치를 3초 동안 벽 너머로 표시 · 전력 질주 뒤 사격 전환이 2배 빠름'],
      ['경직 완화', '맞아도 이동 속도가 줄지 않고, 조준 흔들림이 절반'],
    ],
    fx: { detect: 0.7, scan: true, sprintOut: 0.5, hurtSlow: false, punch: 0.5 },
    bio: [
      '군인 가문에서 자란 그는 어릴 적부터 감정을 겉으로 드러내지 않는 성격으로 통했습니다. 사고를 치지도, 그렇다고 또래들과 어울려 크게 웃지도 않는 조용한 학생이었고, 자연스럽게 아버지와 형의 뒤를 이어 사관학교에 진학해 정통파 장교의 길을 걸었습니다. 남들이 치열한 경쟁 속에서 동기애나 성취감을 찾을 때, 그는 그저 주어진 기준을 오차 없이 통과하는 데에만 집중했습니다. 현재는 대위로서 소규모 특수작전 팀을 이끄는 원칙주의자 팀장 위치에 있지만, 권위를 내세우거나 목소리를 높이는 법이 없습니다.',
      '문신이 하나도 없고 늘 각 잡힌 복장을 고집하는 이유도 거창한 신념 때문은 아닙니다. 군복에 불필요한 흔적을 남기면 관리하기가 귀찮고, 나중에 제대하고 평범한 사회로 돌아갔을 때 굳이 전직 군인 티를 내며 살고 싶지 않기 때문입니다. 동기들 사이에서는 피도 눈물도 없는 기계 같다는 농담을 듣기도 하지만, 사실 휴가 때마다 본가 마당의 잔디를 깎거나 오래된 라디오를 손보며 아무 생각 없이 시간을 보내는 걸 가장 좋아합니다. 임무를 마친 뒤에도 영웅담을 떠벌리는 일 없이 샤워를 하고, 따뜻한 커피 한 잔을 마신 뒤 정해진 시간에 잠자리에 드는 것. 그게 젊은 장교로서 오랜 특수작전 생활을 무너지지 않고 버텨내는 방식입니다.',
    ],
  },
  {
    id: 'heavy', code: 'BEAR', name: '베어', rank: '상사', rankEn: 'SFC', cls: '일반', clsEn: 'MEDIUM', height: 190,
    age: '30대 중후반 ~ 40대 초반 · 최선임 베테랑', look: '굵은 팔 근육 · 거친 턱수염 · 팔 · 목 일부 문신', role: '화기 제어 · 중거리 교전 · 균형',
    stats: { armor: 100, speed: 500, stamina: 100 }, sleeve: 'short', tattoo: 'tat_heavy.jpg', build: { thick: 1.12, upper: 1.2, shoulder: 0.205, reach: 1.05, bare: 0.1, muscle: 0.8 },
    perks: [
      ['강인한 체격', '조준 속도가 25% 빠르고 무기 흔들림이 적음 · 근접 공격 피해 +50%'],
      ['안정된 사격 자세', '앉거나 엎드려 쏠 때 반동 30% 감소'],
    ],
    fx: { ads: 0.8, melee: 1.5, steady: 0.7 },
    bio: [
      '원래는 아버지가 운영하던 작은 자동차 정비소에서 일하며 용접과 기계 만지기를 배우던 평범한 청년이었습니다. 스무 살 무렵, 동네 친구들과 술기운에 일반 병사로 입대 원서를 넣었던 것이 인생의 방향을 완전히 틀어놓았습니다. 막상 군에 들어오자 타고난 완력과 침착함이 눈에 띄어 차출되듯 특수부대 문을 두드리게 되었고, 그 무렵 만난 군 동기와 연인으로 발전해 결혼까지 하며 아들 하나를 두었습니다. 정신을 차려보니 어느덧 10년이 넘는 세월을 해외 파병지와 분쟁 지역에서 보내며 상사 계급장을 단 베테랑 부사관이 되어 있었습니다. 계급상으로는 팀장인 레이스 대위보다 아래지만 현장 경험만큼은 가장 풍부해, 젊은 장교를 뒤에서 묵묵히 받쳐주는 실질적인 기둥 역할을 합니다.',
      '거친 턱수염은 몇 년 전 파병 중에 아내를 먼저 떠나보낸 뒤로 한동안 면도를 손에 잡지 않다가 그대로 굳어진 것입니다. 지금은 그 시절을 꽤 털어내고 다시 일상으로 돌아왔지만, 굳이 예전으로 되돌리지는 않은 채 그때의 흔적처럼 조용히 남겨두고 있습니다. 팔과 목에 자리 잡은 몇 개의 문신 역시 멋을 내려던 게 아니라, 함께 작전을 나갔다가 먼저 세상을 떠난 동기들의 이름이나 부대 마크를 하나둘 새기다 보니 자연스럽게 늘어난 것입니다. 겉보기엔 거칠고 다가가기 힘든 베테랑이지만, 부대 안에서는 후배들의 고민을 묵묵히 들어주고 망가진 장비나 차량을 뚝딱 고쳐주는 맏형 같은 사람입니다. 은퇴 후에는 고향 근처에 차고 하나를 빌려 낡은 트럭을 복원하며, 훌쩍 자란 아들과 한 달에 한 번쯤은 바다로 낚시를 다니는 소박한 꿈을 품고 있습니다.',
    ],
  },
  {
    id: 'colossal', code: 'BULWARK', name: '불워크', rank: '중사', rankEn: 'SSG', cls: '중량', clsEn: 'HEAVY', height: 205,
    age: '30대 초반 · 대가족의 장남이자 가장', look: '2m 넘는 압도적인 거구 · 얼굴을 뺀 온몸 문신', role: '근접 저지력 · 폭발 / 충격 저항 · 고정 화력',
    stats: { armor: 175, speed: 450, stamina: 50 }, sleeve: 'short', tattoo: 'tat_colossal.jpg', build: { thick: 1.28, upper: 1.45, shoulder: 0.235, reach: 1.12, bare: 0.42, muscle: 1.15 },
    perks: [
      ['강철의 벽', '맞아도 조준선이 튀지 않음 (경직 없음)'],
      ['충격 · 폭발 내성', '폭발 피해 50% 감소 · 앉거나 엎드려 쏠 때 반동 30% 감소'],
      ['거구의 완력', '중화기를 들었을 때 느려지는 정도가 절반 · 근접 공격으로 밀쳐 내는 힘 2배'],
    ],
    fx: { punch: 0, blast: 0.5, steady: 0.7, heavyRelief: 0.5, shove: 2.2 },
    bio: [
      '어린 시절부터 또래보다 머리 하나는 더 컸던 탓에, 그는 늘 원치 않는 시선 속에서 자랐습니다. 가난한 동네에서 덩치가 크다는 이유만으로 시비가 붙거나 나쁜 길로 끌어들이려는 손길이 끊이지 않았고, 집에서는 어머니가 홀로 그와 두 동생, 그리고 함께 살던 외조모까지 챙기며 밤늦게까지 일하고 돌아오셨습니다. 그가 처음 미식축구 장학생을 포기하고 곧바로 군에 자원한 것도 거창한 애국심보다는, 매달 따박따박 들어오는 월급과 학자금 지원으로 가족들을 안전한 동네로 이사시키기 위해서였습니다. 지금도 중사 계급에 머무르며 요란하게 진급이나 명예를 쫓기보다는, 꼬박꼬박 본가에 생활비를 보태며 묵묵히 자기 몫을 해내는 실무형 부사관입니다.',
      '일찍 가정을 꾸려 슬하에 아들과 딸, 남매를 두고 있으며, 출가한 동생들까지 조카들을 데리고 모이면 명절마다 집안이 발 디딜 틈 없이 시끌벅적해지는 대가족의 든든한 장남이자 가장입니다. 안면을 제외한 온몸을 빽빽하게 덮은 문신은 그의 삶 그 자체입니다. 어머니와 아내, 남매의 생일부터 기도 문구, 자라온 거리의 이름, 그리고 지나온 작전의 기억까지 빼곡히 새겨 넣어 스스로를 단단하게 묶어두는 일종의 갑옷처럼 여깁니다. 다만 얼굴에만큼은 절대 바늘을 대지 않았는데, 오랜만에 화상 통화를 할 때 어머니와 아이들이 그의 원래 얼굴을 그대로 알아보길 바라서입니다. 2m가 넘는 압도적인 덩치 때문에 처음 보는 사람은 저절로 뒷걸음질을 치지만, 정작 본인은 목소리가 낮고 차분합니다. 휴식 시간에는 막사 구석에서 두꺼운 종이책을 읽거나, 대가족의 식사를 챙기던 버릇대로 커다란 냄비에 요리를 한가득 만들어 부대원들과 나누어 먹는 의외의 면모를 지니고 있습니다.',
    ],
  },
];
export const opById = (id) => OPERATORS.find(o => o.id === id) || OPERATORS[0];

let meta = null;
export async function loadOpsMeta() {
  if (!meta) meta = fetch('assets/ops/ops.json').then(r => r.json());
  return meta;
}

// 1인칭 팔 모습: 피부색은 베어(밝은 피부)를 기준(1)으로 불워크 피부를 어둡게
const looks = new Map();
export async function applyOperatorArms(id) {
  const op = opById(id);
  if (!looks.has(op.id)) {
    const m = await loadOpsMeta().catch(() => null);
    const sk = m && m._skin, lin = (v) => Math.pow(v, 2.2);
    let tint = null;
    if (sk && sk[op.id] && sk.heavy && op.id !== 'heavy') tint = sk[op.id].map((v, i) => lin(v) / lin(sk.heavy[i]));
    let tattoo = null;
    if (op.tattoo) {
      tattoo = await new Promise((ok) => new THREE.TextureLoader().load('assets/ops/' + op.tattoo, ok, undefined, () => ok(null)));
      if (tattoo) { tattoo.colorSpace = THREE.NoColorSpace; tattoo.wrapS = tattoo.wrapT = THREE.ClampToEdgeWrapping; tattoo.anisotropy = 4; }
    }
    looks.set(op.id, { key: op.id, sleeve: op.sleeve, tint, tattoo, ...op.build });   // build: 팔 굵기 · 위팔 굵기 · 어깨 너비 · 팔 길이 · 위팔 맨살 비율
  }
  setPlayerLook(looks.get(op.id));
}

// 게임 안 능력치: 기본값(효과 없음) 위에 대원 fx 를 덮어씀
export function operatorStats(id) {
  const op = opById(id), st = op.stats, f = op.fx || {};
  return {
    armorMax: st.armor, speedMul: st.speed / 500, staminaRegen: st.stamina / 100,
    eyeK: op.height / 180,   // 1인칭 눈높이: 키에 비례 (180cm 기준)
    detect: f.detect ?? 1, scan: !!f.scan, sprintOut: f.sprintOut ?? 1, hurtSlow: f.hurtSlow ?? true, punch: f.punch ?? 1,
    ads: f.ads ?? 1, melee: f.melee ?? 1, steady: f.steady ?? 1, grenade: f.grenade ?? 0,
    blast: f.blast ?? 1, heavyRelief: f.heavyRelief ?? 1, shove: f.shove ?? 1,
    stims: op.cls === '경량' ? 6 : 4,   // 치료 주사기 수 (경량 6 · 나머지 4)
  };
}
