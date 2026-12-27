// 컷신 무대: 배우(이야기에만 나오는 사람 · 레이스 자신의 몸) + 전차 같은 행렬 차량. 컷신이 끝나면 hide()
import * as THREE from 'three';
import { Soldiers } from '../enemies/soldier.js';
import { SKIN, apcSkin, lightTankSkin, jeepSkin } from '../assets/vehicleSkins.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;

// 1인칭용 몸: 목 위(머리 · 헬멧 · 헤드셋)를 잘라 냄
function below(geo, mats, y) { const o = geo.clone(), ix = geo.index.array, P = geo.attributes.position, idx = [], G = [], arm = (k) => Math.abs(P.getX(k)) > 0.23 && P.getY(k) > 1.12;   // 두 팔도 뺌 (1인칭 손과 겹침)
  for (const g of geo.groups) { const st = idx.length, lim = mats[g.materialIndex]?.name === 'body' ? y + 0.07 : y; for (let i = g.start; i < g.start + g.count; i += 3) if (Math.max(P.getY(ix[i]), P.getY(ix[i + 1]), P.getY(ix[i + 2])) < lim && !arm(ix[i]) && !arm(ix[i + 1]) && !arm(ix[i + 2])) idx.push(ix[i], ix[i + 1], ix[i + 2]); G.push([st, idx.length - st, g.materialIndex]); } o.setIndex(idx); o.clearGroups(); for (const g of G) o.addGroup(...g); return o; }
// ───── 배우 ───── 싸움과 상관없는 사람들: 자리 · 방향 · 자세(act.js)를 컷신이 정함
class Idle { constructor() { this.on = true; this.speed = 0; this.run = false; this.crouch = 0; this.faceYaw = null; this.aim = 0; this.back = false; } update() {} reset() {} shotBy() {} }
export class Cast {
  // defs: [{ id, face, h, body: true 면 머리 없는 몸(1인칭) }]
  constructor(story, defs) { this.st = story; this.defs = defs; }
  async load() { await this.st.dress(this.defs); return this; }
  make() {
    if (this.set) return this; const o = this.st.o, far = [o.rect.x0 - 60, -80, o.rect.z1 + 100];
    for (const d of this.defs) {
      if (d.body && d.look?.person && !d.cut) { d.cut = true; const P = d.look.person, no = new THREE.MeshBasicMaterial({ visible: false }); d.look = { ...d.look, person: { ...P, id: (P.id || '') + 'cut', geo: below(P.geo, P.mats, 1.52), mats: P.mats.map(m => /head|helmet|opacity/i.test(m.name) ? no : m) } }; }
      const S = new Soldiers(o.scene, d.tpl || this.st.body(d), [{ p: far, yaw: 0 }], { physics: o.physics, effects: null }); if (this.set) this.set.addMore(S.list); else this.set = S; const s = S.list[0]; s.def = d; s.brain = new Idle(); s.manual = s.keep = true; s.ring.visible = false; s.phase = this.set.list.length * 2.3; if (!d.rifle) { s.rifle.visible = false; s.disarmed = true; }
      s.actor?.clear();
    }
    this.list = this.set.list; this.set.ai = true; this.hide(); return this;
  }
  by(id) { return this.list.find(s => s.def.id === id); }
  put(id, p, yaw) { const s = typeof id === 'string' ? this.by(id) : id; s.root.visible = true; s.root.position.copy(p); s.base.copy(p); (s.lastP ||= V()).copy(p); s.root.rotation.y = yaw; s.brain.faceYaw = yaw; return s; }
  hide() { for (const s of this.list || []) { s.root.visible = false; s.actor?.clear(); } }
  update(dt, eye) { this.set?.update(dt, eye, 1); }
}

// ───── 행렬 차량 ───── 앞 = +z 로 만든 모델을 앞 = -z 로 돌려 둠. drive(거리)로 바퀴를 굴림
export function convoyCar(kind, glow = () => new THREE.Object3D()) {
  if (!SKIN.ready) return null; const g = new THREE.Group(), m = kind === 'tank' ? lightTankSkin({ glow }) : kind === 'jeep' ? jeepSkin('lav', { glow, hmgMount: () => null }) : apcSkin(); m.g.rotation.y = PI; g.add(m.g);
  const spin = (m.wheels || []).map(w => [w.spin || w, w.r || m.wr || 0.45]); g.userData.drive = (d) => { for (const [w, r] of spin) w.rotation.x = d / r; }; g.userData.m = m; g.traverse(o => { o.userData.dyn = o.userData.noCull = true; }); return g;
}
