// 전체 지도 (Tab · M / 터치: 지도 버튼)
//   우클릭(또는 아무 버튼) 드래그 · 방향키 · 손가락 드래그 = 이동, 휠 · 두 손가락 · +/− = 확대
//   표시: 건물·도로, 목표, 탈출 지점, 플레이어, 감염체 출현 지역(정확한 자리가 아니라 근처를 뭉뚱그린 붉은 원)
import { drawWildMap } from './wildMap.js';
const $ = id => document.getElementById(id);

export class BigMap {
  constructor({ level, isTouch }) {
    this.level = level; this.isTouch = isTouch;
    this.el = $('bigMap'); this.cv = $('bmCanvas'); this.c = this.cv.getContext('2d');
    this.open = false; this.zoom = 1; this.cx = 0; this.cz = 0; this.keys = new Set();
    this.info = null;   // () => { eye, yaw, sites:[{title,x,z,done,side}], exfil:{x,z}|null, zones:[{x,z,r,hot}], pick:{x,z,ok}|null }
    this.onPick = null; // 작전 지도(강하 지점 고르기): 짧게 누르면 그 자리 (x, z) 로 불림
    this.bake();
    // 드래그 · 핀치
    const pts = new Map(); let pinch = 0;
    let tap = null;
    this.cv.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; tap = pts.size === 1 ? { x: e.clientX, y: e.clientY, id: e.pointerId, moved: 0 } : null; });
    this.cv.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size >= 2) {
        const [a, b] = [...pts.values()]; p[0] = e.clientX; p[1] = e.clientY;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoomBy(d / pinch); pinch = d; return;
      }
      if (tap && tap.id === e.pointerId) tap.moved = Math.max(tap.moved, Math.hypot(e.clientX - tap.x, e.clientY - tap.y));
      const s = this.ppm(); this.cx -= (e.clientX - p[0]) / s; this.cz -= (e.clientY - p[1]) / s; p[0] = e.clientX; p[1] = e.clientY; this.clamp();
    });
    const up = e => {
      // 짧게 누름(거의 안 움직임) = 지도에서 자리 고르기
      if (e.type === 'pointerup' && tap && tap.id === e.pointerId && tap.moved < 8 && this.onPick) {
        const r = this.cv.getBoundingClientRect(), s = this.ppm();
        this.onPick(this.cx + (e.clientX - r.left - r.width / 2) / s, this.cz + (e.clientY - r.top - r.height / 2) / s);
      }
      tap = null; pts.delete(e.pointerId); pinch = 0;
    };
    this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
    this.cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
    for (const b of this.el.querySelectorAll('[data-z]')) b.addEventListener('click', e => { e.stopPropagation(); this.zoomBy(b.dataset.z === '+' ? 1.4 : 1 / 1.4); });
    $('bmMe').addEventListener('click', e => { e.stopPropagation(); this.center(); });
    // 지도가 열려 있으면 방향키는 지도 이동에만 (스트라타젬·시점 돌리기로 새지 않게)
    const ARR = /^Arrow(Up|Down|Left|Right)$/;
    addEventListener('keydown', e => { if (this.open && ARR.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); this.keys.add(e.code); } }, true);
    addEventListener('keyup', e => { if (ARR.test(e.code)) { this.keys.delete(e.code); if (this.open) e.stopImmediatePropagation(); } }, true);
    addEventListener('resize', () => { if (this.open) this.fit(false); });
  }
  // 정적인 층(건물·도로)을 한 번만 그려 둠
  bake() {
    const L = this.level, fp = L.footprints, Z = L.zone;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    if (Z) { const B = L.bound; x0 = -B; x1 = B; z0 = -B; z1 = B; }
    else for (const r of [...fp, ...L.roads]) { const h = Math.max(r.w, r.d) / 2; x0 = Math.min(x0, r.x - h); x1 = Math.max(x1, r.x + h); z0 = Math.min(z0, r.z - h); z1 = Math.max(z1, r.z + h); }
    if (!isFinite(x0)) { x0 = z0 = -100; x1 = z1 = 100; }
    const pad = 12; x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
    this.box = { x0, x1, z0, z1, w: x1 - x0, d: z1 - z0 };
    const S = this.bs = Math.min(3, 2400 / Math.max(this.box.w, this.box.d));   // px / m
    const cv = this.base = document.createElement('canvas'); cv.width = Math.ceil(this.box.w * S); cv.height = Math.ceil(this.box.d * S);
    const c = cv.getContext('2d');
    c.fillStyle = '#1b1d1a'; c.fillRect(0, 0, cv.width, cv.height);
    c.scale(S, S); c.translate(-x0, -z0);
    if (L.mapImage) drawWildMap(c, L);
    else if (Z) { c.fillStyle = '#16242c'; c.fillRect(x0, z0, x1 - x0, Z.inPlay ? (-262 - z0) : 0); }   // 강
    c.fillStyle = '#34373b';
    for (const r of L.roads) c.fillRect(r.x - r.w / 2, r.z - r.d / 2, r.w, r.d);
    for (const f of fp) { c.save(); c.translate(f.x, f.z); c.rotate(-f.rot); c.fillStyle = f.c; c.fillRect(-f.w / 2, -f.d / 2, f.w, f.d); c.restore(); }
    // 구역 격자 (격리구역: 길 사이 블록 A~F · 6~1)
    if (L.mapMarks) {   // 장소 이름
      c.textAlign = 'center'; c.font = '700 7px system-ui, sans-serif'; c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.65)'; c.fillStyle = 'rgba(255,255,255,.82)'; c.lineJoin = 'round';
      for (const m of L.mapMarks) if (m.t) { c.strokeText(m.t, m.x, m.z - 9); c.fillText(m.t, m.x, m.z - 9); }
    }
    if (Z && !L.mapMarks) {
      c.font = 'bold 9px ui-monospace, monospace'; c.fillStyle = 'rgba(255,255,255,.28)'; c.textAlign = 'center';
      const xs = [-240, -135, -45, 45, 135, 240], zs = [-218, -135, -45, 45, 135, 240];
      xs.forEach((x, i) => zs.forEach((z, j) => c.fillText('ABCDEF'[i] + '-' + (6 - j), x, z)));
    }
  }
  ppm() { return this.fitS * this.zoom; }
  fit(reset = true) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = this.cv.clientWidth, H = this.cv.clientHeight;
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); this.dpr = dpr;
    // 작전 지도: 왼쪽 안내 창에 가리지 않게 남은 오른쪽 자리에 맞춤
    const pl = this.el.classList.contains('plan') ? document.getElementById('bmPlan') : null, padL = pl && !pl.hidden ? pl.offsetLeft + pl.offsetWidth + 10 : 0;
    this.fitS = Math.min((W - padL) / this.box.w, H / this.box.d) * 0.94;
    if (reset) { this.zoom = 1; this.cx = this.box.x0 + this.box.w / 2 - padL / 2 / this.fitS; this.cz = this.box.z0 + this.box.d / 2; }
  }
  zoomBy(k) { this.zoom = Math.min(8, Math.max(1, this.zoom * k)); this.clamp(); }
  clamp() { const b = this.box; this.cx = Math.min(b.x1, Math.max(b.x0, this.cx)); this.cz = Math.min(b.z1, Math.max(b.z0, this.cz)); }
  center() { const I = this.info?.(); if (I) { this.cx = I.eye.x; this.cz = I.eye.z; this.zoom = Math.max(this.zoom, 2.5); this.clamp(); } }
  show(on) {
    if (on === this.open) return;
    this.open = on; this.el.hidden = !on; this.keys.clear();
    if (on) { const n = this.level.wreck?.log.length | 0; if (n !== (this.wreckN | 0)) { this.wreckN = n; this.bake(); } this.fit(true); this.draw(); }   // 보스가 무너뜨린 건물이 있으면 다시 그림
  }
  toggle() { this.show(!this.open); }
  update(dt) {
    if (!this.open) return;
    const v = 260 / this.ppm() * dt * 2.2;   // 화면 기준 일정한 속도
    if (this.keys.has('ArrowLeft')) this.cx -= v * 60 * 0.06;
    if (this.keys.has('ArrowRight')) this.cx += v * 60 * 0.06;
    if (this.keys.has('ArrowUp')) this.cz -= v * 60 * 0.06;
    if (this.keys.has('ArrowDown')) this.cz += v * 60 * 0.06;
    if (this.keys.size) this.clamp();
    this.draw();
  }
  draw() {
    const c = this.c, I = this.info?.() || {}, d = this.dpr, W = this.cv.width / d, H = this.cv.height / d, s = this.ppm();
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = '#0c0d0e'; c.fillRect(0, 0, W, H);
    const X = (x) => W / 2 + (x - this.cx) * s, Y = (z) => H / 2 + (z - this.cz) * s;
    c.imageSmoothingEnabled = true;
    c.drawImage(this.base, X(this.box.x0), Y(this.box.z0), this.box.w * s, this.box.d * s);
    // 섹터 격자 (A-1 …): 가는 선 + 칸 왼쪽 위 이름
    if (I.grid) {
      c.strokeStyle = 'rgba(255,255,255,.09)'; c.lineWidth = 1; c.font = '700 10px ui-monospace, monospace'; c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,.28)';
      for (const g of I.grid) { c.strokeRect(X(g.ax), Y(g.az), (g.bx - g.ax) * s, (g.bz - g.az) * s); if ((g.bx - g.ax) * s > 34) c.fillText(g.label, X(g.ax) + 4, Y(g.az) + 12); }
    }
    // 감염체 출현 지역: 가장자리가 흐린 붉은 원
    for (const zn of I.zones || []) {
      const r = zn.r * s, g = c.createRadialGradient(X(zn.x), Y(zn.z), r * 0.15, X(zn.x), Y(zn.z), r);
      const a = zn.hot ? 0.5 : 0.32;
      g.addColorStop(0, `rgba(220,30,20,${a})`); g.addColorStop(0.7, `rgba(220,30,20,${a * 0.6})`); g.addColorStop(1, 'rgba(220,30,20,0)');
      c.fillStyle = g; c.beginPath(); c.arc(X(zn.x), Y(zn.z), r, 0, Math.PI * 2); c.fill();
      c.setLineDash([5, 5]); c.strokeStyle = `rgba(255,70,50,${a + 0.2})`; c.lineWidth = 1.2; c.beginPath(); c.arc(X(zn.x), Y(zn.z), r * 0.92, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
    c.font = '600 12px system-ui, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
    const label = (t, x, y, col) => { c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 3.5; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
    // 탈출 지점
    if (I.exfil) {
      const x = X(I.exfil.x), y = Y(I.exfil.z), on = I.exfil.on;
      c.strokeStyle = on ? '#5be37a' : 'rgba(120,220,140,.6)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.stroke();
      c.font = '900 12px system-ui, sans-serif'; c.fillStyle = c.strokeStyle; c.fillText('H', x, y + 4.5);
      c.font = '600 12px system-ui, sans-serif'; label(on ? '탈출 지점' : '탈출 지점 (목표 완료 후)', x, y + 26, on ? '#9cf0ae' : 'rgba(190,230,200,.8)');
    }
    // 목표
    let mi = 0;
    (I.sites || []).forEach((t) => {
      const x = X(t.x), y = Y(t.z), h = t.side ? 6 : 8;
      c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
      c.fillStyle = t.done ? 'rgba(140,140,140,.85)' : t.side ? '#e07b39' : '#f0b429'; c.strokeStyle = '#111'; c.lineWidth = 2;
      c.fillRect(-h, -h, h * 2, h * 2); c.strokeRect(-h, -h, h * 2, h * 2); c.restore();
      c.font = '900 11px ui-monospace, monospace'; c.fillStyle = '#111'; c.fillText(t.done ? '✓' : t.side ? '+' : String(++mi), x, y + 4);
      c.font = '600 12px system-ui, sans-serif'; label((t.side ? '부가 · ' : '') + t.title, x, y - 15, t.done ? 'rgba(200,200,200,.75)' : t.side ? '#f3a46e' : '#ffd77a');
    });
    // 적 거점 (붉은 사각 · 크기별 막대) · 관심 지점 (?)
    for (const o of I.outposts || []) {
      const x = X(o.x), y = Y(o.z);
      c.fillStyle = o.done ? 'rgba(130,130,130,.8)' : '#d8322a'; c.strokeStyle = '#111'; c.lineWidth = 2; c.fillRect(x - 7, y - 7, 14, 14); c.strokeRect(x - 7, y - 7, 14, 14);
      c.fillStyle = '#fff'; for (let i = 0; i < o.size; i++) c.fillRect(x - 5 + i * 4, y - 3, 2.5, 6);
      c.font = '600 11px system-ui, sans-serif'; label(o.done ? '제압한 거점' : o.title, x, y + 21, o.done ? 'rgba(200,200,200,.7)' : '#ff8a80');
    }
    for (const P of I.pois || []) {
      const x = X(P.x), y = Y(P.z);
      c.fillStyle = P.done ? 'rgba(120,120,120,.7)' : '#3aa8e0'; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 1.5; c.stroke();
      c.font = '900 10px system-ui, sans-serif'; c.fillStyle = '#fff'; c.fillText('?', x, y + 3.5);
    }
    // 강하 지점 (작전 지도)
    if (I.pick) {
      const x = X(I.pick.x), y = Y(I.pick.z), t = performance.now() / 1000, r = 13 + 3 * Math.sin(t * 4);
      c.strokeStyle = '#4fc3ff'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x - 7, y); c.moveTo(x + 7, y); c.lineTo(x + 20, y); c.moveTo(x, y - 20); c.lineTo(x, y - 7); c.moveTo(x, y + 7); c.lineTo(x, y + 20); c.stroke();
      c.fillStyle = '#4fc3ff'; c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill();
      c.font = '700 13px system-ui, sans-serif'; label('강하 지점', x, y + 34, '#8fdcff');
    }
    // 플레이어
    if (I.eye && !I.pick) {
      const x = X(I.eye.x), y = Y(I.eye.z);
      c.save(); c.translate(x, y); c.rotate(-I.yaw);
      c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 46, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); c.fill();
      c.fillStyle = '#f0b429'; c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -12); c.lineTo(8.5, 9); c.lineTo(0, 4); c.lineTo(-8.5, 9); c.closePath(); c.stroke(); c.fill();
      c.restore();
    }
    // 축척
    const m = this.zoom > 3 ? 25 : this.zoom > 1.6 ? 50 : 100;
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(16, H - 22, m * s, 3);
    c.font = '600 11px system-ui, sans-serif'; c.textAlign = 'left'; label(m + 'm', 16, H - 28, '#ddd');
  }
}
