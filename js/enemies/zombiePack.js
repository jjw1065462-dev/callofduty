// 좀비 조형 결과를 파일로 굽기·읽기 (three 없이: node 에서 굽고 브라우저에서 읽음)
// ───── 미리 구운 파일 ─────
// 형식: 'ZMB1' + u32 머리 JSON 길이 + JSON + (구역마다) pos i16×3 · nor i8×4 · col u8×4 · 재질별 index u32
export function packZombie(z) {
  const head = { id: z.id, scale: z.scale, extras: z.extras, joints: z.joints, rig: z.rig || null, ...(z.plates ? { plates: z.plates } : {}), regions: [] }, chunks = [];
  for (const r of z.regions) {
    const n = r.pos.length / 3, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], r.pos[i * 3 + a]); hi[a] = Math.max(hi[a], r.pos[i * 3 + a]); }
    const P = new Int16Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { C[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, r.rough[i])) * 255); N[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, r.emit[i] / 4)) * 127); }
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) {
      P[i * 3 + a] = Math.round(((r.pos[i * 3 + a] - lo[a]) / Math.max(1e-6, hi[a] - lo[a])) * 65535 - 32768);
      N[i * 4 + a] = Math.round(Math.max(-1, Math.min(1, r.nor[i * 3 + a])) * 127);
      C[i * 4 + a] = Math.round(Math.max(0, Math.min(1, Math.pow(r.col[i * 3 + a], 1 / 2.2))) * 255);   // 감마로 저장 (어두운 색 정밀도)
    }
    head.regions.push({ step: r.step, n, lo, hi, ni: r.idx.length, skin: !!r.skin });
    chunks.push(P, N, C, r.idx); if (r.skin) chunks.push(r.skin);
  }
  const js = new TextEncoder().encode(JSON.stringify(head)), pad = (4 - (js.length + 8) % 4) % 4;
  let size = 8 + js.length + pad; for (const c of chunks) size += c.byteLength + ((4 - c.byteLength % 4) % 4);
  const buf = new Uint8Array(size), dv = new DataView(buf.buffer);
  buf.set([90, 77, 66, 49]); dv.setUint32(4, js.length + pad, true); buf.set(js, 8); buf.fill(32, 8 + js.length, 8 + js.length + pad);
  let o = 8 + js.length + pad;
  for (const c of chunks) { buf.set(new Uint8Array(c.buffer, c.byteOffset, c.byteLength), o); o += c.byteLength + ((4 - c.byteLength % 4) % 4); }
  return buf;
}
export function unpackZombie(ab) {
  const dv = new DataView(ab), hl = dv.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, hl)));
  let o = 8 + hl; const take = (T, n, bpe) => { const a = new T(ab, o, n); o += n * bpe; o += (4 - o % 4) % 4; return a; };
  const regions = head.regions.map(R => {
    const P = take(Int16Array, R.n * 3, 2), N = take(Int8Array, R.n * 4, 1), C = take(Uint8Array, R.n * 4, 1);
    const pos = new Float32Array(R.n * 3), nor = new Float32Array(R.n * 3), col = new Float32Array(R.n * 3), rough = new Float32Array(R.n), emit = new Float32Array(R.n);
    for (let i = 0; i < R.n; i++) { rough[i] = C[i * 4 + 3] / 255; emit[i] = N[i * 4 + 3] / 127 * 4; }
    for (let i = 0; i < R.n; i++) for (let a = 0; a < 3; a++) {
      pos[i * 3 + a] = R.lo[a] + (P[i * 3 + a] + 32768) / 65535 * (R.hi[a] - R.lo[a]);
      nor[i * 3 + a] = N[i * 4 + a] / 127; col[i * 3 + a] = Math.pow(C[i * 4 + a] / 255, 2.2);
    }
    const idx = take(Uint32Array, R.ni, 4);
    const skin = R.skin ? take(Uint8Array, R.n * 8, 1) : null;
    return { step: R.step, pos, nor, col, rough, emit, idx, skin };
  });
  return { id: head.id, scale: head.scale, extras: head.extras, joints: head.joints, rig: head.rig, plates: head.plates || null, regions };
}
