// HUD 갱신 (값이 바뀔 때만 DOM 수정)
import { WEAPONS, SLOT_ORDER } from '../weapons/config.js';
import { settings } from '../settings.js';

// 무기 / 처치 아이콘 (SVG 실루엣, 에셋 시트 E 칸)
const ICON = {
  rifle: '<svg viewBox="0 0 64 20"><path d="M2 8h8l2-2h20l1-3h7l1 3h12v2h7v2h-7v1h-9l-2 1h-6l1 8h-5l-2-6h-4l-1 3h-3l1-4H14l-6 4H2z"/></svg>',
  pistol: '<svg viewBox="0 0 40 24"><path d="M4 3h30v6H22l-1 2h-5l-1-2h-1l2 13H9l1-13H4z"/></svg>',
  grenade: '<svg viewBox="0 0 24 24"><circle cx="11" cy="14" r="8"/><path d="M8 5h6v3H8zM14 5l6 6-1 1-6-5z"/></svg>',
  flash: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="11" height="16" rx="2"/><path d="M8 2h7v3H8zM15 3l6 5-1 1-6-4z"/></svg>',
  skull: '<svg viewBox="0 0 24 24"><path d="M12 2C6.5 2 3 5.8 3 10.5c0 2.8 1.4 4.6 3 5.6V20h3v-2h2v2h2v-2h2v2h3v-3.9c1.6-1 3-2.8 3-5.6C21 5.8 17.5 2 12 2zM8.5 13.5a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4zm7 0a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4z"/></svg>',
};

const $ = id => document.getElementById(id);

export class Hud {
  constructor(level) {
    this.el = {};
    for (const id of ['hud', 'crosshair', 'hitmarker', 'vignette', 'hurtFlash', 'dmgDir', 'flashOverlay', 'score', 'killfeed', 'minimap', 'hpNum', 'hpBar', 'arNum', 'arBar',
      'weaponName', 'mag', 'reserve', 'gCount', 'fCount', 'twG', 'twF', 'slots', 'reloadHint', 'prompt', 'toast', 'fps', 'version', 'waveBanner']) this.el[id] = $(id);
    this.scoreFn = null;          // 모드별 점수 줄 (없으면 처치·헤드샷·명중률)
    this.killLabel = '표적 처치';
    this.cache = {};
    this.level = level;
    this.mm = this.el.minimap.getContext('2d');
    this.dmg = [...this.el.dmgDir.children].map(el => ({ el, t: 0, ang: 0 })); this.di = 0; this.hurtT = 0;
    this.el.slots.innerHTML = SLOT_ORDER.map((k, i) => `<div data-slot="${i + 1}"><b>${i + 1}</b><i class="ic">${ICON[k]}</i>${WEAPONS[k].short}</div>`).join('');
    this.slotEls = [...this.el.slots.children];
    this.hitT = 0; this.toastT = 0; this.flash = 0; this.flashDur = 1;
    this.fpsAcc = 0; this.fpsN = 0;
  }
  set(key, val, fn) { if (this.cache[key] !== val) { this.cache[key] = val; fn(val); } }

  hitmarker(kill, head) {
    const h = this.el.hitmarker;
    h.className = kill ? 'kill' : head ? 'head' : '';
    h.style.opacity = 1; this.hitT = kill ? 0.4 : head ? 0.25 : 0.18;
    // 크게 나타났다가 줄어듦 (처치·헤드샷은 더 크게)
    const s0 = kill ? 1.9 : head ? 1.6 : 1.35;
    h.animate?.([{ transform: `scale(${s0})` }, { transform: 'scale(1)' }], { duration: kill ? 160 : 110, easing: 'ease-out' });
  }
  kill(head, weapon = 'rifle') {
    const d = document.createElement('div');
    d.innerHTML = `<i class="ic">${ICON[weapon] || ''}</i><i class="ic sk">${ICON.skull}</i>${this.killLabel}${head ? ' <b>헤드샷</b>' : ''}`;
    this.el.killfeed.prepend(d);
    setTimeout(() => d.remove(), 3000);
    while (this.el.killfeed.children.length > 5) this.el.killfeed.lastChild.remove();
  }
  // 맞은 방향 표시: angle = 플레이어 기준 공격자 방향(월드 yaw), 화면 가장자리 붉은 호
  damage(worldAngle, amount) {
    const d = this.dmg.find(x => x.t > 0 && Math.abs(Math.atan2(Math.sin(x.ang - worldAngle), Math.cos(x.ang - worldAngle))) < 0.35) || this.dmg[this.di = (this.di + 1) % this.dmg.length];
    d.ang = worldAngle; d.t = 1.4;
    this.hurtT = Math.min(1, Math.max(this.hurtT, 0.35 + amount / 30));
  }
  // 웨이브 안내 (화면 위 가운데). big: 웨이브 시작 때 크게 떴다가 줄어듦
  waveBanner(text, big = false) {
    const b = this.el.waveBanner;
    this.set('wave', text || '', v => { b.hidden = !v; b.textContent = v; });
    if (big) { b.classList.remove('big'); void b.offsetWidth; b.classList.add('big'); }
  }
  toast(text, sec = 1.4) { this.el.toast.textContent = text; this.el.toast.classList.add('on'); this.toastT = sec; }
  flashbang(intensity) { this.flash = Math.max(this.flash, intensity); this.flashDur = 1 + 2.5 * intensity; }

  update(dt, { player, weapons, stats, prompt, aim, fps, yaw, dummies, eye }) {
    const e = this.el;
    // 체력 / 아머
    const hp = Math.ceil(player.health), ar = Math.ceil(player.armor);
    this.set('hp', hp, v => { e.hpNum.textContent = v; e.hpBar.style.width = v + '%'; e.hpBar.classList.toggle('low', v < 35); });
    this.set('ar', ar, v => { e.arNum.textContent = v; e.arBar.style.width = v + '%'; });
    this.set('vig', Math.round((1 - player.health / 100) * 20) / 20, v => { e.vignette.style.opacity = Math.min(0.9, v * 1.3); });

    // 무기
    const key = weapons.current, w = WEAPONS[key], s = weapons.state[key];
    this.set('wname', w.name, v => { e.weaponName.textContent = v; });
    if (w.kind === 'gun') {
      this.set('mag', s.mag, v => { e.mag.textContent = v; e.mag.classList.toggle('low', v <= Math.ceil(w.mag * 0.25)); });
      this.set('res', s.reserve, v => { e.reserve.textContent = v; });
    } else {
      this.set('mag', 'T' + s.count, () => { e.mag.textContent = s.count; e.mag.classList.remove('low'); });
      this.set('res', '-', () => { e.reserve.textContent = '–'; });
    }
    const g = weapons.state.grenade.count, f = weapons.state.flash.count;
    this.set('g', g, v => { e.gCount.textContent = v; e.twG.classList.toggle('empty', v === 0); });
    this.set('f', f, v => { e.fCount.textContent = v; e.twF.classList.toggle('empty', v === 0); });
    this.set('slot', key + g + f, () => this.slotEls.forEach((el, i) => {
      const k = SLOT_ORDER[i]; el.classList.toggle('on', k === key);
      el.classList.toggle('empty', WEAPONS[k].kind === 'throw' && weapons.state[k].count === 0);
    }));
    const needReload = w.kind === 'gun' && s.mag <= Math.ceil(w.mag * 0.25) && s.reserve > 0 && !weapons.isReloading();
    const reloading = weapons.isReloading();
    this.set('rh', reloading ? 'r' : needReload ? 'n' : (w.kind === 'gun' && s.mag === 0 && s.reserve === 0) ? 'e' : '', v => {
      e.reloadHint.hidden = !v; e.reloadHint.textContent = v === 'r' ? '재장전 중…' : v === 'e' ? '탄약 없음 · 보급 상자를 찾으세요' : 'R 재장전';
    });

    // 조준점
    const ads = weapons.adsAmount();
    const gap = Math.round(6 + (w.kind === 'gun' ? (w.hipSpread + weapons.bloom + (player.moving > 0.5 ? w.moveSpread : 0)) * 4 : 4));
    this.set('gap', gap, v => e.crosshair.style.setProperty('--gap', v + 'px'));
    this.set('ch', `ch${settings.crosshair}${aim.target && aim.onTarget ? ' target' : ''}${ads > 0.5 || player.sprinting || weapons.isReloading() ? ' hideCh' : ''}`, v => { e.crosshair.className = v; });

    // 상호작용 안내
    this.set('prompt', prompt || '', v => { e.prompt.hidden = !v; if (v) e.prompt.lastChild.textContent = v; });

    // 점수
    const acc = stats.shots ? Math.round(stats.hits / stats.shots * 100) : 0;
    const sc = this.scoreFn ? this.scoreFn(acc) : `처치 ${stats.kills} · 헤드샷 ${stats.heads} · 명중률 ${acc}%`;
    this.set('score', sc, v => { e.score.textContent = v; });

    // 맞은 방향 (시점이 돌면 따라 돎)
    for (const d of this.dmg) {
      if (d.t <= 0) continue;
      d.t -= dt;
      d.el.style.opacity = d.t <= 0 ? 0 : Math.min(1, d.t / 0.6);
      d.el.style.transform = `rotate(${-(d.ang - yaw)}rad)`;
    }
    if (this.hurtT > 0) { this.hurtT = Math.max(0, this.hurtT - dt * 2.2); e.hurtFlash.style.opacity = this.hurtT; }
    // 타이머들
    if (this.hitT > 0) { this.hitT -= dt; if (this.hitT <= 0) e.hitmarker.style.opacity = 0; }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) e.toast.classList.remove('on'); }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt / this.flashDur); e.flashOverlay.style.opacity = Math.min(1, this.flash * 1.4); }
    else if (this.cache.fo !== 0) { this.cache.fo = 0; e.flashOverlay.style.opacity = 0; }

    // FPS
    e.fps.hidden = !settings.showFps;
    if (settings.showFps) { this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc > 0.5) { e.fps.textContent = Math.round(this.fpsN / this.fpsAcc) + ' FPS'; this.fpsAcc = 0; this.fpsN = 0; } }

    this.drawMinimap(eye, yaw, dummies);
  }

  // 미니맵: 플레이어 방향이 위
  drawMinimap(eye, yaw, dummies) {
    const c = this.mm, W = 300, scale = 3.4; // 1m = 3.4px (반경 약 44m)
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, W);
    c.translate(W / 2, W / 2); c.rotate(yaw); c.scale(scale, scale); c.translate(-eye.x, -eye.z);
    c.fillStyle = '#2a2d31';
    for (const r of this.level.roads) c.fillRect(r.x - r.w / 2, r.z - r.d / 2, r.w, r.d);
    for (const f of this.level.footprints) {
      c.save(); c.translate(f.x, f.z); c.rotate(-f.rot); c.fillStyle = f.c; c.fillRect(-f.w / 2, -f.d / 2, f.w, f.d); c.restore();
    }
    c.fillStyle = '#ff4b3a';
    for (const d of dummies.list) if (d.alive) { c.beginPath(); c.arc(d.root.position.x, d.root.position.z, 0.9, 0, Math.PI * 2); c.fill(); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    // 플레이어 화살표
    c.translate(W / 2, W / 2);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 70, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); c.fill();
    c.fillStyle = '#f0b429'; c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fill();
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
}
