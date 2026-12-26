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
// 적이 설 자리 검사: 지형·소품만 (플레이어·래그돌·총알 제외)
export const STAND_QUERY = groups(GROUP.PLAYER, 0xffff & ~GROUP.PLAYER & ~GROUP.PROJECTILE & ~GROUP.RAGDOLL);
// 작은 물체(수류탄 · 떨어진 총 · 조각)가 부딪히는 것: 지형·소품·시체 (플레이어·래그돌·다른 던진 것 제외)
export const SMALL_QUERY = groups(GROUP.PROJECTILE, 0xffff & ~GROUP.PLAYER & ~GROUP.PROJECTILE & ~GROUP.RAGDOLL);
const STAND_HALF = { x: 0.28, y: 0.65, z: 0.28 }, NO_ROT = { x: 0, y: 0, z: 0, w: 1 };
// 떨어진 총: 지형·소품과만 (손에 쥔 채 시작하므로 몸과 부딪히면 튕겨 나감)
export const LOOSE_GROUPS = groups(GROUP.RAGDOLL, 0xffff & ~GROUP.PLAYER & ~GROUP.PROJECTILE & ~GROUP.RAGDOLL);

export const quatY = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });

export class Physics {
  constructor() {
    this.world = new R.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = 1 / 60;
    this.dynamic = [];     // { mesh, body }
    this.skipBody = null;  // 탄 차량: 내가 쏜 탄·광선이 무시할 몸체 (main 에서 잠깐 켬)
  }

  addStaticBox(cx, cy, cz, hx, hy, hz, rotY = 0) {
    const d = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz);
    if (rotY) d.setRotation(quatY(rotY));
    return this.world.createCollider(d);
  }

  // mass(kg)를 주면 부피와 상관없이 실제 무게로. com: 무게 중심(콜라이더 기준, 예: 고깔은 아래쪽 받침이 무거움), inertia: 주 관성
  addDynamic(mesh, colliderDesc, { density = 1, mass = 0, com = null, inertia = null, friction = 0.7, restitution = 0.1, linDamp = 0.1, angDamp = 0.3 } = {}) {
    const p = mesh.position, q = mesh.quaternion;
    const body = this.world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
      .setLinearDamping(linDamp).setAngularDamping(angDamp));
    if (mass && com && inertia) colliderDesc.setMassProperties(mass, com, inertia, { x: 0, y: 0, z: 0, w: 1 });
    else if (mass) colliderDesc.setMass(mass);
    else colliderDesc.setDensity(density);
    colliderDesc.setFriction(friction).setRestitution(restitution);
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

  // 사람이 설 자리가 비었는지: 발 위 0.45m(계단 한두 칸·연석은 괜찮게) ~ 머리 1.75m 를 반지름 0.28m 캡슐로 검사. 플레이어·래그돌·총알은 무시
  standClear(x, y, z) {
    const cap = this._cap || (this._cap = new R.Capsule(0.37, 0.28));
    // intersectionWithShape 는 물체를 모두 훑어서 큰 맵에서 1ms 넘게 걸림 → 가까운 물체만 찾아 하나씩 검사 (결과는 같음, 100배쯤 빠름)
    const at = { x, y: y + 1.1, z }; let hit = false;
    this.world.collidersWithAabbIntersectingAabb(at, STAND_HALF, (c) => {
      if (!c) return true;
      const g = c.collisionGroups(); if (!((STAND_QUERY >>> 16) & g & 0xffff) || !((g >>> 16) & STAND_QUERY & 0xffff)) return true;
      return !(hit = c.intersectsShape(cap, at, NO_ROT));
    });
    return !hit;
  }
  // 벽·상자 안에 겹친 자리면 같은 층(높이 ±0.4m)의 가장 가까운 빈 바닥으로 옮김 (maxR 안). 원래 자리가 비었거나 못 찾으면 그대로
  freeSpot(p, maxR = 4) {
    if (this.standClear(p.x, p.y, p.z)) return p;
    const down = { x: 0, y: -1, z: 0 };
    for (const strict of [true, false]) {   // 먼저 원래 자리 쪽으로 막힘 없는 곳 (벽 너머 다른 방으로 넘어가지 않게)
      for (let r = 0.5; r <= maxR + 1e-6; r += 0.5) {
        const n = Math.max(8, Math.round(r * 10));
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + r, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
          const h = this.ray({ x, y: p.y + 1.0, z }, down, 1.5, null, STAND_QUERY);
          if (!h || h.normal.y < 0.7) continue;
          const y = h.point.y; if (Math.abs(y - p.y) > 0.4 || !this.standClear(x, y, z)) continue;
          if (strict && this.ray({ x, y: y + 1.0, z }, { x: -Math.cos(a), y: 0, z: -Math.sin(a) }, Math.max(0, r - 0.3), null, STAND_QUERY)) continue;
          return p.clone ? p.clone().set(x, y, z) : { x, y, z };
        }
      }
    }
    return p;
  }

  // p 에서 수평 방향 (dx, dz) 로 막히지 않고 같은 높이 바닥(±0.3m)을 걸어갈 수 있는 거리 (0.25m 간격, 최대 maxD)
  clearRun(p, dx, dz, maxD) {
    const down = { x: 0, y: -1, z: 0 }; let d = 0;
    for (let t = 0.25; t <= maxD + 1e-6; t += 0.25) {
      const x = p.x + dx * t, z = p.z + dz * t, h = this.ray({ x, y: p.y + 1.0, z }, down, 1.5, null, STAND_QUERY);
      if (!h || h.normal.y < 0.7 || Math.abs(h.point.y - p.y) > 0.3 || !this.standClear(x, h.point.y, z)) break;
      d = t;
    }
    return d;
  }

  // 작고 빠른 물체가 바닥을 뚫지 않게: 지난 자리(last) → 지금 자리 사이에 땅·벽이 있으면 그 앞(r 만큼 띄움)에 되돌려 놓고 살짝 튕김
  //   물리 엔진의 뚫림 방지는 높이판 지형에서 듣지 않아 (수류탄 넷 중 셋이 빠짐) 매 프레임 직접 검사. last 는 여기서 갱신. 부딪혔으면 { point, normal }
  sweep(body, last, r = 0.036, e = 0.22, grip = 0.75) {
    const t = body.translation(), dx = t.x - last.x, dy = t.y - last.y, dz = t.z - last.z, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return null;
    const ray = new R.Ray(last, { x: dx / L, y: dy / L, z: dz / L }); let h = null, toi = 0;
    for (let k = 0, inside; k < 3; k++) {   // 이미 어떤 물체 속에 있으면 (toi 0) 그 물체는 빼고 다시: 바위 속에 끼었다가 그 아래 땅으로 빠지지 않게
      h = this.world.castRayAndGetNormal(ray, L, true, undefined, SMALL_QUERY, inside, body); if (!h) break;
      toi = h.toi ?? h.timeOfImpact; if (toi > 1e-5) break; inside = h.collider; h = null;
    }
    if (!h) { last.x = t.x; last.y = t.y; last.z = t.z; return null; }
    const n = h.normal, k = toi / L, point = { x: last.x + dx * k, y: last.y + dy * k, z: last.z + dz * k }; if (n.x * dx + n.y * dy + n.z * dz > 0) { n.x = -n.x; n.y = -n.y; n.z = -n.z; }
    const v = body.linvel(), vn = Math.min(0, v.x * n.x + v.y * n.y + v.z * n.z), q = (a, m) => (a - vn * m) * grip - vn * m * e;
    last.x = point.x + n.x * r; last.y = point.y + n.y * r; last.z = point.z + n.z * r;
    body.setTranslation({ x: last.x, y: last.y, z: last.z }, true); body.setLinvel({ x: q(v.x, n.x), y: q(v.y, n.y), z: q(v.z, n.z) }, true);
    return { point, normal: n, collider: h.collider };
  }

  // 광선 판정: { toi, point, normal, collider } 또는 null
  ray(origin, dir, maxToi, excludeCollider = null, groupsFilter = undefined) {
    const ray = new R.Ray(origin, dir);
    const h = this.world.castRayAndGetNormal(ray, maxToi, true, undefined, groupsFilter, excludeCollider, this.skipBody || undefined);
    if (!h) return null;
    const toi = h.toi ?? h.timeOfImpact;
    return {
      toi, collider: h.collider, normal: h.normal,
      point: { x: origin.x + dir.x * toi, y: origin.y + dir.y * toi, z: origin.z + dir.z * toi },
    };
  }
}
