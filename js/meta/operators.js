// 대원 3명 (캐릭터 시트 그대로): 선택 화면은 정면 그림을 레이어로 나눠 움직이고, 게임 안에서는 1인칭 팔만 대원 모습으로 바뀜
// 그림 · 레이어 · 팔뚝 문신: tools/op_layers.py 가 assets/ops 에 만듦
import * as THREE from 'three';
import { setPlayerLook } from '../assets/arms.js';

export const OPERATORS = [
// name: 콜사인 (임시 — 능력 · 설명과 함께 정해지면 바꿈)
  { id: 'base', code: 'SPECTRE', name: '스펙터', height: 180, desc: '긴 소매 전투복 · 표준 체격', sleeve: 'long' },
  { id: 'heavy', code: 'IRONSIDE', name: '아이언사이드', height: 190, desc: '걷어 올린 소매 · 수염 · 팔 문신', sleeve: 'short', tattoo: 'tat_heavy.jpg' },
  { id: 'colossal', code: 'GOLIATH', name: '골리앗', height: 205, desc: '반소매 · 거구 · 팔 전체 문신', sleeve: 'short', tattoo: 'tat_colossal.jpg' },
];
export const opById = (id) => OPERATORS.find(o => o.id === id) || OPERATORS[0];

let meta = null;
export async function loadOpsMeta() {
  if (!meta) meta = fetch('assets/ops/ops.json').then(r => r.json());
  return meta;
}

// 1인칭 팔 모습: 피부색은 중장 대원(밝은 피부)을 기준(1)으로 거구 대원 피부를 어둡게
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
    looks.set(op.id, { key: op.id, sleeve: op.sleeve, tint, tattoo });
  }
  setPlayerLook(looks.get(op.id));
}
