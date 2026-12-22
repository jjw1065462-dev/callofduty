// 대원 선택 화면: 캐릭터 시트의 정면 그림을 레이어(몸통·다리 / 머리 / 왼팔 / 오른팔)로 나눠서 숨 쉬듯 자연스럽게 움직임
// 레이어 그림과 위치는 tools/op_layers.py 가 만든 assets/ops/*.webp · ops.json
// 단위는 m (시트의 키 눈금으로 맞춤) → 세 대원을 같은 배율로 보여 줘서 키 차이가 그대로 보임
import * as THREE from 'three';
import { loadOpsMeta } from '../meta/operators.js';

const VIEW_H = 2.3;
// 대원 서는 자리 (화면 가로 비율): 왼쪽 목록 · 오른쪽 상세 칸을 뺀 가운데
const this_cx = (w) => { const l = Math.min(380, w * 0.42), r = Math.min(370, w * 0.32) + 24; return Math.min(0.62, Math.max(0.4, (l + (w - r)) / 2 / w)); };   // 화면 세로에 담는 높이 (m): 2.05m 거구 대원도 머리 위 여백이 남게

export function createOperatorStage(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, VIEW_H, 0, -10, 10);
  const loader = new THREE.TextureLoader();
  const mkU = () => ({ breath: { value: 0 }, lift: { value: 0.007 }, chestY: { value: 1.3 }, waistY: { value: 1.0 }, chestW: { value: 0.2 } });
  // 발밑 그림자: 가운데가 진한 타원 (그림을 붙인 판이라 조명 없이도 땅에 선 느낌)
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 32, 0, 128, 32, 128); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.45, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.setTransform(1, 0, 0, 0.25, 0, 24); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const figs = new Map();   // key → Promise<{ group, mats, parts }>
  let cur = null, fading = [], running = false, raf = 0, t0 = performance.now(), want = null, last = 0, onMark = null;

  const tex = (url) => new Promise((ok, no) => loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
  // 몸통 레이어: 가슴이 살짝 넓어지고 위몸이 들림 (허리 아래 · 다리는 그대로)
  const bodyWarp = (m, U) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float breath, lift, chestY, waistY, chestW;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        float up = smoothstep(waistY, chestY, wp.y);
        float ch = exp(-pow((wp.y - chestY) / chestW, 2.0));
        transformed.x *= 1.0 + breath * 0.014 * ch;
        transformed.y += breath * lift * up / max(modelMatrix[1][1], 1e-4);`);
    };
    m.customProgramCacheKey = () => 'opBody';
  };

  async function build(key) {
    const all = await loadOpsMeta(), M = all[key];
    const names = ['body', 'armL', 'armR', 'head'];
    const maps = await Promise.all(names.map(n => tex(`assets/ops/${key}_${n}.webp`)));
    const s = 1 / M.ppm, cx = (M.box[0] + M.box[2]) / 2, foot = M.box[3];
    const P = (x, y) => new THREE.Vector2((x - cx) * s, (foot - y) * s);   // 그림 픽셀 → m (발바닥 = 0, 위가 +)
    const group = new THREE.Group(), root = new THREE.Group(), mats = [], parts = {}, U = mkU();
    root.add(group);
    names.forEach((n, i) => {
      const [x0, y0, x1, y1] = M.layers[n], c = P((x0 + x1) / 2, (y0 + y1) / 2);
      const g = new THREE.PlaneGeometry((x1 - x0) * s, (y1 - y0) * s, n === 'body' ? 8 : 1, n === 'body' ? 48 : 1);
      const mat = new THREE.MeshBasicMaterial({ map: maps[i], transparent: true, depthTest: false, depthWrite: false, opacity: 0 });
      if (n === 'body') bodyWarp(mat, U);
      mats.push(mat);
      const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = i;
      // 회전 중심(어깨 · 목)에 피벗을 두고 그 아래에 그림을 붙임
      const pv = n === 'head' ? P(...M.neck) : n === 'armL' ? P(...M.shoulderL) : n === 'armR' ? P(...M.shoulderR) : new THREE.Vector2(0, 0);
      const pivot = new THREE.Group(); pivot.position.set(pv.x, pv.y, 0); mesh.position.set(c.x - pv.x, c.y - pv.y, 0);
      pivot.add(mesh); group.add(pivot); parts[n] = pivot; pivot.userData.base = pv.clone();
    });
    const armpit = (foot - M.armpit) * s;
    const bw = (M.layers.body[2] - M.layers.body[0]) * s;
    const sm = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthTest: false, depthWrite: false, opacity: 0 });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(bw * 1.35, bw * 0.34), sm); shadow.position.y = 0.005; root.add(shadow);
    mats.push(sm);
    const f = { key, root, group, mats, parts, U, chestY: armpit - 0.06, waistY: armpit - 0.32, top: (foot - M.box[1]) * s, alpha: 0, slide: 0, phase: Math.random() * 10 };
    return f;
  }
  const get = (key) => { if (!figs.has(key)) figs.set(key, build(key).catch((e) => { console.warn('operator stage', e); figs.delete(key); return null; })); return figs.get(key); };

  // dir: 새 대원이 들어오는 방향 (+1 오른쪽에서, -1 왼쪽에서, 0 제자리에서 나타남)
  async function show(key, dir = 0) {
    want = key;
    const f = await get(key);
    if (!f || want !== key) return;
    if (cur === f) return;
    if (cur) { cur.out = -dir; fading.push(cur); }
    fading = fading.filter(x => x !== f);
    f.slide = dir * 0.35; f.out = 0;
    cur = f; if (!f.root.parent) scene.add(f.root);
  }

  function animate(f, t) {
    const T = t + f.phase, TAU = Math.PI * 2;
    const b = 0.5 - 0.5 * Math.cos(TAU * T / 4.6);                      // 들숨 0 → 1
    const sway = Math.sin(TAU * T / 7.3) * 0.0045 + Math.sin(TAU * T / 3.1) * 0.0012;   // 무게 중심 옮기기 (발 기준, 라디안)
    f.group.rotation.z = sway;
    f.U.breath.value = b; f.U.chestY.value = f.chestY; f.U.waistY.value = f.waistY;
    const lift = 0.007 * b;
    const head = f.parts.head;
    head.position.y = head.userData.base.y + lift * 1.05;
    head.rotation.z = 0.012 * Math.sin(TAU * T / 5.7 + 1.1) + 0.005 * Math.sin(TAU * T / 2.3) - sway * 0.6;
    for (const [n, side] of [['armL', -1], ['armR', 1]]) {
      const a = f.parts[n];
      a.position.y = a.userData.base.y + lift * 0.9;
      a.position.x = a.userData.base.x + side * 0.0025 * b;
      a.rotation.z = side * (0.008 * b + 0.004 * Math.sin(TAU * T / 6.1 + side)) - sway * 0.4;
    }
  }

  function frame() {
    if (!running) return;
    if (!canvas.offsetParent) { running = false; return; }   // 로비가 닫히면(게임 시작) 멈춤 → 로비로 돌아오면 setPanel 이 다시 시작
    raf = requestAnimationFrame(frame);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.floor(w * R.getPixelRatio()) || canvas.height !== Math.floor(h * R.getPixelRatio())) R.setSize(w, h, false);
    // 대원은 왼쪽 목록과 오른쪽 상세 사이 가운데. 가로·세로 같은 배율 (그림 비율 그대로)
    const a = w / h, cx = this_cx(w); cam.left = -VIEW_H * a * cx; cam.right = VIEW_H * a * (1 - cx); cam.top = VIEW_H - 0.02; cam.bottom = -0.02; cam.updateProjectionMatrix();
    const now = performance.now(), t = (now - t0) / 1000, dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (cur) {
      cur.alpha = Math.min(1, cur.alpha + dt * 3.2); cur.mats.forEach(m => { m.opacity = cur.alpha; });
      cur.slide *= Math.exp(-dt * 9); cur.root.position.x = cur.slide;     // 옆에서 미끄러져 들어옴
    }
    fading = fading.filter((f) => {
      f.alpha = Math.max(0, f.alpha - dt * 4); f.mats.forEach(m => { m.opacity = f.alpha; });
      f.root.position.x += f.out * dt * 1.2;
      if (!f.alpha) { scene.remove(f.root); return false; } return true;
    });
    // 그리는 순서: 사라지는 대원 → 지금 대원 (각자 몸통 → 팔 → 머리)
    let k = 0;
    for (const f of [...fading, cur]) if (f) { f.root.traverse(o => { if (o.isMesh) o.renderOrder = o.material.map === shadowTex ? k++ - 100 : k++; }); }
    for (const f of fading) animate(f, t);
    if (cur) animate(cur, t);
    R.render(scene, cam);
    // 키 표시 자리: 머리 꼭대기 높이 · 대원 오른쪽 (화면 픽셀, 캔버스 기준)
    if (cur && onMark) onMark((0.32 + cur.root.position.x - cam.left) / (cam.right - cam.left) * w, (cam.top - cur.top) / (cam.top - cam.bottom) * h, cur.alpha);
  }

  return {
    show,
    preload(keys) { keys.forEach(get); },
    onMark(fn) { onMark = fn; },
    start() { if (running) return; running = true; last = 0; frame(); },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
