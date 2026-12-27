// 캠페인 이야기 진행: 전투(battle.js) + 게임 도중 연출(전사 · 폭발 · 기관총 진지) + 컷신(cutscene.js)을 묶음
//   main.js 가 이야기 맵(?map=zone&story=…)에서 하나 만들고 매 프레임 update 를 부름. 임무 대본은 prologue.js
import * as THREE from 'three';
import { Battle } from './battle.js';
import { act, layRifle } from './act.js';
import { Cutscene } from './cutscene.js';
import { loadPerson, fitPerson, swapHead, bareHead } from '../enemies/people.js';
import { personFrame } from '../enemies/operatorModel.js';
import { postModel } from '../assets/postModel.js';
import { R } from '../physics.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ───── 거치 기관총 진지 ───── 적 사수가 붙어 앉아 넓게 훑음 (사수가 쓰러지면 조용해짐)
class MgNest {
  constructor(st, { x, z, ry }) {
    const o = st.o, y = o.ground(x, z); this.st = st; this.M = postModel(); this.M.g.position.set(x, y, z); this.M.g.rotation.y = ry; this.ry = ry; this.x = x; this.y = y; this.z = z; this.yaw = 0; this.gunner = null; this.n = 0;
    // 적의 진지: 방패의 우리 부대 글자를 지움 (이 맵에서는 거치포가 모두 적 것)
    this.M.ready.then(() => this.M.g.traverse(m => { const t = m.isMesh && m.material.map; if (!t?.image || t.userData.plain) return; t.userData.plain = true; const c = document.createElement('canvas'), n = c.width = c.height = 1024, x = c.getContext('2d'), k = n / 1932; x.drawImage(t.image, 0, 0, n, n); x.drawImage(c, 80 * k, 298 * k, 196 * k, 80 * k, 80 * k, 212 * k, 196 * k, 80 * k); t.image = c; t.needsUpdate = true; }));
    o.scene.add(this.M.g); o.physics.world.createCollider(R.ColliderDesc.cylinder(0.55, 0.5).setTranslation(x, y + 0.55, z));
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); f.scale.setScalar(0.95); f.visible = false; o.scene.add(f); this.flash = f; this.ft = 0; this.fire = this.fire.bind(this); this.kick = 0;
  }
  man(d) { this.gunner = d; d.brain.mg = this; d.brain.leashR = 0.01; d.brain.sight = 1.9; d.brain.gun = { dmg: 9, burst: [7, 12], gap: 0.1, rest: [1.5, 2.6] }; d.rifle.visible = false; d.noRifle = true; this.place(d); }
  place(d) { this.M.g.updateMatrixWorld(true); const p = this.M.rot.localToWorld(V(0, 0.1, -0.95)); d.root.position.copy(p); d.base.copy(p); d.lastP?.copy(p); }
  fire() { const m = this.M.muzzles[this.n++ % this.M.muzzles.length].getWorldPosition(V()); this.flash.position.copy(m); this.flash.material.rotation = Math.random() * 6.3; this.flash.visible = true; this.ft = 0.045; this.kick = 1; return m; }
  update(dt) {
    if (this.ft > 0 && (this.ft -= dt) <= 0) this.flash.visible = false; const d = this.gunner; if (!d) return;
    if (!d.alive || d.brain.mg !== this) { if (d.brain.mg === this) d.brain.mg = null; this.gunner = null; return; }
    d.rifle.visible = false; const B = d.brain, t = B.state === 'combat' && B.lastKnown ? (B.seen ? B.w.pos : B.lastKnown) : null; let want = Math.sin(performance.now() / 3400 + this.x) * 0.35, pit = 0;
    if (t) { want = Math.atan2(t.x - this.x, t.z - this.z) - this.ry; want = clamp(Math.atan2(Math.sin(want), Math.cos(want)), -1.05, 1.05); pit = clamp(-Math.atan2(t.y + 0.35 - this.y - 1.23, Math.hypot(t.x - this.x, t.z - this.z)), -0.3, 0.3); }
    this.yaw += clamp(want - this.yaw, -dt * 1.5, dt * 1.5); this.M.rot.rotation.y = this.yaw; this.M.gun.rotation.x += (pit - this.M.gun.rotation.x) * Math.min(1, dt * 6); this.kick *= Math.exp(-dt * 20); this.M.gun.position.z = 0.14 - this.kick * 0.03;
    this.place(d); d.root.rotation.y = this.ry + this.yaw + Math.PI; if (B.faceYaw != null) B.faceYaw = this.ry + this.yaw + Math.PI;
  }
}

// 소대의 소총: 밝은 회색 개머리판 · 탄창을 어둡게 (같은 그림을 쓰되 밝은 곳만 눌러 줌)
export function darkGun(rifle) {
  const g = rifle.clone(), M = new Map(); g.traverse(o => { if (!o.isMesh || !o.material?.map) return; let m = M.get(o.material); if (!m) { m = o.material.clone(); const old = o.material.onBeforeCompile; m.onBeforeCompile = function (sh, r) { old?.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ float gl = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb *= 1. - .8 * smoothstep(.1, .42, gl); }'); }; m.customProgramCacheKey = () => 'sqgun'; M.set(o.material, m); } o.material = m; }); return g;
}

export class Story {
  // o: { scene, level, physics, ground, player, camera, effects, audio, hud, weapons, grenades, foes, tpl, flashTex, comms, objective, input, light, lite, phone, playCine(cut), rect }
  constructor(o) {
    this.o = o; this.seqs = []; this.flags = {}; this.glances = []; this.t = 0; this.fx = {}; this.said = {};
    this.battle = new Battle({ scene: o.scene, tpl: (d) => this.body(d), foes: o.foes, physics: o.physics, ground: o.ground, rect: o.rect, player: o.player, camera: o.camera, effects: o.effects, audio: o.audio, hud: o.hud, grenades: o.grenades, flashTex: o.flashTex, lite: o.lite, phone: o.phone,
      onDeath: (s) => this.onDeath(s), radio: (who, text, kind, s) => this.chat(who, text, kind, s), voice: (s, k) => o.voice?.(s, k) });
    this.nests = (o.level.story?.nests || []).map(n => new MgNest(this, n));
    this.dom = document.createElement('div'); this.dom.id = 'storyFx'; this.dom.hidden = true; document.body.append(this.dom); this.daze = 0;
    this.sub = document.createElement('div'); this.sub.id = 'storySub'; this.sub.innerHTML = '<b></b><span></span>'; document.body.append(this.sub); this.subT = 0;
    this.tipEl = document.createElement('div'); this.tipEl.id = 'storyTip'; document.body.append(this.tipEl);
    this.cut = new Cutscene({ ...o, story: this });
  }
  // 소대원 얼굴 · 몸 (실사 군인 모델): def.face = '몸' | '몸+머리' (people.js swapHead). 못 받으면 기본 병사 몸으로
  async dress(defs) {
    if (this.o.lite) defs = defs.filter(d => !d.pc);
    const T0 = this.o.civTpl, get = async (id, g, T) => fitPerson(await loadPerson(id), T, g); if (!T0) return;
    await Promise.all(defs.map(async (d) => { if (!d.face || d.look) return; try { const T = d.frame ? (this.frames ||= new Map()).get(d.id) || this.frames.set(d.id, personFrame(T0, d.frame, d.id)).get(d.id) : T0, [a, b] = d.face.split('+'), A = await get(a, d.girth || null, T), B = b && await get(b, d.woman ? d.girth : null, T); let p = B ? swapHead(A, B, !!d.hair) : A; if (B && /^m/.test(b)) { const i = p.mats.length - 1, m = p.mats[i] = p.mats[i].clone(); m.color.set(d.tone || 0xd9c4b0); }   // 민간인 얼굴: 햇볕에 그을린 피부로
      if (d.bare) p = bareHead(p);   // 헬멧을 쓰지 않은 대원
      d.look = { person: p, h: d.h || 1, build: 'sq', dye: d.dye || null, sh: d.sh || 1, habit: d.habit || null, tpl: d.frame ? { ...T, rifle: darkGun(T.rifle) } : null }; } catch (e) { console.warn('소대원 모델', d.id, e); } }));
  }
  body(def) { return def.look ? { looks: [def.look], byBuild: { sq: def.look.tpl || (this.sq ||= { ...this.o.civTpl, rifle: darkGun(this.o.civTpl.rifle) }) } } : this.o.tpl; }
  // ───── 대본 도구 ─────
  seq(list, key = null) { if (key) this.seqs = this.seqs.filter(q => q.key !== key); this.seqs.push({ t: 0, list: [...list].sort((a, b) => a[0] - b[0]), key }); }
  say(who, text, dur = null, hostile = null) { this.o.comms.triggerRadioComms(who, text, dur, hostile); }
  // 곁에서 하는 말 (자막). say 는 무전 창
  line(who, text, dur = 3) { this.sub.querySelector('b').textContent = who; this.sub.querySelector('span').textContent = text; this.sub.classList.toggle('me', who === '레이스'); this.sub.classList.add('on'); this.subT = dur; }
  // 녹음된 대사: 소리 + 자막을 같이. radio 면 무전 창이 뜨는 순간에 무전기 소리로, 컷신 중이면 컷신 자막으로
  speak(key, who, text, { radio = false, vol = 1, delay = 0, dur = 0, pan = 0, lp = 0 } = {}) {
    const a = this.o.audio, b = a.buf[key], d = Math.max(dur, b ? b.duration + 0.5 : 0) || null, say = () => { if (a.ok && b) a.play(key, radio ? { vol: vol * 0.9, hp: 420, lp: 3100, delay: 0.16 } : { vol, delay, pan, lp }); };
    if (radio) { this.o.comms.triggerRadioComms(who, text, d, null, say); return d; }
    say(); if (text) this.cut.on ? this.cut.line(who, text, d) : this.line(who, text, d || 3); return d;
  }
  // 훈련 안내: 하나씩 띄우고, 해내면 다음으로. [{ k: 자판, t: 터치 버튼, d: 할 일, ok: () => 해냈는지, max: 최대 초 }]
  tips(list) { this.tipL = [...list]; this.tip = null; this.tipT = 0; this.tipEl.classList.remove('on', 'ok'); }
  tipStep(dt) {
    const E = this.tipEl; if (!this.tip) { if (!this.tipL?.length || this.cut.on || (this.tipT -= dt) > 0) return; this.tip = this.tipL.shift(); this.tipT = 0; const c = document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches; E.innerHTML = `<kbd></kbd><span></span>`; E.querySelector('kbd').textContent = c ? this.tip.t || this.tip.k : this.tip.k; E.querySelector('span').textContent = this.tip.d; E.classList.remove('ok'); E.classList.add('on'); this.tip.go?.(); return; }
    this.tipT += dt; if (this.tip.won) { if (this.tipT > 0.75) { this.tip = null; this.tipT = 0.35; E.classList.remove('on'); } return; } if (this.tipT > 0.5 && this.tip.ok()) { this.tip.won = true; this.tipT = 0; E.classList.add('ok'); this.o.audio.hudBlip?.(2); } else if (this.tipT > (this.tip.max || 14)) { this.tip.won = true; this.tipT = 0.7; }
  }
  // 시선 이끌기: k 만큼 부드럽게 (플레이어가 마우스를 움직이면 그만큼 자유롭게)
  glance(p, sec, k = 3) { this.glances = [{ p, t: sec, k }]; }
  // 대원의 짧은 말 (너무 자주 나오지 않게)
  chat(who, text, kind, s) {
    const n = this.t; if (n - (this.said[kind] ?? -99) < (kind === 'down' ? 7 : 12) || this.o.comms.busy()) return; this.said[kind] = n;
    if (kind === 'down') { const m = this.battle.up.find(a => a.def.key && a !== s) || this.battle.up[0]; if (m) this.say(m.def.full, [`${s.def.name}, 맞았습니다! 누가 좀 가 봐!`, `${s.def.name} 쓰러졌습니다! 의무병!`, `${s.def.name}이 피를 흘립니다. 엄호해!`][Math.floor(Math.random() * 3)]); } else if (who) this.say(who.def.full, text);
  }
  onDeath(s) { const m = this.battle.up.find(a => a.def.key) || this.battle.up[0]; if (this.quietDeath) return; if (m) setTimeout(() => this.say(m.def.full, [`${s.def.name}… 숨이 멎었습니다.`, `${s.def.name}을 잃었습니다, 소대장님.`, `${s.def.name}… 젠장. 계속 갑시다.`][Math.floor(Math.random() * 3)]), 900); this.o.hud.toast(`전사 · ${s.def.full || s.def.name}`, 3.2); }
  // ───── 폭발에 휘말림 (화면 · 귀 · 자세) ─────
  stun(sec = 3, k = 1) { const { player, audio, effects } = this.o; this.daze = Math.max(this.daze, sec); this.dazeMax = this.daze; this.dom.hidden = false; audio.muffle?.(sec * 1.3, 0.3 * k); effects.shake = Math.max(effects.shake, 2.2 * k); player.locked = Math.max(player.locked, sec * 0.8); player.stanceQueued = 2; }
  boom(p, size = 1, hurt = 0) {
    const { effects, audio, camera } = this.o, q = p.isVector3 ? p.clone() : V(...p), d = q.distanceTo(camera.position); effects.explosion(q, false, size); audio.explosion(d, false); effects.shake = Math.max(effects.shake, Math.max(0, 1.5 * size - d / 28)); void hurt;
  }
  // ───── 임무 진행기에서 부르는 것 ─────
  unit(d, u) {   // 적 한 명 배치 뒤 (missions 의 묶음 값)
    const B = d.brain; B.leashR = u.leash ?? null; B.sight = u.sight || 1; B.gun = u.gun || null; B.mg = null; d.noRifle = false; d.vip = !!u.vip; d.tgt = null; d.tgtT = 0; if (u.leash == null) delete B.leashR; if (u.wait) B.reactT = u.wait;
    if (u.mg != null) this.nests[u.mg]?.man(d); if (u.vip) this.vip(d, u); else if (d.vtag) { d.vtag.visible = false; }
  }
  vip(d, u) { d.hp = u.hp; d.vtag ||= (() => { const T = this.battle.makeTag({ name: u.name, role: u.role || '' }); this.o.scene.add(T); return T; })(); this.boss = d; }
  start(def, snap, at) { const b = this.battle, I = this.o.level.interactables; this.def = def; b.squad(def.squad.filter(s => !(this.o.phone && s.lite === 0) && !(this.o.lite && s.pc))); for (const s of b.allies) if (!I.includes(s.help)) I.push(s.help); b.start({ dead: snap?.dead || [], yaw: at?.[3] || 0, front: null }); this.seqs = []; this.glances = []; this.slide = this.hug = null; b.noTags = false; this.flags = {}; this.daze = 0; this.shield = 0; this.dom.hidden = true; this.quietDeath = false; this.ticks = []; this.tips([]); this.sub.classList.remove('on'); this.o.weapons.cineDown = 0; for (const n of this.nests) n.gunner = null; if (this.boss?.vtag) this.boss.vtag.visible = false; this.boss = null; if (def.squadAt) def.squadAt(this); }
  stop() { this.tips([]); if (!this.battle.set) return; this.battle.stop(); this.ticks = []; this.sub.classList.remove('on'); this.seqs = []; this.dom.hidden = true; this.daze = 0; }
  // ───── 매 프레임 ─────
  update(dt, alpha) {
    this.t += dt; this.tipStep(dt); this.shield = Math.max(0, (this.shield || 0) - dt); const { player, camera } = this.o; if (this.subT > 0 && (this.subT -= dt) <= 0) this.sub.classList.remove('on');
    for (const q of [...this.seqs]) { q.t += dt; while (q.list.length && q.list[0][0] <= q.t) { const [, f] = q.list.shift(); f(); } if (!q.list.length) this.seqs = this.seqs.filter(x => x !== q); }
    this.battle.update(dt, alpha); for (const n of this.nests) n.update(dt);
    const L = this.slide; if (L) { L.t += dt; const k = clamp(L.t / L.sec), e = k * k * (3 - 2 * k), p = player.position(), F = this.o.level.story?.floorAt || this.o.level.ground, x = L.from.x + (L.to.x - L.from.x) * e, z = L.from.z + (L.to.z - L.from.z) * e; player.teleport(x - p.x, F(x, z) - F(p.x, p.z), z - p.z); if (k >= 1) this.slide = null; }
    const Hg = this.hug; if (Hg?.m?.alive && Hg.m.actor?.name === 'treat') { const w = Hg.p(), q = Hg.m.root.position; let dx = q.x - w.x, dz = q.z - w.z; const d = Math.hypot(dx, dz) || 1, k = Math.min(1, dt * 3); if (Hg.side) { const v = Hg.side(), l = Math.hypot(v.x, v.z) || 1; dx = v.x / l; dz = v.z / l; } else { dx /= d; dz /= d; } q.x += (w.x + dx * Hg.d - q.x) * k; q.z += (w.z + dz * Hg.d - q.z) * k; let a = Math.atan2(q.x - w.x, q.z - w.z) - Hg.m.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); Hg.m.root.rotation.y += a * k; if (Hg.m.brain.script) Hg.m.brain.script.look = [w.x, w.z]; Hg.m.actor.o.at?.copy(w); layRifle(Hg.m); }   // 상처를 누르는 사람: 손이 닿게 바싹 붙음
    const G = this.glances[0]; if (G && !player.dead) {
      G.t -= dt; const p = typeof G.p === 'function' ? G.p() : G.p, e = camera.position, w = Math.min(1, dt * G.k); let dy = Math.atan2(-(p.x - e.x), -(p.z - e.z)) - player.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const pt = Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)); player.yaw += dy * w; player.pitch += (pt - player.pitch) * w; if (G.t <= 0) this.glances.shift();
    }
    if (this.daze > 0) { this.daze -= dt; const k = clamp(this.daze / this.dazeMax); this.dom.style.opacity = (k * (0.86 + 0.14 * Math.sin(this.t * 7))).toFixed(3); if (this.daze <= 0) this.dom.hidden = true; }
    const b = this.boss; if (b?.vtag) { const q = b.root.position, d = q.distanceTo(camera.position); b.vtag.visible = b.alive && b.root.visible && d < 34; b.vtag.position.set(q.x, q.y + 2.15, q.z); const k = clamp(d * 0.052, 0.36, 2); b.vtag.scale.set(k * 1.6, k * 0.5, 1); }
    for (const f of this.ticks || []) f(dt); for (const f of this.always || []) f(dt);
  }
  // 레이스를 그 사람 곁으로 부드럽게 옮김: 누워 있으면 가슴 옆에 무릎 꿇고(의무병 반대편), 서 있으면 d 만큼 앞에 섬. 옮긴 쪽을 돌려줌(-1 · 1)
  beside(s, o = {}) {
    const { player, level } = this.o, b = this.battle, pp = player.position(), R = s.root, G = level.story?.floorAt || level.ground, m = o.medic?.alive && !o.medic.gone ? o.medic.root.position : null; R.updateMatrixWorld(true);
    let to, side = 1; const free = (q) => { const j = b.nav.near(q.x, q.z, 1.2); return j >= 0 && Math.hypot(b.nav.px(j) - q.x, b.nav.pz(j) - q.z) < 0.9; };
    if (o.lie) { const C = [-1, 1].map(k => { const q = R.localToWorld(V(k * (o.out ?? 0.78), 0, o.up ?? 1.12)); return [q.distanceTo(pp) * 0.4 - (m ? Math.min(2, Math.hypot(m.x - q.x, m.z - q.z)) * 2.2 : 0) + (free(q) ? 0 : 6), q, k]; }).sort((a, c) => a[0] - c[0])[0]; to = C[1]; side = C[2]; }
    else { const d = V(pp.x - R.position.x, 0, pp.z - R.position.z); if (d.lengthSq() < 0.01) d.z = 1; d.normalize(); to = R.position.clone().addScaledVector(d, o.d ?? 1.3); }
    if (m && this.hug?.m === o.medic) { const ax = V(-side, 0, 0).applyQuaternion(R.quaternion); this.hug.side = () => ax; }   // 의무병은 늘 맞은편에
    to.y = G(to.x, to.z); this.slide = { to, from: V(pp.x, 0, pp.z), t: 0, sec: o.sec ?? 1.1 }; player.stanceQueued = o.lie ? 1 : 0; return side;
  }
  // 다가가서 있을 자리로 보내기
  send(id, p, o = {}) { const s = this.battle.by(id); if (s?.alive && !s.gone && !s.brain.downed) { s.brain.script = { p, ...o }; s.brain.path = null; } return s; }
  free(...ids) { for (const id of ids) { const s = this.battle.by(id); if (s) { s.brain.script = null; s.brain.path = null; if (s.actor && !s.gone && !s.brain.downed) s.actor.to(null, {}, 4); } } }
  act(id, name, o, rate) { const s = this.battle.by(id); if (s) act(s).to(name, o, rate); return s; }
  lay(s) { layRifle(s); }
}
