// HUD 갱신 (값이 바뀔 때만 DOM 수정)
import { drawWildMap } from './wildMap.js';
import * as THREE from 'three';
import { WEAPONS, SLOT_ORDER, PACKS, ARMOR, magsLeft, isLight } from '../weapons/config.js';
import { magIcon } from './magIcon.js';
import { settings } from '../settings.js';

// 무기 / 처치 아이콘 (SVG 실루엣, 에셋 시트 E 칸)
const ICON = {
  rifle: '<svg viewBox="0 0 64 20"><path d="M2 8h8l2-2h20l1-3h7l1 3h12v2h7v2h-7v1h-9l-2 1h-6l1 8h-5l-2-6h-4l-1 3h-3l1-4H14l-6 4H2z"/></svg>',
  pistol: '<svg viewBox="0 0 60 24"><path d="M2 3.5h22v5H2zM24 3h30v6H42l-1 2h-5l-1-2h-1l2 13h-7l1-13h-6z"/></svg>',
  shotgun: '<svg viewBox="0 0 64 20"><path d="M2 8h9l3-2h22v-1h24v3H36v4h-8l-1 1H22l1 7h-5l-2-6h-3l-7 4H2z"/><path d="M30 9h17v3H30z"/></svg>',
  dmr: '<svg viewBox="0 0 68 22"><path d="M24 2h16v2h-3v2h-4V4h-6v2h-3V4h-0z"/><path d="M2 9h8l2-2h20l1-1h8l1 1h14v2h10v2H56v1h-9l-2 1h-6l1 8h-5l-2-6h-4l-1 3h-3l1-4H14l-6 4H2z"/></svg>',
  sniper: '<svg viewBox="0 0 72 22"><path d="M22 1h20v3l3 1v2l-3 1H22l-2-1V5l2-1z"/><path d="M2 9h10l2-1h24v-1h4v1h28v2h-6v1H40l-3 1h-6l1 8h-5l-2-6h-5l-3 2H8l-6 3z"/></svg>',
  launcher: '<svg viewBox="0 0 64 22"><path d="M2 8h8l3-2h20V4h4v2h24v6H36v3h-7l-1 1h-5l1 5h-5l-2-5h-3l-7 4H2z"/></svg>',
  mg: '<svg viewBox="0 0 72 24"><path d="M2 9h9l2-2h22V4h6v3h22v3h7v2h-7v1H45l-1 2h-6v7h-5l-1-7h-1l-1 3h-5l1-4H15l-7 4H2z"/><path d="M24 14h10v8H24z"/></svg>',
  minigun: '<svg viewBox="0 0 74 24"><path d="M2 9h8l2-2h16V4h5v3h4l2-1h30v2h3v2h-3v2h3v2h-3v1H38l-2-1h-5v4h-6l1 6h-5l-2-6h-3l-1 2h-3l1-4H14l-6 3H2z"/><path d="M26 15h12v7H26z"/></svg>',
  flamer: '<svg viewBox="0 0 66 24"><path d="M2 8h9l2-2h12l1-2h5l1 2h26l4 2v3l-4 2H38v2h-6l1 8h-5l-2-6h-4l-1 3h-3l1-4H14l-6 3H2z"/><path d="M27 15h16a4 4 0 0 1 0 8H27z"/></svg>',
  rocket: '<svg viewBox="0 0 76 22"><path d="M8 6h44v8H8zM2 4h6v12H2zM52 7h4l2-2h8l8 5-8 5h-8l-2-2h-4z"/><path d="M22 14h6v7h-5zM38 14h4v6h-4z"/></svg>',
  cremator: '<svg viewBox="0 0 72 24"><path d="M2 7h3v10H2zM5 10h8l3-3h11V5h9V3.500h10V5h24v2.500H46v1.200h24v2.500H45V13H33l2 9h-5.500L27 14h-6l-6 1.500L5 16z"/><path d="M36 14.500h13a3.500 3.500 0 0 1 0 7H36z"/></svg>',
  brifle: '<svg viewBox="0 0 64 22"><path d="M2 4h2.500v10H2zM4.500 5.500H16v2H4.500zM4.500 12l9-4.500H17L4.500 14zM16 5h14V3h4v2h14V2.500h2.500V6H62v2H50.500v1.500H34V11h-2l1.500 9h-5.500L26.500 11h-4L21 16.500h-4.500L18 10h-2z"/></svg>',
  wppistol: '<svg viewBox="0 0 60 24"><path d="M4 2.500h44V4h6v2.500h-6V9H30l-1 1.500h-6L22 11l2 12h-9.500L12 10l-6-1.500-2-1z"/><path d="M31 10.500h15V17H34l-3-2z"/></svg>',
  napgren: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M6.500 8h11v12l-2.200 2.500H8.700L6.500 20zM12.300 10c.4 2.300 3.200 3.400 3.200 6.200a3.500 3.500 0 0 1-7 0c0-1.700.9-2.600 1.500-3.300.2.8.6 1.200 1 1.400-.2-1.600.2-2.900 1.300-4.300z"/><path d="M9 4h6v3H9zM15 4l4.500 5.500-1 1L14 6z"/></svg>',
  wpgren: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M6 7h12v15.500H6zM12 9.500l1 3.300 3-1.600-1.700 2.900 3.200 1-3.200 1 1.700 2.900-3-1.600-1 3.300-1-3.300-3 1.600 1.700-2.900-3.200-1 3.200-1L8 11.200l3 1.600z"/><path d="M8.500 3h7v3h-7zM15.500 3l5 5.500-1 1-5-4.500z"/></svg>',
  wp: '<svg viewBox="0 0 24 24"><path d="M12 1.500l1.900 6.300 5.700-3.200-3.300 5.700 6.300 1.700-6.300 1.900 3.300 5.700-5.700-3.300L12 22.500l-1.700-6.200-5.700 3.300 3.200-5.700L1.500 12l6.300-1.700-3.200-5.700 5.700 3.200z"/></svg>',
  fuelpack: '<svg viewBox="0 0 24 24"><path d="M3.500 8.500C3.500 6 5 4.500 7.300 4.500S11 6 11 8.500V21H3.500zM13 8.500c0-2.500 1.500-4 3.700-4s3.800 1.500 3.800 4V21H13zM6.500 1.500h11v2h-11z"/></svg>',
  smg: '<svg viewBox="0 0 60 24"><path d="M2 6h2.500v9H2zM4.500 7H16V5h6V3h3v2h17V3h2.500v2.500H56V9H44v1.500H34L36 22h-6.500l-2.200-11H23l2 7.500h-5L18.500 11H16v1.500L4.500 11z"/></svg>',
  ashot: '<svg viewBox="0 0 60 24"><path d="M2 5h12V3.500h20V5h24v3H46v3.500H33V11h-2l1.500 9H25l-1.500-9h-4L21 17h-5.500L14 9.500H2z"/><path d="M34 12.500h10v3H34z"/></svg>',
  hmg: '<svg viewBox="0 0 76 24"><path d="M2 5.500h3V14H2zM5 7h9V5h20v2h8V5.500h20V4.500h4V6h8v4h-8v1.500h-4v-1H42v2H31v7.500H17V12.500h-3L5 11z"/><path d="M43 12h3l3.500 10h-3.200L44 15.500 41.500 22h-3.200z"/></svg>',
  maxigun: '<svg viewBox="0 0 76 26"><path d="M2 8h7V5h4V1.500h12V5h5v2.500h40V10H30v2h40v2.500H30v2h36V19H30l-3 2H14l-4-4H2z"/><path d="M8 18.500l5 4.500H8.500L2 25v-3z"/></svg>',
  machete: '<svg viewBox="0 0 64 20"><path d="M1 8.500l3-1.500h13v6H5l-1.500 2L1 13zM18 5h3v10h-3zM21 6.500l34-3 7 4.500c-3 4.500-7 6-12 6H21z"/></svg>',
  mace: '<svg viewBox="0 0 64 22"><path d="M1 9h4v4H1zM5 9.700h36v2.600H5zM41 6.500l3-1.500 2-4 2.500 3.500L53 3l-.5 4L59 8l-3 3 3 3-6.500 1 .5 4-4.500-1.500L46 21l-2-4-3-1.500z"/></svg>',
  irifle: '<svg viewBox="0 0 68 22"><path d="M26 1h14v1.600h-3v1.600h-7V2.600h-4z"/><path fill-rule="evenodd" d="M1 10l11-3 5 .5 4-2h10l1 .800h18v1h9V6l1.500-.200V7.300H67v1.500h-9l-1 .800H36l-10 2.200h-5l-3 .700L5 17.500l-3.500.500zM18.500 12.400c.500 3 3.500 3.200 5 .200l-1.200-.200c-.900 1.500-2 1.500-2.600-.200z"/></svg>',
  bstake: '<svg viewBox="0 0 64 26"><path fill-rule="evenodd" d="M1 9.500h20v7H1zM22 7.500h17v11H22zM40 7.500l15-5.500v22l-15-5.500zM26 7.500v11h2.200v-11zM5 9.500v7h1.300v-7zM9 9.500v7h1.300v-7zM13 9.500v7h1.300v-7z"/><path d="M56 2l7 1.500-7 1.500zM56 11.500l7 1.500-7 1.500zM56 21l7 1.500-7 1.500z"/></svg>',
  suppack: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M8 1.500h8V4h1.500A2.500 2.500 0 0 1 20 6.500V21H4V6.500A2.500 2.500 0 0 1 6.500 4H8zM10 3.300V4h4v-.7zM7 7.500v4.700h10V7.500zM7 14v4.700h10V14z"/><path d="M11 8.300h2v1.100h1.500v1.500H13V12h-2v-1.100H9.500V9.400H11zM11 14.800h2v1.100h1.500v1.500H13v1.100h-2v-1.100H9.500v-1.500H11z"/></svg>',
  ammopack: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M4 5h16v16H4zM6.500 8v10h11V8z"/><path d="M8 9.500h1.800V17H8zM11.100 9.500h1.800V17h-1.800zM14.200 9.500H16V17h-1.800zM8 2h8v2H8z"/></svg>',
  burn: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3-1-3 0-6 1-9.5z"/></svg>',
  knife: '<svg viewBox="0 0 56 20"><path d="M2 10l14-5h18v10H16zM34 3h3v14h-3zM37 7h15l3 3-3 3H37z"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path d="M8 11V5a1.5 1.5 0 0 1 3 0v5h.5V3.5a1.5 1.5 0 0 1 3 0V10h.5V5a1.5 1.5 0 0 1 3 0v5.5h.5V8a1.5 1.5 0 0 1 3 0v6c0 4.4-3.1 8-7.5 8-3 0-4.6-1.3-6-3.6L4.3 13.3a1.6 1.6 0 0 1 2.6-1.8z"/></svg>',
  grenade: '<svg viewBox="0 0 24 24"><circle cx="11" cy="14" r="8"/><path d="M8 5h6v3H8zM14 5l6 6-1 1-6-5z"/></svg>',
  flash: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="11" height="16" rx="2"/><path d="M8 2h7v3H8zM15 3l6 5-1 1-6-4z"/></svg>',
  skull: '<svg viewBox="0 0 24 24"><path d="M12 2C6.5 2 3 5.8 3 10.5c0 2.8 1.4 4.6 3 5.6V20h3v-2h2v2h2v-2h2v2h3v-3.9c1.6-1 3-2.8 3-5.6C21 5.8 17.5 2 12 2zM8.5 13.5a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4zm7 0a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4z"/></svg>',
};
Object.assign(ICON, { stakejet: ICON.bstake, xdmr: ICON.dmr, bpistol: ICON.pistol, dualinc: ICON.pistol, stickygl: ICON.launcher, crocket: ICON.rocket, athe: ICON.rocket, lmg: ICON.mg, dhe: ICON.rocket, qmsl: ICON.rocket, frag: ICON.grenade, sticky: ICON.grenade, mpistol: ICON.pistol, impact: ICON.grenade, vhmg: ICON.mg, vcoax: ICON.mg, ptank: ICON.rocket, wpbomb: ICON.wp, gatling: ICON.mg, incbomb: ICON.burn, napalm: ICON.burn });   // Volume 1 무기는 비슷한 실루엣

const $ = id => document.getElementById(id);
// 자세 아이콘 (서기 / 앉기 / 엎드리기)
const STANCE = [
  ['서기', '<svg viewBox="0 0 24 24"><circle cx="12" cy="3.5" r="2.3"/><path d="M9 7h6l1 7h-2l-.5 8h-3L10 14H8z"/></svg>'],
  ['앉기', '<svg viewBox="0 0 24 24"><circle cx="11" cy="6" r="2.3"/><path d="M8 9.5h6l2.5 6.5H19v3h-5l-1.6-4H11l-1 4H7l1.4-5z"/></svg>'],
  ['엎드림', '<svg viewBox="0 0 24 24"><circle cx="4" cy="14" r="2.2"/><path d="M7 13l9-1 6 1.5V16l-6-.5-9 .5z"/></svg>'],
];

export class Hud {
  constructor(level) {
    this.el = {};
    for (const id of ['detect', 'stealth', 'stealthText', 'stealthBar', 'stIcon', 'stText', 'hud', 'crosshair', 'hitmarker', 'vignette', 'hurtFlash', 'dmgDir', 'flashOverlay', 'score', 'killfeed', 'minimap', 'hpNum', 'hpBar', 'arNum', 'arBar',
      'weaponName', 'mag', 'reserve', 'gCount', 'fCount', 'twG', 'twF', 'slots', 'reloadHint', 'prompt', 'toast', 'fps', 'version', 'waveBanner']) this.el[id] = $(id);
    this.scoreFn = null;          // 모드별 점수 줄 (없으면 처치·헤드샷·명중률)
    this.killLabel = '표적 처치';
    this.cache = {};
    this.level = level;
    this.mm = this.el.minimap.getContext('2d');
    this.dmg = [...this.el.dmgDir.children].map(el => ({ el, t: 0, ang: 0 })); this.di = 0; this.hurtT = 0;
    this.buildSlots();
    this.scopeEl = $('scopeOv');
    this.hitT = 0; this.toastT = 0; this.flash = 0; this.flashDur = 1;
    this.fpsAcc = 0; this.fpsN = 0;
    this.dc = this.el.detect.getContext('2d'); this.detectOn = false; this.alarm = 0;
  }
  // 무기 칸 (로비에서 주무기를 바꾸면 다시 만듦)
  buildSlots() {
    this.el.slots.innerHTML = SLOT_ORDER.map((k, i) => `<div data-slot="${i + 1}"><b>${i + 1}</b><i class="ic">${ICON[k] || ''}</i>${(this.shortOf?.(k)) || WEAPONS[k].short}</div>`).join('') + '<div class="pk"><b>배낭</b><i class="ic"></i><span></span><u><s></s></u></div>';
    this.slotEls = [...this.el.slots.children].slice(0, SLOT_ORDER.length); this.packEl = this.el.slots.lastElementChild; delete this.cache.pack;
    delete this.cache.slot;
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
  toast(text, sec = 1.4, bad = false) { this.el.toast.textContent = text; this.el.toast.classList.add('on'); this.el.toast.classList.toggle('bad', bad); this.toastT = sec; }
  flashbang(intensity) { this.flash = Math.max(this.flash, intensity); this.flashDur = 1 + 2.5 * intensity; }

  update(dt, { player, weapons, stats, prompt, aim, fps, yaw, dummies, eye, camera }) {
    if (camera) this.drawScan(dt, camera, dummies, player);
    const e = this.el;
    // 체력 / 아머
    const hp = Math.ceil(player.health), ar = Math.ceil(player.armor);
    const hm = player.healthMax || 100;
    this.set('hp', hp, v => { e.hpNum.textContent = v; e.hpBar.style.width = v / hm * 100 + '%'; e.hpBar.classList.toggle('low', v / hm < 0.35); });
    this.set('ar', ar, v => { e.arNum.textContent = v; e.arBar.style.width = Math.min(100, v / (this.armorMax || 100) * 100) + '%'; });
    this.set('stim', (player.stims ?? 0) + '/' + (player.stimMax ?? 4), () => {
      const n = player.stims ?? 0, m = player.stimMax ?? 4, el = document.getElementById('stimNum'), pp = document.getElementById('stimPips'), tb = document.getElementById('tHealN');
      if (el) el.textContent = n; if (tb) tb.textContent = n;
      if (pp) pp.innerHTML = Array.from({ length: m }, (_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('');
      document.getElementById('tHeal')?.classList.toggle('empty', n <= 0);
    });
    this.set('stamFail', (player.diveFail || 0) > 0, v => document.getElementById('stamBar')?.parentElement?.classList.toggle('fail', v));   // 스태미나가 모자라 다이브 못 함
    this.set('stam', Math.round(player.stamina ?? 100), v => { const b = document.getElementById('stamBar'); if (b) { b.style.width = v + '%'; b.classList.toggle('low', !!player.winded); } });
    this.set('vig', Math.round((1 - player.health / (player.healthMax || 100)) * 20) / 20, v => { e.vignette.style.opacity = Math.min(0.9, v * 1.3); });

    // 무기
    const key = weapons.current, w = weapons.def, s = weapons.state[key];
    this.set('wname', w.name + '|' + (w.pen ?? ''), () => { e.weaponName.innerHTML = w.name + (w.pen != null && w.kind !== 'none' ? ` <small class="penTag p${w.pen}">관통 ${ARMOR[w.pen]}</small>` : '') + (w.kind !== 'none' && !w.hidden ? ` <small class="penTag wt${isLight(key) ? 'L' : 'H'}">${isLight(key) ? '경량' : '중량'}</small>` : ''); });
    this.drawAmmo(e, key, w, s, weapons.isReloading(), weapons.feed?.(w));
    const g = weapons.state[SLOT_ORDER[3]].count, f = weapons.state.flash.count;
    this.set('g', g + (weapons.banned?.has(SLOT_ORDER[3]) ? 'x' : ''), v => { e.gCount.textContent = g; e.twG.classList.toggle('empty', g === 0); e.twG.style.display = String(v).endsWith('x') ? 'none' : ''; });
    this.set('f', f, v => { e.fCount.textContent = v; e.twF.classList.toggle('empty', v === 0); });
    const scd = Math.ceil(weapons.stakeCd?.() || 0);   // 폭파 말뚝: 남은 쿨타임
    this.set('slot', key + g + f + SLOT_ORDER[2] + (weapons.banned?.size || 0) + 'c' + scd, () => this.slotEls.forEach((el, i) => {
      const k = SLOT_ORDER[i]; if (i === 5) { if (scd) el.dataset.cd = scd + '초'; else delete el.dataset.cd; } el.classList.toggle('on', k === key); el.style.display = weapons.banned?.has(k) ? 'none' : '';
      el.classList.toggle('empty', (WEAPONS[k].kind === 'throw' && weapons.state[k].count === 0) || WEAPONS[k].kind === 'none');
    }));
    this.drawPack(weapons);
    const needReload = w.kind === 'gun' && s.mag < w.mag && s.mag <= Math.ceil(w.mag * 0.25) && s.reserve > 0 && !weapons.isReloading();
    const reloading = weapons.isReloading();
    this.set('rh', reloading ? 'r' : needReload ? 'n' : (w.kind === 'gun' && !weapons.loaded(w, s) && !s.reserve && !w.disposable) ? (w.packOnly ? (weapons.pack?.key === w.pack ? 'pe' : 'p') : w.noReload ? 'f' : 'e') : '', v => {
      e.reloadHint.hidden = !v; e.reloadHint.dataset.k = v; e.reloadHint.textContent = v === 'r' ? '재장전 중…' : v === 'e' ? '탄약 없음 · 보급 상자를 찾으세요' : v === 'p' ? '탄약 배낭을 메야 쏠 수 있습니다' : v === 'pe' ? '배낭 탄약 없음 · 보급 상자를 찾으세요' : v === 'f' ? '연료 없음 · 연료통 배낭이나 보급 상자가 필요합니다' : 'R 재장전';
    });

    // 조준경 화면 (지정사수 · 저격): 검은 테두리 + 십자선. 숨 참기 게이지
    const scp = weapons.scoped() ? w.scope : '';
    this.set('scope', scp, v => { if (this.scopeEl) { this.scopeEl.hidden = !v; this.scopeEl.className = v; } });
    if (scp === 'sniper') this.set('breath', Math.round(weapons.breath * 20), v => this.scopeEl.style.setProperty('--br', v / 20));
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
    // 자세
    const st = player.stance || 0;
    this.set('stance', st, v => { e.stIcon.innerHTML = STANCE[v][1]; e.stText.textContent = STANCE[v][0]; });
    this.drawDetect(dt, eye, yaw, dummies);
  }

  // 탄창 아이콘: 남은 탄만큼 차 있고 쏠수록 내려감 (숫자는 안 씀) · 얼마 안 남으면 붉게 · 옆은 예비 탄창 수
  drawAmmo(e, key, w, s, reloading, feed = null) {
    const gun = w.kind === 'gun';
    if (w.packOnly) return this.drawBelt(e, key, w, feed);
    if (w.noReload) return this.drawFuel(e, key, w, s, feed);
    if (w.stake) return this.drawStake(e, key, s);
    this.set('magK', key + (gun ? w.mag + w.shape : ''), () => { this.mi = null; e.mag.className = ''; e.mag.innerHTML = gun ? '' : w.kind === 'melee' || w.kind === 'none' ? '' : ICON[key] || ''; if (gun) { this.mi = magIcon(w.shape, w.mag); e.mag.append(this.mi.el); } delete this.cache.mag; delete this.cache.res; });
    if (!gun) { this.set('res', 'T' + s.count, () => { e.reserve.className = s.count === 0 ? 'none' : ''; e.reserve.innerHTML = s.count == null ? '' : `<small>×</small>${s.count}`; }); return; }
    this.set('mag', s.mag, (v) => { this.mi.set(v); e.mag.classList.toggle('low', v <= Math.max(1, Math.ceil(w.mag * 0.25)) && v < w.mag); e.mag.classList.toggle('out', v === 0); if (v === w.mag && reloading !== this.wasRl) { e.mag.classList.remove('in'); void e.mag.offsetWidth; e.mag.classList.add('in'); } });
    this.wasRl = reloading;
    if (w.disposable) { this.set('res', 'D' + s.mag, () => { e.reserve.className = s.mag === 0 ? 'none' : ''; e.reserve.innerHTML = `<small>×</small>${s.mag}<small>발</small>`; }); return; }   // 재장전이 없는 발사기: 남은 발 수
    this.set('res', magsLeft(w, s.reserve) + (w.perShell ? 's' : ''), () => { const n = magsLeft(w, s.reserve); e.reserve.className = n === 0 ? 'none' : ''; e.reserve.innerHTML = `<small>×</small>${n}${w.perShell ? '<small>발</small>' : ''}`; });
  }
  // 폭파 말뚝: 쓸 수 있는지 · 남은 쿨타임
  drawStake(e, key, s) {
    const t = Math.ceil(s.cd || 0);
    this.set('magK', key, () => { this.mi = null; e.mag.className = 'wide'; e.mag.innerHTML = ICON[key]; delete this.cache.mag; delete this.cache.res; });
    this.set('mag', t > 0, (v) => e.mag.classList.toggle('cool', v));
    this.set('res', 'S' + t, () => { e.reserve.className = 'fuel' + (t ? ' none' : ''); e.reserve.innerHTML = t ? `${t}<small>초</small><em>재충전 중</em>` : '준비<em>꽂고 기폭</em>'; });
  }
  // 연료 무기(크리메이터): 배낭이 이어져 있으면 배낭 연료, 아니면 총 안의 작은 통 — 통 그림 + 남은 비율
  drawFuel(e, key, w, s, feed) {
    const cur = feed ? feed.fuel : s.mag, max = feed ? feed.max : w.mag, pc = cur > 0 ? Math.max(1, Math.round(cur / max * 100)) : 0;
    this.set('magK', key + !!feed, () => { e.mag.className = ''; e.mag.innerHTML = ''; this.mi = magIcon('tank', 100); e.mag.append(this.mi.el); delete this.cache.mag; delete this.cache.res; });
    this.set('mag', pc, (v) => { this.mi.set(v); e.mag.classList.toggle('low', v <= 20); e.mag.classList.toggle('out', v === 0); });
    this.set('res', 'F' + pc, () => { e.reserve.className = 'fuel' + (pc === 0 ? ' none' : ''); e.reserve.innerHTML = `${pc}<small>%</small><em>${feed ? '배낭 연료' : '총 안 연료'}</em>`; });
  }
  // 맥시건: 탄약 배낭에 남은 탄 (배낭이 없으면 0)
  drawBelt(e, key, w, feed) {
    const pc = feed ? Math.max(1, Math.round(feed.fuel / feed.max * 100)) : 0;
    this.set('magK', key, () => { e.mag.className = ''; e.mag.innerHTML = ''; this.mi = magIcon('crate', 100); e.mag.append(this.mi.el); delete this.cache.mag; delete this.cache.res; });
    this.set('mag', pc, (v) => { this.mi.set(v); e.mag.classList.toggle('low', v <= 20); e.mag.classList.toggle('out', v === 0); });
    this.set('res', 'B' + pc, () => { e.reserve.className = 'fuel' + (pc === 0 ? ' none' : ''); e.reserve.innerHTML = `${pc}<small>%</small><em>배낭 탄약</em>`; });
  }
  // 배낭 칸 (무기 칸 오른쪽): 멘 배낭 · 남은 양. 급습처럼 장비가 정해진 모드에서는 숨김
  drawPack(weapons) {
    const P = weapons.pack, hide = !!weapons.banned?.size, pc = P ? Math.ceil(P.fuel / P.max * 100) : 0;
    this.set('packB', !hide && P?.key === 'suppack' ? P.fuel : -1, (n) => { const b = document.getElementById('tPack'); b.hidden = n < 0; b.classList.toggle('empty', n === 0); b.lastElementChild.textContent = Math.max(0, n); });
    this.set('pack', hide ? 'x' : P ? P.key + pc : '-', () => {
      const el = this.packEl; el.hidden = hide; if (hide) return;
      el.classList.toggle('empty', !P); el.classList.toggle('low', !!P && pc <= 20); el.children[1].innerHTML = ICON[P?.key || 'fuelpack'] || ''; el.children[2].textContent = P ? PACKS[P.key].short + (P.key === 'suppack' ? ` ${P.fuel}` : '') : '없음'; el.querySelector('s').style.width = pc + '%';
    });
  }
  // 재장전: 쓰던 탄창이 아래로 떨어져 나감
  magDrop() {
    const m = this.el.mag, g = m.cloneNode(true); g.removeAttribute('id'); g.className = 'magFall' + (m.classList.contains('low') ? ' low' : ''); g.style.left = m.offsetLeft + 'px'; g.style.top = m.offsetTop + 'px';
    m.parentElement.append(g); setTimeout(() => g.remove(), 460);
  }

  // 발각 게이지: 알아채는 중인 적마다 조준점 둘레에 그 방향으로 호 (흰색 → 노랑 → 빨강, 채워질수록 굵고 진함)
  // 위쪽 가운데 상태: 은신 / 의심 / 수색 / 발각 (캠페인에서만)
  drawDetect(dt, eye, yaw, dummies) {
    const on = this.stealthMode && dummies.ai;
    const c = this.dc, W = 360;
    if (!on) {
      if (this.detectOn) { c.clearRect(0, 0, W, W); this.el.stealth.hidden = true; this.detectOn = false; }
      return;
    }
    this.detectOn = true;
    c.clearRect(0, 0, W, W);
    let top = 0, seen = false, search = false;
    for (const d of dummies.list) {
      const B = d.brain;
      if (!d.alive || !B?.on || d.held) continue;
      let k = B.aware, red = false;
      if (B.state === 'combat') { if (B.lostT < 4) { k = 1; red = true; seen = true; } else { k = 0.75; search = true; } }
      else if (B.state === 'search') search = search || B.hot;
      if (k < 0.03) continue;
      top = Math.max(top, k);
      const p = d.root.position, ang = Math.atan2(p.x - eye.x, -(p.z - eye.z)) + yaw;   // 화면 위 = 앞
      const a = ang - Math.PI / 2, span = 0.16 + 0.12 * k, R = 92;
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 7;
      c.beginPath(); c.arc(W / 2, W / 2, R, a - 0.28, a + 0.28); c.stroke();
      c.strokeStyle = red ? 'rgba(255,60,45,.95)' : k > 0.5 ? `rgba(255,${Math.round(230 - (k - 0.5) * 200)},60,${0.55 + 0.4 * k})` : `rgba(255,255,255,${0.35 + 0.6 * k})`;
      c.lineWidth = 3 + 3 * k;
      c.beginPath(); c.arc(W / 2, W / 2, R, a - span * Math.min(1, k * 1.4), a + span * Math.min(1, k * 1.4)); c.stroke();
      if (red || k > 0.5) {   // 방향 화살촉
        const x = W / 2 + Math.cos(a) * (R + 10), y = W / 2 + Math.sin(a) * (R + 10);
        c.fillStyle = c.strokeStyle; c.beginPath();
        c.moveTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); c.lineTo(x + Math.cos(a + 1.9) * 5, y + Math.sin(a + 1.9) * 5); c.lineTo(x + Math.cos(a - 1.9) * 5, y + Math.sin(a - 1.9) * 5); c.fill();
      }
    }
    const lvl = seen ? 'seen' : search ? 'search' : top > 0.03 ? 'sus' : 'hidden';
    const txt = { seen: '발각', search: '수색 중', sus: '의심', hidden: '은신' }[lvl];
    this.set('stealthLvl', lvl, v => { this.el.stealth.hidden = false; this.el.stealth.className = v; this.el.stealthText.textContent = txt; });
    this.set('stealthPct', Math.round((seen ? 1 : search ? Math.max(top, 0.75) : top) * 20), v => { this.el.stealthBar.style.width = v * 5 + '%'; });
    // 경고음: 의심이 막 시작될 때 / 발각되는 순간
    const st = seen ? 2 : top > 0.35 ? 1 : 0;
    this.alarmCd = Math.max(0, (this.alarmCd || 0) - dt);
    if (st > this.alarm && (st === 2 || this.alarmCd <= 0)) { this.onAlarm?.(st === 2); this.alarmCd = 3; }
    this.alarm = st;
  }

  // 미니맵: 플레이어 방향이 위
  // 레이스 전술 스캔: 12초마다 40m 안의 적을 3초 동안 벽 너머로 표시 (화면 위 마름모)
  drawScan(dt, camera, dummies, player) {
    const L = this.scanEl || (this.scanEl = document.getElementById('scanLayer'));
    if (!L) return;
    if (!this.scanOn || player.dead) { if (L.childElementCount && !L.hidden) L.hidden = true; return; }
    this.scanT = (this.scanT ?? 4) - dt;
    if (this.scanT <= -3) this.scanT = 9;
    const on = this.scanT <= 0;
    L.hidden = !on;
    if (!on) return;
    if (!this.scanV) this.scanV = new THREE.Vector3();
    const v = this.scanV, ep = camera.position, W = innerWidth, H = innerHeight, a = Math.min(1, -this.scanT * 4, (3 + this.scanT) * 2);
    let n = 0;
    for (const d of (dummies.noDots ? [] : (dummies.targets || dummies.list))) {
      if (!d.alive || !d.root.visible || n >= 40) continue;
      const p = d.root.position; if (p.distanceTo(ep) > 40) continue;
      v.set(p.x, p.y + 1.2 * (d.s || 1), p.z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue;
      let el = L.children[n]; if (!el) { el = document.createElement('i'); L.appendChild(el); }
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(0.5 - v.y * 0.5) * H}px) rotate(45deg)`; el.style.display = ''; n++;
    }
    for (let i = n; i < L.children.length; i++) L.children[i].style.display = 'none';
    L.style.opacity = a;
  }

  drawMinimap(eye, yaw, dummies) {
    const c = this.mm, W = 300, scale = 3.4; // 1m = 3.4px (반경 약 44m)
    c.setTransform(1, 0, 0, 1, 0, 0); c.save();
    c.clearRect(0, 0, W, W);
    c.translate(W / 2, W / 2); c.rotate(yaw); c.scale(scale, scale); c.translate(-eye.x, -eye.z);
    if (this.level.mapImage) { c.beginPath(); c.arc(eye.x, eye.z, 46, 0, 6.2832); c.clip(); drawWildMap(c, this.level, 0.8); }
    c.fillStyle = '#2a2d31';
    for (const r of this.level.roads) c.fillRect(r.x - r.w / 2, r.z - r.d / 2, r.w, r.d);
    for (const f of this.level.footprints) {
      c.save(); c.translate(f.x, f.z); c.rotate(-f.rot); c.fillStyle = f.c; c.fillRect(-f.w / 2, -f.d / 2, f.w, f.d); c.restore();
    }
    c.fillStyle = '#ff4b3a';
    c.beginPath(); if (!dummies.noDots) for (const d of (dummies.targets || dummies.list)) { if (!d.alive || !d.root.visible) continue; const x = d.root.position.x, z = d.root.position.z, r = d.D?.boss ? 3.4 : 0.9; if (Math.abs(x - eye.x) > 48 || Math.abs(z - eye.z) > 48) continue; c.moveTo(x + r, z); c.arc(x, z, r, 0, Math.PI * 2); } c.fill();
    if (this.allies) { for (const s of this.allies()) if (s.alive && !s.gone && s.root.visible) { c.fillStyle = s.brain?.downed ? '#ffb13a' : '#5fb4ff'; c.beginPath(); c.arc(s.root.position.x, s.root.position.z, 1.05, 0, Math.PI * 2); c.fill(); } }   // 소대원
    c.restore();
    // 플레이어 화살표
    c.translate(W / 2, W / 2);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 70, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); c.fill();
    c.fillStyle = '#f0b429'; c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fill();
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
}
