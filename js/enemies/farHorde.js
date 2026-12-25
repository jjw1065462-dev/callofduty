// 먼 무리 (격리구역 7지구): 75m 밖을 떠도는 수백 마리의 아주 싼 좀비 실루엣
//   · 인스턴싱 1번 그리기, 상자 7개짜리 사람 모양 · 걷는 다리·흔들리는 몸은 꼭짓점 셰이더에서 (뼈·AI 없음)
//   · 무리(10~25마리)가 한 덩어리로 들판을 떠돌고, 일부는 총소리 쪽(플레이어)으로 몰려옴
//   · 가까이 오면(75m) 진짜 좀비로 바뀜 (작전 중·수 제한 안에서만), 아니면 멀리 다른 무리로 옮겨 감
import * as THREE from 'three';

const NEAR = 75;   // 이보다 가까우면 실루엣을 지우고 진짜 좀비로
const rnd = (a, b) => a + Math.random() * (b - a);

function figureGeometry() {
  const parts = [];
  const box = (w, h, d, x, y, z, limb, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z);
    g.setAttribute('limb', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(limb), 1));
    parts.push(g);
  };
  box(0.17, 0.86, 0.19, -0.11, 0.43, 0, 1);            // 다리
  box(0.17, 0.86, 0.19, 0.11, 0.43, 0, 2);
  box(0.44, 0.62, 0.26, 0, 1.17, 0, 0);                // 몸통
  box(0.23, 0.25, 0.24, 0, 1.6, 0.06, 0);              // 머리 (앞으로 처짐)
  box(0.11, 0.11, 0.62, -0.27, 1.34, 0.26, 3, 0.25);  // 앞으로 뻗은 팔
  box(0.11, 0.11, 0.55, 0.27, 1.28, 0.2, 3, 0.45);
  // 합치기 (색은 인스턴스마다)
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), limb = new Float32Array(n), idx = [];
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); limb.set(g.attributes.limb.array, o);
    for (const i of g.index.array) idx.push(i + o);
    o += g.attributes.position.count; g.dispose();
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  G.setAttribute('limb', new THREE.BufferAttribute(limb, 1)); G.setIndex(idx);
  return G;
}

export class FarHorde {
  // opts: { n, half (맵 반폭), minZ (강 북쪽 끝), lite }
  constructor(scene, { n = 240, half = 290, minZ = -250, ground = null } = {}) {
    this.gy = ground || (() => 0);
    this.n = n; this.half = half; this.minZ = minZ;
    const geo = figureGeometry();
    const anim = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { anim[i * 2] = Math.random() * 6.28; anim[i * 2 + 1] = rnd(4.2, 6.4); }
    geo.setAttribute('aAnim', new THREE.InstancedBufferAttribute(anim, 2));
    this.uTime = { value: 0 };
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.uTime;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float limb;\nattribute vec2 aAnim;\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = uTime * aAnim.y * 0.5 + aAnim.x;
        if (limb > 0.5 && limb < 2.5) {                       // 다리: 엉덩이를 축으로 앞뒤로 (질질 끌듯)
          float sd = limb < 1.5 ? 1.0 : -1.0, k = clamp((0.86 - transformed.y) / 0.86, 0.0, 1.0);
          transformed.z += sd * sin(ph) * 0.3 * k;
          transformed.y += max(0.0, sd * cos(ph)) * 0.05 * k;
        } else {                                               // 몸·머리·팔: 앞으로 숙이고 좌우로 비틀거림
          float up = max(transformed.y - 0.86, 0.0);
          transformed.y += abs(sin(ph)) * 0.04;
          transformed.z += up * 0.32;
          transformed.x += sin(ph) * 0.07 * up;
          if (limb > 2.5) transformed.y += sin(ph * 1.3 + aAnim.x) * 0.06;
        }`);
    };
    mat.customProgramCacheKey = () => 'farHorde1';
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = false;
    this.mesh.name = 'farHorde';
    const PAL = [0x8d8272, 0x7a7466, 0x6e6a62, 0x9a8f7c, 0x7f6f5c, 0x6a6f66, 0x8a7a70, 0x5c5850, 0xa09482];
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) { c.setHex(PAL[(Math.random() * PAL.length) | 0]).multiplyScalar(rnd(0.85, 1.15)); this.mesh.setColorAt(i, c); }
    this.mesh.userData.dyn = true;   // 정적 묶기·먼 곳 숨기기에서 제외
    scene.add(this.mesh);
    // 무리
    const G = Math.max(5, Math.round(n / 26));
    this.groups = [];
    // 무리 위 흙먼지 (멀리서 '떼'로 보이게): 부드러운 원 텍스처 한 장
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const cx2 = cv.getContext('2d'), gr = cx2.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    cx2.fillStyle = gr; cx2.fillRect(0, 0, 64, 64);
    const dustM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: 0x8a7458, transparent: true, opacity: 0.2, depthWrite: false });
    for (let g = 0; g < G; g++) {
      const p = this.randPoint(null, 0), r = rnd(7, 13);
      const dust = new THREE.Sprite(dustM); dust.scale.set(r * 3.2, r * 0.9, 1); dust.userData.dyn = true; scene.add(dust);
      this.groups.push({ x: p.x, z: p.z, tx: p.x, tz: p.z, sp: rnd(0.35, 0.75), r, seek: false, t: 0, dust });
    }
    this.m = [];
    for (let i = 0; i < n; i++) {
      const g = this.groups[i % G], a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * g.r;
      this.m.push({ g, ox: Math.cos(a) * d, oz: Math.sin(a) * d, x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d, yaw: rnd(0, 6.28), sp: rnd(0.8, 1.2), hidden: false });
    }
    this.mtx = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    this.cd = 0; this.home = null;
  }
  randPoint(cam, minD = 120, maxD = 300) {
    for (let k = 0; k < 20; k++) {
      const x = rnd(-this.half, this.half), z = rnd(this.minZ, this.half);
      if (!cam) return { x, z };
      const d = Math.hypot(x - cam.x, z - cam.z); if (d > minD && d < maxD) return { x, z };
    }
    return { x: rnd(-this.half, this.half), z: rnd(this.minZ, this.half) };
  }
  // cam: 카메라 위치 · promote(p, yaw): 진짜 좀비로 바꾸면 true · pull: 무리가 플레이어 쪽으로 몰려오는 정도 (0~1)
  update(dt, cam, promote = null, pull = 0) {
    this.uTime.value += dt;
    this.cd -= dt;
    const half = this.half, minZ = this.minZ;
    for (const g of this.groups) {
      g.t -= dt;
      const dx = g.tx - g.x, dz = g.tz - g.z, d = Math.hypot(dx, dz);
      if (d < 3 || g.t < 0) {   // 새 목적지: 대부분은 아무 데나, 작전 중엔 일부가 플레이어 쪽으로
        g.seek = Math.random() < pull;
        const p = g.seek ? { x: cam.x + rnd(-25, 25), z: cam.z + rnd(-25, 25) } : this.randPoint(null);
        g.tx = Math.max(-half, Math.min(half, p.x)); g.tz = Math.max(minZ, Math.min(half, p.z)); g.t = rnd(40, 90);
      } else { const v = Math.min(d, g.sp * dt * (g.seek ? 1.6 : 1)); g.x += dx / d * v; g.z += dz / d * v; }
      g.dust.position.set(g.x, this.gy(g.x, g.z) + g.r * 0.25, g.z); g.dust.visible = this.mesh.visible && Math.hypot(g.x - cam.x, g.z - cam.z) > NEAR + 15;
    }
    const mtx = this.mtx, cx = cam.x, cz = cam.z;
    for (let i = 0; i < this.n; i++) {
      const m = this.m[i], g = m.g;
      const tx = g.x + m.ox, tz = g.z + m.oz, dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
      if (d > 0.3) {
        const v = Math.min(d, g.sp * m.sp * dt * (g.seek ? 1.6 : 1) * (d > 4 ? 1.5 : 1));
        m.x += dx / d * v; m.z += dz / d * v;
        const want = Math.atan2(dx, dz); let dy = want - m.yaw; dy -= Math.round(dy / 6.2832) * 6.2832; m.yaw += dy * Math.min(1, dt * 2);
      }
      const pd = Math.hypot(m.x - cx, m.z - cz);
      if (pd < NEAR) {
        // 가까이 옴: 진짜 좀비로 (작전 중) · 못 바꾸면 경계에서 잠깐 숨겼다가, 더 다가오면 먼 무리로 옮김
        if (promote && this.cd <= 0 && promote(m.x, m.z, Math.atan2(cx - m.x, cz - m.z))) { this.cd = 0.35; this.relocate(m, cam); }
        else if (!promote || pd < NEAR - 8) this.relocate(m, cam);
        else { m.hidden = true; mtx.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, mtx); continue; }
      }
      m.hidden = false;
      this.p.set(m.x, this.gy(m.x, m.z), m.z); this.q.setFromAxisAngle(this.up, m.yaw); this.s.setScalar(m.sp);
      mtx.compose(this.p, this.q, this.s); this.mesh.setMatrixAt(i, mtx);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  relocate(m, cam) {   // 플레이어에게서 먼 무리로 옮김 (화면 뒤쪽일 수 있도록 무작위)
    const far = this.groups.filter(g => Math.hypot(g.x - cam.x, g.z - cam.z) > 150);
    const g = far.length ? far[(Math.random() * far.length) | 0] : this.groups[(Math.random() * this.groups.length) | 0];
    const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * g.r;
    m.g = g; m.ox = Math.cos(a) * d; m.oz = Math.sin(a) * d; m.x = g.x + m.ox; m.z = g.z + m.oz;
  }
  set visible(v) { this.mesh.visible = v; }
}
