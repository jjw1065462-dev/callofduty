// 언덕 맵의 지도 그림 (작전 지도 · 미니맵 공용): 언덕 그늘 바탕 + 길. c 는 1 단위 = 1m 로 맞춰진 상태
export function drawWildMap(c, L, dim = 1) {
  const M = L.mapImage; c.save(); c.globalAlpha = dim; c.imageSmoothingEnabled = true; c.drawImage(M.canvas, -M.e, -M.e, M.e * 2, M.e * 2); c.globalAlpha = 1;
  c.lineCap = c.lineJoin = 'round';
  const P = L._roadPaths || (L._roadPaths = L.roadLines.map(l => { const p = new Path2D(); l.pts.forEach((q, i) => (i ? p.lineTo(q.x ?? q[0], q.z ?? q[1]) : p.moveTo(q.x ?? q[0], q.z ?? q[1]))); return { p, w: l.w, k: l.kind }; }));
  for (const r of P) { c.strokeStyle = 'rgba(10,11,12,.55)'; c.lineWidth = r.w + 1.6; c.stroke(r.p); }
  for (const r of P) { c.strokeStyle = r.k === 'track' ? '#7d6a4c' : r.k === 'high' ? '#5a5e63' : '#4a4d52'; c.lineWidth = r.w; c.stroke(r.p); }
  c.restore();
}
