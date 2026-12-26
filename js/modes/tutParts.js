// 훈련 코스 공용: 상자 · 원통을 재질마다 합쳐 그리기 · 캔버스 그림 재질 (tutCourse.js · tutRaid.js)
import * as THREE from 'three';
import { concat } from '../world/instancer.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// 같은 재질끼리 한 덩어리로 (문 하나 = 재질 수만큼만 그림)
export class Parts {
  constructor(par) { this.par = par; this.b = new Map(); }
  add(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { if (!this.b.has(m)) this.b.set(m, []); this.b.get(m).push([g, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))]); return this; }
  box(w, h, d, m, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz); }
  cyl(r0, r1, h, m, x, y, z, rx, ry, rz, s = 8) { return this.add(new THREE.CylinderGeometry(r0, r1, h, s), m, x, y, z, rx, ry, rz); }
  done(shadow = true) { const out = []; for (const [m, L] of this.b) { const o = new THREE.Mesh(concat(L), m); o.castShadow = shadow && !m.transparent && !m.isMeshBasicMaterial; o.receiveShadow = !m.isMeshBasicMaterial; this.par.add(o); out.push(o); } this.b.clear(); return out; }
}
export const cnv = (w, h, f, o = {}, basic = false) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return basic ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false, ...o }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.65, ...o }); };
