// 씨앗 잡음: 같은 seed 면 어느 기기에서나 같은 값 (지형 · 배치가 모두 여기서 나옴)
export function makeNoise(seed) {
  let s = (Math.abs(seed | 0) % 2147483646) + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const P = new Uint8Array(512), a = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) P[i] = a[i & 255];
  const GX = new Float64Array(16), GY = new Float64Array(16);
  for (let i = 0; i < 16; i++) { GX[i] = Math.cos(i / 16 * Math.PI * 2 + 0.2); GY[i] = Math.sin(i / 16 * Math.PI * 2 + 0.2); }
  const n = (x, y) => {   // -1 ~ 1
    const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, xi = X & 255, yi = Y & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const g = (ix, iy, dx, dy) => { const h = P[P[ix & 255] + (iy & 255)] & 15; return GX[h] * dx + GY[h] * dy; };
    const n00 = g(xi, yi, fx, fy), n10 = g(xi + 1, yi, fx - 1, fy), n01 = g(xi, yi + 1, fx, fy - 1), n11 = g(xi + 1, yi + 1, fx - 1, fy - 1);
    return ((n00 + (n10 - n00) * u) * (1 - v) + (n01 + (n11 - n01) * u) * v) * 1.45;
  };
  const fbm = (x, y, oct = 4, gain = 0.5) => { let a2 = 1, f = 1, t = 0, w = 0; for (let i = 0; i < oct; i++) { t += n(x * f + i * 17.3, y * f - i * 9.1) * a2; w += a2; a2 *= gain; f *= 2.03; } return t / w; };
  const ridge = (x, y, oct = 4, gain = 0.5) => { let a2 = 1, f = 1, t = 0, w = 0; for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(n(x * f + i * 31.7, y * f + i * 5.9)); t += v * v * a2; w += a2; a2 *= gain; f *= 2.07; } return t / w; };   // 0 ~ 1 (능선이 1)
  return { n, fbm, ridge };
}
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export function makeRand(seed) { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
