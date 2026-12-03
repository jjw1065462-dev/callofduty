// CITY FRONT — 진입점, 게임 루프
import * as THREE from 'three';
import { initPhysics, Physics, PLAYER_QUERY } from './physics.js';
import { settings, onSettings, device, loadBest, saveBest } from './settings.js';
import { Input } from './input.js';
import { createMaterials } from './world/textures.js';
import { buildLevel } from './world/level.js';
import { setupLighting } from './world/lighting.js';
import { Player } from './player/controller.js';
import { Dummies } from './enemies/dummy.js';
import { Effects } from './fx/effects.js';
import { Audio } from './fx/audio.js';
import { Weapons } from './weapons/weapons.js';
import { Grenades } from './weapons/grenade.js';
import { WEAPONS } from './weapons/config.js';
import { Aim } from './aim.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';

export const VERSION = '0.1.0';
const STEP = 1 / 60;
const $ = id => document.getElementById(id);
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const loadStep = async (p, text) => { $('loadFill').style.width = p * 100 + '%'; $('loadText').textContent = text; await nextFrame(); };

async function boot() {
  await loadStep(0.1, '물리 엔진 준비 중…');
  await initPhysics();
  await loadStep(0.35, '그래픽 준비 중…');

  const canvas = $('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.quality !== 'low', powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, 600);
  camera.rotation.order = 'YXZ';

  const physics = new Physics();
  await loadStep(0.5, '텍스처 만드는 중…');
  const M = createMaterials(renderer, settings.quality);
  await loadStep(0.7, '도시 짓는 중…');
  const level = buildLevel(scene, physics, M);
  const light = setupLighting(scene, settings.quality, renderer);
  await loadStep(0.85, '병력 배치 중…');

  const player = new Player(physics, level.spawn);
  const dummies = new Dummies(scene, M, level.dummySpots);
  const effects = new Effects(scene);
  const audio = new Audio();
  const grenades = new Grenades(scene, physics, effects, audio);
  const aim = new Aim(physics);
  const input = new Input(canvas);
  const hud = new Hud(level);
  const stats = { shots: 0, hits: 0, kills: 0, heads: 0 };
  const ctx = { physics, effects, audio, dummies, grenades, hud, player, camera, input, aim, stats, onExplode: null };
  const weapons = new Weapons(M, ctx);
  weapons.vmScene.environment = light.env;
  ctx.onExplode = (type, pos) => explode(type, pos);
  $('version').textContent = `v${VERSION} 베타`;

  // ───── 설정 적용 ─────
  const applySettings = () => {
    const q = settings.quality;
    const dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(q === 'low' ? Math.min(dpr, 1) : q === 'medium' ? Math.min(dpr, 1.5) : Math.min(dpr, 2));
    light.apply(q);
    const r = document.documentElement.style;
    r.setProperty('--bs', settings.buttonScale); r.setProperty('--bo', settings.buttonOpacity);
    $('joyBase').classList.toggle('floating', settings.joystick === 'floating');
    resize();
  };
  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    weapons.vmCam.aspect = w / h; weapons.vmCam.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  onSettings(applySettings);
  applySettings();

  // ───── 상태 ─────
  let state = 'title';
  let uiMode = null;
  let wasLocked = false;
  let deadT = 0, interactCd = 0;
  const lockPointer = () => { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (!locked && wasLocked && state === 'playing') pause();
    wasLocked = locked;
  });
  canvas.addEventListener('pointerdown', e => { if (state === 'playing' && e.pointerType === 'mouse' && !input.locked) lockPointer(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') pause(); });

  const play = (pointerType) => {
    audio.init();
    menu.hideAll(); $('hud').hidden = false;
    state = 'playing'; input.active = true;
    if (pointerType === 'mouse') lockPointer();
  };
  const pause = () => {
    if (state !== 'playing') return;
    state = 'paused'; input.active = false; input.releaseTouches();
    menu.show('pause');
    if (document.pointerLockElement) document.exitPointerLock();
  };
  const quit = () => {
    saveRecord();
    state = 'title'; input.active = false; $('hud').hidden = true;
    player.respawn(); for (const d of dummies.list) d.reset(); weapons.refill();
    Object.assign(stats, { shots: 0, hits: 0, kills: 0, heads: 0 });
    menu.show('title'); showBest();
  };
  const fullscreen = () => {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
  };
  const menu = new Menu({ play, resume: play, quit, fullscreen });
  $('pauseBtn').addEventListener('click', pause);

  const saveRecord = () => {
    const b = loadBest() || { kills: 0, acc: 0 };
    const acc = stats.shots ? Math.round(stats.hits / stats.shots * 100) : 0;
    if (stats.kills > b.kills) { b.kills = stats.kills; b.acc = acc; saveBest(b); }
  };
  const showBest = () => { const b = loadBest(); $('bestLine').textContent = b ? `이 기기 최고 기록: 처치 ${b.kills} · 명중률 ${b.acc}%` : ''; };
  showBest();

  // ───── 폭발 처리 ─────
  function los(from, to) {
    const dir = to.clone().sub(from), len = dir.length(); dir.normalize();
    return !physics.ray(from, dir, Math.max(0, len - 0.3), player.collider, PLAYER_QUERY);
  }
  function explode(type, pos) {
    const W = WEAPONS[type], flash = type === 'flash';
    const eye = camera.position, dist = pos.distanceTo(eye);
    const src = pos.clone(); src.y += 0.25;
    effects.explosion(pos, flash); audio.explosion(dist, flash);
    const tmp = new THREE.Vector3();
    if (!flash) {
      const h = physics.ray(src, { x: 0, y: -1, z: 0 }, 1.5, player.collider, PLAYER_QUERY);
      if (h) effects.scorch(h.point, h.normal);
      for (const d of dummies.list) {
        if (!d.alive) continue;
        const dd = d.chest(tmp).distanceTo(pos);
        if (dd < W.radius && los(src, tmp)) {
          const killed = d.hit(W.damage * Math.pow(1 - dd / W.radius, 0.6));
          if (killed) { stats.kills++; hud.kill(false); audio.kill(); }
          hud.hitmarker(killed, false);
        }
      }
      if (dist < W.radius && los(src, eye)) player.damage(W.damage * 0.85 * (1 - dist / W.radius), performance.now());
      for (const r of physics.dynamic) {
        const t = r.body.translation(); const v = new THREE.Vector3(t.x - pos.x, t.y - pos.y + 0.3, t.z - pos.z);
        const d = v.length(); if (d > W.radius * 1.3) continue;
        const k = (1 - d / (W.radius * 1.3)) * 9 * r.body.mass();
        v.normalize().multiplyScalar(k); v.y += k * 0.5;
        r.body.applyImpulse(v, true);
        r.body.applyTorqueImpulse({ x: (Math.random() - .5) * k * 0.1, y: (Math.random() - .5) * k * 0.1, z: (Math.random() - .5) * k * 0.1 }, true);
      }
      effects.shake = Math.max(effects.shake, Math.max(0, 1.1 - dist / 22));
    } else {
      for (const d of dummies.list) if (d.alive && d.chest(tmp).distanceTo(pos) < W.radius && los(src, tmp)) d.stun = W.stun;
      if (dist < 26 && los(src, eye)) {
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const facing = (fwd.dot(pos.clone().sub(eye).normalize()) + 0.4) / 1.4;
        let k = Math.max(0, Math.min(1, facing)) * Math.max(0, 1 - dist / 26);
        if (dist < 4) k = Math.max(k, 0.7);
        if (k > 0.05) hud.flashbang(k);
      }
      effects.shake = Math.max(effects.shake, 0.3);
    }
  }

  // ───── 상호작용 ─────
  function nearbyInteract() {
    const p = player.position();
    for (const it of level.interactables) {
      if (Math.hypot(it.pos.x - p.x, it.pos.z - p.z) < 2.2 && Math.abs(it.pos.y - p.y) < 1.8) return it;
    }
    return null;
  }

  // ───── 입력 → 행동 ─────
  function handleActions(dt) {
    const hitAny = (...c) => c.some(k => input.hit(k));
    if (hitAny('KeyP', 'Escape')) { pause(); return; }
    if (input.hit('Digit1')) weapons.selectSlot(1);
    if (input.hit('Digit2')) weapons.selectSlot(2);
    if (input.hit('Digit3')) weapons.selectSlot(3);
    if (input.hit('Digit4')) weapons.selectSlot(4);
    if (input.hit('KeyQ')) weapons.quickSwap();
    if (input.hit('KeyR') || input.tap.has('reload')) weapons.reload();
    if (input.tap.has('weapon')) weapons.next();
    if (input.hit('Space') || input.tap.has('jump')) player.jumpQueued = true;
    if (input.hit('KeyC') || input.tap.has('crouch')) player.crouchQueued = true;
    interactCd -= dt;
    const it = nearbyInteract();
    if (it && interactCd <= 0 && (input.hit('KeyE') || input.tap.has('interact'))) {
      weapons.refill(); player.armor = 100; audio.pickup(); interactCd = 1;
      hud.toast('탄약 · 수류탄 · 방탄 보급 완료');
    }
    return it;
  }

  function updateUiMode() {
    const mode = state === 'playing' ? input.effectiveMode() : 'none';
    if (mode === uiMode) return;
    uiMode = mode;
    $('touch').hidden = !(mode === 'touch' || mode === 'hybrid');
    document.body.classList.toggle('touchUI', mode === 'touch' || mode === 'hybrid');
    document.body.classList.toggle('hybrid', mode === 'hybrid');
    $('prompt').querySelector('kbd').hidden = mode === 'touch';
  }

  // ───── 게임 업데이트 ─────
  let acc = 0;
  const eyeTmp = new THREE.Vector3();
  function updateGame(dt, now) {
    const it = handleActions(dt);
    if (state !== 'playing') return;
    $('tInteract').hidden = !it;
    const kind = WEAPONS[weapons.current].kind;
    const ads = input.adsHeld();
    const fire = input.fireHeld();
    const move = input.move();
    const sprint = input.sprintHeld() && !fire;

    const aimRes = aim.update(dt, { player, eye: player.currEye, input, dummies, adsing: ads && kind === 'gun', weaponKind: kind });

    acc += dt; let n = 0;
    while (acc >= STEP && n < 5) {
      player.fixedUpdate(STEP, { move, sprint, ads: ads && kind === 'gun' });
      physics.world.step();
      acc -= STEP; n++;
    }
    if (n === 5) acc = 0;
    physics.sync();
    player.update(dt, now);

    placeCamera(acc / STEP, dt);
    weapons.update(dt, { fire, ads, sprinting: player.sprinting, autoFire: aimRes.autoFire });
    grenades.update(dt, explode);
    dummies.update(dt, player.position());
    effects.update(dt);
    hud.update(dt, { player, weapons, stats, prompt: it ? '탄약 보급' : null, aim, yaw: player.yaw, dummies, eye: camera.position });

    if (player.dead) { state = 'dead'; deadT = 0; input.active = false; input.releaseTouches(); menu.show('dead'); grenades.hidePreview(); }
  }

  function placeCamera(alpha, dt) {
    player.eye(alpha, camera.position);
    const adsT = weapons.adsAmount();
    const bobK = Math.min(1, player.moving / 4) * (player.grounded ? 1 : 0) * (1 - adsT * 0.85);
    camera.position.y += Math.sin(player.bob * 2) * 0.028 * bobK - player.landDip;
    camera.position.x += Math.cos(player.yaw) * Math.cos(player.bob) * 0.015 * bobK;
    camera.position.z -= Math.sin(player.yaw) * Math.cos(player.bob) * 0.015 * bobK;
    const sh = effects.shake * 0.03;
    camera.rotation.set(player.pitch + weapons.recoil + (Math.random() - .5) * sh, player.yaw + weapons.recoilYaw + (Math.random() - .5) * sh, (Math.random() - .5) * sh * 0.5);
    const w = WEAPONS[weapons.current];
    const baseFov = settings.fov + (player.sprinting ? 4 : 0);
    const adsFov = (w.adsFov || settings.fov) * settings.fov / 75;
    const fov = baseFov + (adsFov - baseFov) * adsT;
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 18);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    light.sky.position.copy(camera.position);
  }

  // 타이틀 배경: 교차로를 천천히 도는 카메라
  let orbit = 0;
  function titleCamera(dt) {
    orbit += dt * 0.05;
    camera.position.set(Math.sin(orbit) * 26, 7, Math.cos(orbit) * 26);
    camera.lookAt(0, 2, 0);
    camera.fov = settings.fov; camera.updateProjectionMatrix();
    light.sky.position.copy(camera.position);
    dummies.update(dt, camera.position);
    physics.world.step(); physics.sync();
    effects.update(dt);
  }

  // ───── 메인 루프 ─────
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    updateUiMode();
    if (state === 'playing') updateGame(dt, now);
    else if (state === 'title') titleCamera(dt);
    else {
      input.consumeLook();
      if (state === 'paused' && (input.hit('KeyP'))) play(null);
      if (state === 'dead') { deadT += dt; effects.update(dt); if (deadT > 3) { player.respawn(); menu.hideAll(); state = 'playing'; input.active = true; } }
    }
    renderer.clear();
    renderer.render(scene, camera);
    if (state !== 'title') { renderer.clearDepth(); renderer.render(weapons.vmScene, weapons.vmCam); }
    input.endFrame();
  }

  await loadStep(1, '완료');
  $('loading').hidden = true;
  menu.show('title');
  requestAnimationFrame(frame);
  window.__game = { scene, camera, player, weapons, dummies, physics, input, stats, get state() { return state; }, play, pause, explode, renderer };
  void eyeTmp; void device;
}

boot().catch(err => {
  console.error(err);
  $('loadText').textContent = '불러오기 실패: ' + (err && err.message || err) + ' (Safari 16.4 이상 / 최신 크롬이 필요합니다)';
});
