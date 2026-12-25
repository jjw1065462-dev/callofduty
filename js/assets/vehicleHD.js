// 세단 (개선판). 원점 = 바닥 중앙, 앞쪽 = +z, 길이 4.5m × 폭 1.8m
//  - 옆모습을 돌출한 뒤 차체를 휘게 만듦: 모서리는 평면도에서 둥글게, 옆면은 가운데가 살짝 불룩, 창문 위로는 안쪽으로 기울고(텀블홈)
//    보닛·지붕·트렁크는 가운데가 솟음. 이음매만 날카롭고 나머지는 부드러운 음영(주름 각도 법선)
//  - 클리어코트 자동차 도장 + 아래쪽 흙탕물 때, 반투명 유리 너머 실내(시트·대시보드·핸들)
//  - 문 틈·창틀 고무, 거울, 손잡이, 전조등(반사경+렌즈), 후미등, 그릴, 번호판, 와이퍼, 안테나, 머플러
//  - 바퀴: 둥근 타이어 옆면, 5스포크 알로이 휠, 브레이크 디스크·캘리퍼, 휠하우스 안쪽은 검게
import * as THREE from 'three';
import { toCreasedNormals } from '../../lib/jsm/utils/BufferGeometryUtils.js';
import { roundBox, lathe, add } from './geo.js';

const HW = 0.9;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 차체 변형 (차 좌표: x 폭, y 높이, z 길이)
function warp(x, y, z) {
  const zt = Math.max(0, (Math.abs(z) - 1.45) / 0.85);
  let k = 1 - 0.08 * zt * zt;                                       // 앞뒤 모서리를 평면도에서 둥글게
  k *= 1 + 0.028 * Math.sin(Math.min(1, Math.max(0, (y - 0.28) / 0.68)) * Math.PI); // 옆면 불룩
  if (y > 0.96) k *= 1 - 0.24 * (y - 0.96) / 0.46;                  // 창문 위 텀블홈
  const nx = x * k;
  const crown = 0.03 * (1 - Math.min(1, (nx / HW) ** 2)) * smooth(0.8, 0.97, y);
  return [nx, y + crown];
}
// 옆면 표면의 x (소품 붙일 때)
const sideX = (y, z) => warp(HW, y, z)[0];

// 옆모습(점: [길이 z, 높이 y])을 폭 w 로 돌출 → 차 좌표로 → 변형 → 부드러운 법선
function body(points, w, { bevel = 0.05, steps = 10, seg = 3, crease = 0.55, noWarp = false } = {}) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  let g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, steps, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 10 });
  g.translate(0, 0, -(w - 2 * bevel) / 2);
  g.rotateY(-Math.PI / 2); // 길이 → z, 폭 → x
  if (!noWarp) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const [x, y] = warp(p.getX(i), p.getY(i), p.getZ(i)); p.setXY(i, x, y); }
  }
  g.deleteAttribute('normal');
  g = toCreasedNormals(g, crease);
  return g;
}

function plateTexture(text) {
  // 미국 번호판 (12 x 6인치): 위에 주 이름 · 가운데 번호 · 네 귀퉁이 볼트
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#eeece4'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#2a4a86'; x.fillRect(0, 0, 256, 32);
  x.strokeStyle = '#55595c'; x.lineWidth = 4; x.strokeRect(3, 3, 250, 122);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eeece4'; x.font = '700 20px Arial,sans-serif'; x.fillText('MARYLAND', 128, 19);
  x.fillStyle = '#1c2c50'; x.font = '700 58px "Arial Narrow",Arial,sans-serif'; x.fillText(text, 128, 80, 230);
  x.fillStyle = '#8d9194'; for (const [a, b] of [[20, 16], [236, 16], [20, 114], [236, 114]]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// 도장: 클리어코트 + 아래쪽 흙때(로컬 높이 기준이라 인스턴싱해도 됨)
function carPaint(color, { metal = 0.45, dirt = 0.6 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCarP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCarP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCarP; float cDirt = 0.0;
      float ch(vec2 p) { p = fract(p * vec2(0.1031, 0.103)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float cn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(ch(i), ch(i + vec2(1, 0)), f.x), mix(ch(i + vec2(0, 1)), ch(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 q = vec2(vCarP.z + vCarP.x * 0.7, vCarP.y);
          float splash = cn(q * vec2(6.0, 14.0)) * 0.6 + cn(q * vec2(23.0, 40.0)) * 0.4;
          cDirt = smoothstep(0.66, 0.28, vCarP.y + (splash - 0.5) * 0.22) * ${dirt.toFixed(2)};
          float streak = smoothstep(0.72, 0.95, cn(vec2(vCarP.z * 9.0 + vCarP.x * 4.0, vCarP.y * 1.2))) * smoothstep(1.0, 0.6, vCarP.y) * 0.25;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.115, 0.095), clamp(cDirt + streak, 0.0, 0.85));
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, cDirt);')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>');
    // 흙 묻은 곳은 광택(클리어코트)도 사라짐
    sh.fragmentShader = sh.fragmentShader.replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat * (1.0 - cDirt);');
  };
  m.customProgramCacheKey = () => 'carPaint' + dirt;
  return m;
}

export function makeVehiclesHD(L) {
  const cache = {};
  const once = (k, f) => (cache[k] ??= f());
  const M = {
    glass: once('glass', () => new THREE.MeshPhysicalMaterial({ color: 0x0a0d10, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.8, envMapIntensity: 1.1, depthWrite: false })),
    rubber: L.flat(0x0d0d0e, 0.75, 0), trim: L.flat(0x141516, 0.55, 0.2), liner: L.flat(0x070707, 0.95, 0),
    tire: once('tire', () => { const m = L.flat(0x1b1b1c, 0.88, 0).clone(); m.color.setHex(0x19191a); return m; }),
    alloy: L.flat(0xb7bbbe, 0.28, 0.95), alloyDark: L.flat(0x3c3f42, 0.35, 0.9), chrome: L.flat(0xdadde0, 0.08, 1),
    disc: L.flat(0x6b6e70, 0.45, 0.9), caliper: L.flat(0x2b2c2e, 0.5, 0.4),
    seat: L.flat(0x26272a, 0.9, 0), dash: L.flat(0x18191b, 0.7, 0),
    lens: once('lens', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transmission: 0, transparent: true, opacity: 0.25, clearcoat: 1, depthWrite: false })),
    reflector: L.flat(0xe6e7e8, 0.12, 1, { emissive: 0x1a1812 }),
    tail: once('tail', () => new THREE.MeshPhysicalMaterial({ color: 0x7a0c0a, roughness: 0.12, metalness: 0, clearcoat: 1, emissive: 0x3a0201, emissiveIntensity: 1 })),
    amber: L.flat(0xc86a10, 0.15, 0, { emissive: 0x1a0a00 }),
    exhaust: L.flat(0x2a2624, 0.5, 0.8),
    soot: L.flat(0x0c0c0c, 0.95, 0),
  };
  const plate = (text) => once('plate:' + text, () => new THREE.MeshStandardMaterial({ map: plateTexture(text), roughness: 0.45, metalness: 0.2 }));

  // 옆모습: 아래 차체(휠 아치), 창문 유리(그린하우스), 지붕
  const arch = (cx, r = 0.43) => { const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; p.push([cx + r * Math.cos(a), 0.33 + r * Math.sin(a)]); } return p; };
  const LOWER = [[-2.2, 0.3], [-2.26, 0.44], [-2.26, 0.66], [-2.19, 0.9], [-1.62, 0.97], [1.08, 0.97], [1.9, 0.86], [2.2, 0.75],
    [2.27, 0.5], [2.21, 0.3], ...arch(1.36), [0.93, 0.26], [-0.93, 0.26], ...arch(-1.36)];
  const GREEN = [[-1.5, 0.94], [-1.02, 1.38], [0.38, 1.41], [1.14, 0.95]];
  // 불탄 차체: 그을음(검정) · 녹(주황 갈색) · 흰 재 · 아래쪽에 남은 원래 도장 조각. 로컬 좌표 노이즈라 인스턴싱해도 됨
  function burntPaint() {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.9 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCarP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCarP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vCarP;
        float ch(vec2 p) { p = fract(p * vec2(0.1031, 0.103)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float cn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(ch(i), ch(i + vec2(1, 0)), f.x), mix(ch(i + vec2(0, 1)), ch(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p) { return cn(p) * 0.55 + cn(p * 2.7) * 0.3 + cn(p * 7.3) * 0.15; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 q = vec2(vCarP.z + vCarP.x * 1.3, vCarP.y + vCarP.x * 0.6);
          float rust = smoothstep(0.55, 0.72, fb(q * 2.2)) * 0.8;
          float ash = smoothstep(0.62, 0.8, fb(q * 3.1 + 7.0)) * smoothstep(0.7, 1.1, vCarP.y);
          float paintLeft = smoothstep(0.55, 0.35, vCarP.y + (fb(q * 4.0) - 0.5) * 0.3) * 0.8;
          vec3 c = vec3(0.035, 0.032, 0.03);
          c = mix(c, mix(vec3(0.20, 0.10, 0.05), vec3(0.32, 0.16, 0.08), cn(q * 9.0)), rust);
          c = mix(c, vec3(0.42, 0.41, 0.39), ash * 0.85);
          c = mix(c, vec3(0.22, 0.24, 0.27), paintLeft * (1.0 - rust));
          diffuseColor.rgb = c * (0.75 + 0.5 * cn(q * 25.0));`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, 0.6, paintLeft);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.15 + 0.3 * rust;');
    };
    m.customProgramCacheKey = () => 'burntPaint';
    return m;
  }
  const ROOF = [[-1.06, 1.35], [0.42, 1.38], [0.44, 1.445], [-1.03, 1.42]];

  function sedan(color, { burnt = false, plateText = ['7KB 4193', '2HD 8056', '5RM 3718'][(color >>> 3) % 3] } = {}) {
    const g = new THREE.Group();
    const paint = burnt ? once('burntPaint', burntPaint) : once('paint:' + color, () => carPaint(color));
    const lift = burnt ? -0.12 : 0;
    const part = (geo, mat, shadow = true) => { const m = add(g, geo, mat, 0, lift, 0, 0, 0, 0, shadow); return m; };
    part(body(LOWER, 1.8, { bevel: 0.06 }), paint);
    if (!burnt) part(body(GREEN, 1.62, { bevel: 0.04, steps: 6 }), M.glass, false);
    else {
      // 유리는 다 깨져 없고, 실내는 타 버린 시트 철골 + 핸들 고리만 남음
      const frame = once('burntFrame', () => L.flat(0x2a2522, 0.85, 0.5)), ash = once('burntAsh', () => L.flat(0x3b3936, 1, 0));
      part(roundBox(1.5, 0.02, 2.3, 0.01).translate(0, 0.975, -0.15), ash, false);   // 차 바닥(재) — 벨트라인 바로 아래
      for (const sx of [-1, 1]) {
        const x = sx * 0.38;
        part(new THREE.TorusGeometry(0.2, 0.014, 4, 4, Math.PI * 2).scale(1, 1.5, 1).rotateY(Math.PI / 2).rotateX(-0.18).translate(x, 1.2, -0.2), frame);
        for (const dx of [-0.2, 0.2]) part(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 5).rotateX(Math.PI / 2).translate(x + dx, 0.99, 0.05), frame);
      }
      part(new THREE.TorusGeometry(0.2, 0.012, 4, 8, Math.PI * 2).scale(1.0, 1.4, 1).rotateX(-0.18).translate(0, 1.13, -1.05), frame);
      part(new THREE.TorusGeometry(0.17, 0.016, 6, 18).rotateX(-1.0).translate(0.38, 1.08, 0.62), frame);
      part(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6).rotateX(1.0 - Math.PI / 2).translate(0.38, 1.02, 0.76), frame);
      part(roundBox(1.4, 0.1, 0.3, 0.03).translate(0, 1.02, 0.86), frame);   // 대시보드 뼈대
    }
    part(body(ROOF, 1.6, { bevel: 0.035, steps: 8 }), paint);
    // 기둥: 앞(A)·가운데(B)·뒤(C) — 유리와 같은 변형을 받아 면이 맞음
    part(body([[-1.52, 0.94], [-1.24, 0.94], [-0.9, 1.38], [-1.04, 1.38]], 1.635, { bevel: 0.012, steps: 2 }), paint);
    part(body([[0.98, 0.95], [1.14, 0.95], [0.47, 1.41], [0.34, 1.41]], 1.635, { bevel: 0.012, steps: 2 }), paint);
    part(body([[-0.33, 0.95], [-0.22, 0.95], [-0.22, 1.4], [-0.33, 1.4]], 1.64, { bevel: 0.01, steps: 2 }), M.rubber);
    // 창틀 고무 띠(벨트라인) · 문 틈 · 아래 몰딩: 차체보다 살짝 넓은 얇은 판 → 옆면에 선으로만 드러남
    part(body([[-1.5, 0.93], [1.13, 0.93], [1.13, 0.975], [-1.5, 0.975]], 1.83, { bevel: 0.006, steps: 2 }), M.rubber, false);
    for (const z of [1.02, -0.27, -1.02]) part(body([[z - 0.004, 0.36], [z + 0.004, 0.36], [z + 0.004, 0.94], [z - 0.004, 0.94]], 1.81, { bevel: 0, steps: 2 }), M.liner, false);
    part(body([[-1.0, 0.355], [1.02, 0.355], [1.02, 0.363], [-1.0, 0.363]], 1.81, { bevel: 0, steps: 2 }), M.liner, false);
    part(body([[-0.92, 0.27], [0.92, 0.27], [0.92, 0.34], [-0.92, 0.34]], 1.83, { bevel: 0.01, steps: 2 }), M.trim);
    // 트렁크·보닛 틈
    part(body([[1.12, 0.9], [1.125, 0.9], [1.125, 1.0], [1.12, 1.0]], 1.6, { bevel: 0, steps: 6 }), M.liner, false);
    part(body([[-1.6, 0.9], [-1.595, 0.9], [-1.595, 1.0], [-1.6, 1.0]], 1.6, { bevel: 0, steps: 6 }), M.liner, false);

    if (!burnt) {
      // 실내: 시트(앞 2 + 뒤 벤치), 머리받침, 대시보드, 핸들 (왼쪽 운전석)
      for (const sx of [-1, 1]) {
        add(g, roundBox(0.5, 0.12, 0.5, 0.05), M.seat, sx * 0.38, 0.55, 0.05);
        add(g, roundBox(0.48, 0.62, 0.14, 0.06), M.seat, sx * 0.38, 0.88, -0.22, -0.18);
        add(g, roundBox(0.24, 0.17, 0.1, 0.04), M.seat, sx * 0.38, 1.27, -0.3, -0.12);
      }
      add(g, roundBox(1.38, 0.12, 0.5, 0.05), M.seat, 0, 0.55, -0.85); // 휠하우스 안쪽 판(폭 1.4)과 옆면이 겹치지 않게
      add(g, roundBox(1.38, 0.56, 0.14, 0.06), M.seat, 0, 0.86, -1.12, -0.22);
      add(g, roundBox(1.5, 0.22, 0.42, 0.06), M.dash, 0, 0.92, 0.88, 0.1);
      add(g, new THREE.TorusGeometry(0.17, 0.018, 8, 24), M.dash, 0.38, 1.03, 0.62, -1.0);
      add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), M.dash, 0.38, 0.98, 0.74, 1.0 - Math.PI / 2);
      add(g, roundBox(0.06, 0.05, 0.16, 0.02), M.dash, 0, 1.36, 0.28);   // 룸미러
      // 와이퍼, 안테나
      for (const x of [-0.12, 0.5]) add(g, roundBox(0.62, 0.015, 0.02, 0.006), M.rubber, x, 0.985, 1.1, 0, 0.18, 0, false);
      add(g, roundBox(0.05, 0.06, 0.16, 0.025), M.rubber, 0, 1.47, -0.95, 0, 0, 0);
      // 거울 (차체색 덮개 + 검은 받침 + 거울면)
      for (const s of [-1, 1]) {
        const x = s * (sideX(1.0, 0.98) + 0.06);
        add(g, roundBox(0.06, 0.08, 0.12, 0.02), M.trim, x - s * 0.04, 1.0, 0.98);
        add(g, roundBox(0.16, 0.11, 0.09, 0.035), paint, x + s * 0.06, 1.04, 0.98, 0, s * 0.1, 0);
        add(g, roundBox(0.13, 0.085, 0.01, 0.004), M.chrome, x + s * 0.065, 1.04, 0.932, 0, s * 0.1, 0, false);
        // 문 손잡이 (차체색 + 아래 그림자 홈)
        for (const z of [0.42, -0.6]) {
          const hx = s * (sideX(0.84, z) + 0.008);
          add(g, roundBox(0.03, 0.035, 0.17, 0.012), paint, hx, 0.84, z);
          add(g, roundBox(0.006, 0.04, 0.15, 0.002), M.liner, hx - s * 0.012, 0.815, z, 0, 0, 0, false);
        }
        // 주유구 (오른쪽 뒤)
        if (s < 0) add(g, new THREE.CylinderGeometry(0.085, 0.085, 0.006, 24), M.liner, s * (sideX(0.82, -1.55) + 0.001), 0.82, -1.55, 0, 0, Math.PI / 2, false);
      }
      // 전조등: 반사경 + 투명 렌즈 + 방향지시등
      for (const s of [-1, 1]) {
        const x = s * 0.6, z = 2.2;
        add(g, roundBox(0.44, 0.13, 0.06, 0.04), M.reflector, x, 0.76, z - 0.01, -0.25, s * 0.25, 0);
        for (const dx of [-0.08, 0.08]) add(g, new THREE.CylinderGeometry(0.035, 0.04, 0.03, 16), M.chrome, x + dx * s, 0.76, z + 0.015, Math.PI / 2 - 0.25, 0, 0);
        add(g, roundBox(0.46, 0.15, 0.08, 0.045), M.lens, x, 0.76, z + 0.005, -0.25, s * 0.25, 0, false);
        add(g, roundBox(0.1, 0.05, 0.04, 0.02), M.amber, s * 0.8, 0.73, 2.08, 0, s * 0.55, 0);
        // 후미등 (트렁크 모서리를 감쌈)
        add(g, roundBox(0.42, 0.14, 0.06, 0.035), M.tail, s * 0.6, 0.79, -2.22, 0.15, -s * 0.2, 0);
        add(g, roundBox(0.12, 0.13, 0.05, 0.03), M.tail, s * 0.83, 0.79, -2.1, 0.12, -s * 0.75, 0);
        add(g, roundBox(0.1, 0.035, 0.03, 0.01), L.flat(0xeeeeee, 0.1, 0.1), s * 0.5, 0.74, -2.245, 0.15, -s * 0.2, 0, false); // 후진등
      }
      // 그릴 (가로 살 + 엠블럼), 아래 흡기구
      add(g, roundBox(0.78, 0.15, 0.05, 0.03), M.liner, 0, 0.69, 2.225, -0.2);
      for (let i = 0; i < 3; i++) add(g, roundBox(0.76, 0.012, 0.02, 0.005), M.chrome, 0, 0.64 + i * 0.045, 2.245, -0.2, 0, 0, false);
      add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), M.chrome, 0, 0.69, 2.255, Math.PI / 2 - 0.2, 0, 0, false);
      add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.01, 20), M.chrome, 0, 0.86, -2.215, Math.PI / 2 + 0.3, 0, 0, false);
      add(g, roundBox(1.1, 0.09, 0.06, 0.03), M.trim, 0, 0.4, 2.23);
      // 번호판
      add(g, new THREE.PlaneGeometry(0.32, 0.16), plate(plateText), 0, 0.53, 2.275, -0.05, 0, 0, false);
      add(g, new THREE.PlaneGeometry(0.32, 0.16), plate(plateText), 0, 0.6, -2.265, 0.08, Math.PI, 0, false);
      // 머플러
      add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.18, 12), M.exhaust, -0.55, 0.27, -2.2, Math.PI / 2, 0, 0);
      add(g, new THREE.CylinderGeometry(0.026, 0.026, 0.01, 12), M.liner, -0.55, 0.27, -2.29, Math.PI / 2, 0, 0, false);
    }
    // 차 밑·휠하우스 안쪽 (아치 너머로 반대편이 보이지 않게)
    add(g, roundBox(1.66, 0.14, 4.0, 0.04), M.liner, 0, 0.24 + lift, 0, 0, 0, 0, false);
    for (const z of [-1.36, 1.36]) add(g, roundBox(1.4, 0.52, 0.9, 0.08), M.liner, 0, 0.52 + lift, z, 0, 0, 0, false);

    // 바퀴
    const tireG = lathe([[0.205, -0.105], [0.27, -0.11], [0.305, -0.102], [0.322, -0.07], [0.326, 0], [0.322, 0.07], [0.305, 0.102], [0.27, 0.11], [0.205, 0.105]], 32);
    tireG.rotateZ(Math.PI / 2);
    const spoke = once('rimFace', () => {
      const sh = new THREE.Shape(); sh.absarc(0, 0, 0.205, 0, Math.PI * 2, false);
      for (let i = 0; i < 5; i++) { // 스포크 사이 구멍
        const a0 = i / 5 * Math.PI * 2 + 0.22, a1 = (i + 1) / 5 * Math.PI * 2 - 0.22, h = new THREE.Path();
        h.moveTo(Math.cos(a0) * 0.07, Math.sin(a0) * 0.07); h.absarc(0, 0, 0.175, a0 + 0.05, a1 - 0.05, false);
        h.lineTo(Math.cos(a1) * 0.07, Math.sin(a1) * 0.07); h.absarc(0, 0, 0.07, a1 - 0.12, a0 + 0.12, true);
        sh.holes.push(h);
      }
      const e = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 24 });
      e.rotateY(Math.PI / 2); return e;
    });
    const barrel = once('rimBarrel', () => new THREE.CylinderGeometry(0.205, 0.205, 0.19, 32, 1, true).rotateZ(Math.PI / 2));
    const discG = once('disc', () => new THREE.CylinderGeometry(0.155, 0.155, 0.022, 28).rotateZ(Math.PI / 2));
    const nutG = once('nut', () => new THREE.CylinderGeometry(0.011, 0.011, 0.02, 6).rotateZ(Math.PI / 2));
    for (const sx of [-1, 1]) for (const z of [-1.36, 1.36]) {
      const w = new THREE.Group(); w.position.set(sx * 0.78, burnt ? 0.2 : 0.33, z); g.add(w);
      if (!burnt) add(w, tireG, M.tire);
      add(w, barrel, burnt ? paint : M.alloyDark, 0, 0, 0, 0, 0, 0, false).material.side = THREE.DoubleSide;
      const face = add(w, spoke, burnt ? paint : M.alloy, sx * 0.07, 0, 0); face.scale.x = sx;
      add(w, new THREE.CylinderGeometry(0.045, 0.05, 0.03, 16).rotateZ(Math.PI / 2), burnt ? paint : M.alloy, sx * 0.08, 0, 0);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.6; add(w, nutG, M.chrome, sx * 0.09, Math.sin(a) * 0.06, Math.cos(a) * 0.06, 0, 0, 0, false); }
      add(w, discG, M.disc, -sx * 0.0, 0, 0);
      add(w, roundBox(0.07, 0.1, 0.09, 0.02), M.caliper, sx * 0.02, 0.1, z > 0 ? -0.06 : 0.06);
    }
    if (burnt) g.rotation.z = 0.025;
    g.traverse(o => { if (o.isMesh && o.material === M.glass) o.renderOrder = 2; });
    return g;
  }
  return { sedan };
}
