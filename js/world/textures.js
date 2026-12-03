// 외부 이미지 없이 캔버스로 만드는 PBR용 텍스처 (나중에 CC0 텍스처로 교체 가능)
import * as THREE from 'three';

function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// 이음새 없이 반복되는 부드러운 노이즈 층
function noise(ctx, w, h, cells, alpha, r, color = '#000', light = '#fff') {
  const [s, sc] = canvas(cells, cells);
  const img = sc.createImageData(cells, cells);
  for (let i = 0; i < cells * cells; i++) { const v = r() * 255; img.data.set([v, v, v, 255], i * 4); }
  sc.putImageData(img, 0, 0);
  const [t, tc] = canvas(w * 3, h * 3);
  tc.imageSmoothingEnabled = true;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) tc.drawImage(s, x * w, y * h, w, h);
  // 밝은 부분은 light 색, 어두운 부분은 color 색으로 섞음
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(t, w, h, w, h, 0, 0, w, h);
  ctx.restore();
}
function speckle(ctx, w, h, count, r, colors, size = 1.5) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[(r() * colors.length) | 0];
    const s = size * (0.5 + r());
    ctx.fillRect(r() * w, r() * h, s, s);
  }
}
function blotch(ctx, w, h, count, r, color, minR, maxR) {
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, rad = minR + r() * (maxR - minR);
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
}
function crack(ctx, w, h, r, n, color = 'rgba(15,15,15,.75)') {
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let x = r() * w, y = r() * h, a = r() * Math.PI * 2;
    ctx.lineWidth = 0.8 + r() * 1.4;
    ctx.beginPath(); ctx.moveTo(x, y);
    const len = 12 + r() * 30;
    for (let k = 0; k < len; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 4; y += Math.sin(a) * 4; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}

const painters = {
  asphalt(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#4a4c4f'; x.fillRect(0, 0, n, n);
    noise(x, n, n, 8, 0.5, r); noise(x, n, n, 32, 0.35, r); noise(x, n, n, 128, 0.3, r);
    speckle(x, n, n, n * 14, r, ['#2c2d2f', '#67696b', '#55575a', '#3a3b3d'], n / 300);
    blotch(x, n, n, 4, r, 'rgba(20,20,22,.35)', n * 0.05, n * 0.16);
    crack(x, n, n, r, 3);
    return c;
  },
  roof(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#5d5b57'; x.fillRect(0, 0, n, n);
    noise(x, n, n, 16, 0.4, r); speckle(x, n, n, n * 20, r, ['#45433f', '#7a776f', '#6a675f'], n / 250);
    blotch(x, n, n, 6, r, 'rgba(30,30,25,.3)', n * 0.08, n * 0.2);
    return c;
  },
  concrete(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#a29e96'; x.fillRect(0, 0, n, n);
    noise(x, n, n, 6, 0.45, r); noise(x, n, n, 24, 0.3, r); noise(x, n, n, 96, 0.2, r);
    blotch(x, n, n, 8, r, 'rgba(60,55,48,.22)', n * 0.04, n * 0.14);
    for (let i = 0; i < 10; i++) { // 빗물 자국
      const sx = r() * n, sw = 4 + r() * 14, g = x.createLinearGradient(0, 0, 0, n);
      g.addColorStop(0, 'rgba(50,45,40,.18)'); g.addColorStop(1, 'rgba(50,45,40,0)');
      x.fillStyle = g; x.fillRect(sx, 0, sw, n * (0.3 + r() * 0.7));
    }
    speckle(x, n, n, n * 3, r, ['rgba(40,40,40,.5)', 'rgba(255,255,255,.25)'], n / 260);
    return c;
  },
  brick(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#8c857a'; x.fillRect(0, 0, n, n);
    const rows = 24, cols = 9, bh = n / rows, bw = n / cols, m = Math.max(1, n / 256);
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
      const off = (j % 2) * bw / 2, t = r();
      const cr = 120 + t * 45 | 0, cg = 52 + t * 25 | 0, cb = 38 + t * 18 | 0;
      x.fillStyle = `rgb(${cr},${cg},${cb})`;
      x.fillRect(i * bw + off + m, j * bh + m, bw - 2 * m, bh - 2 * m);
    }
    noise(x, n, n, 32, 0.35, r); noise(x, n, n, 128, 0.25, r);
    blotch(x, n, n, 6, r, 'rgba(30,25,20,.25)', n * 0.06, n * 0.2);
    return c;
  },
  tiles(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#6e6c68'; x.fillRect(0, 0, n, n);
    const k = 4, s = n / k, g = Math.max(1.5, n / 200);
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const t = r(); const v = 150 + t * 28 | 0;
      x.fillStyle = `rgb(${v},${v - 3},${v - 8})`; x.fillRect(i * s + g, j * s + g, s - 2 * g, s - 2 * g);
    }
    noise(x, n, n, 16, 0.35, r); noise(x, n, n, 64, 0.25, r);
    speckle(x, n, n, n * 4, r, ['rgba(40,40,40,.4)'], n / 300);
    crack(x, n, n, r, 2, 'rgba(40,40,40,.5)');
    return c;
  },
  metal(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#6b7780'; x.fillRect(0, 0, n, n);
    noise(x, n, n, 12, 0.3, r); noise(x, n, n, 64, 0.2, r);
    blotch(x, n, n, 14, r, 'rgba(130,70,30,.55)', n * 0.02, n * 0.1);
    blotch(x, n, n, 8, r, 'rgba(90,45,20,.5)', n * 0.01, n * 0.05);
    speckle(x, n, n, n * 4, r, ['rgba(120,60,25,.6)', 'rgba(50,30,20,.5)'], n / 200);
    return c;
  },
  corrugated(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#d0d0d0'; x.fillRect(0, 0, n, n);
    const k = 16, s = n / k;
    for (let i = 0; i < k; i++) {
      const g = x.createLinearGradient(i * s, 0, (i + 1) * s, 0);
      g.addColorStop(0, '#9a9a9a'); g.addColorStop(0.35, '#f2f2f2'); g.addColorStop(0.7, '#bdbdbd'); g.addColorStop(1, '#8a8a8a');
      x.fillStyle = g; x.fillRect(i * s, 0, s, n);
    }
    noise(x, n, n, 16, 0.3, r);
    blotch(x, n, n, 10, r, 'rgba(110,60,30,.45)', n * 0.02, n * 0.09);
    return c;
  },
  wood(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#8a6a45'; x.fillRect(0, 0, n, n);
    const planks = 4, ph = n / planks;
    for (let j = 0; j < planks; j++) {
      const t = r(); x.fillStyle = `rgb(${125 + t * 30 | 0},${92 + t * 22 | 0},${58 + t * 15 | 0})`;
      x.fillRect(0, j * ph + 2, n, ph - 4);
      x.strokeStyle = 'rgba(60,40,20,.35)'; x.lineWidth = 1;
      for (let g = 0; g < 14; g++) { const yy = j * ph + 4 + r() * (ph - 8); x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(n * 0.3, yy + (r() - 0.5) * 6, n * 0.6, yy + (r() - 0.5) * 6, n, yy); x.stroke(); }
    }
    x.fillStyle = '#4a3520'; for (let j = 0; j <= planks; j++) x.fillRect(0, j * ph - 2, n, 4);
    noise(x, n, n, 32, 0.25, r);
    return c;
  },
  fabric(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#b4a27c'; x.fillRect(0, 0, n, n);
    noise(x, n, n, 8, 0.4, r); noise(x, n, n, 64, 0.3, r);
    x.strokeStyle = 'rgba(80,65,40,.25)'; x.lineWidth = 1;
    for (let i = 0; i < n; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, n); x.stroke(); }
    blotch(x, n, n, 6, r, 'rgba(70,55,35,.3)', n * 0.05, n * 0.15);
    return c;
  },
  camo(n, r) {
    const [c, x] = canvas(n); x.fillStyle = '#6b6a4c'; x.fillRect(0, 0, n, n);
    for (const col of ['#4c4a34', '#8a7f5a', '#3a3a2a', '#77745a']) blotch(x, n, n, 14, r, col, n * 0.05, n * 0.13);
    noise(x, n, n, 64, 0.3, r);
    return c;
  },
  hazard(n) {
    const [c, x] = canvas(n); x.fillStyle = '#1c1c1c'; x.fillRect(0, 0, n, n);
    x.fillStyle = '#e0b021';
    for (let i = -n; i < n * 2; i += n / 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + n / 8, 0); x.lineTo(i + n / 8 - n, n); x.lineTo(i - n, n); x.fill(); }
    const r = rng(9); noise(x, n, n, 32, 0.35, r);
    return c;
  },
};

// 건물 외벽: 한 칸(3m × 3.2m)짜리 창문 타일
function facade(n, r, kind) {
  const w = n, h = Math.round(n * 3.2 / 3);
  const [c, x] = canvas(w, h);
  const base = painters[kind](n, r);
  x.drawImage(base, 0, 0, w, h);
  const px = w / 3; // 1m당 픽셀
  const wx = 0.8 * px, ww = 1.4 * px, wy = 0.75 * px, wh = 1.75 * px;
  x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(wx - 4, wy - 4, ww + 8, wh + 10);
  x.fillStyle = '#bdb8ae'; x.fillRect(wx - 10, wy + wh + 2, ww + 20, 0.09 * px); // 창틀 아래 받침
  const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
  const lit = r() < 0.12;
  g.addColorStop(0, lit ? '#6c5a3a' : '#3d4a55'); g.addColorStop(0.5, lit ? '#a08250' : '#1c242b'); g.addColorStop(1, lit ? '#5a4a30' : '#2c3740');
  x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
  x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.moveTo(wx, wy + wh * 0.6); x.lineTo(wx + ww * 0.55, wy); x.lineTo(wx + ww * 0.75, wy); x.lineTo(wx, wy + wh * 0.95); x.fill();
  x.fillStyle = '#d9d6cf'; x.fillRect(wx + ww / 2 - 3, wy, 6, wh); x.fillRect(wx, wy + wh * 0.38, ww, 5);
  x.strokeStyle = '#d9d6cf'; x.lineWidth = 6; x.strokeRect(wx, wy, ww, wh);
  if (r() < 0.25) { x.fillStyle = 'rgba(15,15,15,.75)'; x.fillRect(wx + 8, wy + 8, ww / 2 - 14, wh * 0.36 - 8); } // 깨진 유리
  return c;
}
function shopfront(n, r) {
  const w = n * 2, h = Math.round(n * 3.6 / 3); // 6m × 3.6m
  const [c, x] = canvas(w, h);
  x.drawImage(painters.concrete(n, r), 0, 0, w, h);
  const px = w / 6;
  x.fillStyle = '#2a2d30'; x.fillRect(0.3 * px, 0.35 * px, 5.4 * px, 0.6 * px); // 간판
  x.fillStyle = '#d8d3c4'; x.font = `700 ${0.34 * px}px sans-serif`; x.textBaseline = 'middle';
  x.fillText(['MARKET', 'CAFE 24', 'PHARMACY', 'HARDWARE'][(r() * 4) | 0], 0.6 * px, 0.66 * px);
  const gy = 1.15 * px, gh = 2.3 * px;
  const g = x.createLinearGradient(0, gy, 0, gy + gh);
  g.addColorStop(0, '#2a3842'); g.addColorStop(1, '#151b20');
  x.fillStyle = g; x.fillRect(0.3 * px, gy, 5.4 * px, gh);
  x.fillStyle = 'rgba(255,240,200,.08)'; x.fillRect(0.3 * px, gy + gh * 0.55, 5.4 * px, gh * 0.45);
  x.fillStyle = '#4a4e52';
  for (const fx of [0.3, 2.1, 3.9, 5.65]) x.fillRect(fx * px, gy, 0.07 * px, gh);
  x.fillRect(0.3 * px, gy, 5.4 * px, 0.06 * px);
  x.fillStyle = '#5a3a2a'; x.fillRect(4.2 * px, gy + 0.2 * px, 1.2 * px, gh - 0.2 * px); // 문
  return c;
}

export function createMaterials(renderer, quality) {
  const n = quality === 'low' ? 256 : 512;
  const aniso = Math.min(renderer.capabilities.getMaxAnisotropy(), quality === 'high' ? 8 : quality === 'medium' ? 4 : 1);
  const tex = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
    return t;
  };
  const make = (cv, opts = {}, bump = 1.2) => {
    const map = tex(cv);
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0, ...opts });
    if (bump && quality !== 'low') { m.bumpMap = map; m.bumpScale = bump; }
    return m;
  };
  const r = rng(1234);
  // u, v: 텍스처 한 장이 덮는 실제 크기(미터)
  const M = {
    asphalt: { mat: make(painters.asphalt(n, r), { roughness: 0.95 }), u: 5, v: 5 },
    roof: { mat: make(painters.roof(n, r)), u: 4, v: 4 },
    concrete: { mat: make(painters.concrete(n, r)), u: 3, v: 3 },
    concreteDark: { mat: make(painters.concrete(n, r), { color: 0x9a948a }), u: 3, v: 3 },
    brick: { mat: make(painters.brick(n, r)), u: 2.4, v: 2.4 },
    tiles: { mat: make(painters.tiles(n, r)), u: 2, v: 2 },
    metal: { mat: make(painters.metal(n, r), { roughness: 0.6, metalness: 0.35 }), u: 2, v: 2 },
    container: { mat: make(painters.corrugated(n, r), { roughness: 0.65, metalness: 0.3 }), u: 2.4, v: 2.4 },
    wood: { mat: make(painters.wood(n, r)), u: 1, v: 1 },
    fabric: { mat: make(painters.fabric(n, r), {}, 2), u: 0.8, v: 0.8 },
    camo: { mat: make(painters.camo(n, r)), u: 0.6, v: 0.6 },
    hazard: { mat: make(painters.hazard(n), { roughness: 0.7 }, 0), u: 1, v: 1 },
    facadeConcrete: { mat: make(facade(n, r, 'concrete'), {}, 0.8), u: 3, v: 3.2 },
    facadeBrick: { mat: make(facade(n, r, 'brick'), {}, 0.8), u: 3, v: 3.2 },
    shop: { mat: make(shopfront(n, r), {}, 0.5), u: 6, v: 3.6, noRepeat: true },
  };
  // 단색 재질
  const flat = (color, rough = 0.8, metal = 0) => ({ mat: new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }), u: 1, v: 1 });
  Object.assign(M, {
    paintWhite: flat(0xe8e6df, 0.7), paintYellow: flat(0xd9a520, 0.7),
    steel: flat(0x6d7378, 0.45, 0.7), darkSteel: flat(0x2e3236, 0.5, 0.6),
    rubber: flat(0x1b1b1c, 0.9), glass: { mat: new THREE.MeshStandardMaterial({ color: 0x1d2a33, roughness: 0.15, metalness: 0.6 }), u: 1, v: 1 },
    orange: flat(0xe0521f, 0.6), red: flat(0xa12a22, 0.6), green: flat(0x3d5e3a, 0.7), blue: flat(0x2f4f78, 0.6),
    lamp: { mat: new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffe2a0, emissiveIntensity: 0.6 }), u: 1, v: 1 },
  });
  for (const [k, c] of [['carRed', 0x7a1f1a], ['carBlue', 0x1f3554], ['carGrey', 0x6a6d70], ['carWhite', 0xc9c7c0]]) M[k] = flat(c, 0.35, 0.5);
  return M;
}

// 작은 텍스처 (탄흔, 그을음)
export function decalTexture(kind) {
  const [c, x] = canvas(64);
  if (kind === 'hole') {
    let g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(10,10,10,1)'); g.addColorStop(0.18, 'rgba(15,15,15,1)'); g.addColorStop(0.3, 'rgba(40,38,35,.8)'); g.addColorStop(1, 'rgba(60,55,50,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  } else {
    const r = rng(77);
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(10,8,6,.95)'); g.addColorStop(0.6, 'rgba(20,16,12,.6)'); g.addColorStop(1, 'rgba(20,16,12,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    speckle(x, 64, 64, 120, r, ['rgba(0,0,0,.5)'], 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
