// 적 병사: 스킨 메시 + Mixamo 애니메이션(다리/몸) + 팔 IK(소총 거총 자세)
// Dummies 와 같은 인터페이스: list, hitMeshes, alive, root, chest(), head(), hit(), stun, reset()
import * as THREE from 'three';
import { reaction, blastPower } from './stagger.js';
import { clone as skClone } from '../../lib/jsm/utils/SkeletonUtils.js';
import { Ragdoll, RagBind, CORPSE_GROUPS } from './ragdoll.js';
import { R, LOOSE_GROUPS } from '../physics.js';
import { bloodMaterial } from '../fx/effects.js';
import { buildTriIndex, gatherSurface, raySurface, projectDecal, growMaterial } from '../fx/wounds.js';
import { Brain } from './ai.js';
import { dressSoldier } from './soldierModel.js';
import { wearPerson } from './people.js';
import { setWornLod, wornLodCount, dressWorn } from '../gear-worn.js';
import { lazyHit } from './proxy.js';
import { AnatomyRig } from './anatomy.js';
import { Gore } from './gore.js';
import { freezeCorpse, disposeCorpse } from './corpse.js';
import { settings, device, LITE, PHONE } from '../settings.js';

// 래그돌 조각 → 움직일 뼈
const RAG_BONES = [['pelvis', 'Hips'], ['chest', 'Spine1'], ['head', 'Head'], ...['Left', 'Right'].flatMap(s => ['Arm', 'ForeArm', 'UpLeg', 'Leg'].map(n => [s + n, s + n]))];
const HP = 65;   // 몸통 소총 3발 · 권총 2발, 머리는 무조건 한 발
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const _a = V(), _b = V(), _c = V(), _t = V(), _m = V(), _e = V();
const _pk = V(0.115, 0.1, -0.13);   // 개머리판 자리 (Spine2 기준) — 대원 모델은 체형마다 다름 (tpl.pocket)
const _pf = V(), _pr = V(), _pu = V();   // posePerson (twoBoneIK 가 _a~_e 를 씀)
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _mat = new THREE.Matrix4(), _mat2 = new THREE.Matrix4();

// 뼈의 월드 회전을 q 만큼 더 돌림 (부모 기준 로컬 회전으로 환산)
function rotateWorld(bone, q) {
  bone.getWorldQuaternion(_q2); bone.parent.getWorldQuaternion(_q3);
  bone.quaternion.copy(_q3.invert().multiply(q.clone().multiply(_q2)));
  bone.updateMatrixWorld(true);
}
function setWorldQuat(bone, wq) {
  bone.parent.getWorldQuaternion(_q3);
  bone.quaternion.copy(_q3.invert().multiply(wq));
  bone.updateMatrixWorld(true);
}
// 두 뼈 IK: upper(어깨)-lower(팔꿈치)-end(손목). target, pole 은 월드 좌표
export function twoBoneIK(upper, lower, end, target, pole) {
  upper.getWorldPosition(_a); lower.getWorldPosition(_b); end.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  _t.copy(target).sub(_a); const d = clamp(_t.length(), 0.05, (l1 + l2) * 0.998); _t.normalize();
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  _m.copy(pole).sub(_a); _m.addScaledVector(_t, -_m.dot(_t)).normalize();
  _e.copy(_a).addScaledVector(_t, l1 * cosA).addScaledVector(_m, l1 * sinA);   // 원하는 팔꿈치 위치
  _q.setFromUnitVectors(_b.clone().sub(_a).normalize(), _e.clone().sub(_a).normalize());
  rotateWorld(upper, _q);
  lower.getWorldPosition(_b); end.getWorldPosition(_c);
  const want = _a.clone().addScaledVector(_t, d);
  _q.setFromUnitVectors(_c.clone().sub(_b).normalize(), want.sub(_b).normalize());
  rotateWorld(lower, _q);
}
// 두 축(손가락 방향 K, 손바닥 방향 N)으로 회전 만들기
function basisQuat(K, N) {
  const k = K.clone().normalize(), n = N.clone().addScaledVector(k, -N.dot(k)).normalize(), s = V().crossVectors(k, n);
  return new THREE.Quaternion().setFromRotationMatrix(_mat.makeBasis(k, n, s));
}

const RESPAWN_T = 9;   // 사격장: 쓰러진 뒤 다시 서는 시간 (쓰러진 몸은 굳은 시체로 남음)
const WOUNDS = 8;                  // 병사 한 명에 남는 총상 자국 수

// 맞거나 쓰러질 때 부르는 소리 (main.js 가 채움): fn(병사, 'hurt' | 'dead' | 'quiet')
export const voiceHook = { fn: null };

// 보는 눈의 확대: k = 화면 확대율(1 = 기본 시야각), 조준경을 들면 렌즈 안(cos 이내)은 kl → 멀어도 크게 보이는 병사는 자세한 모델로
export const lodView = { k: 1, kl: 1, cos: 2, x: 0, z: -1 };
export function setLodView(cam, lens, v) {
  const L = lodView; L.k = Math.min(1, Math.tan(cam.fov * Math.PI / 360) / 0.767); L.kl = lens?.on ? Math.min(L.k, Math.tan(lens.fov * Math.PI / 360) / 0.767) : L.k;
  L.cos = lens?.on ? Math.cos(Math.min(1.5, lens.fov * Math.PI / 200)) : 2; cam.getWorldDirection(v); const h = Math.hypot(v.x, v.z) || 1; L.x = v.x / h; L.z = v.z / h;
}
export class Soldier {
  // opts: { physics, effects } (없으면 래그돌 대신 간단히 넘어짐)
  constructor(scene, tpl, spot, idx, opts = {}) {
    this.tpl = tpl; this.scene = scene;
    this.physics = opts.physics || null; this.effects = opts.effects || null;
    this.base = new THREE.Vector3(...spot.p);
    this.patrol = spot.patrol || null;
    this.yaw0 = spot.yaw || 0;
    this.phase = idx * 1.7; this.idx = idx;
    this.root = new THREE.Group();
    this.body = new THREE.Group(); this.root.add(this.body);
    scene.add(this.root);

    this.model = skClone(tpl.scene); this.body.add(this.model);
    // 병사마다 다른 외모 (체형은 템플릿, 키·얼굴·피부색·배낭·소매는 여기서)
    this.look = opts.look || null;
    if (this.look?.person) { this.eyes = wearPerson(this.model, this.look.person, this.look.dye, this.look.gear).userData.eyes || null; this.body.scale.setScalar(this.look.h); if (this.look.arm) this.outfit = { vest: !!this.look.gear }; }   // 실사 민간인 (people.js)
    else if (this.look) { this.dress = dressSoldier(this.model, this.look, idx); this.body.scale.setScalar(this.look.h); }
    // 사진 장비: 드러난 피부(얼굴 틈·손목·목)를 이 병사 피부색으로 (구운 정점 색의 평균에 대한 비율로 곱함 → 명암은 그대로)
    if (tpl.uniform && this.dress) {
      const sk = this.model.getObjectByName('wornGear')?.children.find(o => o.name === 'gear_skin');
      if (sk) {
        const avg = tpl.skinAvg ??= (() => { const c = sk.geometry.attributes.color, a = [0, 0, 0]; if (!c) return null; for (let i = 0; i < c.count; i++) { a[0] += c.getX(i); a[1] += c.getY(i); a[2] += c.getZ(i); } return a.map(x => Math.max(1e-3, x / c.count)); })();
        if (avg) { const t = this.dress.U.uSkin.value; sk.material = sk.material.clone(); sk.material.color.setRGB(Math.min(2.5, t.r / avg[0]), Math.min(2.5, t.g / avg[1]), Math.min(2.5, t.b / avg[2])); }
      }
    }
    // 병사별 차림: 복면·선글라스·장갑·군화는 모두 같고, 조끼는 있거나 없음 + 셔츠·바지·조끼 색이 사람마다 다름
    if (tpl.uniform) { this.outfit = outfitOf(idx); dressWorn(this.model, { ...this.outfit, swap: !!LITE }); }
    const bone = (n) => this.model.getObjectByName('mixamorig' + n);
    this.b = {};
    for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) this.b[n] = bone(n);
    this.habit = this.look?.habit || null;   // 서 있는 버릇 · 총 드는 법 (캠페인 소대원)
    if (this.look?.sh) for (const s of ['Left', 'Right']) bone(s + 'Arm').position.multiplyScalar(this.look.sh);   // 어깨 너비
    if (this.look?.person) this.b.Head.position.multiplyScalar(0.6);   // 실사 사람: 병사 뼈대는 목이 길어(12cm) 원래 비율(7cm)로
    for (const s of ['Left', 'Right']) {
      for (const n of ['Shoulder', 'Arm', 'ForeArm', 'Hand']) this.b[s + n] = bone(s + n);
      this.b[s + 'Fingers'] = ['Index', 'Middle', 'Ring', 'Pinky'].map(f => [1, 2, 3].map(k => bone(s + 'Hand' + f + k)));
      this.b[s + 'Thumb'] = [1, 2, 3].map(k => bone(s + 'HandThumb' + k));
    }
    // 기본 자세(T포즈) 정보: 손의 손가락 방향/손바닥 방향 (모델 기준)
    this.model.updateMatrixWorld(true);
    const inv = this.model.matrixWorld.clone().invert();
    this.bind = {};
    for (const s of ['Left', 'Right']) {
      const h = this.b[s + 'Hand'], mid = bone(s + 'HandMiddle1');
      const hp = h.getWorldPosition(V()).applyMatrix4(inv), mp = mid.getWorldPosition(V()).applyMatrix4(inv);
      const K = mp.sub(hp).normalize(), N = V(0, -1, 0);
      this.bind[s] = { K, N, q: h.getWorldQuaternion(new THREE.Quaternion()), basis: basisQuat(K, N) };
      this.bind[s + 'Fingers'] = this.b[s + 'Fingers'].flat().concat(this.b[s + 'Thumb']).map(b => b.quaternion.clone());
    }
    // 민간인: 총 든 병사 대기 자세 대신 똑바로 선 편한 자세 (기본 자세 = 곧은 다리 · 곧은 허리) 로 끌어당김
    //   사복 용의자(look.sus)는 무기를 숨기고 있을 때만 (raidPeople 이 켬)
    this.relaxed = !!this.look?.civ;
    if (this.relaxed || this.look?.sus) {
      this.rest = ['Hips', 'Spine', 'Spine1', 'Spine2', ...['Left', 'Right'].flatMap(s => ['UpLeg', 'Leg', 'Foot'].map(n => s + n))]
        .map(n => [bone(n), bone(n).quaternion.clone()]);
      this.restHip = bone('Hips').position.clone(); this.breath = idx * 1.7;
    }
    this.mixer = new THREE.AnimationMixer(this.model);
    this.act = {
      idle: this.mixer.clipAction(tpl.clips.Idle),
      walk: this.mixer.clipAction(tpl.clips.Walk),
      run: this.mixer.clipAction(tpl.clips.Run),
    };
    for (const a of Object.values(this.act)) a.play();
    this.act.walk.setEffectiveWeight(0); this.act.run.setEffectiveWeight(0);
    this.mixer.update(idx * 0.37);

    this.rifle = tpl.rifle.clone(); this.body.add(this.rifle);
    this.lod = 0; this.lodN = tpl.uniform || tpl.lods ? wornLodCount(this.model) : 1;

    this.hitMeshes = [];
    this.model.traverse(o => { if (o.name === 'hit') { o.userData.dummy = this; this.hitMeshes.push(lazyHit(o)); } });

    // 표적 표시용 바닥 원 (사격장)
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 28), new THREE.MeshBasicMaterial({ color: 0xf0b429, transparent: true, opacity: 0.35, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; this.root.add(ring); this.ring = ring;

    // 래그돌 뼈/끝점
    this.nodes = {};
    this.model.traverse(o => { if (o.name.startsWith('mixamorig')) this.nodes[o.name.replace('mixamorig', '')] = o; });
    this.ragdoll = null; this.rifleBody = null;
    this.wounds = []; this.wi = 0;
    this.skins = [];
    if (tpl.uniform) {   // 사진 장비: 총상은 장비·드러난 피부 표면에 (숨긴 예전 군복 말고), 부위 켜고 끄기 없음
      this.model.getObjectByName('wornGear').traverse(o => { if (o.isSkinnedMesh) this.skins.push(o); });
      this.triIdx = tpl.triIdx ??= buildTriIndex(this.skins);
    } else {
      this.model.traverse(o => { if (o.isSkinnedMesh && !o.userData.layer) this.skins.push(o); });
      this.triIdx = this.dress ? buildTriIndex(this.skins, this.dress.visible) : this.look?.person ? buildTriIndex(this.skins) : (tpl.triIdx ??= buildTriIndex(this.skins));
    }
    const bones = this.skins[0].skeleton.bones;
    this.boneIdx = new Map(bones.map((b, i) => [b, i]));
    // 해부학 뼈대: 몸은 해부학 뼈 200개에 입혀져 있고 Mixamo 뼈(조종)를 따라감
    this.anat = tpl.anatomy ? new AnatomyRig(this.model, tpl.anatomy) : null;
    this.headOff = tpl.headOff ?? 0.1;
    const byName = new Map(bones.map(b => [b.name, b]));
    // 조종 뼈 하나 → 그 뼈가 움직이는 몸 뼈들 (총상: 맞은 부위의 실제 표면을 찾을 때)
    this.deformIdx = (b) => [b, ...((tpl.anatomy?.deformOf[b.name.replace('mixamorig', '')]) || []).map(n => byName.get(n))]
      .map(x => this.boneIdx.get(x)).filter(i => i !== undefined);
    this.bodySet = [...new Set(['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftUpLeg', 'RightUpLeg']
      .flatMap(n => bone(n) ? this.deformIdx(bone(n)) : []))];   // 겹치는 뼈 한 번만 (전엔 같은 면을 두 번 계산)

    // 피격 파손 (사진 장비 병사만): 군복 구멍 속 근육·뼈·장기, 해부 단면이 있는 절단
    this.gore = tpl.uniform && !LITE ? new Gore(this) : null;   // 아이패드판: 없음 (래그돌·출혈만)
    this.aimT = 0; this.pitch = 0; this.flinch = 0; this.flinchT = 9; this.flinchK = 0; this.flinchF = -1; this.flinchS = 0; this.burnT = 0;
    this.reset();
  }

  // freeze: 쓰러져 있던 몸을 굳은 시체로 남기고 다시 씀 (모드를 바꿀 때는 false)
  reset(freeze = true) {
    if (freeze && !this.alive && this.root.visible && this.deathT > 0 && this.deathT < 1e3 && this.physics && this.onCorpse) {
      try { this.onCorpse(freezeCorpse(this, 3)); } catch (e) { console.warn('corpse', e); }
    }
    if (this.ragdoll) { this.ragdoll.dispose(); this.ragdoll = null; }
    if (this.rifleBody) { this.physics.world.removeRigidBody(this.rifleBody); this.rifleBody = null; }
    if (this.rifle.parent !== this.body) this.body.add(this.rifle);
    for (const w of this.wounds) w.visible = false;
    this.pooled = false; this.actor = null;
    // 부상 되돌리기: 잘린 팔다리, 주저앉음, 총 놓침
    for (const b of this.cutBones || []) b.scale.setScalar(1);
    for (const m of this.stumps || []) m.parent?.remove(m);
    for (const g of this.gibs || []) { this.physics?.world.removeRigidBody(g.body); g.mesh.parent?.remove(g.mesh); if (g.own) g.mesh.traverse(o => o.geometry?.dispose()); }
    this.cut = new Set(); this.cutBones = []; this.stumps = []; this.gibs = [];
    this.gore?.reset(); this.segDmg = {}; if (this.eyes) this.eyes.dead = false;
    for (const h of this.hitMeshes) h.layers.set(0);
    this.down = false; this.downK = 0; this.downSide = null; this.downPool = false; this.disarmed = false;
    this.hp = HP; this.alive = true; this.deathT = 0; this.stun = 0; this.rise = 1; this.flinch = 0; this.flinchT = 9; this.burnT = 0; this.wpT = 0; this.held = false; this.subdued = false;
    this.root.position.copy(this.base); this.root.rotation.set(0, this.yaw0, 0);
    this.body.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0);
    this.root.visible = true; this.ring.visible = !this.brain?.on;
    this.brain?.reset();
  }

  chest(out) { return this.b.Spine2.getWorldPosition(out); }
  head(out) { return this.b.Head.getWorldPosition(out).add(new THREE.Vector3(0, this.headOff, 0)); }

  // info: { point, dir(총알 방향), proxy(맞은 판정 메시), force(충격 크기), blast(폭발 중심) }
  // 추가 info: zone/part(대거처럼 판정 메시 없이 부위를 알 때), k(폭발에 가까운 정도 0~1), melee
  hit(dmg, info = {}) {
    if (this.shield) { this.shield(info); return false; }   // 어린이: 맞지 않음 (피해 · 움찔 · 피 없음)
    if (!this.alive) { this.corpseHit(dmg, info); return false; }
    if (this.netHit) return this.netHit(dmg, info);   // 멀티 급습 참가자: 판정은 방장이
    if (this.soak) dmg = this.soak(dmg, info.zone || info.proxy?.userData.zone, info);   // 급습: 방탄조끼
    this.onHurt?.(this, dmg, info);   // 급습: 맞기 직전 상태로 교전 규칙 판정
    const hp0 = this.hp;
    const zone = info.zone || info.proxy?.userData.zone;
    if (zone === 'head') dmg = Math.max(dmg, this.hp + 1);   // 헤드샷은 한 방
    this.hp -= dmg;
    if (this.hp <= 0 && this.mercy?.(zone, info)) this.hp = 6;   // 급습: 숨이 붙은 채 쓰러짐
    // 피격 반응 (stagger.js): 무기 충격 vs 버팀. 움찔 = 맞은 방향으로 윗몸이 젖혀짐, 휘청 = 잠깐 멈칫(조준·이동 중단)
    if (this.hp > 0) this.react(info, zone);
    // 살아남으면 쏜 쪽으로 교전 (한 번에 쓰러지면 소리칠 틈이 없음 → 본 동료만 의심)
    if (this.brain?.on && this.hp > 0) this.brain.shotBy(this.brain.w.camera.position);
    if (info.point && info.proxy && info.dir) { const w = this.wound(info); if (w) { info.surf = w.entry; info.exit = w.exit; } }
    const gored = this.gore?.ready && this.physics ? this.goreHit(dmg, info, zone) : false;
    if (this.hp > 0 && !info.burn) this.injure(zone, info);
    else if (info.blast && this.physics && (info.k || 0) > 0.35) this.blastSever(info.blast, info.k, gored);
    if (this.hp <= 0) {
      this.alive = false; this.deathT = 0; this.ring.visible = false; this.held = false;
      this.fallDir = Math.random() < 0.5 ? -1 : 1;
      this.onStruck?.(this, dmg, info, true);   // 멀티 급습 방장: 참가자에게도 알림 (몸이 무너지기 전 자세로)
      this.die(info);
      this.onDown?.(this);
      voiceHook.fn?.(this, zone === 'head' ? 'quiet' : 'dead');
      return true;
    }
    this.onStruck?.(this, dmg, info, false);
    if (hp0 > this.hp && !(info.burn && Math.random() > 0.06)) voiceHook.fn?.(this, 'hurt');
    return false;
  }
  // 움찔 · 휘청
  react(info, zone) {
    const lv = reaction(this.kind || 'soldier', info.blast ? blastPower(info.k || 0) : (info.stagger ?? 1), zone); if (lv <= 0) return;
    this.flinchT = 0; this.flinchK = lv === 2 ? 1.5 : 1;
    const d = info.dir || (info.blast ? this.root.position.clone().sub(info.blast) : null);
    if (d) {   // 몸 기준 방향: fx > 0 이면 뒤에서 맞음(앞으로 숙음), sx 옆
      const yaw = this.root.rotation.y, fwx = -Math.sin(yaw), fwz = -Math.cos(yaw), l = Math.hypot(d.x, d.z) || 1;
      this.flinchF = (d.x * fwx + d.z * fwz) / l; this.flinchS = (d.x * -fwz + d.z * fwx) / l;
    } else { this.flinchF = -1; this.flinchS = 0; }
    if (lv === 2) this.stun = Math.max(this.stun, 0.45);
  }

  // 가까운 폭발: 팔다리가 떨어져 나감 (폭발에 가까운 쪽부터, 가까울수록 여러 곳 · 무릎·팔꿈치 위에서 잘리기도)
  blastSever(c, k, gored) {
    const n = k > 0.75 ? 2 + (Math.random() < 0.55 ? 1 : 0) : k > 0.55 ? 1 + (Math.random() < 0.5 ? 1 : 0) : Math.random() < 0.7 ? 1 : 0;
    const segs = this.nearSegs(c, ['LeftLeg', 'RightLeg', 'LeftForeArm', 'RightForeArm']);
    for (let i = 0; i < Math.min(n, segs.length); i++) {
      const high = gored && k > 0.6 && Math.random() < 0.6;
      this.sever(high ? segs[i].replace('Leg', 'UpLeg').replace('ForeArm', 'Arm') : segs[i], c);
    }
  }
  // 쓰러진 몸에 총알: 자국·피·구멍이 더 생기고(쌓이면 팔다리가 떨어짐) 맞은 곳이 밀림. 점수·킬과는 무관
  corpseHit(dmg, info) {
    if (!this.ragdoll || !this.root.visible) return;
    const zone = info.zone || info.proxy?.userData.zone;
    if (info.point && info.proxy && info.dir) { const w = this.wound(info); if (w) { info.surf = w.entry; info.exit = w.exit; } }
    if (this.gore?.ready && this.physics) this.goreHit(dmg, info, zone);
    if (info.point && info.dir) {
      const d = V(info.dir.x, info.dir.y, info.dir.z).normalize();
      this.ragdoll.hitAt(info.point, d, 0.2 + (info.force ?? 2) * 0.2);
    }
    this.anatDirty = true;
  }
  // 살아남은 부상: 다리 → 주저앉음, 팔 → 총을 놓침, 폭발 → 쓰러져 주저앉고 다리를 잃기도 함
  injure(zone, info) {
    const bn = (info.part || info.proxy?.parent?.name || '').replace('mixamorig', '');
    const side = bn.startsWith('Left') ? 'Left' : 'Right';
    const dir = info.dir ? V(info.dir.x, 0, info.dir.z) : V();
    if (info.blast) {
      const k = info.k ?? 0.3, away = this.root.position.clone().sub(info.blast).setY(0).normalize();
      this.stun = Math.max(this.stun, 0.9 + k * 2.5);
      if (k > 0.2 || Math.random() < 0.4) {
        const legs = this.nearSegs(info.blast, ['LeftLeg', 'RightLeg']);
        if (k > 0.28 && Math.random() < 0.5) this.sever(legs[0], info.blast);
        this.collapse(legs[0].slice(0, -3));
      }
      if (Math.random() < 0.3 + k) this.disarm(away);
      return;
    }
    if (zone === 'limb') {
      if (bn.includes('Leg')) this.collapse(side);
      else if (Math.random() < (info.melee ? 0.9 : 0.65)) this.disarm(dir);
    } else if (zone === 'body') {
      if (this.hp < 30 && Math.random() < 0.4) this.collapse(Math.random() < 0.5 ? 'Left' : 'Right');
      if (info.melee && Math.random() < 0.5) this.disarm(dir);
    }
  }
  // 주저앉음: 그 자리에 앉아서 (총이 있으면) 계속 쏨, 움직이지 못함
  collapse(side) {
    if (this.down) return;
    this.down = true; this.downSide = side || 'Left'; this.downK = 0; this.downPool = false;
  }
  // 총을 놓침: 소총이 물리로 떨어짐. 다리가 멀쩡하면 주우러 감
  disarm(dir) {
    if (this.disarmed || !this.physics || this.noRifle) return;
    this.disarmed = true;
    this.dropRifle(dir && dir.lengthSq() > 0 ? dir.clone().normalize() : V(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(), 1.6);
    if (this.brain) { this.brain.fetchT = 0; this.brain.pickT = 0; }
  }
  // 급습: 소총 대신 권총을 듦 (mesh = 권총 겉모습, null 이면 소총으로). 떨어뜨리기 · 줍기 · 총구는 소총 자리(this.rifle)를 같이 씀
  setHandgun(on, mesh) {
    this.handgun = on; if (this.hgMesh) { this.hgMesh.removeFromParent(); this.hgMesh = null; }
    for (const c of this.rifle.children) if (!c.isSprite) c.visible = !on;
    if (on && mesh) { this.hgMesh = mesh; this.rifle.add(mesh); }
  }
  rifleSpot() { if (!this.rifleBody) return null; const t = this.rifleBody.translation(); return V(t.x, t.y, t.z); }
  pickUp() {
    if (!this.disarmed) return;
    if (this.rifleBody) { this.physics.world.removeRigidBody(this.rifleBody); this.rifleBody = null; }
    this.body.add(this.rifle); this.disarmed = false;
  }
  dropRifle(dir, speed = 1.2) {
    const r = this.rifle; r.visible = true;
    this.root.updateMatrixWorld(true); r.updateMatrixWorld(true);
    this.root.parent.attach(r);
    const box = Soldier.rifleBox ??= new THREE.Box3().setFromObject(this.tpl.rifle, true);
    const size = this.handgun ? V(0.04, 0.13, 0.22) : box.getSize(V()), cen = this.handgun ? V(0, -0.03, -0.02) : box.getCenter(V());
    const rb = this.physics.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(r.position.x, r.position.y, r.position.z)
      .setRotation({ x: r.quaternion.x, y: r.quaternion.y, z: r.quaternion.z, w: r.quaternion.w })
      .setLinvel(dir.x * speed, 0.6, dir.z * speed).setAngvel({ x: Math.random() * 3 - 1.5, y: Math.random() * 2 - 1, z: Math.random() * 3 - 1.5 }).setAngularDamping(0.8));
    this.physics.world.createCollider(R.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2).setTranslation(cen.x, cen.y, cen.z)
      .setDensity(300).setFriction(0.9).setRestitution(0.1).setCollisionGroups(LOOSE_GROUPS), rb);
    this.rifleBody = rb;
  }
  // 폭발 중심에 가까운 순서 (약간 무작위)
  nearSegs(c, names) {
    this.root.updateMatrixWorld(true);
    return names.map(n => ({ n, d: this.nodes[n].getWorldPosition(V()).distanceTo(c) + Math.random() * 0.35 })).sort((a, b) => a.d - b.d).map(e => e.n);
  }
  // 팔다리 절단: 무릎/팔꿈치 아래 뼈를 0으로 줄이고, 끝에 상처를 붙이고, 떨어진 조각은 물리로 날아감
  sever(seg, from) {
    if (LITE) return;   // 아이패드판: 절단 없음
    if (!seg || this.cut.has(seg) || !this.physics) return;
    const lower = seg.replace('UpLeg', 'Leg').replace(/(Left|Right)Arm$/, '$1ForeArm');
    if (lower !== seg && this.cut.has(lower)) return;   // 아래쪽이 이미 떨어져 나감 → 같은 조각이 두 번 생기지 않게
    if (this.gore?.ready) return this.goreSever(seg, from);
    seg = seg.replace('UpLeg', 'Leg').replace(/(Left|Right)Arm$/, '$1ForeArm');   // 예전 방식은 무릎·팔꿈치 아래만
    if (this.cut.has(seg)) return;
    this.cut.add(seg);
    const bone = this.nodes[seg], parent = bone.parent, end = this.nodes[seg.endsWith('Leg') ? seg.replace('Leg', 'Foot') : seg.replace('ForeArm', 'Hand')];
    this.root.updateMatrixWorld(true);
    const A = bone.getWorldPosition(V()), Bp = end.getWorldPosition(V()), axis = Bp.clone().sub(A), len = axis.length(); axis.normalize();
    const leg = seg.endsWith('Leg'), ext = leg ? 0.12 : 0.1;
    // 떨어져 나간 조각
    const M = this.tpl.materials || {};
    const S = Soldier.gibKit ??= {
      cloth: M.camo || new THREE.MeshStandardMaterial({ color: 0x5b5a44, roughness: 0.95 }),
      boot: M.boot || new THREE.MeshStandardMaterial({ color: 0x1b1a18, roughness: 0.7 }),
      skin: new THREE.MeshStandardMaterial({ color: 0x8a6450, roughness: 0.65 }),
      raw: new THREE.MeshStandardMaterial({ color: 0x4a0806, roughness: 0.35, metalness: 0.05 }),
      bone: new THREE.MeshStandardMaterial({ color: 0xcfc3a8, roughness: 0.6 }),
    };
    // 조각 모양: 위(잘린 쪽)가 굵고 아래로 가늘어지는 천 + 찢긴 단면 + 뼈 끝, 다리는 군화 / 팔은 장갑 낀 손
    const g = new THREE.Group(), r = leg ? 0.064 : 0.047, L = len + ext;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, L, 12, 1, true), S.cloth); g.add(tube);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 12), S.raw); cap.rotation.x = -Math.PI / 2; cap.position.y = L / 2 - 0.004; g.add(cap);
    const bn = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.25, 0.035, 6), S.bone); bn.position.y = L / 2 + 0.012; g.add(bn);
    if (leg) {
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.9, 0.13, 12), S.boot); bt.position.y = -L / 2 + 0.06; g.add(bt);
      const ft = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.075, 0.27), S.boot); ft.position.set(0, -L / 2 - 0.02, -0.07); g.add(ft);
    } else { const h = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.15, 0.04), S.skin); h.position.y = -L / 2 - 0.06; g.add(h); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const mid = A.clone().addScaledVector(axis, L / 2), q = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), axis);
    g.position.copy(mid); g.quaternion.copy(q); this.root.parent.add(g);
    const away = mid.clone().sub(from || this.root.position).setY(0).normalize();
    const rb = this.physics.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(mid.x, mid.y, mid.z).setRotation(q)
      .setLinvel(away.x * 4 + (Math.random() - 0.5), 2.2 + Math.random() * 1.5, away.z * 4 + (Math.random() - 0.5))
      .setAngvel({ x: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 8), y: (Math.random() - 0.5) * 6, z: (Math.random() - 0.5) * 14 }).setAngularDamping(0.6).setLinearDamping(0.1));
    this.physics.world.createCollider(R.ColliderDesc.capsule(Math.max(0.02, L / 2 - r), r).setDensity(1000).setFriction(0.9).setRestitution(0.05).setCollisionGroups(LOOSE_GROUPS), rb);
    this.gibs.push({ mesh: g, body: rb });
    // 남은 쪽: 뼈를 줄여서 아래가 사라지고 잘린 끝에 상처
    bone.scale.setScalar(1e-3); this.cutBones.push(bone);
    const st = new THREE.Mesh(new THREE.SphereGeometry(r * 1.15, 10, 7), S.raw);
    st.scale.set(1, 0.75, 1); st.position.copy(A).addScaledVector(axis, 0.015); st.quaternion.copy(q);
    this.root.parent.add(st); parent.attach(st); this.stumps.push(st);
    if (this.effects) { const d = axis.clone().negate(); for (let i = 0; i < 2; i++) this.effects.blood(A, away.clone().setY(0.4).normalize(), A.clone().addScaledVector(away, 0.1), 'limb'); }
  }
  // ── 해부 파손 ──
  // 부위 이름 (팔다리 조각): 손·발은 아래팔·정강이로
  segOf(bn) {
    bn = bn.replace('mixamorig', '');
    const m = bn.match(/^(Left|Right)(UpLeg|Leg|Foot|ToeBase|Toe_End|Arm|ForeArm|Hand.*)$/); if (!m) return null;
    const p = m[2];
    return m[1] + (p === 'UpLeg' ? 'UpLeg' : p === 'Arm' ? 'Arm' : p === 'ForeArm' || p.startsWith('Hand') ? 'ForeArm' : 'Leg');
  }
  // 피해 크기에 따라: 총알은 입구(근육 보임)·출구(근육 찢김) 구멍, 같은 부위에 쌓이면 뼈 골절 → 절단
  //                   폭발은 가까울수록 구멍이 많고 크며 근육·뼈까지 부서짐
  goreHit(dmg, info, zone) {
    const G = this.gore;
    if (info.blast) {
      const k = info.k || 0; if (k < 0.15) return true;
      const n = 2 + Math.floor(k * 5), names = this.nearSegs(info.blast, ['Spine1', 'Spine2', 'Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm']);
      for (let i = 0; i < n; i++) {
        const nm = names[Math.min(names.length - 1, (i + (Math.random() < 0.35 ? 1 : 0)))], r = 0.035 + 0.065 * k * (0.4 + 0.6 * Math.random());
        const torso = !this.segOf(nm);
        let h;
        if (torso && k > 0.3) {
          // 몸통 근접 폭발: 겉(군복·근육·갈비뼈)이 넓게 날아가 장기가 드러남, 근육은 가장자리에 띠로 남아 둘레가 붉게
          const R0 = Math.min(0.2, 0.06 + 0.13 * k * (0.6 + 0.4 * Math.random()));
          h = G.blastHole(info.blast, this.nodes[nm], R0, R0 * 0.85, k > 0.45 ? R0 * 0.65 : 0, 0.28);
        } else if (torso) h = G.blastHole(info.blast, this.nodes[nm], r * 1.3, r * 1.0, 0, 0.22);
        else h = G.blastHole(info.blast, this.nodes[nm], r, k > 0.3 ? r * 0.8 : 0, k > 0.5 ? r * 0.5 : 0);
        if (h && this.effects) {   // 날아가는 살점·옷 조각·피
          this.effects.blood(h.p, h.n, h.p.clone().addScaledVector(h.n, 0.15), torso ? 'body' : 'limb');
          if (k > 0.3) this.effects.chunks(h.p, h.n, (torso ? 8 : 4) + (k * 12 | 0));
        }
        const sg = this.segOf(nm); if (sg) this.segDmg[sg] = (this.segDmg[sg] || 0) + dmg * 0.8;
      }
      return true;
    }
    if (zone === 'head' || !info.surf || !info.proxy) return false;
    const bone = info.proxy.parent, dir = V(info.dir.x, info.dir.y, info.dir.z).normalize(), limb = zone === 'limb';
    const sg = limb ? this.segOf(bone.name) : null, acc = sg ? (this.segDmg[sg] = (this.segDmg[sg] || 0) + dmg) : 0;
    if (!limb) {
      // 몸통: 배·가슴 근육이 뚫려 속 장기가 보임, 피해가 크거나 쌓이면 갈비뼈도 부서짐 · 구멍은 몸속 24cm 까지
      const key = bone.name.includes('Hips') ? 'Belly' : 'Chest', tacc = this.segDmg[key] = (this.segDmg[key] || 0) + dmg;
      const r = (0.012 + dmg * 0.0004) * (1 + Math.min(1, tacc / 150) * 0.6), ribs = key === 'Chest' && (dmg >= 30 || tacc >= 50);
      G.holeAt(info.surf, dir, bone, r, r * 1.3, ribs ? r * 1.1 : 0, 0.24);
      if (info.exit) G.holeAt(info.exit, dir.clone().negate(), bone, r * 1.5, r * 1.9, ribs ? r * 1.4 : 0, 0.2);
      return true;
    }
    const r = 0.010 + dmg * 0.00035, frac = acc >= 70;
    G.holeAt(info.surf, dir, bone, r, frac ? r * 1.2 : 0, frac ? r * 0.9 : 0, 0.07);
    if (info.exit) G.holeAt(info.exit, dir.clone().negate(), bone, r * 1.4, r * 1.1, frac ? r : 0, 0.06);
    if (sg && acc >= 140 && this.physics) this.sever(sg, info.point ? V(info.point.x, info.point.y, info.point.z).addScaledVector(dir, -1) : null);
    return true;
  }
  goreSever(seg, from) {
    const res = this.gore.sever(seg); if (!res) return;
    const d = res.d;
    for (const s of d.drop) this.cut.add(s);
    // 잘려 나간 쪽 판정 메시는 맞지 않게
    const gone = new Set(); for (const s of d.drop) this.nodes[s]?.traverse(o => gone.add(o));
    for (const h of this.hitMeshes) if (gone.has(h.parent)) h.layers.set(31);
    for (const w of this.wounds) if (w.visible && gone.has(w.parent)) w.visible = false;   // 떨어진 쪽 총상 자국
    const A = d.rig && this.model.getObjectByName(d.rig)?.getWorldPosition(V()) || this.root.position.clone();
    if (res.gib) {
      const g = res.gib.group; this.root.parent.add(g);
      const away = g.position.clone().sub(from || this.root.position).setY(0).normalize(), q = g.quaternion;
      const rb = this.physics.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(g.position.x, g.position.y, g.position.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setLinvel(away.x * 4 + (Math.random() - 0.5), 2.2 + Math.random() * 1.5, away.z * 4 + (Math.random() - 0.5))
        .setAngvel({ x: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 8), y: (Math.random() - 0.5) * 6, z: (Math.random() - 0.5) * 14 }).setAngularDamping(0.6).setLinearDamping(0.1));
      const rr = res.gib.r;
      this.physics.world.createCollider(R.ColliderDesc.capsule(Math.max(0.02, res.gib.half - rr), rr).setDensity(1000).setFriction(0.9).setRestitution(0.05).setCollisionGroups(LOOSE_GROUPS), rb);
      this.gibs.push({ mesh: g, body: rb, own: true });
      if (this.effects) for (let i = 0; i < 2; i++) this.effects.blood(g.position, away.clone().setY(0.4).normalize(), g.position.clone().addScaledVector(away, 0.1), 'limb');
    }
    if (this.effects) this.effects.blood(A, V(0, 0.5, 0), A, 'limb');
    if (this.alive) { if (seg.includes('Leg')) this.collapse(d.side); else this.disarm(V(Math.random() - 0.5, 0, Math.random() - 0.5)); }   // 살아남으면 주저앉거나 총을 놓침
  }
  // 떨어진 조각 위치 맞추기
  syncGibs() {
    for (const g of this.gibs) {
      if (g.body.isSleeping()) continue;
      const t = g.body.translation(), q = g.body.rotation();
      g.mesh.position.set(t.x, t.y, t.z); g.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    }
  }
  // 주저앉은 자세: 엉덩이를 바닥에 대고, 다친 다리는 바닥에 뻗고 다른 다리는 무릎을 세워 발을 디딤 (두 발 모두 바닥 높이에 맞춤)
  sitPose(k) {
    const n = this.nodes, y0 = this.root.position.y;
    this.root.updateMatrixWorld(true);
    const bq = this.body.getWorldQuaternion(new THREE.Quaternion()), right = V(1, 0, 0).applyQuaternion(bq), fwd = V(0, 0, -1).applyQuaternion(bq);
    this.body.position.y = -Math.max(0, n.Hips.getWorldPosition(V()).y - y0 - (this.tpl.sit || (this.look?.person ? 0.1 : 0.19))) * k;
    this.body.updateMatrixWorld(true);
    for (const sd of ['Left', 'Right']) {
      const hurt = sd === this.downSide, x = sd === 'Left' ? -1 : 1, a = n[sd + 'UpLeg'].getWorldPosition(V()), f0 = n[sd + 'Foot'].getWorldPosition(V()), kn = n[sd + 'Leg'].getWorldPosition(V());
      const L = a.distanceTo(kn) + kn.distanceTo(f0), fd = V().subVectors(f0, kn).normalize();
      const to = a.clone().addScaledVector(fwd, L * (hurt ? 0.96 : 0.56)).addScaledVector(right, x * (hurt ? 0.1 : 0.05)); to.y = y0 + (hurt ? 0.1 : 0.115) * (this.tpl.hk || 1);
      twoBoneIK(n[sd + 'UpLeg'], n[sd + 'Leg'], n[sd + 'Foot'], f0.lerp(to, k), a.clone().addScaledVector(fwd, 0.6 * L).addScaledVector(right, x * (hurt ? 0.25 : 0.1)).add(V(0, 0.8, 0)));
      n[sd + 'UpLeg'].updateMatrixWorld(true);
      if (!hurt) { const d = n[sd + 'Foot'].getWorldPosition(V()).sub(n[sd + 'Leg'].getWorldPosition(V())).normalize(); _q.setFromUnitVectors(d, fd); rotateWorld(n[sd + 'Foot'], _q); }   // 디딘 발은 바닥과 나란히
      else { _q.setFromAxisAngle(right, -0.25 * k); rotateWorld(n[sd + 'Foot'], _q); }
    }
    this.b.Spine.rotateX(0.14 * k); this.b.Spine.updateMatrixWorld(true);
  }

  // 총상 계산용 면 중심·격자를 미리 만들어 둠 (같은 체형끼리 공유 → 로딩 중 한 번)
  prewarmWounds() {
    if (!this.triIdx) return;
    this.model.updateMatrixWorld(true);
    const all = [...new Set(this.triIdx.flatMap(e => [...(e.base || e).keys()]))];
    gatherSurface(this.skins, this.triIdx, all, { warm: true });
  }
  // 총상: 실제 몸 표면에서 들어간 곳/나간 곳을 찾아 표면을 감싸는 자국을 맞은 뼈에 붙임
  wound(info) {
    const proxy = info.proxy, bone = proxy.parent, zone = proxy.userData.zone;
    const dir = V(info.dir.x, info.dir.y, info.dir.z).normalize();
    let set;
    if (zone === 'body') set = this.bodySet;
    else {
      set = [bone];
      if (bone.parent?.isBone) set.push(bone.parent);
      for (const c of bone.children) if (c.isBone) set.push(c);
      set = [...new Set(set.flatMap(b => this.deformIdx(b)))];
    }
    this.model.updateMatrixWorld(true);
    // 1) 총알 줄 바로 옆 면만 (가는 원기둥) → 들어간 곳·나간 곳 찾기
    const o = V(info.point.x, info.point.y, info.point.z).addScaledVector(dir, -0.3);
    const line = gatherSurface(this.skins, this.triIdx, set, { o, d: dir, r: 0.06, len: 1.1 });
    const ent = raySurface(line, o, dir, 1.1);
    if (!ent) return null;
    const head = zone === 'head', limb = zone === 'limb';
    // 관통: 같은 부위 반대편 표면 (몸통은 배낭·장비에 막힐 수 있음)
    const out = raySurface(line, ent.point.clone().addScaledVector(dir, 0.02), dir, head ? 0.3 : limb ? 0.2 : 0.45, true);
    // 2) 자국은 맞은 점 둘레 면만 모아서 감쌈
    this.placeWound(set, ent, bone, false, head ? 0.075 : limb ? 0.085 : 0.11);
    let exit = null;
    if (out && out.point.distanceTo(ent.point) > 0.05) { exit = out.point; this.placeWound(set, out, bone, true, head ? 0.12 : limb ? 0.12 : 0.16); }
    return { entry: ent.point, exit };
  }
  placeWound(set, hit, bone, exit, size) {
    size *= 0.85 + Math.random() * 0.3;
    const tris = gatherSurface(this.skins, this.triIdx, set, { o: hit.point, d: hit.normal, r: size * 0.7 + 0.015, len: 0 });   // 자국 무늬(가운데·아래 흘러내림)가 닿는 범위
    const geo = projectDecal(tris, hit.point, hit.normal, size, (Math.random() - 0.5) * 0.5);
    if (!geo) return;
    let m = this.wounds[this.wi];
    if (!m) { m = new THREE.Mesh(geo, growMaterial(bloodMaterial('entry0'))); m.renderOrder = 2; m.receiveShadow = true; this.wounds[this.wi] = m; }
    else { m.geometry.dispose(); m.geometry = geo; }
    this.wi = (this.wi + 1) % WOUNDS;
    m.material.map = bloodMaterial((exit ? 'exit' : 'entry') + ((Math.random() * 3) | 0)).map;
    m.userData.t = 0; m.userData.exit = exit; m.material.userData.grow.value = exit ? 0.6 : 0.4;
    if (m.parent) m.parent.remove(m);
    m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); m.updateMatrix(); m.updateMatrixWorld(true);
    bone.attach(m); m.visible = true;
  }
  growWounds(dt) {
    for (const m of this.wounds) {
      if (!m.visible || m.userData.t >= 1) continue;
      m.userData.t = Math.min(1, m.userData.t + dt / (m.userData.exit ? 2 : 3));
      const e = 1 - (1 - m.userData.t) ** 2, g0 = m.userData.exit ? 0.6 : 0.4;
      m.material.userData.grow.value = g0 + (1 - g0) * e;
    }
  }

  // 쓰러짐: 래그돌로 전환 + 소총을 떨어뜨림
  die(info) {
    if (!this.physics) return;
    this.root.updateMatrixWorld(true);
    const ref = this.root.getWorldQuaternion(new THREE.Quaternion());
    const n = this.nodes, w = V();
    this.ragdoll = new Ragdoll(this.physics.world, (k) => n[k].getWorldPosition(w), ref, { skip: this.cut, vel: this.vel, vmax: info.blast ? 6.5 : 4, s: this.tpl.hk || 1 });
    this.ragBind = new RagBind(this.ragdoll, Object.fromEntries(RAG_BONES.map(([p, b]) => [p, n[b]])));
    const dir = info.dir ? V(info.dir.x, info.dir.y, info.dir.z).normalize() : V(0, 0, 1).applyQuaternion(ref);
    if (info.blast) this.ragdoll.blast(info.blast, info.force || 3, 0.3);   // 폭발: 가까운 부위일수록 세게 밀려 쓸려 넘어짐
    else this.ragdoll.shot(dir, info.force ?? 2, info.point);               // 총알: 힘이 풀려 그 자리에서 무너짐
    // 소총: 손에서 놓쳐서 따로 떨어짐 (이미 놓쳤으면 그대로)
    if (!this.rifleBody && !this.noRifle && !this.disarmed) this.dropRifle(dir, 1.2);
  }

  // 맨손 제압: 피 없이 축 늘어져 앞으로 쓰러짐
  subdue(dir) {
    if (!this.alive) return false;
    this.hp = 0; this.alive = false; this.deathT = 0; this.ring.visible = false;
    this.held = false; this.subdued = true; this.pooled = true;
    this.die({ dir, force: 0.6 });
    this.onDown?.(this);
    return true;
  }

  // 쓰러진 시체에 폭발: 밀려나고, 가까우면 몸이 더 찢기고 팔다리가 떨어져 나감
  blast(center, force, radius = 7.5) {
    if (!this.ragdoll || !this.root.visible) return;
    const d = this.ragdoll.center().distanceTo(center);
    if (d > radius) return;
    this.ragdoll.blast(center, force / Math.max(1, d), 0.25);
    const k = 1 - d / radius;
    if (k < 0.2) return;
    const gored = this.gore?.ready && this.physics ? this.goreHit(140 * k, { blast: center, k }, 'body') : false;
    if (k > 0.4) this.blastSever(center, k * 0.9, gored);
    this.anatDirty = true;
  }

  // 소총 위치 (body 기준): 개머리판을 오른쪽 어깨에, aim=1 이면 거총, 0 이면 총구를 내린 경계 자세
  placeRifle(aim, pitch) {
    const inv = _mat2.copy(this.body.matrixWorld).invert();
    const chest = this.b.Spine2.getWorldPosition(V()).applyMatrix4(inv);
    const pocket = chest.add(this.tpl.pocket || _pk), C = this.habit?.carry, lo = 1 - aim;
    const butt = V(0, -0.018, 0.334);
    const down = lo * (C ? C.down : 0.62); if (C?.at) pocket.add(V(C.at[0] * lo, C.at[1] * lo, C.at[2] * lo));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch - down, 0.06 + lo * (C ? C.yaw : 0.35), lo * (C ? C.roll : 0.25), 'YXZ'));
    this.rifle.quaternion.copy(q);
    this.rifle.position.copy(pocket).sub(butt.applyQuaternion(q));
    this.rifle.updateMatrixWorld(true);
  }

  // 팔 IK + 손 방향 + 손가락 말기
  poseArms() {
    const R = this.rifle, rq = R.getWorldQuaternion(new THREE.Quaternion());
    const W = (x, y, z) => R.localToWorld(V(x, y, z));
    const bodyPole = (x, y, z) => this.body.localToWorld(V(x, y, z));
    const G = this.tpl.grip;
    if (G) {   // 총 표면에 맞춰 둔 쥐는 자세를 그대로 (손목 위치 · 손 · 손가락)
      twoBoneIK(this.b.RightArm, this.b.RightForeArm, this.b.RightHand, R.localToWorld(G.Right.p.clone()), bodyPole(0.55, 0.7, 0.25));
      // 왼손: 어깨를 앞으로 내밀고, 그래도 안 닿으면 손을 총열덮개를 따라 몸 쪽으로 당겨 잡음 (팔이 떠서 손이 총에서 떨어지지 않게)
      const lt = G.Left.p.clone(), cl = this.nodes?.LeftShoulder, sp = V(), ap = V();
      if (cl) {
        cl.getWorldPosition(sp); this.b.LeftArm.getWorldPosition(ap).sub(sp).normalize();
        const to = R.localToWorld(lt.clone()).sub(sp).normalize(), an = ap.angleTo(to);
        if (an > 0.01) rotateWorld(cl, _q.setFromAxisAngle(ap.cross(to).normalize(), Math.min(0.32, an)));
      }
      const S = this.b.LeftArm.getWorldPosition(V()), E = this.b.LeftForeArm.getWorldPosition(sp), L = (S.distanceTo(E) + E.distanceTo(this.b.LeftHand.getWorldPosition(ap))) * 0.985;
      R.worldToLocal(S);
      const zr = Math.sqrt(Math.max(0, L * L - (S.x - lt.x) ** 2 - (S.y - lt.y) ** 2)); lt.z = clamp(S.z - zr, lt.z, lt.z + 0.17);
      twoBoneIK(this.b.LeftArm, this.b.LeftForeArm, this.b.LeftHand, R.localToWorld(lt.clone()), bodyPole(-0.45, 0.75, -0.25));
      for (const s of ['Left', 'Right']) {
        setWorldQuat(this.b[s + 'Hand'], rq.clone().multiply(G[s].q));
        this.b[s + 'Fingers'].flat().concat(this.b[s + 'Thumb']).forEach((b, i) => b.quaternion.copy(G[s].f[i]));
        this.b[s + 'Hand'].updateMatrixWorld(true);
      }
      return;
    }
    const tr = W(0.022, -0.072, 0.175), tl = W(-0.012, -0.03, -0.3);
    twoBoneIK(this.b.RightArm, this.b.RightForeArm, this.b.RightHand, tr, bodyPole(0.55, 0.7, 0.25));
    twoBoneIK(this.b.LeftArm, this.b.LeftForeArm, this.b.LeftHand, tl, bodyPole(-0.45, 0.75, -0.25));
    // 손 방향: 오른손은 손잡이를 앞-아래로 감싸고, 왼손은 손바닥을 위로 총열덮개를 받침
    // 손 월드 회전 = 원하는 축 * (기본 축)⁻¹ * (기본 손 회전)   (기본값은 모델 기준, 생성 시 모델=월드)
    const handQ = (side, K, N) => {
      const bind = this.bind[side];
      return basisQuat(K.applyQuaternion(rq), N.applyQuaternion(rq)).multiply(bind.basis.clone().invert()).multiply(bind.q);
    };
    setWorldQuat(this.b.RightHand, handQ('Right', V(-0.25, -0.62, -0.74), V(-0.95, 0.15, 0.2)));
    setWorldQuat(this.b.LeftHand, handQ('Left', V(0.55, 0.05, -0.83), V(0.1, 1, 0.1)));
    // 손가락 말기 (손바닥 쪽으로)
    for (const s of ['Left', 'Right']) {
      const bq = this.bind[s + 'Fingers'], all = this.b[s + 'Fingers'].flat().concat(this.b[s + 'Thumb']);
      all.forEach((b, i) => b.quaternion.copy(bq[i]));
      const h = this.b[s + 'Hand']; h.updateMatrixWorld(true);
      const hq = h.getWorldQuaternion(new THREE.Quaternion());
      const bind = this.bind[s];
      const rel = hq.clone().multiply(bind.q.clone().invert()); // 손의 현재 회전 (기본 자세 대비)
      const K = bind.K.clone().applyQuaternion(rel), N = bind.N.clone().applyQuaternion(rel);
      const axis = V().crossVectors(K, N).normalize();
      const curl = s === 'Right' ? [1.25, 1.35, 0.9] : [1.0, 1.2, 0.8];
      for (const chain of this.b[s + 'Fingers']) chain.forEach((b, k) => { _q.setFromAxisAngle(axis, curl[k]); rotateWorld(b, _q); });
      const ta = axis.clone().lerp(K, 0.4).normalize();
      this.b[s + 'Thumb'].forEach((b, k) => { _q.setFromAxisAngle(ta, [0.35, 0.45, 0.4][k]); rotateWorld(b, _q); });
    }
  }

  // 앉기: 몸을 내리고 다리는 원래 발 위치로 IK (무릎이 앞으로 굽음)
  crouchPose(c) {
    const n = this.nodes;
    this.root.updateMatrixWorld(true);
    const feet = ['Left', 'Right'].map(sd => ({ sd, p: n[sd + 'Foot'].getWorldPosition(V()), q: n[sd + 'Foot'].getWorldQuaternion(new THREE.Quaternion()) }));
    this.body.position.y = -0.42 * c * (this.tpl.hk || 1);
    this.body.updateMatrixWorld(true);
    this.b.Spine.rotateX(0.18 * c);
    this.b.Spine.updateMatrixWorld(true);
    for (const f of feet) {
      twoBoneIK(n[f.sd + 'UpLeg'], n[f.sd + 'Leg'], n[f.sd + 'Foot'], f.p, this.body.localToWorld(V(f.sd === 'Left' ? 0.15 : -0.15, 0.6, -1.2)));
      setWorldQuat(n[f.sd + 'Foot'], f.q);
    }
  }

  // 바닥에 앉아 무릎을 세우고 끌어안음 (어린이). 누가 가까이 오면 고개를 듦
  hugPose(k, eye, dt) {
    const n = this.nodes, h = this.body.scale.x, yaw = this.root.rotation.y, fwd = V(-Math.sin(yaw), 0, -Math.cos(yaw)), right = V(Math.cos(yaw), 0, -Math.sin(yaw));
    this.root.updateMatrixWorld(true);
    const at = (o) => o.getWorldPosition(V()), y0 = this.root.position.y, hy = at(n.Hips).y - y0;
    const feet = ['Left', 'Right'].map(sd => ({ sd, sx: sd === 'Right' ? 1 : -1, p: at(n[sd + 'Foot']), q: n[sd + 'Foot'].getWorldQuaternion(new THREE.Quaternion()) }));
    this.body.position.y = -Math.max(0, hy - 0.13 * h) * k; this.body.updateMatrixWorld(true);
    const near = eye && Math.hypot(eye.x - this.root.position.x, eye.z - this.root.position.z) < 4.5 ? 1 : 0; this.lookK = (this.lookK || 0) + (near - (this.lookK || 0)) * Math.min(1, dt * 2.5);
    this.b.Spine.rotateX(0.26 * k); this.b.Spine1.rotateX(0.14 * k); this.b.Neck.rotateX((0.22 - 0.34 * this.lookK) * k); this.b.Head.rotateX((0.2 - 0.42 * this.lookK) * k);
    this.b.Spine.updateMatrixWorld(true);
    const hip = at(n.Hips);
    for (const f of feet) {
      const t = V(hip.x, y0, hip.z).addScaledVector(fwd, 0.45 * h).addScaledVector(right, f.sx * 0.1 * h); t.y = f.p.y;
      twoBoneIK(n[f.sd + 'UpLeg'], n[f.sd + 'Leg'], n[f.sd + 'Foot'], f.p.lerp(t, k), hip.clone().addScaledVector(fwd, 0.5 * h).addScaledVector(right, f.sx * 0.14 * h).setY(hip.y + 1.2));
      setWorldQuat(n[f.sd + 'Foot'], f.q);
    }
  }

  // 살아 있는 동안은 화면(그림자는 빛의 범위) 밖이면 안 그림: 몸 가운데 반경 3m 공. 쓰러지면 래그돌이 멀리 갈 수 있어 늘 그림
  setCull(on) {
    this.cullOn = on;
    if (!this.cullM) {
      this.cullM = []; const s = new THREE.Vector3(), c = new THREE.Vector3();
      this.root.updateWorldMatrix(true, true);
      this.model.traverse(o => { if (!o.isSkinnedMesh || o.frustumCulled) return; o.getWorldScale(s); o.boundingSphere = new THREE.Sphere(o.worldToLocal(c.copy(this.root.position).setY(this.root.position.y + 1)).clone(), 3 / Math.max(1e-6, Math.min(s.x, s.y, s.z))); this.cullM.push(o); });
    }
    for (const o of this.cullM) o.frustumCulled = on;
  }
  update(dt, playerPos, alpha = null) {
    const eye = this.lodEye || playerPos;   // lodEye: 겨누는 점과 보는 눈이 다를 때 (동료 · 로비 대원)
    if (this.lodN > 1 && eye) {   // 사진 장비: 거리별 면 수 단계 (가까이 원래 · n1~ 30% · n2~ 8%, 그래픽 품질별), 경계에서 깜빡이지 않게 1.5m 여유
      const dx = this.root.position.x - eye.x, dz = this.root.position.z - eye.z, d0 = Math.hypot(dx, dz), V = lodView, cur = this.lod, [n1, n2] = this.tpl.lodDist || [12, 30];
      const d = d0 * (d0 > 4 && dx * V.x + dz * V.z > d0 * V.cos ? V.kl : V.k);
      let l = d < n1 ? 0 : d < n2 ? 1 : 2;
      if (l !== cur && Math.abs(d - (Math.max(l, cur) === 1 ? n1 : n2)) < 1.5) l = cur;
      if (l !== cur) { this.lod = l; setWornLod(this.model, l); }
    }
    if (this.alive !== this.cullOn) this.setCull(this.alive);
    this.growWounds(dt);
    if (this.gibs.length) this.syncGibs();
    if (!this.alive) {
      this.deathT += dt;
      if (this.eyes && this.root.visible) { if (!this.eyes.dead) this.eyes.still(0.45 + (this.idx % 5) * 0.09); if (this.eyes.hair && this.deathT < 12) this.eyes.tick(dt, this.b.Head); }   // 반쯤 감긴 눈
      if (this.ragdoll) {
        this.ragdoll.tick(dt);
        if (this.ragdoll.active(alpha != null)) { this.ragBind.sync(alpha); this.anatDirty = true; }
        if (this.rifleBody && !this.rifleBody.isSleeping()) {
          const t = this.rifleBody.translation(), q = this.rifleBody.rotation();
          this.rifle.position.set(t.x, t.y, t.z); this.rifle.quaternion.set(q.x, q.y, q.z, q.w);
        }
        // 몸이 거의 멈추면 바닥에 피 웅덩이
        if (!this.pooled && this.deathT > 0.9 && this.effects) { this.pooled = true; this.effects.bloodPool(this.ragdoll.center()); }
      } else {
        const t = Math.min(1, this.deathT / 0.55), e = t * t;
        this.body.rotation.x = e * (Math.PI / 2 - 0.08);
        this.body.rotation.z = e * 0.25 * this.fallDir;
        this.body.position.y = -e * 0.05;
      }
      if (this.anatDirty && this.root.visible && this.anat) { this.root.updateMatrixWorld(true); this.anat.update(); }
      this.anatDirty = false;
      if (!this.manual && this.deathT > (this.brain?.on ? 22 : RESPAWN_T) && !(this.brain?.on && playerPos.distanceTo(this.base) < 14)) { this.reset(); this.rise = 0; this.rifle.visible = true; }
      if (this.root.visible) this.root.updateMatrixWorld(true);   // 숨겨 둔 병사는 뼈 행렬 계산 생략
      return;
    }
    if (dt > 0) {   // 이동 속도 (쓰러질 때 래그돌이 이어받음 · 순간 이동은 빼고)
      const p = this.root.position, q = this.lastP ||= p.clone(), v = this.vel ||= V(); v.subVectors(p, q).multiplyScalar(1 / dt); v.y = 0; if (v.length() > 7) v.set(0, 0, 0); else v.clampLength(0, 3.5); q.copy(p);
    }
    if (this.disarmed && this.rifleBody && !this.rifleBody.isSleeping()) {
      const t = this.rifleBody.translation(), q = this.rifleBody.rotation();
      this.rifle.position.set(t.x, t.y, t.z); this.rifle.quaternion.set(q.x, q.y, q.z, q.w);
    }
    if (this.rise < 1) { this.rise = Math.min(1, this.rise + dt * 2.5); this.body.rotation.x = (1 - this.rise) * (Math.PI / 2); }
    let speed = 0, run = false, crouch = 0;
    if (this.stun > 0) { this.stun -= dt; this.body.rotation.z = Math.sin(this.stun * 9) * 0.06; }
    else this.body.rotation.z = 0;
    if (this.held) {
      // 붙잡힘 (맨손 제압 중): 위치는 제압하는 쪽이 정함, 총을 내림
      this.aimT += (0 - this.aimT) * Math.min(1, dt * 6);
      this.pitch += (-0.3 - this.pitch) * Math.min(1, dt * 6);
      this.body.rotation.z = Math.sin(performance.now() * 0.025) * 0.04;   // 버둥거림
    } else if (this.ctl) {
      // 급습: 항복 · 수갑 · 민간인처럼 밖에서 조종 (raidPeople). { speed, run, crouch, face }
      const c = this.netC = this.ctl(dt, playerPos) || {};
      speed = c.speed || 0; run = !!c.run; crouch = c.crouch || 0;
      if (this.down) { speed = 0; run = false; crouch = 0; }
      if (c.face != null) {
        let d = c.face - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.root.rotation.y += d * Math.min(1, dt * (run ? 9 : 4));
      }
      if (c.aim != null) { this.aimT = c.aim; this.pitch = c.pitch; }   // 멀티 급습 참가자: 방장이 보낸 조준 그대로
      else this.aimT += (0 - this.aimT) * Math.min(1, dt * 6);
    } else if (this.brain?.on) {
      // 교전 모드: AI가 위치·방향·자세를 정함
      const B = this.brain;
      B.update(dt);
      speed = B.speed; run = B.run; crouch = B.crouch;
      if (this.down) { speed = 0; run = false; crouch = 0; }
      if (B.faceYaw != null) {
        let d = B.faceYaw - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.root.rotation.y += d * Math.min(1, dt * (run ? 9 : 6));
      }
      this.aimT = B.aim;
      const tp = B.w?.pos || playerPos, dx = tp.x - this.root.position.x, dz = tp.z - this.root.position.z;   // pos: 멀티 급습에서 이 용의자가 상대하는 대원
      const dy = (tp.y + 0.45) - (this.root.position.y + 1.45 - 0.42 * crouch - 0.62 * this.downK);   // playerPos = 플레이어 몸 중심 → 가슴 높이를 겨눔
      const wantP = B.aim > 0.5 ? clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.5, 0.5) : 0;
      this.pitch += (wantP - this.pitch) * Math.min(1, dt * 4);
    } else if (this.stun <= 0) {
      if (this.patrol && !this.down) {
        this.phase += dt;
        const [ax, az, range] = this.patrol;
        const s = Math.sin(this.phase * 0.55) * range;
        speed = Math.abs(Math.cos(this.phase * 0.55) * range * 0.55);
        this.root.position.set(this.base.x + ax * s, this.base.y, this.base.z + az * s);
      }
      const dx = playerPos.x - this.root.position.x, dz = playerPos.z - this.root.position.z;
      const want = Math.atan2(-dx, -dz);
      let d = want - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.root.rotation.y += d * Math.min(1, dt * 2);
      // 가까우면 거총, 멀면 경계 자세
      const dist = Math.hypot(dx, dz);
      const wantAim = dist < 32 ? 1 : 0;
      this.aimT += (wantAim - this.aimT) * Math.min(1, dt * 3);
      const dy = (playerPos.y + 0.45) - (this.root.position.y + 1.45);
      this.pitch += (clamp(Math.atan2(dy, dist), -0.5, 0.5) - this.pitch) * Math.min(1, dt * 4);
    } else this.aimT += (0 - this.aimT) * Math.min(1, dt * 3);
    // 애니메이션: 대기/걷기/달리기 섞기
    const rk = run ? clamp(speed / 3, 0, 1) : 0, wk = run ? 0 : clamp(speed / 1.2, 0, 1);
    this.act.run.setEffectiveWeight(rk); this.act.walk.setEffectiveWeight(wk); this.act.idle.setEffectiveWeight(Math.max(0, 1 - wk - rk));
    this.act.walk.timeScale = (0.8 + wk * 0.4) * (this.brain?.back ? -1 : 1);   // 동료 아바타: 뒷걸음은 걷기를 거꾸로
    this.mixer.update(dt);
    this.body.position.y = 0;
    if (this.relaxed) {   // 선 자세: 다리 · 허리를 기본 자세로 (걸을 땐 다리는 애니메이션대로, 허리만 펴서)
      const kl = 1 - clamp(speed / 0.8, 0, 1), ks = 0.75;
      this.breath += dt;
      for (const [b, q] of this.rest) b.quaternion.slerp(q, /Leg|Foot/.test(b.name) ? kl : b.name.endsWith('Hips') ? kl * 0.9 : ks);
      this.b.Hips.position.lerp(this.restHip, kl);
      // 숨 쉬기 · 무게 중심 옮기기 (가만히 서 있어도 살아 있게)
      this.b.Spine2.rotateX(Math.sin(this.breath * 1.6) * 0.012 * kl); this.b.Spine.rotateZ(Math.sin(this.breath * 0.45) * 0.02 * kl);
      this.b.Head.rotateY(Math.sin(this.breath * 0.31) * 0.12 * kl);
    }
    if (this.habit && !this.actor) this.habitPose(dt, speed, crouch);
    if (this.actor) this.actor.body(dt);   // 캠페인 연기 (campaign/act.js)
    else if (this.down) {
      this.downK = Math.min(1, this.downK + dt * 2.4);
      this.sitPose(1 - (1 - this.downK) ** 3);
      if (!this.downPool && this.downK >= 1 && this.effects) { this.downPool = true; this.effects.bloodPool(this.root.position.clone().add(V(0, 0.2, 0))); }
    } else if (this.pose === 'hug' && this.poseK > 0.01) this.hugPose(this.poseK, playerPos, dt);
    else if (crouch > 0.02) this.crouchPose(crouch);
    // 맞았을 때 움찔
    //   0.06초에 확 젖혀졌다가 0.3초(휘청은 0.5초)에 걸쳐 돌아옴. 앞에서 맞으면 뒤로, 옆에서 맞으면 옆으로, 고개도 같이
    if (this.flinchT < 0.6) {
      this.flinchT += dt;
      const T = this.flinchK > 1 ? 0.5 : 0.3, t = this.flinchT;
      const k = (t < 0.06 ? t / 0.06 : Math.max(0, 1 - (t - 0.06) / T) ** 2) * this.flinchK;
      this.flinch = k;
      const back = -this.flinchF;   // 앞에서 맞음 → 뒤로 젖힘
      this.b.Spine1.rotateX(-0.22 * k * back); this.b.Spine2.rotateX(-0.12 * k * back);
      this.b.Spine1.rotateZ(0.16 * k * this.flinchS); this.b.Spine1.rotateY(0.12 * k * this.flinchS);
      this.b.Head.rotateX(-0.18 * k * back);
    } else this.flinch = 0;
    this.root.updateMatrixWorld(true);
    if (this.actor) this.actor.arms(dt);
    else if (this.pose && this.poseK > 0.01) this.posePerson(this.pose, this.poseK);
    else if (!this.disarmed && this.handgun) {   // 권총: 두 손으로 겨눔 · 경계 중엔 아래로 내림
      this.aimPitch = this.pitch - (1 - this.aimT) * 0.85; const G = this.tpl.pgrip;
      if (G) this.posePistol(G); else {
      this.posePerson('point', 1);
      const h = this.b.RightHand.getWorldPosition(V()), y = this.root.rotation.y, p = this.aimPitch, c = Math.cos(p);
      h.x -= Math.sin(y) * c * 0.07; h.z -= Math.cos(y) * c * 0.07; h.y += 0.03 + Math.sin(p) * 0.07;
      this.rifle.position.copy(this.body.worldToLocal(h)); this.rifle.rotation.set(p, 0, 0);
      }
    } else if (!this.disarmed) { this.placeRifle(this.aimT, this.pitch); this.poseArms(); }
    this.root.updateMatrixWorld(true);
    if (this.anat && this.root.visible) this.anat.update();
    if (this.eyes && this.root.visible && playerPos) {   // 눈 (가까이서만)
      const q = this.root.position; if (Math.hypot(q.x - playerPos.x, q.z - playerPos.z) < 16) { const a = this.actor, foe = this.brain?.foe; if (a && a.k.limp > 0.55 && !this.eyes.dead) this.eyes.still(0.62); (this.gazeV ||= V()).set(playerPos.x, Math.max(playerPos.y, q.y + 1.5), playerPos.z); this.eyes.tick(dt, this.b.Head, a?.o.look || this.gazeAt || (foe?.root && this.aimT > 0.4 ? this.gazeF = (this.gazeF || V()).copy(foe.root.position).setY(foe.root.position.y + 1.4) : null), this.gazeV, a?.o.lids ?? (a && a.k.limp > 0.4 ? 0.62 : a && a.k.lie > 0.5 ? 0.3 : this.actor?.name === 'hurt' ? 0.22 : 0.05)); }
    }
  }

  // 버릇: 허리 · 고개 기울기와 두 발 자리. 겨누거나 앉거나 뛰면 사라짐
  //   { lean, side, turn, head: [숙임, 돌림, 기울임], hip: [옆, 내려앉음], feet: [왼발 옆, 왼발 앞(-), 오른발 옆, 오른발 앞], look: 두리번 정도, carry: { down, yaw, roll, at } }
  habitPose(dt, speed, crouch) {
    const H = this.habit, up = clamp(1 - crouch * 2, 0, 1), calm = up * clamp(1 - this.aimT * 1.3, 0, 1), still = up * clamp(1 - speed / 0.7, 0, 1), k = this.habK = (this.habK || 0) + (calm - (this.habK || 0)) * Math.min(1, dt * 4), f = this.habF = (this.habF || 0) + (still - (this.habF || 0)) * Math.min(1, dt * 5); if (k < 0.01 && f < 0.01) return; this.habT = (this.habT ?? this.phase * 3) + dt; const t = this.habT, b = this.b, h = H.head || [0, 0, 0];
    // 평상시엔 전투 자세(굽힌 무릎 · 틀어진 허리)를 펴고 섬. 걷는 동안 다리는 걷기 동작 그대로
    this.habR ||= ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'].map(n => [this.model.getObjectByName('mixamorig' + n), this.tpl.scene.getObjectByName('mixamorig' + n), n]).filter(x => x[0] && x[1]); const r = f * k * 0.94;
    for (const [o, q, n] of this.habR) o.quaternion.slerp(q.quaternion, /Leg|Foot|Hips/.test(n) ? r : k * 0.8); const hb = this.habR[0]; hb[0].position.lerp(hb[1].position, r); if (r > 0.01) this.root.updateMatrixWorld(true);
    b.Spine.rotateX((H.lean || 0) * 0.5 * k); b.Spine1.rotateX((H.lean || 0) * 0.5 * k); b.Spine.rotateZ((H.side || 0) * k); b.Spine1.rotateY((H.turn || 0) * k); b.Spine2.rotateX(Math.sin(t * 1.5) * 0.012);
    b.Head.rotateY((h[1] + (H.look || 0) * Math.sin(t * 0.43) * Math.sin(t * 0.17 + 1)) * k); b.Head.rotateX((h[0] - (H.lean || 0) * 0.6) * k); b.Head.rotateZ(((h[2] || 0) - (H.side || 0) * 0.6) * k);
    if (H.feet && f > 0.01) {
      const N = this.nodes, F = H.feet, tgt = ['Left', 'Right'].map((s, i) => { const p = this.body.worldToLocal(N[s + 'Foot'].getWorldPosition(V())); p.x += F[i * 2] * f; p.z += F[i * 2 + 1] * f; return p; }), hp = this.body.worldToLocal(N.Hips.getWorldPosition(V())), sw = Math.sin(t * 0.37) * 0.012;
      hp.x += ((H.hip?.[0] || 0) + sw) * f; hp.y -= ((H.hip?.[1] || 0) + 0.012) * f; const par = N.Hips.parent; N.Hips.position.copy(par.worldToLocal(this.body.localToWorld(hp))); this.root.updateMatrixWorld(true);
      ['Left', 'Right'].forEach((s, i) => twoBoneIK(N[s + 'UpLeg'], N[s + 'Leg'], N[s + 'Foot'], this.body.localToWorld(tgt[i]), this.body.localToWorld(V((i ? 1 : -1) * 0.22, 0.6, -1.5))));
    }
  }
  // 권총을 쥔 두 손: 총을 먼저 놓고, 총 표면에 맞춰 둔 자세(tpl.pgrip)로 손목 · 손 · 손가락을 붙임. 방패를 들면 왼손은 방패 손잡이로
  posePistol(G) {
    const R = this.rifle, h = this.tpl.hk || 1, p = this.aimPitch, sh = this.shieldArm && this.shieldG, t = this.body.worldToLocal(this.b.Neck.getWorldPosition(V()));
    R.position.set(t.x * 0.5 + (sh ? 0.13 : 0.012), t.y + 0.03 + Math.sin(p) * 0.5 * h, t.z - Math.cos(p) * 0.5 * h); R.rotation.set(p, 0, 0); R.updateMatrixWorld(true);
    for (const s of ['Right', 'Left']) {
      const by = s === 'Left' && sh ? sh : R, g = by === sh ? G.Shield : G[s]; if (by === sh) by.updateWorldMatrix(true, false);
      const pole = this.b[s + 'Arm'].getWorldPosition(V()).add(V(s === 'Left' ? -0.35 : 0.35, -0.4, 0).applyQuaternion(this.body.getWorldQuaternion(new THREE.Quaternion())));
      twoBoneIK(this.b[s + 'Arm'], this.b[s + 'ForeArm'], this.b[s + 'Hand'], by.localToWorld(g.p.clone()), pole);
      setWorldQuat(this.b[s + 'Hand'], by.getWorldQuaternion(new THREE.Quaternion()).multiply(g.q));
      this.b[s + 'Fingers'].flat().concat(this.b[s + 'Thumb']).forEach((b, i) => b.quaternion.copy(g.f[i])); this.b[s + 'Hand'].updateMatrixWorld(true);
    }
  }

  // 사람 팔 자세 (급습): up = 두 손 들기, head = 머리 감싸기(웅크림), back = 뒷짐(수갑), side = 팔 내림
  //   k: 0 = 애니메이션 그대로 ~ 1 = 자세. 손 위치를 어깨 · 머리 · 엉덩이 기준으로 정하고 팔 IK
  posePerson(kind, k) {
    const yaw = this.root.rotation.y, fwd = _pf.set(-Math.sin(yaw), 0, -Math.cos(yaw)), right = _pr.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const up = _pu.set(0, 1, 0);
    this.root.updateMatrixWorld(true);
    for (const sd of ['Left', 'Right']) {
      const sx = sd === 'Right' ? 1 : -1;
      const sp = this.b[sd + 'Arm'].getWorldPosition(V()), cur = this.b[sd + 'Hand'].getWorldPosition(V());
      let t, pole;
      if (kind === 'up') {
        t = sp.clone().addScaledVector(up, 0.4).addScaledVector(right, sx * 0.13).addScaledVector(fwd, 0.08);
        pole = sp.clone().addScaledVector(right, sx * 0.6).addScaledVector(up, 0.05).addScaledVector(fwd, -0.15);
      } else if (kind === 'head') {
        t = this.b.Head.getWorldPosition(V()).addScaledVector(up, this.headOff * 0.6).addScaledVector(right, sx * 0.09).addScaledVector(fwd, 0.02);
        pole = sp.clone().addScaledVector(right, sx * 0.45).addScaledVector(fwd, 0.35);
      } else if (kind === 'waist') {   // 오른손은 뒤 허리춤, 왼손은 앞으로 내밂
        if (sx > 0) { t = this.b.Hips.getWorldPosition(V()).addScaledVector(up, 0.08).addScaledVector(fwd, -0.12).addScaledVector(right, 0.17); pole = sp.clone().addScaledVector(right, 0.5).addScaledVector(fwd, -0.4); }
        else { t = sp.clone().addScaledVector(up, 0.02).addScaledVector(right, -0.1).addScaledVector(fwd, 0.36); pole = sp.clone().addScaledVector(right, -0.4).addScaledVector(up, -0.3); }
      } else if (kind === 'point') {   // 두 손으로 권총 겨누기
        const cy = Math.cos(this.aimPitch || 0), sy = Math.sin(this.aimPitch || 0);
        t = this.b.Neck.getWorldPosition(V()).addScaledVector(fwd, 0.46 * cy).addScaledVector(up, 0.46 * sy - 0.02).addScaledVector(right, sx > 0 ? 0.035 : -0.03);
        if (sx < 0) t.addScaledVector(up, -0.035);
        if (sx < 0 && this.shieldArm) t = this.b.Neck.getWorldPosition(V()).addScaledVector(fwd, 0.36).addScaledVector(up, -0.3).addScaledVector(right, -0.17);   // 동료 아바타: 왼손은 방패를 쥠
        pole = sp.clone().addScaledVector(right, sx * 0.35).addScaledVector(up, -0.4);
      } else if (kind === 'stab') {   // 칼: 오른손을 들었다가 앞으로 찌름
        const q = this.stabK || 0;
        if (sx > 0) { t = sp.clone().addScaledVector(up, 0.12 - 0.12 * q).addScaledVector(fwd, 0.24 + 0.3 * q).addScaledVector(right, 0.12 - 0.14 * q); pole = sp.clone().addScaledVector(right, 0.5).addScaledVector(up, -0.15); }
        else { t = sp.clone().addScaledVector(up, -0.08).addScaledVector(right, 0.03).addScaledVector(fwd, 0.36); pole = sp.clone().addScaledVector(right, -0.45).addScaledVector(up, -0.3); }
      } else if (kind === 'back') {
        t = this.b.Hips.getWorldPosition(V()).addScaledVector(up, 0.06).addScaledVector(fwd, -0.19).addScaledVector(right, sx * 0.045);
        pole = sp.clone().addScaledVector(right, sx * 0.35).addScaledVector(fwd, -0.45).addScaledVector(up, -0.25);
      } else if (kind === 'hug') {   // 두 손을 정강이 앞에서 맞잡음
        const h = this.body.scale.x; t = V(); for (const s of ['Left', 'Right']) t.add(this.nodes[s + 'Leg'].getWorldPosition(V())).add(this.nodes[s + 'Foot'].getWorldPosition(V())); t.multiplyScalar(0.25);
        t.addScaledVector(up, 0.09 * h).addScaledVector(fwd, 0.075 * h).addScaledVector(right, sx * 0.05 * h);
        pole = sp.clone().addScaledVector(right, sx * 0.6).addScaledVector(up, -0.35);
      } else {
        t = sp.clone().addScaledVector(up, -0.5 * (this.look?.kid ? this.body.scale.x : 1)).addScaledVector(right, sx * 0.07).addScaledVector(fwd, 0.04);
        pole = sp.clone().addScaledVector(up, -0.25).addScaledVector(fwd, -0.5).addScaledVector(right, sx * 0.1);
      }
      twoBoneIK(this.b[sd + 'Arm'], this.b[sd + 'ForeArm'], this.b[sd + 'Hand'], cur.lerp(t, k), pole);
    }
    if (this.sideArm) {   // 손에 든 권총 · 칼
      const h = this.b.RightHand.getWorldPosition(V()), a = this.sideArm;
      a.position.copy(h).addScaledVector(fwd, 0.07).addScaledVector(up, 0.03); a.rotation.set(kind === 'point' ? this.aimPitch || 0 : kind === 'stab' ? -0.4 - 0.95 * (this.stabK || 0) : 0, yaw, 0, 'YXZ');
    }
  }
}

// 차림: 장비 종류별 다시 칠할 색 (선형 rgb, 정도 0 = 원래 검은 천 그대로). 순서: 복면, 셔츠, 조끼, 장갑, 바지, 군화
const KEEP = [0, 0, 0, 0];
const SHIRT = [KEEP, KEEP, [0.13, 0.15, 0.08, 1], [0.3, 0.22, 0.12, 0.9], [0.16, 0.16, 0.17, 1], [0.07, 0.08, 0.1, 1], [0.2, 0.15, 0.09, 0.9]];
const PANTS = [KEEP, KEEP, [0.13, 0.15, 0.08, 1], [0.3, 0.24, 0.13, 0.9], [0.15, 0.15, 0.16, 1], [0.32, 0.27, 0.17, 0.85]];
const VEST = [KEEP, KEEP, [0.05, 0.05, 0.05, 0.9], [0.3, 0.22, 0.12, 0.85], [0.1, 0.12, 0.07, 0.9]];
function outfitOf(i) {
  const r = (k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const pick = (a, k) => a[Math.floor(r(k) * a.length) % a.length];
  const vest = i % 5 !== 2 && i % 7 !== 4 && r(1) > 0.2;   // 대략 열에 셋은 조끼 없이
  return { vest, tint: [KEEP, pick(SHIRT, 2), pick(VEST, 3), KEEP, pick(PANTS, 4), KEEP].map(c => new THREE.Vector4(...c)) };
}

// 빈손 모양: 손가락이 향하는 쪽 K, 손바닥이 보는 쪽 N (월드), curl 0 = 곧게 ~ 1 = 주먹, w 섞는 정도
const FREE = [[0.55, 0.75, 0.5], [0.62, 0.85, 0.55], [0.72, 0.95, 0.6], [0.82, 1.05, 0.65]];
export function poseHand(s, sd, K, N, curl = 0.25, w = 1) {
  const bind = s.bind[sd], h = s.b[sd + 'Hand'], F = s.b[sd + 'Fingers'], T = s.b[sd + 'Thumb'], all = [h, ...F.flat(), ...T], was = w < 0.99 ? all.map(b => b.quaternion.clone()) : null;
  setWorldQuat(h, basisQuat(K.clone(), N.clone()).multiply(bind.basis.clone().invert()).multiply(bind.q)); F.flat().concat(T).forEach((b, i) => b.quaternion.copy(s.bind[sd + 'Fingers'][i])); h.updateMatrixWorld(true);
  const rel = h.getWorldQuaternion(new THREE.Quaternion()).multiply(bind.q.clone().invert()), k = bind.K.clone().applyQuaternion(rel), n = bind.N.clone().applyQuaternion(rel), ax = V().crossVectors(k, n).normalize();
  F.forEach((c, i) => c.forEach((b, j) => rotateWorld(b, _q.setFromAxisAngle(ax, FREE[i][j] * curl * 1.5)))); const ta = ax.clone().lerp(k, 0.5).normalize(); T.forEach((b, j) => rotateWorld(b, _q.setFromAxisAngle(ta, [0.12, 0.3, 0.3][j] + curl * 0.35)));
  if (was) { all.forEach((b, i) => b.quaternion.slerpQuaternions(was[i], b.quaternion.clone(), w)); h.updateMatrixWorld(true); }
}
// 오토바이 손잡이를 위에서 감싸 쥔 손 (손가락은 앞으로 넘어가 아래로 말림)
export const BIKE_WRIST = [0.285, -0.335, -0.39];   // 눈에서 손목까지
function gripBar(s, sd, x) {
  const bind = s.bind[sd], h = s.b[sd + 'Hand'], F = s.b[sd + 'Fingers'], T = s.b[sd + 'Thumb'];
  setWorldQuat(h, basisQuat(V(-x * 0.04, -0.34, -0.94), V(0, -0.94, 0.34)).multiply(bind.basis.clone().invert()).multiply(bind.q));
  F.flat().concat(T).forEach((b, i) => b.quaternion.copy(s.bind[sd + 'Fingers'][i])); h.updateMatrixWorld(true);
  const rel = h.getWorldQuaternion(new THREE.Quaternion()).multiply(bind.q.clone().invert()), K = bind.K.clone().applyQuaternion(rel), N = bind.N.clone().applyQuaternion(rel), axis = V().crossVectors(K, N).normalize();
  for (const c of F) c.forEach((b, k) => { rotateWorld(b, _q.setFromAxisAngle(axis, [0.95, 1.35, 0.95][k])); });
  const ta = axis.clone().lerp(K, 0.45).normalize(); T.forEach((b, k) => { rotateWorld(b, _q.setFromAxisAngle(ta, [0.3, 0.55, 0.5][k])); });
}

// 차량에 앉은 대원: 한 번만 앉은 자세(핸들 잡은 손)를 만들어 정적 메시로 굳힘 → 원점 = 눈 위치, 앞 = +z
export function seatedFigure(scene, tpl, pose = 'seat') {
  const bike = pose === 'bike';   // 오토바이: 발은 발판 · 손은 핸들 · 윗몸을 앞으로 숙임
  const s = new Soldier(scene, tpl, { p: [0, -80, 0], yaw: 0 }, 31);
  s.ring.visible = false; s.manual = true; s.update(0.016, V(0, -80, -5));
  s.rifle.visible = false;
  const n = s.nodes, at = (o) => o.getWorldPosition(V());
  s.b.Head.rotation.set(0, 0, 0); if (bike) { s.b.Spine.rotateX(0.3); s.b.Head.rotateX(-0.22); } s.root.updateMatrixWorld(true);
  if (bike) {   // 어깨는 핸들과 나란히, 머리는 안장 한가운데 위로 (서 있던 자세의 틀어짐을 없앰)
    const sh = at(s.b.RightArm).sub(at(s.b.LeftArm)); rotateWorld(s.b.Spine, _q.setFromAxisAngle(V(0, 1, 0), Math.atan2(sh.z, sh.x))); s.root.updateMatrixWorld(true);
    const e = at(s.b.Head).sub(at(n.Hips)); rotateWorld(s.b.Spine, _q.setFromAxisAngle(V(0, 0, 1), Math.atan2(e.x, e.y))); s.root.updateMatrixWorld(true);
  }
  const eyeAt = () => at(s.b.Head).add(tpl.op ? V(0, tpl.headOff, -0.1) : V(0, 0.08, -0.06));
  // 원점 = 좌석의 눈 자리 (엉덩이에서 잰 기본 병사의 값). 키 큰 대원은 엉덩이 · 손 자리를 그대로 두고 허리를 조금 더 숙임 → 남는 만큼 머리가 원점보다 높음 (userData.eye)
  const hip = at(n.Hips), H0 = bike ? V(0, 0.616, -0.267) : V(0, 0.661, -0.131), eye = tpl.op ? hip.clone().add(H0) : eyeAt();
  if (tpl.op) for (let i = 0; i < (bike ? 14 : 8) && eyeAt().y > eye.y + 0.03; i++) { rotateWorld(s.b.Spine, _q.setFromAxisAngle(V(1, 0, 0), -0.02)); rotateWorld(s.b.Neck, _q.setFromAxisAngle(V(1, 0, 0), 0.014)); s.root.updateMatrixWorld(true); }
  for (const [sd, x] of [['Left', -1], ['Right', 1]]) {   // yaw 0: 앞 = -z, 오른쪽 = +x
    twoBoneIK(n[sd + 'UpLeg'], n[sd + 'Leg'], n[sd + 'Foot'], hip.clone().add(bike ? V(x * 0.2, -0.56, -0.16) : V(x * 0.15, -0.3, -0.7)), hip.clone().add(bike ? V(x * 0.42, 0.3, -1.1) : V(x * 0.3, 0.9, -0.5)));
    s.root.updateMatrixWorld(true);
    twoBoneIK(s.b[sd + 'Arm'], s.b[sd + 'ForeArm'], s.b[sd + 'Hand'], bike ? eye.clone().add(V(x * BIKE_WRIST[0], BIKE_WRIST[1], BIKE_WRIST[2])) : eye.clone().add(V(x * 0.17, -0.42, -0.46)), eye.clone().add(bike ? V(x * 0.95, -0.55, 0.05) : V(x * 0.7, -0.75, 0.1)));
    s.root.updateMatrixWorld(true);
    if (bike) gripBar(s, sd, x);
  }
  s.anat?.update(); s.root.updateMatrixWorld(true);   // 옷이 따라가는 해부 뼈도 새 자세로
  const chain = ['Left', 'Right'].map(sd => ['Arm', 'ForeArm', 'Hand'].map(k => at(s.b[sd + k]).sub(eye)).map(p => [-p.x, p.y, -p.z]));   // 두 팔의 어깨 · 팔꿈치 · 손목 (눈 기준, 앞 +z)
  const c = freezeCorpse(s, 12), g = new THREE.Group(), turn = new THREE.Group(), off = new THREE.Group();
  off.position.copy(eye).negate(); off.add(c.group); turn.rotation.y = Math.PI; turn.add(off); g.add(turn);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (tpl.op) { const d = eyeAt().sub(eye); g.userData.eye = V(-d.x, d.y, -d.z); }
  g.userData.hip = eye.sub(hip); g.userData.arms = chain;   // 눈 - 엉덩이 (자리 맞추기용)
  scene.remove(s.root); s.mixer?.stopAllAction();
  return g;
}

export class Soldiers {
  constructor(scene, tpl, spots, opts = {}) {
    // tpl: 템플릿 하나 또는 { byBuild, looks } (병사마다 체형·외모가 다름)
    this.list = spots.map((s, i) => {
      const look = tpl.looks ? tpl.looks[i % tpl.looks.length] : null;
      return new Soldier(scene, look ? tpl.byBuild[look.build] : tpl, s, i, { ...opts, look });
    });
    this.hitMeshes = this.list.flatMap(d => d.hitMeshes);
    this.ai = false; this.corpses = [];
    for (const d of this.list) d.onCorpse = (c) => this.addCorpse(d, c);
    this.home = this.list.map(d => ({ base: d.base.clone(), patrol: d.patrol, yaw0: d.yaw0 }));   // 웨이브 모드가 바꾼 자리 되돌리기용
  }
  // 추가 인원 (급습 민간인): 같은 목록 · 사격 판정에 붙임. AI 두뇌는 없음 (밖에서 ctl 로 조종)
  addMore(list) {
    for (const d of list) {
      d.idx = this.list.length; this.list.push(d); this.home.push({ base: d.base.clone(), patrol: d.patrol, yaw0: d.yaw0 });
      d.onCorpse = (c) => this.addCorpse(d, c);
    }
    this.hitMeshes = this.list.flatMap(d => d.hitMeshes); this._tv = -1;
  }
  // 좀비 무리(zombies.js)를 같은 표적 목록에 더함: 총·폭발·불·조준 보조는 targets / hitAll 을 씀
  setExtra(z) { this.extra = z; this._tv = -1; }
  get targets() {
    const z = this.extra; if (!z || !z.list.length) return this.list;
    if (this._tv !== z.version || this._hm !== this.hitMeshes) { this._tv = z.version; this._hm = this.hitMeshes; this._t = this.list.concat(z.list); this._h = this.hitMeshes.concat(z.hitMeshes); }
    return this._t;
  }
  get hitAll() { return this.extra?.list.length ? (this.targets, this._h) : this.hitMeshes; }
  // 굳은 시체: 사라지지 않음. 너무 많으면 가장 오래된 것부터 (그래픽 품질별 개수)
  //   v0.13: 오래 남기는 대신 품질을 낮춤 (그림자 없음, 3m 밖은 가장 낮은 면 수), 낮은 충돌 상자로 밟고 지나감
  addCorpse(d, c) {
    d.root.parent.add(c.group); this.corpses.push(c);
    c.group.traverse(o => { if (o.isMesh) o.castShadow = false; });
    const ph = d.physics;
    if (ph) {
      const bb = new THREE.Box3().setFromObject(c.group), h = Math.min(0.38, Math.max(0.12, (bb.max.y - bb.min.y) * 0.5));
      const hx = Math.max(0.2, (bb.max.x - bb.min.x) / 2 * 0.8), hz = Math.max(0.2, (bb.max.z - bb.min.z) / 2 * 0.8);
      if (isFinite(hx) && isFinite(hz) && hx < 2 && hz < 2) c.col = ph.world.createCollider(R.ColliderDesc.cuboid(hx, h / 2, hz).setTranslation((bb.min.x + bb.max.x) / 2, bb.min.y + h / 2, (bb.min.z + bb.max.z) / 2).setFriction(0.8).setCollisionGroups(CORPSE_GROUPS));
      c.ph = ph;
    }
    const max = PHONE ? 16 : LITE ? 24 : settings.quality === 'high' ? 60 : 40;
    while (this.corpses.length > max) this.dropCorpse(this.corpses.shift());
  }
  dropCorpse(c) { if (c.col) c.ph.world.removeCollider(c.col, false); disposeCorpse(c); }
  clearCorpses() { for (const c of this.corpses) this.dropCorpse(c); this.corpses = []; }
  // 교전 모드용 AI 준비 (world: ai.js 의 Brain 참고)
  setupAI(world) {
    world.all = () => this.list;
    // 발견한 병사가 근처 동료에게 소리침
    world.shout = (src, pos) => { for (const o of this.list) if (o !== src && o.alive && o.brain?.on && o.root.position.distanceTo(src.root.position) < 14) o.brain.alert(pos, true, false); };
    for (const d of this.list) { d.brain = new Brain(d, world); d.onDown = (x) => this.bodyDown(x); }
  }
  // 동료가 쓰러지는 걸(또는 쓰러진 몸을) 본 병사는 확인하러 감
  bodyDown(d) {
    if (!this.ai) return;
    const c = d.chest(new THREE.Vector3()), h = new THREE.Vector3(), to = new THREE.Vector3();
    for (const o of this.list) {
      if (o === d || !o.alive || !o.brain?.on || o.brain.state === 'combat') continue;
      o.head(h); const dist = h.distanceTo(c); if (dist > 18) continue;
      to.set(c.x - h.x, 0, c.z - h.z).normalize();
      const facing = to.x * -Math.sin(o.root.rotation.y) + to.z * -Math.cos(o.root.rotation.y);
      if (facing < 0.3 && dist > 4) continue;
      if (!o.brain.clearTo(h, c, 0.5)) continue;
      o.brain.suspect(c, dist < 8 ? 0.8 : 0.6);
    }
  }
  // on=true: 교전 모드 (적이 반격), false: 사격장 (가만히 있는 표적)
  setAI(on) {
    this.ai = on; this.clearCorpses();
    this.list.forEach((d, i) => {
      const h = this.home[i]; d.base.copy(h.base); d.patrol = h.patrol; d.yaw0 = h.yaw0; d.manual = false;
      if (d.brain) { d.brain.on = on; d.brain.hunt = false; d.brain.boost = 1; }
      d.reset(false); d.rise = 1; d.rifle.visible = true;
    });
  }
  // 캠페인: 모두 숨겨 두고 임무가 spawnGuard / spawn 으로 꺼냄. 저절로 살아나지 않음
  setCampaign() {
    this.setAI(true);
    for (const d of this.list) { d.manual = true; this.hide(d); }
  }
  // 경계병: 그 자리(또는 순찰 경로)에서 경계하다가 보거나 들으면 교전
  spawnGuard(d, { p, yaw = 0, patrol = null, hp = HP }) {
    d.base.copy(d.physics?.freeSpot ? d.physics.freeSpot(p) : p); d.patrol = patrol; d.yaw0 = yaw; d.phase = Math.random() * 6;
    // 순찰 길: 벽·상자를 뚫거나 바닥 없는 곳(해치 구멍·갑판 끝)으로 나가지 않게 비어 있는 구간 안으로 줄임 (가운데를 옮김)
    if (patrol && d.physics?.clearRun) {
      const [ax, az, range] = patrol, l = Math.hypot(ax, az) || 1, ux = ax / l, uz = az / l;
      const hi = d.physics.clearRun(d.base, ux, uz, range * l), lo = d.physics.clearRun(d.base, -ux, -uz, range * l);
      const half = (hi + lo) / 2;
      if (half < 0.75) d.patrol = null;
      else { d.base.x += ux * (hi - lo) / 2; d.base.z += uz * (hi - lo) / 2; d.patrol = [ux, uz, half]; }
    }
    d.reset(); d.rise = 1; d.rifle.visible = true; d.hp = hp;
    const B = d.brain; B.on = true; B.hunt = false; B.boost = 1;
  }
  hide(d) {
    d.reset(); d.alive = false; d.deathT = 1e3; d.root.visible = false; d.rifle.visible = false; d.ring.visible = false;
  }
  // 투입할 수 있는 병사: 숨겨 둔 병사 먼저, 다음은 쓰러진 지 4초 넘은 병사 (몸은 굳은 시체로 남김)
  free() { return this.list.filter(d => !d.alive && (!d.root.visible || d.deathT > 4)).sort((a, b) => a.root.visible - b.root.visible); }
  spawn(d, p, yaw, { hp = HP, boost = 1, eye } = {}) {
    d.base.copy(d.physics?.freeSpot ? d.physics.freeSpot(p) : p); d.patrol = null;   // 벽·상자에 겹친 자리면 옆 빈 바닥으로
    d.yaw0 = yaw;
    d.reset(); d.rise = 1; d.rifle.visible = true; d.hp = hp;
    const B = d.brain; B.on = B.hunt = true; B.boost = boost;
    B.state = 'combat'; B.mode = 'pick'; B.lostT = 3; B.reactT = 0.8; B.lastKnown = eye ? eye.clone() : null;
  }
  // 소리: loud(총소리·폭발) = 들은 적이 교전, quiet(소음기·발소리·탄착음) = 그쪽을 의심하고 확인하러 감
  noise(pos, radius, kind = 'loud') {
    if (!this.ai) return;
    for (const d of this.list) {
      if (!d.alive || !d.brain || d.held || d.root.position.distanceTo(pos) >= radius) continue;
      if (kind === 'loud') d.brain.alert(pos); else d.brain.suspect(pos, 0.5);
    }
  }
  // 플레이어가 죽었다 살아나면 적은 다시 순찰
  calm() { for (const d of this.list) if (d.brain) { const a = d.alive; d.brain.reset(); if (!a) d.brain.state = 'patrol'; } }
  // 앉기: 몸을 내리고 다리는 원래 발 위치로 IK (무릎이 앞으로 굽음)
  crouchPose(c) {
    const n = this.nodes;
    this.root.updateMatrixWorld(true);
    const feet = ['Left', 'Right'].map(sd => ({ sd, p: n[sd + 'Foot'].getWorldPosition(V()), q: n[sd + 'Foot'].getWorldQuaternion(new THREE.Quaternion()) }));
    this.body.position.y = -0.42 * c * (this.tpl.hk || 1);
    this.body.updateMatrixWorld(true);
    this.b.Spine.rotateX(0.18 * c);
    this.b.Spine.updateMatrixWorld(true);
    for (const f of feet) {
      twoBoneIK(n[f.sd + 'UpLeg'], n[f.sd + 'Leg'], n[f.sd + 'Foot'], f.p, this.body.localToWorld(V(f.sd === 'Left' ? 0.15 : -0.15, 0.6, -1.2)));
      setWorldQuat(n[f.sd + 'Foot'], f.q);
    }
  }

  // alpha: 물리 단계 사이 보간 비율 (게임 중 고정 단계 루프에서만)
  // 멀리 있는 산 병사는 2~4 프레임에 한 번만 (모인 시간만큼 한꺼번에): 경비병을 처음부터 다 세워 둬도 가볍게. 쓰러지는 몸(래그돌)은 매 프레임
  update(dt, playerPos, alpha = null) {
    this.frame = (this.frame || 0) + 1;
    for (const d of this.list) {
      if (d.alive && d.root.visible && playerPos && !d.held) {
        const q = d.root.position, dd = Math.hypot(q.x - playerPos.x, q.z - playerPos.z); let k = dd > 45 ? 4 : dd > 24 ? 2 : 1;
        if (this.unseen && dd > 6 && this.unseen(q)) k = Math.max(k, dt > 0.028 ? 2 : 3);   // 급습 큰 맵: 벽 너머라 안 그리는 사람
        d.acc = (d.acc || 0) + dt;
        if (k > 1 && (this.frame + d.idx) % k) continue;
        const a = Math.min(d.acc, 0.1); d.acc = 0; d.update(a, playerPos, alpha); continue;
      }
      d.acc = 0; d.update(dt, playerPos, alpha);
      // 작전(수동 관리) 병사: 래그돌이 멈추고 한참 지나면 싼 굳은 시체로 바꾸고 객체는 비워 둠 (물리·스키닝 부담 제거)
      if (d.manual && !d.keep && !d.alive && d.root.visible && d.ragdoll && d.deathT > 9 && d.deathT < 1e3 && d.ragdoll.sleeping() && !d.held) this.hide(d);   // keep: 급습 (보고 · 무기 회수할 몸)
    }
  }
  afterStep() { for (const d of this.list) d.ragdoll?.snap(); }
  alive() { return this.list.filter(d => d.alive); }
}
