// 실사 PBR 텍스처 세트 (Poly Haven, CC0) 로더
// assets/tex/<이름>/{diff,nor,arm}.jpg   arm = R: AO, G: 거칠기, B: 금속성
import * as THREE from 'three';
import { device } from '../settings.js';

const BASE = new URL('../../assets/tex/', import.meta.url).href;
// 화면을 가장 넓게 차지하는 재질(부두 바닥·컨테이너): 터치 기기에서도 원본 1024 그대로
const HERO = new Set(['hangar_concrete_floor', 'container_paint']);   // v0.7.34: 4종 → 2종 (아이패드 메모리)

export class PBRLibrary {
  constructor(renderer, { anisotropy = 8, quality = 'medium', slim = false } = {}) {
    this.loader = new THREE.TextureLoader();
    this.aniso = Math.min(anisotropy, renderer.capabilities.getMaxAnisotropy());
    this.quality = quality;
    // 터치 기기(높음 제외): 1024 사진 텍스처를 512로 줄여 올림 → GPU 메모리 1/4 (보급형 아이패드)
    this.maxSize = device.isTouch && quality !== 'high' ? 512 : quality === 'low' ? 512 : 0;
    // slim(급습 실내): 요철·재질 그림만 반으로 (색 그림은 그대로라 거의 티 안 남) → 맵마다 다른 질감·가구 묶음을 더 써도 메모리는 비슷
    this.auxMax = this.maxSize || (slim ? 512 : 0);
    this.tex = new Map(); this.mats = new Map();
    this.pending = [];
    // 터치 기기: GPU에 올린 뒤 CPU 쪽 그림 사본을 버림 (사진·캔버스 수십 장 = 수십 MB, 아이패드 메모리 부족 → 탭 튕김)
    this.release = device.isTouch;
  }
  // 올라간 직후 한 번: 그림을 1×1 로 바꿔 메모리 해제 (다시 올릴 일 없음: 그래픽 문맥을 잃으면 페이지를 새로 불러옴)
  dropAfterUpload(t, canvas = false) {
    if (!this.release) return;
    t.onUpdate = () => {
      t.onUpdate = null;
      if (canvas) { t.image.width = t.image.height = 1; return; }
      const c = document.createElement('canvas'); c.width = c.height = 1; t.image = c;
    };
  }
  texture(name, kind, srgb) {
    const key = name + '/' + kind;
    if (!this.tex.has(key)) {
      const max = HERO.has(name) && !(this.auxMax && !this.maxSize) ? 0 : kind === 'diff' ? this.maxSize : this.auxMax;   // 화면을 넓게 차지하는 재질은 줄이지 않음
      const t = this.loader.load(BASE + key + '.jpg', (t) => {
        this.dropAfterUpload(t);
        const im = t.image; if (!max || !im || Math.max(im.width, im.height) <= max) return;
        const k = max / Math.max(im.width, im.height), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        t.image = c; t.needsUpdate = true;
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      this.tex.set(key, t);
    }
    return this.tex.get(key);
  }
  // repeat: 1m 당 반복 횟수 (UV는 미터 단위). tint: 색 곱하기. normal: 노멀 세기
  get(name, { repeat = [1, 1], tint = 0xffffff, normal = 1, rough = 1, metal = 0, ao = 1, noColor = false } = {}) {
    const key = JSON.stringify([name, repeat, tint, normal, rough, metal, ao, noColor]);
    if (this.mats.has(key)) return this.mats.get(key);
    const rep = (t) => { const c = t.clone(); c.repeat.set(repeat[0], repeat[1]); c.needsUpdate = true; return c; };
    const m = new THREE.MeshStandardMaterial({
      color: tint, roughness: rough, metalness: metal,
      normalMap: rep(this.texture(name, 'nor')), normalScale: new THREE.Vector2(normal, normal),
      roughnessMap: rep(this.texture(name, 'arm')), aoMap: ao > 0 ? rep(this.texture(name, 'arm')) : null, aoMapIntensity: ao,
    });
    if (!noColor) m.map = rep(this.texture(name, 'diff', true));
    if (metal > 0) m.metalnessMap = m.roughnessMap;
    m.name = name;
    this.mats.set(key, m);
    return m;
  }
  // 배경 건물 외벽: 사진 벽면 + 창문 4칸 × 2층 (12m × 6.4m 한 장). 유리는 매끈해서 하늘이 비침
  // gate: 창마다 따로 켜고 끔 (셰이더에서 창 칸·벽면마다 해시) → 같은 재질을 여러 건물이 나눠 써도 불빛 무늬가 반복되지 않음
  facade(set, { tileM = 2, tint = 0xffffff, seed = 1, gate = 0 } = {}) {
    const key = 'facade:' + set + ':' + seed + ':' + tint + ':' + gate;
    if (this.mats.has(key)) return this.mats.get(key);
    const W = 1024, H = 546, px = W / 12;
    // 터치 기기(높음 제외): 절반 해상도 캔버스에 같은 좌표로 그림 (벽면 20장 → GPU 약 45MB 절약)
    const S = this.maxSize ? 0.5 : 1;
    const mk = () => { const c = document.createElement('canvas'); c.width = W * S; c.height = Math.round(H * S); const x = c.getContext('2d'); x.scale(S, S); return [c, x]; };
    const [cm, xm] = mk(), [cn, xn] = mk(), [cr, xr] = mk(), [ce, xe] = mk();
    const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    // 밤: 불 켜진 창문은 스스로 빛남 (emissiveMap)
    const mat = new THREE.MeshStandardMaterial({ map: T(cm, true), normalMap: T(cn), roughnessMap: T(cr), roughness: 1, metalness: 0, color: tint, emissive: 0xffffff, emissiveMap: T(ce, true), emissiveIntensity: 1.3 });
    let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    const win = [];
    for (let fy = 0; fy < 2; fy++) for (let fx = 0; fx < 4; fx++) win.push({ x: (fx * 3 + 0.8) * px, y: (fy * 3.2 + 0.75) * px, w: 1.4 * px, h: 1.65 * px, k: rnd() });
    const draw = (imgD, imgN) => {
      const t = tileM * px;
      for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) { xm.drawImage(imgD, x, y, t, t); xn.drawImage(imgN, x, y, t, t); }
      xr.fillStyle = '#e4e4e4'; xr.fillRect(0, 0, W, H);
      for (let fy = 0; fy < 2; fy++) { // 층 슬래브 띠
        const y = (fy * 3.2 + 3.05) * px;
        xm.fillStyle = 'rgba(40,38,36,.28)'; xm.fillRect(0, y, W, 0.15 * px);
        xm.fillStyle = 'rgba(255,255,255,.12)'; xm.fillRect(0, y - 0.02 * px, W, 0.04 * px);
      }
      for (const w of win) {
        const { x, y, w: ww, h } = w;
        xm.fillStyle = 'rgba(0,0,0,.35)'; xm.fillRect(x - 5, y - 4, ww + 10, h + 9);
        const curtain = w.k > 0.75, broken = w.k > 0.66 && w.k <= 0.75, lit = gate ? false : w.k < 0.34, glow = gate ? !broken : lit;
        const g = xm.createLinearGradient(x, y, x, y + h);
        if (lit) { g.addColorStop(0, '#a88a58'); g.addColorStop(1, '#6a5232'); }
        else { g.addColorStop(0, '#7d8e9c'); g.addColorStop(0.45, '#33404b'); g.addColorStop(1, '#1b2228'); }
        xm.fillStyle = g; xm.fillRect(x, y, ww, h);
        if (curtain) { xm.fillStyle = 'rgba(190,175,150,.85)'; xm.fillRect(x + 4, y + 4, ww * 0.42, h - 8); xm.fillRect(x + ww * 0.62, y + 4, ww * 0.38 - 4, h - 8); }
        if (broken) { xm.fillStyle = 'rgba(8,8,8,.85)'; xm.fillRect(x + 6, y + 6, ww / 2 - 10, h * 0.5); }
        xm.strokeStyle = '#cfcac0'; xm.lineWidth = 5; xm.strokeRect(x, y, ww, h);
        xm.fillStyle = '#cfcac0'; xm.fillRect(x + ww / 2 - 2, y, 4, h); xm.fillRect(x, y + h * 0.36, ww, 4);
        xm.fillStyle = '#b9b3a8'; xm.fillRect(x - 8, y + h + 3, ww + 16, 0.1 * px);   // 창턱
        xn.fillStyle = 'rgb(128,128,255)'; xn.fillRect(x, y, ww, h);
        if (glow) {
          const ge = xe.createLinearGradient(x, y, x, y + h); const cool = gate ? (w.k * 7) % 1 < 0.22 : w.k < 0.08;
          ge.addColorStop(0, cool ? '#cfe0f0' : '#ffd49a'); ge.addColorStop(1, cool ? '#5a6a80' : '#8a5a2a');
          xe.fillStyle = ge; xe.fillRect(x, y, ww, h);
          if (curtain || w.k > 0.2) { xe.fillStyle = 'rgba(0,0,0,.6)'; xe.fillRect(x, y, ww * 0.3, h); }
          xe.fillStyle = '#000'; xe.fillRect(x + ww / 2 - 2, y, 4, h); xe.fillRect(x, y + h * 0.36, ww, 4);
        }
        xr.fillStyle = broken || curtain ? '#9a9a9a' : '#1c1c1c'; xr.fillRect(x, y, ww, h);
        xr.fillStyle = '#8a8a8a'; xr.fillRect(x + ww / 2 - 2, y, 4, h);
      }
      for (const t of [mat.map, mat.normalMap, mat.roughnessMap, mat.emissiveMap]) { t.needsUpdate = true; this.dropAfterUpload(t, true); }
    };
    const load = (u) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
    this.pending.push(Promise.all([load(BASE + set + '/diff.jpg'), load(BASE + set + '/nor.jpg')]).then(([d, n]) => draw(d, n)).catch(() => {}));
    xe.fillStyle = '#000'; xe.fillRect(0, 0, W, H);
    xm.fillStyle = '#8a857c'; xm.fillRect(0, 0, W, H); xn.fillStyle = 'rgb(128,128,255)'; xn.fillRect(0, 0, W, H);
    if (gate) {
      const LIT = gate.toFixed(3);
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFacWP;')
          .replace('#include <project_vertex>', '#include <project_vertex>\n  vFacWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFacWP;')
          .replace('#include <emissivemap_fragment>', `
          #ifdef USE_EMISSIVEMAP
            vec4 emissiveColor = texture2D(emissiveMap, vEmissiveMapUv);
            vec3 fN = abs(normalize(cross(dFdx(vFacWP), dFdy(vFacWP))));
            float fPlane = fN.x > 0.5 ? floor(vFacWP.x + 0.5) + 311.0 : floor(vFacWP.z + 0.5);
            float fSide = step(0.0, vFacWP.x) * 2.0 + step(0.0, vFacWP.z);
            vec2 fCell = floor(vEmissiveMapUv * vec2(4.0, 2.0) + 0.01);
            float fH = fract(sin(dot(fCell + vec2(fPlane * 0.37, fSide * 5.3), vec2(12.9898, 78.233))) * 43758.5453);
            float fH2 = fract(fH * 91.7);
            emissiveColor.rgb *= step(fH, ${LIT}) * (0.55 + 0.7 * fH2);
            totalEmissiveRadiance *= emissiveColor.rgb;
          #endif`);
      };
      mat.customProgramCacheKey = () => 'facadeGate' + LIT;
    }
    this.mats.set(key, mat);
    return mat;
  }
  // 색은 직접 주고, 질감(노멀/거칠기)만 사진 텍스처에서 가져옴
  detail(name, color, opts = {}) { return this.get(name, { ...opts, tint: color, noColor: true }); }
}
