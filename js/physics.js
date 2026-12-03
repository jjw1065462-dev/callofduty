// Rapier 물리 월드
import RAPIER from 'rapier';

export let R = null;
export async function initPhysics() { await RAPIER.init(); R = RAPIER; }

// 충돌 그룹: (소속 << 16) | 필터
export const GROUP = {
  WORLD: 0x0001, PLAYER: 0x0002, PROJECTILE: 0x0004, RAGDOLL: 0x0008,
};
export const groups = (member, filter) => (member << 16) | filter;
export const PLAYER_GROUPS = groups(GROUP.PLAYER, 0xffff & ~GROUP.PROJECTILE & ~GROUP.RAGDOLL);
export const PROJECTILE_GROUPS = groups(GROUP.PROJECTILE, 0xffff & ~GROUP.PLAYER & ~GROUP.RAGDOLL);
export const PLAYER_QUERY = groups(GROUP.PLAYER, 0xffff & ~GROUP.PROJECTILE & ~GROUP.RAGDOLL);
// 쓰러진 병사(래그돌): 지형·소품과만 부딪힘 (플레이어·수류탄·다른 시체와는 통과)
export const RAGDOLL_GROUPS = groups(GROUP.RAGDOLL, 0xffff & ~GROUP.PLAYER & ~GROUP.PROJECTILE & ~GROUP.RAGDOLL);

export const quatY = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });

export class Physics {
  constructor() {
    this.world = new R.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = 1 / 60;
    this.dynamic = [];     // { mesh, body }
  }

  addStaticBox(cx, cy, cz, hx, hy, hz, rotY = 0) {
    const d = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz);
    if (rotY) d.setRotation(quatY(rotY));
    return this.world.createCollider(d);
  }

  addDynamic(mesh, colliderDesc, { density = 1, friction = 0.7, restitution = 0.1, linDamp = 0.1, angDamp = 0.3 } = {}) {
    const p = mesh.position, q = mesh.quaternion;
    const body = this.world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
      .setLinearDamping(linDamp).setAngularDamping(angDamp));
    colliderDesc.setDensity(density).setFriction(friction).setRestitution(restitution);
    const collider = this.world.createCollider(colliderDesc, body);
    const rec = { mesh, body, collider, home: { p: p.clone(), q: q.clone() } };
    this.dynamic.push(rec);
    return rec;
  }

  sync() {
    for (const d of this.dynamic) {
      if (d.body.isSleeping()) continue;
      const t = d.body.translation(), r = d.body.rotation();
      d.mesh.position.set(t.x, t.y, t.z);
      d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      if (t.y < -20) this.resetDynamic(d);
    }
  }
  resetDynamic(d) {
    d.body.setTranslation(d.home.p, true); d.body.setRotation(d.home.q, true);
    d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); d.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  // 광선 판정: { toi, point, normal, collider } 또는 null
  ray(origin, dir, maxToi, excludeCollider = null, groupsFilter = undefined) {
    const ray = new R.Ray(origin, dir);
    const h = this.world.castRayAndGetNormal(ray, maxToi, true, undefined, groupsFilter, excludeCollider);
    if (!h) return null;
    const toi = h.toi ?? h.timeOfImpact;
    return {
      toi, collider: h.collider, normal: h.normal,
      point: { x: origin.x + dir.x * toi, y: origin.y + dir.y * toi, z: origin.z + dir.z * toi },
    };
  }
}
