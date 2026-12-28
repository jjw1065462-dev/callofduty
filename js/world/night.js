// 밤 + 비 분위기: 하늘(구름·도시 불빛·번개), 가로등(빛·후광·빛기둥), 젖은 바닥(물웅덩이·빗방울 파문),
// 바닥에 길게 비친 불빛, 네온 간판·불 켜진 창문, 비·물튀김, 1인칭 팔 조명(가까운 가로등 따라감)
import * as THREE from 'three';
import { device, LITE } from '../settings.js';

export const LAMP_COLOR = 0xffb769;
export const U = { uTime: { value: 0 }, uFlash: { value: 0 } };

export const NOISE_GLSL = `
float nh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(nh(i), nh(i + vec2(1.0, 0.0)), f.x), mix(nh(i + vec2(0.0, 1.0)), nh(i + vec2(1.0, 1.0)), f.x), f.y); }
float puddleMask(vec2 xz) {
  float n = vnoise(xz * 0.12) * 0.58 + vnoise(xz * 0.41 + 7.3) * 0.3 + vnoise(xz * 1.7 + 3.1) * 0.12;
  return smoothstep(0.54, 0.66, n);
}`;

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// 둥근 빛 번짐 텍스처
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const [c, x] = canvas(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.08, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.28)'); g.addColorStop(0.55, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

// ───── 젖은 재질: 어두워지고 매끈해짐. 물웅덩이는 거울처럼 + 빗방울 파문 ─────
export function makeWet(mat, { puddles = 1, dark = 0.6, rough = 0.5 } = {}) {
  if (!mat || mat.userData.wet) return mat;
  mat.userData.wet = true;
  const P = puddles.toFixed(3), D = dark.toFixed(3), R = rough.toFixed(3);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWetPos; varying float vWetUp;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wetWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wetWP = instanceMatrix * wetWP;
        #endif
        vWetPos = (modelMatrix * wetWP).xyz;
        vWetUp = normalize(mat3(modelMatrix) * objectNormal).y;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWetPos; varying float vWetUp; uniform float uTime;\n' + NOISE_GLSL)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float wetP = puddleMask(vWetPos.xz) * step(0.7, vWetUp) * ${P};
        diffuseColor.rgb *= mix(${D}, ${D} * 0.55, wetP);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(max(roughnessFactor * ${R}, 0.42), 0.2, wetP);`)
      .replace('#include <normal_fragment_maps>', `vec3 wetGeoN = normal;
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, wetGeoN, wetP * 0.93));
        if (wetP > 0.01) {
          vec2 rip = vec2(0.0);
          for (int k = 0; k < 2; k++) {
            vec2 rp = vWetPos.xz * 3.1 + float(k) * 0.5;
            vec2 cc = floor(rp) + float(k) * 17.0; vec2 fr = fract(rp) - 0.5;
            float t = fract(uTime * 0.9 + nh(cc));
            vec2 dv = fr - (vec2(nh(cc + 3.1), nh(cc + 7.7)) - 0.5) * 0.45;
            float d = length(dv) + 1e-4, e = d - t * 0.32;
            float on = step(0.45, nh(cc + floor(uTime * 0.9 + nh(cc)) * 1.37));
            rip += dv / d * sin(e * 90.0) * exp(-e * e * 900.0) * (1.0 - t) * (1.0 - t) * on;
          }
          normal = normalize(normal + (viewMatrix * vec4(rip.x, 0.0, rip.y, 0.0)).xyz * 0.12 * wetP);
        }`);
  };
  mat.customProgramCacheKey = () => `wet:${P}:${D}:${R}`;
  mat.needsUpdate = true;
  return mat;
}

// ───── 불 켜진 창문 / 상점 유리 ─────
const litCache = {};
export function litWindowMats() {
  if (litCache.win) return litCache.win;
  const variants = [
    (x, w, h) => { // 따뜻한 방 + 커튼
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd8a0'); g.addColorStop(0.6, '#c98d4c'); g.addColorStop(1, '#5a3a1e');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(60,30,18,.75)'; x.fillRect(0, 0, w * 0.22, h); x.fillRect(w * 0.8, 0, w * 0.2, h);
      x.fillStyle = 'rgba(30,18,10,.55)'; x.fillRect(w * 0.35, h * 0.62, w * 0.35, h * 0.38);
    },
    (x, w, h) => { // 블라인드 (형광등)
      x.fillStyle = '#d8e6f0'; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(40,50,60,.5)'; for (let y = 0; y < h; y += 7) x.fillRect(0, y, w, 3);
      x.fillStyle = 'rgba(20,25,30,.6)'; x.fillRect(w * 0.55, h * 0.55, w * 0.45, h * 0.45);
    },
    (x, w, h) => { // 어두운 방에 TV 불빛
      x.fillStyle = '#0c1220'; x.fillRect(0, 0, w, h);
      const g = x.createRadialGradient(w * 0.6, h * 0.7, 2, w * 0.6, h * 0.7, w * 0.7); g.addColorStop(0, '#5a86ff'); g.addColorStop(1, 'rgba(20,30,70,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    },
    (x, w, h) => { // 주황 전구 + 화분 그림자
      const g = x.createRadialGradient(w * 0.5, h * 0.15, 2, w * 0.5, h * 0.2, h); g.addColorStop(0, '#ffe2a8'); g.addColorStop(1, '#6b3d16');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(15,12,8,.8)'; x.beginPath(); x.ellipse(w * 0.25, h * 0.75, w * 0.12, h * 0.25, 0, 0, 7); x.fill();
    },
  ];
  litCache.win = variants.map((draw, i) => {
    const [c, x] = canvas(64, 64); draw(x, 64, 64);
    x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 2; x.strokeRect(32, 0, 0.1, 64); x.strokeRect(0, 32, 64, 0.1);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.12, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: i === 2 ? 2.2 : 1.5, name: 'litWin' + i });
  });
  return litCache.win;
}
// 상점 안 (형광등 + 진열대). 상점 유리는 UV가 미터 단위(3.8 × 2.55, 가운데 원점)
export function shopGlassMat() {
  if (litCache.shop) return litCache.shop;
  const [c, x] = canvas(256, 172);
  const g = x.createLinearGradient(0, 0, 0, 172); g.addColorStop(0, '#f4fbff'); g.addColorStop(0.35, '#b8c8cf'); g.addColorStop(1, '#5d6a70');
  x.fillStyle = g; x.fillRect(0, 0, 256, 172);
  const cols = ['#d84a3a', '#f0c040', '#3a8ad8', '#58b060', '#e8e0d0', '#a050c0'];
  let s = 7; const r = () => ((s = s * 16807 % 2147483647) / 2147483647);
  for (const y of [70, 100, 130]) {
    x.fillStyle = '#3c4246'; x.fillRect(10, y + 22, 236, 4);
    for (let px = 14; px < 240; px += 7 + r() * 5) { x.fillStyle = cols[Math.floor(r() * cols.length)]; const hh = 10 + r() * 12; x.fillRect(px, y + 22 - hh, 5 + r() * 3, hh); }
  }
  x.fillStyle = '#ffffff'; for (const px of [30, 110, 190]) x.fillRect(px, 8, 46, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / 3.8, 1 / 2.55); t.offset.set(0.5, 0.5);
  litCache.shop = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.08, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.6, name: 'shopLit' });
  return litCache.shop;
}

// ───── 네온 간판 ─────
const SIGNS = [
  ['PIER DINER 24 HR', '#ffd84a'], ['HARBOR MART 24', '#36ff9a'], ['HARLAN FREIGHT', '#38c8ff'], ['FRESH CATCH SEAFOOD', '#ff3a4c'],
  ['WINGS & BEER', '#ffae1c'], ['KARAOKE BAR', '#ff4ed6'], ['SHIP CHANDLER', '#7cd8ff'], ['HOTEL MARINA', '#ff5a7a'],
];
function signTexture(text, color, H = 52) {   // H: 그림 높이 (간판 비율에 맞춤 → 글자가 안 늘어남)
  const [c, x] = canvas(512, H), k = H / 52;
  x.fillStyle = '#07080a'; x.fillRect(0, 0, 512, H);
  x.shadowColor = color; x.shadowBlur = 14; x.strokeStyle = color; x.lineWidth = 3;
  x.strokeRect(8, 6, 496, H - 12);
  x.font = 'bold ' + Math.min(34 * k, 58).toFixed(0) + 'px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = color; x.fillText(text, 256, 28 * k); x.fillText(text, 256, 28 * k);
  x.shadowBlur = 0; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(text, 256, 28 * k);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ───── 밤 연출 전체 ─────
export class Night {
  // lamps: [{head:Vector3, shadow}], signs: [{x,y,z,ry,n:[nx,nz]}], extraLights(번쩍이는 경고등 등)
  // indoor(p): 카메라가 지붕 아래(실내)면 true → 비를 끔
  constructor(scene, { lamps, signs = [], quality, light, ground = () => 0, quayZ = -36, waterY = -1.6, indoor = null, roofs = null, thick = false }) {
    this.thick = thick; this.indoor = indoor; this.roofs = roofs;   // roofs: [{x0,x1,z0,z1,h}] 지붕 밑으로는 비가 안 떨어짐 (이야기 맵)
    this.quayZ = quayZ; this.waterY = waterY;
    this.scene = scene; this.light = light; this.quality = quality; this.ground = ground;
    this.lamps = lamps; this.sources = [];
    this.flashT = 0; this.nextBolt = 14 + Math.random() * 12; this.bolt = null;
    this.buildLamps();
    this.buildSigns(signs);
    this.buildStreaks();
    this.buildRain();
  }

  buildLamps() {
    const { scene, quality } = this;
    const halo = new THREE.SpriteMaterial({ map: glowTexture(), color: LAMP_COLOR, blending: THREE.AdditiveBlending, depthWrite: false, fog: !!this.thick, transparent: true });   // thick: 짙은 안개 — 먼 등은 흐려짐
    const coneGeo = new THREE.ConeGeometry(3.4, 7.5, 24, 1, true); coneGeo.translate(0, -3.75, 0);
    const coneMat = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uCol: { value: new THREE.Color(LAMP_COLOR) } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vA;
        void main() { vY = 1.0 + position.y / 7.5; vA = vec2(atan(position.x, position.z), position.y);
          vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vA;
        ${NOISE_GLSL}
        void main() {
          float f = abs(dot(normalize(vN), normalize(vV)));
          float rain = 0.55 + 0.9 * smoothstep(0.55, 0.9, vnoise(vec2(vA.x * 26.0, vA.y * 3.0 + uTime * 22.0)));
          float a = pow(clamp(f, 0.0, 1.0), 2.2) * pow(clamp(vY, 0.0, 1.0), 1.6) * 0.07 * rain;   // 음수 거듭제곱 = NaN (아이패드 GPU) → 빛 번짐이 화면 전체를 검게 만듦
          gl_FragColor = vec4(uCol, a);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    // 실제 광원(SpotLight)은 POOL 개까지만: 가로등이 그보다 많으면(캠페인 맵) 카메라에 가까운 가로등에 광원을 옮겨 붙임
    // (광원 수가 바뀌면 셰이더를 다시 만들어야 해서 개수는 고정)
    // 터치 기기(아이패드) 보통·낮음: 6개 (픽셀마다 광원 수만큼 계산 → 보급형 GPU에서 가장 무거운 부분)
    const POOL = LITE && quality !== 'high' ? 4 : device.isTouch && quality !== 'high' ? 6 : 12;   // 아이패드판: 4개
    this.dynamicPool = this.lamps.length > POOL;
    let shadows = quality === 'high' ? 4 : 0;
    this.spots = []; this.lampVis = [];
    const n = Math.min(this.lamps.length, POOL);
    for (let i = 0; i < n; i++) {
      const l = this.lamps[i], s = new THREE.SpotLight(0xffffff, 1, 1, 1, 0.8, 1.7);
      const cast = this.dynamicPool ? shadows > 0 : (l.shadow && shadows > 0);
      if (cast) {
        shadows--; s.castShadow = true; s.shadow.mapSize.set(512, 512);
        s.shadow.bias = -0.0008; s.shadow.normalBias = 0.04; s.shadow.camera.near = 0.6;
        s.shadow.autoUpdate = false; s.shadow.needsUpdate = true;   // 차례로 갱신 (shadowTurn)
      }
      scene.add(s, s.target); this.spots.push(s);
      this.assign(s, l);
    }
    this.poolT = 0;
    for (const l of this.lamps) {
      // power: 세기 배율(높은 조명탑은 멀리서 비추므로 큼), h: 바닥에서 높이, color, indoor: 실내 천장등 (원뿔·큰 번짐 없음)
      const hk = (l.h || 7.6) / 7.6, lc = l.color || LAMP_COLOR;
      const sp = new THREE.Sprite(l.color ? new THREE.SpriteMaterial({ map: glowTexture(), color: lc, blending: THREE.AdditiveBlending, depthWrite: false, fog: !!this.thick, transparent: true }) : halo);
      sp.position.copy(l.head).y -= 0.12; sp.scale.setScalar(l.indoor ? 0.9 : (this.thick ? 4.6 : 3.2) * Math.sqrt(hk)); if (!l.quiet) scene.add(sp);   // quiet: 번짐 없이 빛만
      const vis = [sp];
      if (!l.indoor) {
        const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.copy(l.head).y -= 0.1; cone.scale.set(hk * 0.8, hk, hk * 0.8); cone.renderOrder = 2; scene.add(cone);
        vis.push(cone);
        this.sources.push({ p: l.head, col: new THREE.Color(lc), k: hk > 1.5 ? 1.3 : 1, w: hk > 1.5 ? 1.6 : 0.9 });
      }
      this.lampVis.push(vis);
    }
  }
  // 광원 하나를 가로등 l 에 맞춤
  assign(s, l) {
    if (s.userData.lamp === l) return;
    s.userData.lamp = l;
    const pw = l.power || 1, hk = (l.h || 7.6) / 7.6;
    s.color.set(l.color || LAMP_COLOR); s.intensity = 48 * pw;
    s.distance = l.dist || (l.indoor ? 8 : 30 * hk); s.angle = l.angle || (l.indoor ? 1.3 : 1.12);   // dist: 여러 층 건물 — 아래층까지 비치지 않게 짧게
    s.position.copy(l.head).y -= 0.1;
    if (l.aim) s.target.position.set(...l.aim); else s.target.position.set(l.head.x, l.ty ?? (l.head.y < -5 ? l.head.y - (l.h || 3) : 0), l.head.z); s.target.updateMatrixWorld();   // 지하 단지 조명은 그 층 바닥을 비춤 (ty: 비출 바닥 높이)
    if (s.castShadow) { s.shadow.camera.far = l.dist || (l.indoor ? 9 : 26 * hk); s.shadow.camera.updateProjectionMatrix(); s.shadow.needsUpdate = true; }
  }
  // 그림자 갱신 차례: 화면에 빛이 닿는 등만, 가장 가까운 등은 매번 · 나머지는 한 번에 하나씩 (등마다 장면을 한 번 더 그리므로)
  shadowTurn(cam, all = false) {
    const L = (this._cast ??= this.spots.filter(s => s.castShadow)); if (!L.length) return;
    if (all) { for (const s of L) s.shadow.needsUpdate = true; return; }
    const F = this._sf ??= new THREE.Frustum(), M = this._sm ??= new THREE.Matrix4(), S = this._ss ??= new THREE.Sphere(), on = this._son ??= [];
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); on.length = 0; let near = null, nd = Infinity;
    for (const s of L) {
      if (!(s.intensity > 0)) continue;
      S.center.copy(s.position); S.radius = s.distance || 30; if (!F.intersectsSphere(S)) continue;
      const d = s.position.distanceToSquared(cam.position); on.push(s); if (d < nd) { nd = d; near = s; }
    }
    if (!near) return;
    near.shadow.needsUpdate = true; on.splice(on.indexOf(near), 1);
    if (on.length) on[(this._st = ((this._st ?? -1) + 1)) % on.length].shadow.needsUpdate = true;
  }
  // 카메라에 가까운 가로등에 광원 배정 (그림자 광원은 그림자 표시된 가로등 먼저), 멀리 있는 번짐·원뿔은 숨김
  updatePool(cam, fwd) {
    // 가까운 순, 단 등 뒤 멀리 있는 가로등은 뒤로 미룬다 (광원 수가 적은 태블릿에서 화면 안쪽을 먼저 밝힌다)
    const ok = this.lampOk || (() => true);   // 급습: 지금 그리는 층의 등만
    const score = (l) => { if (!ok(l)) return 1e9; const dx = l.head.x - cam.x, dz = l.head.z - cam.z, d2 = l.head.distanceToSquared(cam); return fwd && d2 > 144 && dx * fwd.x + dz * fwd.z < 0 ? d2 * 4 : d2; };
    const d = this.lamps.map((l, i) => ({ l, i, d: score(l) })).sort((a, b) => a.d - b.d);
    for (let i = 0; i < this.lampVis.length; i++) { const far = this.lamps[i].head.distanceToSquared(cam) > 115 * 115; const v = !far && ok(this.lamps[i]); for (const o of this.lampVis[i]) o.visible = v; }
    const near = d.slice(0, this.spots.length), shadowSpots = this.spots.filter(s => s.castShadow), plain = this.spots.filter(s => !s.castShadow);
    const want = [...near.filter(x => x.l.shadow), ...near.filter(x => !x.l.shadow)];
    // 이미 맞는 광원은 그대로 두고 나머지만 다시 배정
    const used = new Set(), free = [];
    for (const s of [...shadowSpots, ...plain]) { const hit = want.find(x => x.l === s.userData.lamp && !used.has(x.l)); if (hit) used.add(hit.l); else free.push(s); }
    for (const x of want) if (!used.has(x.l)) { const s = free.shift(); if (!s) break; this.assign(s, x.l); used.add(x.l); }
    for (const s of this.spots) { const l = s.userData.lamp; if (l.id) s.intensity = ok(l) ? 48 * (l.power || 1) : 0; }   // 전기가 끊긴 등 (이야기 맵)
    // 비에 비치는 가로등 16개
    const out = d.filter(x => !x.l.indoor && ok(x.l)).slice(0, 16);
    this.rainU.uLamps.value.forEach((v, i) => out[i] ? v.copy(out[i].l.head) : v.set(0, -999, 0));
  }

  buildSigns(signs) {
    const pool = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const poolGeo = new THREE.PlaneGeometry(1, 1); poolGeo.rotateX(-Math.PI / 2);
    const pools = new THREE.InstancedMesh(poolGeo, pool, signs.length * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    this.flicker = null;
    signs.forEach((s, i) => {
      const [text, hex] = s.text ? [s.text, s.hex] : SIGNS[i % SIGNS.length];
      const mat = new THREE.MeshBasicMaterial({ map: signTexture(text, hex, s.h ? Math.round(512 * s.h / s.w) : 52) });
      mat.color.setScalar(2.4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w || 5.3, s.h || 0.5), mat);
      m.position.set(s.x, s.y, s.z); m.rotation.y = s.ry; this.scene.add(m);
      if (i === 1) this.flicker = mat;
      const col = new THREE.Color(hex);
      // 간판 아래 바닥에 번지는 색 빛 + 상점 유리 빛
      q.setFromAxisAngle(up, s.ry);
      // 빛 웅덩이는 벽 앞 같은 높이 바닥(인도) 안에서만: 연석 너머(차도)로 나가면 공중에 뜬 얼룩처럼 보임
      const g0 = this.ground(s.x + s.n[0] * 0.4, s.z + s.n[1] * 0.4);
      let reach = 5.6;
      for (let d = 0.6; d < 5.6; d += 0.2) if (Math.abs(this.ground(s.x + s.n[0] * d, s.z + s.n[1] * d) - g0) > 0.02) { reach = d - 0.15; break; }
      const dep = Math.min(5.5, reach + 0.2), off = dep / 2 - 0.2, dep2 = Math.min(3.4, reach + 0.1), off2 = Math.min(1.6, dep2 / 2 - 0.1);
      const gy = g0 + 0.015;
      m4.compose(new THREE.Vector3(s.x + s.n[0] * off, gy, s.z + s.n[1] * off), q, new THREE.Vector3(7.5, 1, dep));
      pools.setMatrixAt(i * 2, m4); pools.setColorAt(i * 2, col.clone().multiplyScalar(0.22));
      m4.compose(new THREE.Vector3(s.x + s.n[0] * off2 - Math.cos(s.ry) * 0.8, gy + 0.002, s.z + s.n[1] * off2 + Math.sin(s.ry) * 0.8), q, new THREE.Vector3(5, 1, dep2));
      pools.setMatrixAt(i * 2 + 1, m4); pools.setColorAt(i * 2 + 1, new THREE.Color(0.16, 0.18, 0.2));
      this.sources.push({ p: new THREE.Vector3(s.x, s.y, s.z), col, k: 0.3, w: 1.2 }); // 네온 반사 띠: 좁고 은은하게 (물체 밑까지 번지지 않게)
    });
    if (signs.length) this.scene.add(pools);
  }

  // 젖은 바닥에 길게 비친 불빛 (광원 → 카메라 방향으로 늘어난 띠)
  buildStreaks() {
    const n = this.sources.length + 48;
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime },
      vertexShader: `varying vec2 vUv; varying vec3 vWP; varying vec3 vCol;
        void main() { vUv = uv; vCol = instanceColor; vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vWP; varying vec3 vCol;
        ${NOISE_GLSL}
        void main() {
          float x = (vUv.x - 0.5) * 2.0, y = vUv.y;
          float a = exp(-x * x * 5.0) * pow(max(sin(3.14159 * clamp(y, 0.0, 1.0)), 0.0), 1.4);
          float wet = vWP.y < -1.0 ? 1.0 : puddleMask(vWP.xz);
          a *= ${this.thick ? '0.07 + 0.7 * wet' : '0.25 + 0.75 * wet'};
          a *= smoothstep(1.5, 6.0, distance(vWP.xz, cameraPosition.xz));${this.thick ? ' { float fd = distance(vWP.xz, cameraPosition.xz) * 0.034; a *= 0.6 * exp(-fd * fd); }' : ''}
          a *= 0.55 + 0.45 * vnoise(vec2(vWP.x * 4.0 + vWP.z * 1.3, vWP.z * 0.7 - uTime * 3.0));
          gl_FragColor = vec4(vCol, a);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    });
    this.streaks = new THREE.InstancedMesh(geo, mat, n);
    this.streaks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.streaks.frustumCulled = false; this.streaks.renderOrder = 1;
    this.scene.add(this.streaks);
  }
  addSource(p, col, k = 0.6, w = 1, water = false) { this.sources.push({ p, col: new THREE.Color(col), k, w, water }); }

  buildRain() {
    const q = this.quality, N = q === 'high' ? 9000 : q === 'medium' ? 6000 : 3500;
    const pos = new Float32Array(N * 4 * 3), seed = new Float32Array(N * 4 * 4), idx = [];
    for (let i = 0; i < N; i++) {
      const s = [Math.random(), Math.random(), Math.random(), Math.random()];
      const c = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]];
      for (let j = 0; j < 4; j++) { pos.set([c[j][0], c[j][1], 0], (i * 4 + j) * 3); seed.set(s, (i * 4 + j) * 4); }
      const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    geo.setIndex(idx);
    const lampArr = this.lamps.map(l => l.head.clone()); while (lampArr.length < 16) lampArr.push(new THREE.Vector3(0, -999, 0));
    this.rainU = {
      uTime: U.uTime, uFlash: U.uFlash, uBox: { value: new THREE.Vector3(32, 18, 32) },
      uVel: { value: new THREE.Vector3(1.2, -10.5, 0.6) }, uLamps: { value: lampArr.slice(0, 16) },
      uRoof: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uRoofH: { value: [-1, -1, -1, -1] }, uQuay: { value: this.quayZ },
    };
    const RF = `uniform vec4 uRoof[4]; uniform float uRoofH[4]; float open(vec3 p) { float k = 1.0; for (int i = 0; i < 4; i++) if (p.y < uRoofH[i] && p.x > uRoof[i].x && p.z > uRoof[i].y && p.x < uRoof[i].z && p.z < uRoof[i].w) k = 0.0; return k; }`;
    const mat = new THREE.ShaderMaterial({
      uniforms: this.rainU,
      vertexShader: `attribute vec4 aSeed; uniform float uTime, uFlash; uniform vec3 uBox, uVel; uniform vec3 uLamps[16]; ${RF}
        varying float vA; varying vec3 vC;
        void main() {
          vec3 vel = uVel * (0.85 + 0.3 * aSeed.w);
          vec3 p = aSeed.xyz * uBox + vel * uTime;
          vec3 o = cameraPosition - uBox * 0.5;
          p = mod(p - o, uBox) + o;
          vec3 dir = normalize(vel), toCam = normalize(cameraPosition - p);
          vec3 side = normalize(cross(dir, toCam));
          float dist = distance(p, cameraPosition);
          float len = 0.5 + 0.25 * aSeed.w;
          vec3 wp = p + side * position.x * 0.011 * (1.0 + dist * 0.04) - dir * position.y * len;
          vec3 lit = vec3(0.09, 0.1, 0.12) + vec3(0.5, 0.55, 0.7) * uFlash;
          for (int i = 0; i < 16; i++) { vec3 d = uLamps[i] - p; float r2 = dot(d, d); float down = clamp(d.y / sqrt(r2 + 1e-3), 0.0, 1.0);
            lit += vec3(1.0, 0.72, 0.42) * 2.2 * down * down / (1.0 + r2 * 0.12); }
          vC = lit;
          vA = (1.0 - position.y * 0.7) * smoothstep(0.5, 2.0, dist) * (1.0 - smoothstep(10.0, 16.0, dist)) * open(p);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main() { gl_FragColor = vec4(vC, vA * 0.55); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.rain = new THREE.Mesh(geo, mat); this.rain.frustumCulled = false; this.rain.renderOrder = 3;
    this.scene.add(this.rain);

    // 바닥 물튀김: 카메라 주변 무작위 위치에서 작은 왕관 모양이 번졌다 사라짐
    const M = q === 'low' ? 300 : 700;
    const sp = new Float32Array(M * 3), ss = new Float32Array(M * 4);
    for (let i = 0; i < M; i++) ss.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aSeed', new THREE.BufferAttribute(ss, 4));
    this.splashU = { uTime: U.uTime, uScale: { value: 600 }, uLamps: this.rainU.uLamps, uRoof: this.rainU.uRoof, uRoofH: this.rainU.uRoofH, uQuay: this.rainU.uQuay };
    const smat = new THREE.ShaderMaterial({
      uniforms: this.splashU,
      vertexShader: `attribute vec4 aSeed; uniform float uTime, uScale, uQuay; uniform vec3 uLamps[16]; varying float vT; varying vec3 vC; ${RF}
        ${NOISE_GLSL}
        void main() {
          float cyc = uTime * (1.6 + aSeed.w) + aSeed.z * 10.0; float n = floor(cyc); vT = fract(cyc);
          vec2 r = vec2(nh(aSeed.xy * 97.0 + n), nh(aSeed.yx * 61.0 + n * 1.7)) - 0.5;
          vec3 p = vec3(cameraPosition.x + r.x * 22.0, 0.0, cameraPosition.z + r.y * 22.0);
          p.y = p.z < uQuay ? -1.58 : 0.02;
          vec3 lit = vec3(0.08, 0.09, 0.1);
          for (int i = 0; i < 16; i++) { vec3 d = uLamps[i] - p; lit += vec3(1.0, 0.72, 0.42) * 1.5 / (1.0 + dot(d, d) * 0.1); }
          vC = lit * open(p);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_PointSize = uScale * (0.012 + vT * 0.018) / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vT; varying vec3 vC;
        void main() { vec2 d = gl_PointCoord - 0.5; d.y *= 2.2; float r = length(d) * 2.0;
          float a = smoothstep(1.0, 0.2, r) * (1.0 - vT) * (1.0 - vT);
          gl_FragColor = vec4(vC, a * 0.22); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.splash = new THREE.Points(sg, smat); this.splash.frustumCulled = false;
    this.scene.add(this.splash);
  }

  setPixelScale(h) { if (this.splashU) this.splashU.uScale.value = h * 0.9; }

  // 번개: 하늘·달빛이 두세 번 번쩍, 잠시 뒤 천둥
  lightning(audio) {
    this.bolt = { t: 0, seq: [[0, 1], [0.07, 0.15], [0.14, 0.8], [0.22, 0.05], [0.3, 0.45], [0.55, 0]] };
    const far = Math.random();
    audio?.thunder?.(0.7 + far * 2.8, far);
  }

  update(dt, camera, { audio, vm, muzzle = 0 } = {}) {
    U.uTime.value += dt;
    if (this.dynamicPool && (this.poolT -= dt) <= 0) { this.poolT = 0.3; this.updatePool(camera.position, camera.getWorldDirection(this._fwd || (this._fwd = new THREE.Vector3()))); }
    if (this.indoor) { const inside = this.indoor(camera.position); this.rain.visible = this.splash.visible = !inside; }
    if (this.roofs) this.roofs.forEach((r, i) => { this.rainU.uRoof.value[i].set(r.x0, r.z0, r.x1, r.z1); this.rainU.uRoofH.value[i] = r.h; });
    // 번개
    this.nextBolt -= dt;
    if (this.nextBolt <= 0) { this.lightning(audio); this.nextBolt = 20 + Math.random() * 30; }
    let f = 0;
    if (this.bolt) {
      const b = this.bolt; b.t += dt;
      for (const [t, v] of b.seq) if (b.t >= t) f = v;
      if (b.t > 0.6) this.bolt = null;
    }
    U.uFlash.value = f;
    this.light.flash(f);
    // 고장 난 네온
    if (this.flicker) { const t = U.uTime.value; const on = (Math.sin(t * 13) + Math.sin(t * 7.3) > -0.6) || (t % 5 > 1.2); this.flicker.color.setScalar(on ? 2.4 : 0.35); }

    // 바닥 반사 띠
    const cam = camera.position, m4 = this.streaks, mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
    let n = 0;
    for (const s of this.sources) {
      const vx = cam.x - s.p.x, vz = cam.z - s.p.z, D = Math.hypot(vx, vz);
      const eyeH = Math.max(0.3, cam.y - this.ground(cam.x, cam.z));
      const ux = vx / D, uz = vz / D, h = s.p.y;
      if (s.water) { // 바다 위: 광원 밑에서 안벽까지 물결에 길게 일렁이는 기둥
        const tq = (this.quayZ - 0.6 - s.p.z) / uz;
        if (!(uz > 0.05) || tq <= 1) continue;
        const L = Math.min(tq, 70);
        P.set(s.p.x + ux * L / 2, this.waterY + 0.03, s.p.z + uz * L / 2);
        q.setFromAxisAngle(up, Math.atan2(ux, uz)); S.set(s.w * 1.4, 1, L);
        mtx.compose(P, q, S); m4.setMatrixAt(n, mtx);
        col.copy(s.col).multiplyScalar(s.k * 1.3); m4.setColorAt(n, col);
        if (++n >= m4.instanceMatrix.count) break;
        continue;
      }
      if (D < 2.5 || D > 70) continue;
      const r = D * h / (h + eyeH);
      const len = Math.min(16, Math.max(2.5, D * 0.45)), px = s.p.x + ux * r, pz = s.p.z + uz * r;
      P.set(px, this.ground(px, pz) + 0.02, pz);
      q.setFromAxisAngle(up, Math.atan2(ux, uz));
      S.set(s.w * (0.7 + D * 0.012), 1, len);
      mtx.compose(P, q, S); m4.setMatrixAt(n, mtx);
      const fade = Math.min(1, (D - 2.5) / 3) * (1 - Math.max(0, (D - 40) / 30));
      col.copy(s.col).multiplyScalar(s.k * fade * 1.6); m4.setColorAt(n, col);
      if (++n >= m4.instanceMatrix.count) break;
    }
    m4.count = n; m4.instanceMatrix.needsUpdate = true; m4.instanceColor.needsUpdate = true;

    // 1인칭 팔·총 조명: 가까운 가로등 방향과 세기를 따라감 (가로등 밑을 지나가면 손이 밝아짐)
    if (vm) {
      const dir = new THREE.Vector3(), tmp = new THREE.Vector3(); let tot = 0;
      for (const l of this.lamps) {
        if (l.id && this.lampOk && !this.lampOk(l)) continue;
        tmp.copy(l.head).sub(cam); const d2 = tmp.lengthSq(), d = Math.sqrt(d2);
        const cosA = tmp.y / d, spot = THREE.MathUtils.smoothstep(cosA, Math.cos(1.12), Math.cos(0.25));
        const e = 55 * (l.power || 1) * spot / Math.pow(d, 1.7);
        dir.addScaledVector(tmp, e / d); tot += e;
      }
      const inv = camera.quaternion.clone().invert();
      if (tot > 0.001) vm.key.position.copy(dir.normalize().applyQuaternion(inv));
      vm.key.intensity = Math.min(2.4, 0.08 + tot * 1.3);
      vm.hemi.intensity = 0.22 + (this.light.amb || 0) * 0.35 + f * 1.5;
      vm.rim.intensity = 0.35 + f * 2;
      vm.flash.intensity = muzzle * 0.25;
    }
  }
}
