// 캠페인 임무 진행기: 단계(step)를 차례로 실행
//   단계: { cp(체크포인트 자리), act([번호, 제목, 영문] 막 제목 카드), radio(무전 [[누구, 말]]), spawn(병력 묶음 이름), obj(목표 글), marker(길잡이 [x,y,z]),
//           until(끝나는 조건), triggers(이 단계 중 한 번 발동: 구역에 들어가면 병력 투입/무전/연출), done(끝날 때 무전), enable(켤 상호작용 id),
//           fx(시작할 때 연출 이름 목록 → ctx.fx[이름]), env(체크포인트 상태: { alarm, under }), timer({ label, sec, fail } 제한 시간 시작), timerStop }
//   끝나는 조건: { kill: [묶음] } 모두 처치 / { reach: [x, z, 반경] } 도착 / { interact: id } 조작 / { hold: { time, spawn } } 버티기 / { delay: 초 }
// 병력: 묶음의 병사 [{ p, yaw, patrol, hunt }] — hunt 면 플레이어 위치를 알고 다가옴, 아니면 그 자리에서 경계(보거나 들으면 교전)
// 무전·목표 표시는 comms.js (triggerRadioComms / updateObjective)
import * as THREE from 'three';
import { PLAYER_QUERY } from '../physics.js';

// 도착 판정 [x, z, 반경, 최저 높이?, 최고 높이?] — 높이는 층이 여럿인 곳(배 갑판·지하)에서만
const inReach = (p, [x, z, r, y0 = -1e9, y1 = 1e9]) => Math.hypot(p.x - x, p.z - z) < r && p.y > y0 && p.y < y1;
const SAVE_KEY = 'cityfront.campaign.v1';
const $ = id => document.getElementById(id);
const AHEAD = 3;   // 경계병은 지금 단계부터 몇 단계 앞까지 미리 배치 (병사 풀 24명을 넘지 않게)
export function loadCampaign() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { return {}; } }
function saveCampaign(d) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch (e) {} }

export class Mission {
  // ctx.story (이야기 맵): story.js — 소대 · 연출. start(def, 저장된 소대, 자리) · unit(병사, 배치값) · flags · battle.save()
  // ctx: { soldiers, player, weapons, hud, audio, camera, physics, level, stats, comms, objective, fx, onComplete(result), onFail(reason) }
  constructor(ctx) {
    this.c = ctx; this.active = false;
    this.el = { wp: $('waypoint'), wpDist: $('wpDist') };
    this.v = new THREE.Vector3();
  }

  // def: 임무 정의, fromCp: 체크포인트에서 이어하기면 단계 번호 (fromAct: 막 선택으로 시작하는 단계 번호)
  start(def, fromCp = null, fromStep = null) {
    this.def = def; this.active = true; this.snap = null;
    this.t = 0; this.retries = 0;
    Object.assign(this.c.stats, { shots: 0, hits: 0, kills: 0, heads: 0 });
    const save = loadCampaign()[def.id];
    if (fromCp != null && save?.cp != null) { this.t = save.t || 0; this.retries = save.retries || 0; Object.assign(this.c.stats, save.stats || {}); this.snap = save.sq || null; this.restart(save.cp); }
    else {   // 새로 시작: 저장된 체크포인트는 지움 (최고 기록은 남김)
      const all = loadCampaign(); if (all[def.id]) { delete all[def.id].cp; saveCampaign(all); }
      if (fromStep) { this.restart(fromStep); this.practice = true; }
      else { this.practice = false; this.restart(0, def.start); }
    }
  }
  stop() {
    if (this.active) this.c.story?.stop(); this.active = false;
    const { comms, objective, fx } = this.c;
    comms?.clearRadio(); comms?.stopTimer(); comms?.setAlarm(false); objective?.reset(); fx?.env?.({});
    this.el.wp.hidden = true; this.c.hud.waveBanner(null);
    for (const it of this.c.level.interactables) if (it.type !== 'ammo') it.enabled = false;
  }
  // 단계 i 부터 다시 (체크포인트): 적을 모두 거두고 플레이어를 그 자리로
  restart(i, at = null) {
    const { soldiers, player, weapons, comms, objective, fx } = this.c;
    soldiers.setCampaign();
    this.groups = new Map(); this.groupStep = new Map();
    for (const it of this.c.level.interactables) if (it.type !== 'ammo') it.enabled = false;
    const cp = at || this.def.steps[i].cp || this.def.start;
    player.spawn = { x: cp[0], y: cp[1], z: cp[2], yaw: cp[3] || 0 };
    player.respawn(); weapons.refill(); player.armor = player.armorMax;
    comms?.clearRadio(); comms?.stopTimer(); objective?.reset();
    if (this.def.squad) { this.def.onRestart?.(i); this.c.story.start(this.def, this.snap || { dead: this.def.steps.slice(0, i + 1).flatMap(s => s.dead || []) }, cp); }
    // 체크포인트 상태 (경보·지하 등): 이 단계 이전에 마지막으로 정한 env
    let env = {};
    for (let j = 0; j <= i; j++) if (this.def.steps[j].env) env = this.def.steps[j].env;
    fx?.env?.(env); comms?.setAlarm(!!env.alarm);
    this.cpIndex = i; this.begin(i, true);
  }
  // 경계병은 미리 제자리에 (단계가 바뀔 때 갑자기 생기지 않게). 사냥조(hunt: 문으로 들어오는 증원·매복)만 그때 투입
  prePlace(i) {
    for (const [k, s] of this.def.steps.slice(i, i + AHEAD).entries()) {
      const names = [...(s.spawn || []), ...(s.triggers || []).flatMap(t => t.spawn || [])];
      for (const n of names) {
        this.groupStep.set(n, Math.max(this.groupStep.get(n) ?? -1, i + k));
        if (!(this.def.groups[n] || []).some(u => u.hunt)) this.spawnGroup(n);
      }
    }
  }
  retry() { this.retries++; this.restart(this.cpIndex); }

  begin(i, resumed = false) {
    this.i = i; const s = this.def.steps[i];
    if (!s) return this.complete();
    this.step = s; this.stepT = 0; this.fired = new Set(); this.hold = null;
    const { comms, fx } = this.c;
    if (s.cp && !resumed && !this.practice) {   // 새 체크포인트: 저장 + 보급
      this.cpIndex = i;
      const all = loadCampaign(); all[this.def.id] = { ...(all[this.def.id] || {}), cp: i, t: this.t, retries: this.retries, stats: { ...this.c.stats }, ...(this.def.squad ? { sq: this.snap = this.c.story.battle.save() } : {}) }; saveCampaign(all);
      this.c.weapons.refill(); this.c.player.armor = Math.max(this.c.player.armor, this.c.player.armorMax);
      this.c.hud.toast('체크포인트 · 탄약 보급', 2.2); this.c.audio.pickup?.();
    } else if (s.cp && !resumed) { this.cpIndex = i; if (this.def.squad) this.snap = this.c.story.battle.save(); }
    if (s.front && this.c.story) this.c.story.battle.front = s.front;
    if (s.env) { fx?.env?.(s.env); comms?.setAlarm(!!s.env.alarm); }
    if (s.act) comms?.showAct(...s.act);
    this.prePlace(i);
    for (const g of s.spawn || []) this.spawnGroup(g);
    for (const r of s.radio || []) this.radio(...r);
    for (const id of s.enable || []) { const it = this.c.level.interactables.find(x => x.id === id); if (it) it.enabled = true; }
    for (const f of s.fx || []) fx?.[f]?.(this, resumed);
    if (s.timerStop) comms?.stopTimer();
    if (s.timer) comms?.startTimer(s.timer.label, s.timer.sec, () => this.fail(s.timer.fail || '제한 시간 초과'));
    this.setObjective(s.obj);
    if (s.until?.hold) this.hold = { t: 0, left: s.until.hold.spawn?.total || 0, spawnT: 2, alive: [] };
  }
  next() {
    for (const r of this.step.done || []) this.radio(...r);
    for (const f of this.step.doneFx || []) this.c.fx?.[f]?.(this);
    this.begin(this.i + 1);
  }
  fail(reason) {
    if (!this.active || this.c.player.dead) return;
    this.c.onFail?.(reason);
  }
  complete() {
    this.active = false; this.el.wp.hidden = true; this.c.hud.waveBanner(null);
    this.c.comms?.stopTimer(); this.c.comms?.setAlarm(false);
    const s = this.c.stats, acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0;
    const medal = this.retries === 0 && acc >= 35 ? 'gold' : this.retries <= 2 ? 'silver' : 'bronze';
    const res = { time: this.t, kills: s.kills, heads: s.heads, acc, shots: s.shots, hits: s.hits, retries: this.retries, medal, practice: this.practice };
    const all = loadCampaign(), prev = all[this.def.id] || {};
    const rank = { gold: 3, silver: 2, bronze: 1 };
    const best = this.practice ? prev.best : !prev.best || rank[medal] > rank[prev.best.medal] || (medal === prev.best.medal && res.time < prev.best.time) ? res : prev.best;
    if (!this.practice) { all[this.def.id] = { best, done: true }; saveCampaign(all); }   // 끝까지 깼으니 체크포인트는 지움
    this.c.onComplete?.(res, best, prev.best || null);
  }

  // ───── 병력 ─────
  // 투입할 병사: 빈 병사 → 멀리 쓰러진 시체 → 지난 단계의 경계병 중 멀리 있고 교전 중이 아닌 병사 (병사 풀이 정해져 있어서)
  take() {
    const { soldiers, camera } = this.c, f = soldiers.free()[0];
    if (f) return f;
    const far = (a, b) => b.root.position.distanceToSquared(camera.position) - a.root.position.distanceToSquared(camera.position);
    const dead = soldiers.list.filter(d => !d.alive).sort(far);
    if (dead.length) { soldiers.hide(dead[0]); return dead[0]; }
    const stale = new Set();
    for (const [n, list] of this.groups) if ((this.groupStep.get(n) ?? 99) < this.i) for (const d of list) stale.add(d);
    const idle = soldiers.list.filter(d => d.alive && stale.has(d) && d.brain?.state !== 'combat' && d.root.position.distanceTo(camera.position) > 45).sort(far);
    if (idle.length) { soldiers.hide(idle[0]); return idle[0]; }
    return null;
  }
  spawnGroup(name) {
    if (this.groups.has(name)) return;   // 이미 배치됨
    const { soldiers, camera } = this.c, list = this.def.groups[name] || [], got = [];
    for (const u of list) {
      const d = this.take(); if (!d) break;
      const p = new THREE.Vector3(...u.p);
      if (u.hunt) soldiers.spawn(d, p, u.yaw ?? Math.atan2(-(camera.position.x - p.x), -(camera.position.z - p.z)), { hp: u.hp, eye: camera.position });
      else soldiers.spawnGuard(d, { p, yaw: u.yaw || 0, patrol: u.patrol || null, hp: u.hp });
      got.push(d); this.c.story?.unit(d, u);
    }
    this.groups.set(name, got);
  }
  groupLeft(names) { let n = 0; for (const g of names) for (const d of this.groups.get(g) || []) if (d.alive) n++; return n; }
  // 경보: 살아 있는 모든 병사가 플레이어 쪽을 수색 (가까운 순으로 교전)
  alertAll(radius = 140) { this.c.soldiers.noise(this.c.player.position(), radius); }

  // 버티기: 정해진 지점들에서 사냥조를 조금씩 투입 (플레이어와 16m 이상 떨어진 곳, 안 보이는 곳 우선)
  updateHold(dt, h, spec) {
    h.t += dt;
    h.alive = h.alive.filter(d => d.alive);
    for (const d of h.alive) if (d.brain.lostT > 30) { this.c.soldiers.hide(d); h.left++; }
    h.alive = h.alive.filter(d => d.alive);
    h.spawnT -= dt;
    if (spec && h.left > 0 && h.alive.length < spec.maxAlive && h.spawnT <= 0) {
      const p = this.pickSpot(spec.from, spec.minD), d = p && this.take();
      if (d && p) {
        const eye = this.c.camera.position;
        this.c.soldiers.spawn(d, p, Math.atan2(-(eye.x - p.x), -(eye.z - p.z)), { hp: spec.hp, boost: spec.boost || 1, eye }); this.c.story?.unit(d, {});
        h.alive.push(d); h.left--;
      }
      h.spawnT = (spec.gap || 3) * (0.7 + Math.random() * 0.6);
    }
  }
  pickSpot(from, minD = 16) {
    const { camera, physics, player } = this.c, eye = camera.position;
    const busy = this.c.soldiers.list.filter(d => d.alive).map(d => d.root.position);
    const cand = from.map(q => q.length > 2 ? new THREE.Vector3(q[0], q[1], q[2]) : new THREE.Vector3(q[0], 0, q[1]))   // [x, z] 또는 층이 있는 [x, y, z]
      .filter(p => Math.hypot(p.x - eye.x, p.z - eye.z) > minD && Math.abs(p.y - eye.y) < 12 && !busy.some(b => Math.hypot(b.x - p.x, b.z - p.z) < 2 && Math.abs(b.y - p.y) < 3))
      .map(p => {
        const head = p.clone(); head.y += 1.5; const d = eye.clone().sub(head), len = d.length(); d.divideScalar(len);
        const hidden = !!physics.ray(head, d, Math.max(0, len - 0.3), player.collider, PLAYER_QUERY);
        return { p, s: (hidden ? 10 : 0) + Math.random() * 6 };
      }).sort((a, b) => b.s - a.s);
    return cand[0]?.p || null;
  }

  // 조작 (E / 터치 버튼): 켜진 상호작용만 옴
  interact(it) {
    if (this.step?.until?.interact === it.id) { it.enabled = false; this.c.audio.pickup?.(); this.next(); }
  }

  // ───── 무전 · 목표 ─────
  radio(who, text, dur = null, hostile = null) { this.c.comms?.triggerRadioComms(who, text, dur, hostile); }
  setObjective(text) { this.c.objective?.updateObjective(text || '', this.target()); }
  target() { const s = this.step;
    // 이야기 임무: 거의 다 잡았으면 남은 적을 가리킴 (벙커 · 집 안에 숨은 마지막 적을 찾느라 헤매지 않게)
    if (this.def?.squad && s?.until?.kill && this.stepT > 4) { const l = s.until.kill.flatMap(g => this.groups.get(g) || []).filter(d => d.alive); if (l.length && l.length <= 2) { const p = this.c.player.position(), q = l.sort((a, b) => a.root.position.distanceToSquared(p) - b.root.position.distanceToSquared(p))[0].root.position; return [q.x, q.y + 1.9, q.z]; } }
    if (typeof s?.marker === 'function') return s.marker(); return s?.marker || (s?.until?.reach ? [s.until.reach[0], 1.2, s.until.reach[1]] : null); }

  // 길잡이: 목표 지점을 화면에 투영 (화면 밖이면 가장자리에 붙임) + 거리
  updateMarker() {
    const m = this.target();
    const wp = this.el.wp;
    if (this.c.objective) this.c.objective.pos = m;
    if (!m || this.c.objective?.typing) { wp.hidden = true; return; }
    const cam = this.c.camera, v = this.v.set(m[0], m[1], m[2]);
    const dist = Math.hypot(v.x - cam.position.x, v.z - cam.position.z);
    v.project(cam);
    const behind = v.z > 1;
    let x = behind ? -v.x : v.x, y = behind ? -v.y : v.y;
    const edge = behind || Math.abs(x) > 0.92 || Math.abs(y) > 0.85;
    if (edge) { const k = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.85, 1e-3); x /= k; y /= k; if (behind) y = -0.85; }
    wp.hidden = false;
    wp.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(-y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`;
    wp.classList.toggle('edge', edge);
    this.el.wpDist.textContent = Math.round(dist) + 'm';
  }

  update(dt) {
    if (!this.active) return;
    this.t += dt; this.stepT += dt;
    const s = this.step, u = s.until || {}, p = this.c.player.position();
    // 단계 중 트리거
    (s.triggers || []).forEach((tr, k) => {
      if (this.fired.has(k)) return;
      if (!(tr.reach ? inReach(p, tr.reach) : tr.after != null && this.stepT >= tr.after)) return;
      this.fired.add(k);
      for (const g of tr.spawn || []) this.spawnGroup(g);
      for (const r2 of tr.radio || []) this.radio(...r2);
      if (tr.act) this.c.comms?.showAct(...tr.act);
      for (const f of tr.fx || []) this.c.fx?.[f]?.(this);
    });
    let done = false;
    if (u.kill) {
      const left = this.groupLeft(u.kill);
      this.c.hud.waveBanner(left ? `남은 적 ${left}` : null);
      done = left === 0 && this.stepT > 0.5;
    } else if (u.reach) done = inReach(p, u.reach);
    else if (u.delay) done = this.stepT > u.delay;
    else if (u.flag) done = !!this.c.story?.flags[u.flag];
    else if (u.hold) {
      const h = this.hold, spec = u.hold.spawn;
      this.updateHold(dt, h, spec);
      const pct = Math.min(100, Math.floor(h.t / u.hold.time * 100));
      this.c.objective?.setSuffix(pct + '%');
      this.c.hud.waveBanner(`${u.hold.label || '진행'} ${pct}%`);
      done = h.t >= u.hold.time;
    }
    if (!u.kill && !u.hold) this.c.hud.waveBanner(null);
    if (done && !this.c.player.dead) this.next();
    this.updateMarker();
  }
}
