// 에셋 시트용 PBR 재질 라이브러리 (색 + 높이 → 노멀맵, 거칠기맵 자동 생성)
// 외부 이미지 없이 캔버스로 그립니다. 게임 적용 시 world/textures.js 를 대체할 예정.
import * as THREE from 'three';

export const rng = (seed) => { let s = seed % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ───── 그리기 도구 (색/높이 캔버스에 같이 그림) ─────
function tileNoise(ctx, w, h, cells, alpha, r, mode = 'overlay') {
  const [s, sc] = cv(cells, cells);
  const img = sc.createImageData(cells, cells);
  for (let i = 0; i < cells * cells; i++) { const v = r() * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  sc.putImageData(img, 0, 0);
  const [t, tc] = cv(w * 3, h * 3);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) tc.drawImage(s, x * w, y * h, w, h);
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = mode;
  ctx.drawImage(t, w, h, w, h, 0, 0, w, h); ctx.restore();
}
function blotch(ctx, w, h, n, r, color, r0, r1) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = r0 + r() * (r1 - r0);
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
}
function speckle(ctx, w, h, n, r, colors, size) {
  for (let i = 0; i < n; i++) { ctx.fillStyle = colors[(r() * colors.length) | 0]; const s = size * (0.4 + r() * 1.2); ctx.fillRect(r() * w, r() * h, s, s); }
}
function crackPath(r, w, h, len = 40, step = 4) {
  let x = r() * w, y = r() * h, a = r() * 6.28; const pts = [[x, y]];
  for (let k = 0; k < len; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]); }
  return pts;
}
function strokePts(ctx, pts, width, color) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }

// 높이 → 노멀맵 (Sobel)
function normalFromHeight(hc, strength) {
  const w = hc.width, h = hc.height;
  const src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, x] = cv(w, h); const out = x.createImageData(w, h);
  const H = (i, j) => src[(((j + h) % h) * w + ((i + w) % w)) * 4] / 255;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = (H(i + 1, j - 1) + 2 * H(i + 1, j) + H(i + 1, j + 1)) - (H(i - 1, j - 1) + 2 * H(i - 1, j) + H(i - 1, j + 1));
    const dy = (H(i - 1, j + 1) + 2 * H(i, j + 1) + H(i + 1, j + 1)) - (H(i - 1, j - 1) + 2 * H(i, j - 1) + H(i + 1, j - 1));
    let nx = -dx * strength, ny = dy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const k = (j * w + i) * 4; out.data[k] = (nx * 0.5 + 0.5) * 255; out.data[k + 1] = (ny * 0.5 + 0.5) * 255; out.data[k + 2] = nz * 255; out.data[k + 3] = 255;
  }
  x.putImageData(out, 0, 0); return c;
}

// ───── 텍스처 화가들: (색 ctx, 높이 ctx, n, r) ─────
// 높이 캔버스는 128 회색에서 시작. 밝을수록 튀어나옴.
const P = {
  asphaltLine(c, hgt, n, r) { P.asphalt(c, hgt, n, r); // 대각선 차선 (마모)
    for (const ctx of [c, hgt]) { ctx.save(); ctx.translate(n / 2, n / 2); ctx.rotate(-Math.PI / 4); ctx.fillStyle = ctx === c ? '#d8d4c8' : '#9a9a9a'; ctx.fillRect(-n, -n * 0.07, n * 2, n * 0.14); ctx.restore(); }
    tileNoise(c, n, n, 64, 0.55, r); speckle(c, n, n, n * 6, r, ['rgba(40,40,40,.8)'], n / 180);
    crackPath(r, n, n, 30).forEach(() => {}); for (let i = 0; i < 4; i++) { const p = crackPath(r, n, n, 25); strokePts(c, p, 1.6, 'rgba(20,20,20,.8)'); strokePts(hgt, p, 2.5, '#3a3a3a'); }
  },
  asphalt(c, hgt, n, r) {
    c.fillStyle = '#3f4144'; c.fillRect(0, 0, n, n);
    tileNoise(c, n, n, 8, 0.45, r); tileNoise(c, n, n, 32, 0.3, r);
    speckle(c, n, n, n * 18, r, ['#2a2b2d', '#6b6d70', '#55575a', '#7d7f82'], n / 260);
    speckle(hgt, n, n, n * 25, r, ['#b0b0b0', '#5a5a5a', '#d0d0d0'], n / 220);
    blotch(c, n, n, 4, r, 'rgba(15,15,17,.4)', n * 0.05, n * 0.15);
    for (let i = 0; i < 3; i++) { const p = crackPath(r, n, n, 40); strokePts(c, p, 1.4, 'rgba(15,15,15,.85)'); strokePts(hgt, p, 2.4, '#303030'); }
  },
  gravel(c, hgt, n, r) {
    c.fillStyle = '#2f3032'; c.fillRect(0, 0, n, n); hgt.fillStyle = '#606060'; hgt.fillRect(0, 0, n, n);
    for (let i = 0; i < n * 9; i++) { const x = r() * n, y = r() * n, s = n / 140 * (0.5 + r()), v = 40 + r() * 70 | 0;
      c.fillStyle = `rgb(${v},${v},${v + 3})`; c.beginPath(); c.ellipse(x, y, s, s * (0.6 + r() * 0.4), r() * 3, 0, 6.3); c.fill();
      const hv = 120 + r() * 120 | 0; hgt.fillStyle = `rgb(${hv},${hv},${hv})`; hgt.beginPath(); hgt.ellipse(x, y, s, s * 0.8, 0, 0, 6.3); hgt.fill(); }
    tileNoise(c, n, n, 16, 0.3, r);
  },
  concrete(c, hgt, n, r) {
    c.fillStyle = '#a19d95'; c.fillRect(0, 0, n, n);
    tileNoise(c, n, n, 6, 0.45, r); tileNoise(c, n, n, 24, 0.3, r); tileNoise(c, n, n, 128, 0.25, r);
    tileNoise(hgt, n, n, 64, 0.5, r); tileNoise(hgt, n, n, 256, 0.4, r);
    speckle(c, n, n, n * 2, r, ['rgba(50,50,50,.55)'], n / 220); speckle(hgt, n, n, n * 2, r, ['#404040'], n / 200);
    blotch(c, n, n, 7, r, 'rgba(60,55,48,.25)', n * 0.04, n * 0.14);
  },
  stainedConcrete(c, hgt, n, r) {
    P.concrete(c, hgt, n, r);
    for (let i = 0; i < 16; i++) { const sx = r() * n, sw = 3 + r() * 16, g = c.createLinearGradient(0, 0, 0, n);
      g.addColorStop(0, 'rgba(45,40,35,.35)'); g.addColorStop(1, 'rgba(45,40,35,0)'); c.fillStyle = g; c.fillRect(sx, 0, sw, n * (0.3 + r() * 0.7)); }
    blotch(c, n, n, 5, r, 'rgba(200,195,185,.35)', n * 0.08, n * 0.2); // 벗겨진 부분
    for (let i = 0; i < 5; i++) { const x = r() * n, y = r() * n, rad = n * (0.03 + r() * 0.06);
      c.fillStyle = 'rgba(120,115,105,.9)'; c.beginPath(); for (let a = 0; a < 6.28; a += 0.5) { const rr = rad * (0.6 + r() * 0.6); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill();
      hgt.fillStyle = '#505050'; hgt.beginPath(); hgt.arc(x, y, rad * 0.9, 0, 6.3); hgt.fill(); }
  },
  brick(c, hgt, n, r) {
    c.fillStyle = '#8f877c'; c.fillRect(0, 0, n, n); hgt.fillStyle = '#3c3c3c'; hgt.fillRect(0, 0, n, n);
    const rows = 12, cols = 4, bh = n / rows, bw = n / cols, m = n / 180;
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
      const off = (j % 2) * bw / 2, t = r(), x0 = i * bw + off + m, y0 = j * bh + m;
      c.fillStyle = `rgb(${128 + t * 50 | 0},${50 + t * 25 | 0},${36 + t * 18 | 0})`; c.fillRect(x0, y0, bw - 2 * m, bh - 2 * m);
      const g = hgt.createLinearGradient(0, y0, 0, y0 + bh); g.addColorStop(0, '#b8b8b8'); g.addColorStop(0.5, '#c8c8c8'); g.addColorStop(1, '#a0a0a0');
      hgt.fillStyle = g; hgt.fillRect(x0 + m, y0 + m, bw - 4 * m, bh - 4 * m);
      if (r() < 0.2) { c.fillStyle = 'rgba(30,20,15,.35)'; c.fillRect(x0, y0, bw - 2 * m, bh - 2 * m); }
    }
    tileNoise(c, n, n, 64, 0.35, r); tileNoise(c, n, n, 256, 0.25, r); tileNoise(hgt, n, n, 128, 0.25, r);
    blotch(c, n, n, 5, r, 'rgba(30,25,20,.25)', n * 0.06, n * 0.2);
  },
  tiles(c, hgt, n, r) {
    c.fillStyle = '#5c5a56'; c.fillRect(0, 0, n, n); hgt.fillStyle = '#404040'; hgt.fillRect(0, 0, n, n);
    const k = 2, s = n / k, gap = n / 90;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const v = 150 + r() * 26 | 0; c.fillStyle = `rgb(${v},${v - 4},${v - 10})`; c.fillRect(i * s + gap, j * s + gap, s - 2 * gap, s - 2 * gap);
      hgt.fillStyle = '#b0b0b0'; hgt.fillRect(i * s + gap * 1.5, j * s + gap * 1.5, s - 3 * gap, s - 3 * gap);
    }
    tileNoise(c, n, n, 16, 0.35, r); tileNoise(c, n, n, 128, 0.25, r); tileNoise(hgt, n, n, 128, 0.2, r);
    blotch(c, n, n, 4, r, 'rgba(40,38,34,.3)', n * 0.05, n * 0.15);
    for (let i = 0; i < 2; i++) { const p = crackPath(r, n, n, 22); strokePts(c, p, 1.4, 'rgba(30,30,30,.75)'); strokePts(hgt, p, 2.5, '#404040'); }
  },
  rustyBlue(c, hgt, n, r) {
    c.fillStyle = '#5a7a96'; c.fillRect(0, 0, n, n);
    tileNoise(c, n, n, 8, 0.3, r); tileNoise(c, n, n, 64, 0.2, r);
    for (let i = 0; i < 20; i++) { const x = r() * n, y = r() * n, rad = n * (0.01 + r() * 0.07);
      blotch(c, n, n, 1, () => 0, 'rgba(0,0,0,0)', 0, 0);
      const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(120,58,22,.95)'); g.addColorStop(0.6, 'rgba(150,80,35,.7)'); g.addColorStop(1, 'rgba(150,80,35,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 6.3); c.fill();
      hgt.fillStyle = 'rgba(90,90,90,.8)'; hgt.beginPath(); hgt.arc(x, y, rad * 0.7, 0, 6.3); hgt.fill(); }
    for (let i = 0; i < 6; i++) { const x = r() * n, w = 2 + r() * 6, g = c.createLinearGradient(0, 0, 0, n); g.addColorStop(0, 'rgba(110,55,20,.6)'); g.addColorStop(1, 'rgba(110,55,20,0)'); c.fillStyle = g; c.fillRect(x, r() * n * 0.5, w, n * 0.5); }
    // 벗겨진 페인트 가장자리
    for (let i = 0; i < 6; i++) { const x = r() * n, y = r() * n, rad = n * (0.04 + r() * 0.05);
      c.fillStyle = '#a0a5a8'; c.beginPath(); for (let a = 0; a < 6.28; a += 0.4) { const rr = rad * (0.5 + r() * 0.7); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill();
      hgt.fillStyle = '#707070'; hgt.beginPath(); hgt.arc(x, y, rad * 0.8, 0, 6.3); hgt.fill(); }
  },
  corrugated(c, hgt, n, r) {
    const k = 8, s = n / k;
    for (let i = 0; i < k; i++) {
      const g = c.createLinearGradient(i * s, 0, (i + 1) * s, 0);
      g.addColorStop(0, '#8a8f93'); g.addColorStop(0.3, '#c9ced1'); g.addColorStop(0.6, '#a6abaf'); g.addColorStop(1, '#7b8084');
      c.fillStyle = g; c.fillRect(i * s, 0, s, n);
      const hg = hgt.createLinearGradient(i * s, 0, (i + 1) * s, 0);
      hg.addColorStop(0, '#202020'); hg.addColorStop(0.5, '#f0f0f0'); hg.addColorStop(1, '#202020');
      hgt.fillStyle = hg; hgt.fillRect(i * s, 0, s, n);
    }
    tileNoise(c, n, n, 32, 0.3, r);
    blotch(c, n, n, 10, r, 'rgba(120,65,30,.55)', n * 0.02, n * 0.08);
    for (let i = 0; i < 8; i++) { const x = r() * n, g = c.createLinearGradient(0, 0, 0, n); g.addColorStop(0, 'rgba(100,55,25,.45)'); g.addColorStop(1, 'rgba(100,55,25,0)'); c.fillStyle = g; c.fillRect(x, 0, 3 + r() * 5, n); }
  },
  crackedGlass(c, hgt, n, r) {
    const g = c.createLinearGradient(0, 0, n, n); g.addColorStop(0, '#3a4e5a'); g.addColorStop(0.5, '#1d2a32'); g.addColorStop(1, '#2c3b44');
    c.fillStyle = g; c.fillRect(0, 0, n, n);
    c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(0, n * 0.6); c.lineTo(n * 0.55, 0); c.lineTo(n * 0.75, 0); c.lineTo(0, n * 0.95); c.fill();
    const cx = n * (0.55 + r() * 0.15), cy = n * (0.35 + r() * 0.2);
    for (let i = 0; i < 11; i++) { // 방사형 금
      let a = i / 11 * 6.28 + r() * 0.3, x = cx, y = cy; const pts = [[x, y]];
      for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 0.35; x += Math.cos(a) * n / 22; y += Math.sin(a) * n / 22; pts.push([x, y]); }
      strokePts(c, pts, 1.2, 'rgba(225,235,240,.75)'); strokePts(hgt, pts, 2, '#e0e0e0');
    }
    for (let ring = 1; ring <= 3; ring++) { const rad = n * 0.05 * ring * ring; const pts = [];
      for (let a = 0; a <= 6.3; a += 0.25) pts.push([cx + Math.cos(a) * rad * (0.8 + r() * 0.4), cy + Math.sin(a) * rad * (0.8 + r() * 0.4)]);
      strokePts(c, pts, 1, 'rgba(225,235,240,.55)'); strokePts(hgt, pts, 1.6, '#d0d0d0'); }
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(cx, cy, n * 0.012, 0, 6.3); c.fill();
  },
  chainLink(c, hgt, n) { // 투명 배경 + 철망 (색 캔버스의 알파를 투명도로 사용)
    const s = n / 6;
    // 다이아몬드 격자로 다시 그림
    c.clearRect(0, 0, n, n); hgt.fillStyle = '#000'; hgt.fillRect(0, 0, n, n);
    for (const ctx of [c, hgt]) {
      ctx.strokeStyle = ctx === c ? '#a3a8ab' : '#ffffff'; ctx.lineWidth = n / 80;
      for (let i = -6; i <= 12; i++) {
        ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s + n, n); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s - n, n); ctx.stroke();
      }
    }
  },
  hazard(c, hgt, n, r) {
    c.fillStyle = '#1d1d1d'; c.fillRect(0, 0, n, n);
    c.fillStyle = '#e2b120';
    for (let i = -n; i < n * 2; i += n / 2) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + n / 4, 0); c.lineTo(i + n / 4 - n, n); c.lineTo(i - n, n); c.fill(); }
    tileNoise(c, n, n, 32, 0.4, r); blotch(c, n, n, 8, r, 'rgba(40,35,30,.4)', n * 0.03, n * 0.12);
    speckle(c, n, n, n, r, ['rgba(150,145,135,.8)'], n / 60); // 페인트 벗겨짐
  },
  painted(c, hgt, n, r, base = '#3d5e3a') {
    c.fillStyle = base; c.fillRect(0, 0, n, n);
    tileNoise(c, n, n, 16, 0.3, r); tileNoise(c, n, n, 96, 0.2, r);
    blotch(c, n, n, 8, r, 'rgba(110,60,25,.5)', n * 0.01, n * 0.06);
    blotch(c, n, n, 5, r, 'rgba(20,20,15,.35)', n * 0.06, n * 0.18);
    speckle(c, n, n, n, r, ['rgba(140,140,130,.6)'], n / 120);
  },
  orangePlastic(c, hgt, n, r) { c.fillStyle = '#d9541f'; c.fillRect(0, 0, n, n); tileNoise(c, n, n, 16, 0.25, r); blotch(c, n, n, 6, r, 'rgba(60,40,30,.3)', n * 0.05, n * 0.2); speckle(c, n, n, n / 2, r, ['rgba(255,255,255,.3)'], n / 200); },
  wood(c, hgt, n, r) {
    c.fillStyle = '#8a6b48'; c.fillRect(0, 0, n, n);
    const planks = 4, ph = n / planks;
    for (let j = 0; j < planks; j++) {
      const t = r(); c.fillStyle = `rgb(${122 + t * 35 | 0},${90 + t * 24 | 0},${56 + t * 16 | 0})`; c.fillRect(0, j * ph, n, ph);
      for (let g = 0; g < 18; g++) { const y = j * ph + r() * ph; const pts = []; for (let x = 0; x <= n; x += n / 16) pts.push([x, y + Math.sin(x / n * 6 + g) * 2 + (r() - 0.5) * 2]);
        strokePts(c, pts, 1, 'rgba(60,40,20,.3)'); strokePts(hgt, pts, 1.2, '#909090'); }
      hgt.fillStyle = '#202020'; hgt.fillRect(0, j * ph - 2, n, 4); c.fillStyle = '#3d2c1a'; c.fillRect(0, j * ph - 2, n, 4);
    }
    tileNoise(c, n, n, 32, 0.25, r);
  },
  fabric(c, hgt, n, r) {
    c.fillStyle = '#ad9b74'; c.fillRect(0, 0, n, n);
    for (let i = 0; i < n; i += 3) { hgt.fillStyle = i % 6 ? '#909090' : '#707070'; hgt.fillRect(i, 0, 1.5, n); hgt.fillRect(0, i, n, 1.5); }
    tileNoise(c, n, n, 8, 0.35, r); tileNoise(c, n, n, 64, 0.25, r);
    blotch(c, n, n, 6, r, 'rgba(70,55,35,.35)', n * 0.05, n * 0.15);
  },
  camo(c, hgt, n, r) {
    c.fillStyle = '#6e6a4e'; c.fillRect(0, 0, n, n);
    for (const col of ['#4d4a35', '#8b815c', '#37382a', '#7a765b']) blotch(c, n, n, 16, r, col, n * 0.04, n * 0.12);
    for (let i = 0; i < n; i += 2) { hgt.fillStyle = i % 4 ? '#8a8a8a' : '#767676'; hgt.fillRect(i, 0, 1, n); }
    tileNoise(c, n, n, 128, 0.3, r);
  },
  multicam(c, hgt, n, r, pal) { // 멀티캠 계열: 경계가 또렷한 유기적 얼룩 + 립스탑 직조. pal='dark' 면 어두운 계열(플레이어)
    const P0 = pal === 'dark'
      ? ['#4a4334', '#5d5641', '#2e3322', '#3e2f22', '#2a2a1f', '#1b1a16', '#6e6550']
      : ['#9b8a65', '#b3a37b', '#6c6b47', '#7b5d3f', '#5a5a3a', '#46392a', '#d0c29b'];
    c.fillStyle = P0[0]; c.fillRect(0, 0, n, n);
    const blob = (col, count, r0, r1, stretch = 1.5) => {
      c.fillStyle = col;
      for (let i = 0; i < count; i++) {
        const cx = r() * n, cy = r() * n, rad = r0 + r() * (r1 - r0), a0 = r() * 6.28, k0 = r() * 6.28, k1 = r() * 6.28, k2 = r() * 6.28;
        for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
          c.beginPath();
          for (let j = 0; j <= 28; j++) {
            const a = j / 28 * 6.28, rr = rad * (1 + 0.32 * Math.sin(a * 2 + k0) + 0.2 * Math.sin(a * 3 + k1) + 0.1 * Math.sin(a * 6 + k2));
            const x = Math.cos(a) * rr * stretch, y = Math.sin(a) * rr;
            const px = cx + ox + x * Math.cos(a0) - y * Math.sin(a0), py = cy + oy + x * Math.sin(a0) + y * Math.cos(a0);
            j ? c.lineTo(px, py) : c.moveTo(px, py);
          }
          c.fill();
        }
      }
    };
    blob(P0[1], 14, n * 0.04, n * 0.09); blob(P0[2], 13, n * 0.045, n * 0.1); blob(P0[3], 14, n * 0.035, n * 0.08);
    blob(P0[4], 8, n * 0.02, n * 0.05, 2); blob(P0[5], 26, n * 0.01, n * 0.028, 2.6); blob(P0[6], 18, n * 0.007, n * 0.018, 2);
    for (let i = 0; i < n; i += 2) { hgt.fillStyle = i % 4 ? '#878787' : '#797979'; hgt.fillRect(i, 0, 1, n); }
    for (let i = 0; i < n; i += n / 48) { hgt.fillStyle = '#6a6a6a'; hgt.fillRect(i, 0, 1.2, n); hgt.fillRect(0, i, n, 1.2); }
    tileNoise(c, n, n, 64, 0.16, r); tileNoise(c, n, n, 8, 0.12, r);
  },
  gloveLeather(c, hgt, n, r) { // 합성 가죽 (손바닥/손가락)
    c.fillStyle = '#2c2620'; c.fillRect(0, 0, n, n); tileNoise(c, n, n, 16, 0.25, r); tileNoise(c, n, n, 128, 0.15, r);
    blotch(c, n, n, 10, r, 'rgba(95,80,62,.22)', n * 0.05, n * 0.16);
    tileNoise(hgt, n, n, 256, 0.55, r); speckle(hgt, n, n, n * 3, r, ['rgba(60,60,60,.5)', 'rgba(170,170,170,.4)'], n / 260);
  },
  gloveKnit(c, hgt, n, r) { // 손등 신축 원단
    c.fillStyle = '#2a2722'; c.fillRect(0, 0, n, n); tileNoise(c, n, n, 32, 0.2, r);
    for (let y = 0; y < n; y += 3) for (let x = 0; x < n; x += 3) { hgt.fillStyle = (x / 3 + y / 3) % 2 ? '#9a9a9a' : '#666'; hgt.fillRect(x, y, 2, 2); }
  },
  gloveFabric(c, hgt, n, r) { // 장갑 원단: 밝은 바탕(실제 색은 정점 색) + 촘촘한 직조 + 얼룩
    c.fillStyle = '#ece9e4'; c.fillRect(0, 0, n, n); tileNoise(c, n, n, 32, 0.1, r); blotch(c, n, n, 10, r, 'rgba(120,110,95,.12)', n * 0.05, n * 0.15);
    for (let y = 0; y < n; y += 4) for (let x = 0; x < n; x += 4) { hgt.fillStyle = ((x + y) / 4) % 2 ? '#a0a0a0' : '#606060'; hgt.fillRect(x, y, 3, 3); }
    tileNoise(hgt, n, n, 128, 0.3, r);
  },
  skin(c, hgt, n, r) { // 사람 피부: 밝은 바탕(실제 색은 정점 색) + 미세 얼룩·모공·잔주름
    c.fillStyle = '#f3eee9'; c.fillRect(0, 0, n, n);
    blotch(c, n, n, 26, r, 'rgba(214,128,112,.10)', n * 0.03, n * 0.12);
    blotch(c, n, n, 16, r, 'rgba(150,112,88,.08)', n * 0.02, n * 0.08);
    tileNoise(c, n, n, 64, 0.05, r);
    speckle(c, n, n, n * 2, r, ['rgba(150,100,85,.16)', 'rgba(195,140,120,.14)'], n / 400);
    speckle(c, n, n, 30, r, ['rgba(140,92,70,.22)'], n / 140);
    hgt.lineWidth = 1;
    for (let i = 0; i < n * 1.4; i++) { // 잔주름: 두 방향으로 엇갈린 짧은 홈
      const x = r() * n, y = r() * n, a = (r() < 0.5 ? 0.6 : -0.6) + (r() - 0.5) * 0.5, l = n * (0.01 + r() * 0.03);
      hgt.strokeStyle = 'rgba(70,70,70,.32)'; hgt.beginPath(); hgt.moveTo(x, y); hgt.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); hgt.stroke();
    }
    tileNoise(hgt, n, n, 128, 0.22, r);
    speckle(hgt, n, n, n * 4, r, ['rgba(60,60,60,.55)'], n / 350); // 모공
  },
  glove(c, hgt, n, r) { c.fillStyle = '#2e2d29'; c.fillRect(0, 0, n, n); tileNoise(c, n, n, 64, 0.3, r); tileNoise(hgt, n, n, 256, 0.6, r); speckle(c, n, n, n, r, ['rgba(90,85,75,.4)'], n / 150); },
  gunMetal(c, hgt, n, r) { c.fillStyle = '#44474b'; c.fillRect(0, 0, n, n); tileNoise(c, n, n, 32, 0.2, r); tileNoise(hgt, n, n, 256, 0.25, r);
    speckle(c, n, n, n / 2, r, ['rgba(140,140,140,.35)'], n / 300); blotch(c, n, n, 6, r, 'rgba(120,120,120,.12)', n * 0.05, n * 0.2); },
  polymer(c, hgt, n, r, base = '#3e4043') { c.fillStyle = base; c.fillRect(0, 0, n, n); tileNoise(hgt, n, n, 256, 0.8, r); tileNoise(c, n, n, 64, 0.2, r); },
};

// 표지판 등 글자/도안 텍스처
export function signTexture(kind, size = 256) {
  const [c, x] = cv(size, size); const s = size;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (kind === 'stop') {
    x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + Math.PI / 8; x.lineTo(s / 2 + Math.cos(a) * s * 0.5, s / 2 + Math.sin(a) * s * 0.5); } x.fill();
    x.fillStyle = '#b3201b'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + Math.PI / 8; x.lineTo(s / 2 + Math.cos(a) * s * 0.46, s / 2 + Math.sin(a) * s * 0.46); } x.fill();
    x.fillStyle = '#fff'; x.font = `800 ${s * 0.24}px Arial, sans-serif`; x.fillText('STOP', s / 2, s / 2 + 2);
  } else if (kind === 'speed') {
    x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, s, s); x.strokeStyle = '#111'; x.lineWidth = s * 0.03; x.strokeRect(s * 0.05, s * 0.05, s * 0.9, s * 0.9);
    x.fillStyle = '#111'; x.font = `700 ${s * 0.15}px Arial, sans-serif`; x.fillText('SPEED', s / 2, s * 0.22); x.fillText('LIMIT', s / 2, s * 0.38);
    x.font = `800 ${s * 0.42}px Arial, sans-serif`; x.fillText('50', s / 2, s * 0.7);
  } else if (kind === 'chevron') {
    x.fillStyle = '#e5b322'; x.fillRect(0, 0, s, s); x.fillStyle = '#151515';
    for (const o of [0.12, 0.52]) { x.beginPath(); x.moveTo(s * o, s * 0.1); x.lineTo(s * (o + 0.18), s * 0.1); x.lineTo(s * (o + 0.38), s * 0.5); x.lineTo(s * (o + 0.18), s * 0.9); x.lineTo(s * o, s * 0.9); x.lineTo(s * (o + 0.2), s * 0.5); x.fill(); }
  } else if (kind === 'manhole') {
    x.fillStyle = '#2c2c2c'; x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, 6.3); x.fill();
    x.strokeStyle = '#4a4a48'; x.lineWidth = s * 0.03;
    for (let rr = 0.1; rr < 0.48; rr += 0.09) { x.beginPath(); x.arc(s / 2, s / 2, s * rr, 0, 6.3); x.stroke(); }
    for (let a = 0; a < 6.28; a += 0.52) { x.beginPath(); x.moveTo(s / 2 + Math.cos(a) * s * 0.1, s / 2 + Math.sin(a) * s * 0.1); x.lineTo(s / 2 + Math.cos(a) * s * 0.45, s / 2 + Math.sin(a) * s * 0.45); x.stroke(); }
    x.fillStyle = '#6b6a66'; x.font = `700 ${s * 0.07}px Arial`; x.fillText('SEWER', s / 2, s / 2);
  } else if (kind === 'ammo') {
    x.fillStyle = '#3f5235'; x.fillRect(0, 0, s, s); x.fillStyle = '#e0c040'; x.font = `700 ${s * 0.13}px monospace`;
    x.fillText('5.56 MM', s / 2, s * 0.4); x.font = `700 ${s * 0.09}px monospace`; x.fillText('840 CTG  BALL', s / 2, s * 0.58);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ───── 재질 생성 ─────
export const ATLAS = [ // 텍스처 아틀라스 순서 (시트 D 칸)
  ['asphaltLine', '아스팔트 · 차선'], ['concrete', '콘크리트'], ['brick', '벽돌'], ['rustyBlue', '녹슨 도장 금속'], ['crackedGlass', '깨진 유리'],
  ['tiles', '보도블록'], ['stainedConcrete', '얼룩 콘크리트'], ['corrugated', '골함석'], ['gravel', '자갈 아스팔트'], ['chainLink', '철망'],
];
const PARAMS = {
  asphaltLine: { rough: 0.92, normal: 2.2 }, asphalt: { rough: 0.94, normal: 2.2 }, gravel: { rough: 0.95, normal: 3 },
  concrete: { rough: 0.9, normal: 1.6 }, stainedConcrete: { rough: 0.88, normal: 1.6 }, brick: { rough: 0.88, normal: 3.5 },
  tiles: { rough: 0.85, normal: 2.5 }, rustyBlue: { rough: 0.6, metal: 0.45, normal: 1.5 }, corrugated: { rough: 0.5, metal: 0.6, normal: 4 },
  crackedGlass: { rough: 0.08, metal: 0.4, normal: 1.2 }, chainLink: { rough: 0.45, metal: 0.8, normal: 2, alpha: true },
  hazard: { rough: 0.7, normal: 0.6 }, painted: { rough: 0.6, metal: 0.25, normal: 0.8 }, orangePlastic: { rough: 0.55, normal: 0.5 },
  wood: { rough: 0.85, normal: 2 }, fabric: { rough: 0.95, normal: 2.5 }, camo: { rough: 0.95, normal: 1.5 },
  glove: { rough: 0.9, normal: 2 }, multicam: { rough: 0.95, normal: 1.1 }, gloveLeather: { rough: 0.72, normal: 1.3 }, gloveKnit: { rough: 0.95, normal: 1.6 }, skin: { rough: 0.56, normal: 0.9 }, gloveFabric: { rough: 0.88, normal: 1.2 }, gunMetal: { rough: 0.5, metal: 0.55, normal: 0.6 }, polymer: { rough: 0.7, metal: 0.05, normal: 1.5 },
};

const PHOTO = {
  asphalt: ['asphalt_02', 1.35, 0xd8d8d8, 1.2],
  tiles: ['concrete_pavement', 0.45, 0xe6e2da, 1.2],
  concrete: ['concrete_wall_008', 1.0, 0xffffff, 1],
  stainedConcrete: ['grey_plaster_02', 0.9, 0xece8e2, 1.1],
  brick: ['red_brick_03', 1.1, 0xe2d2c8, 1.3],
  gravel: ['tarred_gravel', 1.0, 0xffffff, 1],
  corrugated: ['corrugated_iron_02', 1.6, 0xffffff, 1.4],
  rustyBlue: ['rusty_metal_02', 1.0, 0x8aa2b6, 1],
  wood: ['rough_wood', 1.0, 0xd8c8b4, 1.2],
  gloveLeather: ['brown_leather', 0.5, 0x6e6052, 1.4],
};

export class MaterialLibrary {
  constructor(renderer, size = 512) {
    this.n = size; this.cache = {};
    this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  // 실사 텍스처로 바꿔 쓸 재질: 화가 이름 → [사진 세트, 반복 배율, 기본 색, 노멀 세기]
  usePhotos(pbr) { this.pbr = pbr; }
  // name: 화가 이름, opts: { color, repeat:[u,v], tint }
  get(name, opts = {}) {
    const key = name + JSON.stringify(opts);
    if (this.cache[key]) return this.cache[key];
    const ph = this.pbr && PHOTO[name];
    if (ph) {
      const [set, k, tint, normal = 1] = ph, rep = opts.repeat || [1, 1];
      return (this.cache[key] = this.pbr.get(set, { repeat: [rep[0] * k, rep[1] * k], tint: opts.tint ?? tint, normal }));
    }
    const base = this.textures(name, opts.base);
    const p = PARAMS[name] || { rough: 0.8, normal: 1 };
    const clone = t => { const c = t.clone(); c.needsUpdate = true; if (opts.repeat) c.repeat.set(...opts.repeat); return c; };
    const m = new THREE.MeshStandardMaterial({
      map: clone(base.map), normalMap: clone(base.normal), roughnessMap: clone(base.rough),
      roughness: 1, metalness: p.metal || 0, color: opts.tint ?? 0xffffff,
      transparent: !!p.alpha, alphaTest: p.alpha ? 0.4 : 0, side: p.alpha ? THREE.DoubleSide : THREE.FrontSide,
    });
    m.normalScale.set(1, 1);
    this.cache[key] = m; return m;
  }
  textures(name, baseColor) {
    const k = name + (baseColor || '');
    if (this.cache['tex:' + k]) return this.cache['tex:' + k];
    const n = this.n, r = rng(name.length * 977 + n);
    const [c, cx] = cv(n), [h, hx] = cv(n);
    hx.fillStyle = '#808080'; hx.fillRect(0, 0, n, n);
    P[name](cx, hx, n, r, baseColor);
    const p = PARAMS[name] || { rough: 0.8, normal: 1 };
    // 거칠기: 높이가 낮은 틈은 더 거칠게
    const [rc, rx] = cv(n); const hd = hx.getImageData(0, 0, n, n); const rd = rx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const hv = hd.data[i * 4] / 255; const v = Math.min(1, Math.max(0.03, p.rough + (0.5 - hv) * 0.25)) * 255; rd.data[i * 4] = rd.data[i * 4 + 1] = rd.data[i * 4 + 2] = v; rd.data[i * 4 + 3] = 255; }
    rx.putImageData(rd, 0, 0);
    const tex = (canvas, srgb) => { const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    const out = { map: tex(c, true), normal: tex(normalFromHeight(h, p.normal), false), rough: tex(rc, false), canvas: c };
    this.cache['tex:' + k] = out; return out;
  }
  // 단색 PBR
  flat(color, rough = 0.6, metal = 0, extra = {}) {
    const key = `flat:${color}:${rough}:${metal}:${JSON.stringify(extra)}`;
    return this.cache[key] ??= new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  }
}
