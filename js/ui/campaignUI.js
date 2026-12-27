import { shipPlan } from '../world/ship.js';
// 캠페인 화면: 임무 선택 로비(목록 + 브리핑 + 작전 지도)와 임무 결과 보고 화면
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const MEDAL_NAME = { gold: '금', silver: '은', bronze: '동' };
export const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// ───── 훈장 (SVG): 리본 + 별이 새겨진 원판. 색은 금·은·동 ─────
const MC = {
  gold: { hi: '#fff4c2', mid: '#e3b23c', lo: '#8a5f0e', rib: ['#7a1f1f', '#f0b429', '#7a1f1f'] },
  silver: { hi: '#ffffff', mid: '#c6ccd2', lo: '#5d646b', rib: ['#1d3557', '#d9dee3', '#1d3557'] },
  bronze: { hi: '#ffd8b0', mid: '#c27a40', lo: '#5e3315', rib: ['#2f4a2a', '#c27a40', '#2f4a2a'] },
  none: { hi: '#5a6068', mid: '#3a3f45', lo: '#202326', rib: ['#2a2d31', '#3a3f45', '#2a2d31'] },
};
let gid = 0;
export function medalSVG(kind = 'none') {
  const c = MC[kind] || MC.none, id = 'md' + (gid++);
  const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return `${(cx + Math.cos(a) * q).toFixed(2)},${(cy + Math.sin(a) * q).toFixed(2)}`; }).join(' ');
  return `<svg viewBox="0 0 100 130" class="medalSvg ${kind}" aria-hidden="true">
    <defs>
      <radialGradient id="${id}d" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${c.hi}"/><stop offset=".55" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.lo}"/></radialGradient>
      <linearGradient id="${id}r" x1="0" x2="1"><stop offset="0" stop-color="${c.lo}"/><stop offset=".5" stop-color="${c.hi}"/><stop offset="1" stop-color="${c.lo}"/></linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    <path d="M22 0h56l-10 52H32z" fill="${c.rib[0]}"/><path d="M38 0h24l-5 52H43z" fill="${c.rib[1]}"/><path d="M45 0h10l-2 52h-6z" fill="${c.rib[2]}"/>
    <path d="M22 0h56l-10 52H32z" fill="url(#${id}s)" opacity=".25"/>
    <rect x="30" y="48" width="40" height="9" rx="2" fill="url(#${id}r)"/>
    <circle cx="50" cy="90" r="36" fill="url(#${id}r)"/><circle cx="50" cy="90" r="31" fill="url(#${id}d)"/>
    <circle cx="50" cy="90" r="25.5" fill="none" stroke="${c.lo}" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="2 2.2"/>
    <polygon points="${star(50, 91, 17, 7)}" fill="${c.lo}" opacity=".35" transform="translate(1 1.5)"/>
    <polygon points="${star(50, 91, 17, 7)}" fill="url(#${id}r)" stroke="${c.lo}" stroke-width=".8"/>
    <ellipse cx="40" cy="75" rx="15" ry="8" fill="#fff" opacity=".18" transform="rotate(-30 40 75)"/>
  </svg>`;
}

// ───── 임무 목표 목록과 지도 표시점 (임무 정의의 단계에서 뽑음) ─────
export function missionPlan(def) {
  const out = [];
  for (const s of def.steps) {
    if (!s.obj) continue;
    const p = s.marker ? [s.marker[0], s.marker[2]] : s.until?.reach ? [s.until.reach[0], s.until.reach[1]] : null;
    out.push({ label: s.obj, p, hold: !!s.until?.hold });
  }
  return out;
}

// ───── 작전 지도: 위가 남쪽(출발할 때 보는 방향, 미니맵과 같은 방향) ─────
//   맵마다 보이는 범위·구역 이름. 지금 불러온 맵이 아닌 임무는 정적 평면(plan)만 그림
const VIEWS = {
  campaign: { x0: -150, x1: 150, z0: -50, z1: 130,
    labels: [['시내', -50, 87], ['정문', 24, 46], ['컨테이너 야적장', 0, 0], ['항만운영사무소', -81, 45], ['서부 화물창고', -129, 48], ['저장 탱크', 125, 10], ['제4부두 창고', 76, 46], ['바다', 0, -44]] },
  ship: { x0: -52, x1: 52, z0: -62, z1: 0.4, plan: shipPlan,
    labels: [['화물선 SEA WRAITH', 0, -60], ['선교', -38.7, -59.8], ['2번 화물칸', -4, -48.2], ['부두', 0, -12], ['현문 계단', -19, -33]] },
};
function drawTacMap(cv, level, def, here) {
  const id = def.map || 'campaign', V = VIEWS[id] || VIEWS.campaign, MAP = { ...V, s: 600 / (V.x1 - V.x0) };
  const geo = id === here ? level : V.plan ? V.plan() : { roads: [], footprints: [] };
  const W = (MAP.x1 - MAP.x0) * MAP.s, H = (MAP.z1 - MAP.z0) * MAP.s, dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr;
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const X = x => (x - MAP.x0) * MAP.s, Y = z => (z - MAP.z0) * MAP.s;   // z 가 클수록(북쪽) 아래
  c.fillStyle = '#12171c'; c.fillRect(0, 0, W, H);
  // 바다 (안벽 남쪽)
  const sea = c.createLinearGradient(0, 0, 0, Y(-36));
  sea.addColorStop(0, '#0b1a26'); sea.addColorStop(1, '#10293a');
  c.fillStyle = sea; c.fillRect(0, 0, W, Y(-36));
  c.strokeStyle = 'rgba(120,170,210,.10)'; c.lineWidth = 1;
  for (let y = 6; y < Y(-36) - 2; y += 7) { c.beginPath(); for (let x = 0; x <= W; x += 12) c.lineTo(x, y + Math.sin(x * 0.07 + y) * 1.2); c.stroke(); }
  c.fillStyle = 'rgba(160,200,230,.55)'; c.fillRect(0, Y(-36) - 1, W, 2);
  // 격자 (20m)
  c.strokeStyle = 'rgba(255,255,255,.045)';
  for (let x = MAP.x0; x <= MAP.x1; x += 20) { c.beginPath(); c.moveTo(X(x), Y(-36)); c.lineTo(X(x), H); c.stroke(); }
  for (let z = -20; z <= MAP.z1; z += 20) { c.beginPath(); c.moveTo(0, Y(z)); c.lineTo(W, Y(z)); c.stroke(); }
  // 도로
  c.fillStyle = '#252b32';
  for (const r of geo.roads) c.fillRect(X(r.x - r.w / 2), Y(r.z - r.d / 2), r.w * MAP.s, r.d * MAP.s);
  // 건물·컨테이너·소품 (밝기를 눌러 지도처럼)
  for (const f of geo.footprints) {
    if (f.w * f.d < 1.2) continue;
    c.save(); c.translate(X(f.x), Y(f.z)); c.rotate(-f.rot);
    c.globalAlpha = f.w * f.d > 300 ? 0.9 : 0.55; c.fillStyle = f.c; c.fillRect(-f.w / 2 * MAP.s, -f.d / 2 * MAP.s, f.w * MAP.s, f.d * MAP.s);
    c.restore();
  }
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(10,13,16,.38)'; c.fillRect(0, 0, W, H);   // 전체를 조금 어둡게 해서 경로가 잘 보이게
  // 구역 이름
  c.font = '600 11px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(220,228,236,.5)';
  for (const [t, x, z] of MAP.labels)
    c.fillText(t, X(x), Y(z));
  // 경로
  const plan = missionPlan(def), pts = [[def.start[0], def.start[2]], ...plan.filter(p => p.p).map(p => p.p)];
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = 'rgba(240,180,41,.25)'; c.lineWidth = 7; c.beginPath(); pts.forEach(([x, z], i) => i ? c.lineTo(X(x), Y(z)) : c.moveTo(X(x), Y(z))); c.stroke();
  c.strokeStyle = '#f0b429'; c.lineWidth = 2; c.setLineDash([7, 5]); c.stroke(); c.setLineDash([]);
  // 출발점
  const [sx, sz] = pts[0];
  c.fillStyle = '#4aa3ff'; c.beginPath(); c.moveTo(X(sx), Y(sz) - 9); c.lineTo(X(sx) + 7, Y(sz) + 6); c.lineTo(X(sx) - 7, Y(sz) + 6); c.closePath(); c.fill();
  c.font = '700 11px system-ui, sans-serif'; c.fillStyle = '#9fd0ff'; c.textAlign = 'left'; c.fillText('출발', X(sx) + 11, Y(sz) + 4);
  // 목표 번호 (같은 자리에 겹치면 하나만)
  const seen = [];
  plan.forEach((o, i) => {
    if (!o.p) return;
    const x = X(o.p[0]), y = Y(o.p[1]), last = i === plan.length - 1;
    if (seen.some(([a, b]) => Math.hypot(a - x, b - y) < 14)) return; seen.push([x, y]);
    c.fillStyle = last ? '#3ddc84' : '#f0b429'; c.strokeStyle = '#0c0f12'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#14110a'; c.font = '800 11px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(last ? '탈' : String(i + 1), x, y + 4);
  });
}

// ───── 로비 ─────
export class CampaignLobby {
  constructor({ missions, level, here = 'campaign', load, onStart, onOther, onSelect, upcoming = [], sel = null }) {
    Object.assign(this, { missions, level, here, load, onStart, onOther, onSelect, upcoming });
    this.sel = missions.some(m => m.id === sel) ? sel : missions[0]?.id;
    $('clOther').addEventListener('click', onOther);
  }
  current() { return this.missions.find(x => x.id === this.sel) || null; }
  // 로비 아래 '시작' (Space): 고른 작전을 처음부터
  go(pt) { const m = this.current(); if (m) this.onStart(m, null, pt); }
  render() {
    const save = this.load(), list = $('clList');
    list.innerHTML = '';
    for (const [i, m] of this.missions.entries()) {
      const sv = save[m.id] || {}, b = document.createElement('button');
      b.style.setProperty('--img', `url(assets/ui/${i < 2 ? 'mis_' + (i + 1) : 'mis_x'}.jpg)`);
      b.className = 'clCard' + (m.id === this.sel ? ' sel' : '');
      const status = sv.cp != null ? `<span class="chip live">진행 중 · ${sv.cp + 1}단계</span>` : sv.best ? `<span class="chip">최고 ${fmtTime(sv.best.time)}</span>` : '<span class="chip new">새 작전</span>';
      b.innerHTML = `<span class="clNo">${String(m.no).padStart(2, '0')}</span><span class="clTxt"><b>${esc(m.title)}</b><small>${esc(m.place || m.sub)}</small>${status}</span>
        <span class="clMed">${sv.best ? medalSVG(sv.best.medal) : ''}</span>`;
      b.addEventListener('click', () => { this.sel = m.id; this.render(); this.onSelect?.(); });
      list.append(b);
    }
    for (const u of this.upcoming) {
      const b = document.createElement('div'); b.className = 'clCard locked'; b.style.setProperty('--img', 'url(assets/ui/mis_x.jpg)');
      b.innerHTML = `<span class="clNo">${String(u.no).padStart(2, '0')}</span><span class="clTxt"><b>${esc(u.title)}</b><small>준비 중</small></span><span class="clLock"><svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2 0h6V7a3 3 0 0 0-6 0z" fill="currentColor"/></svg></span>`;
      list.append(b);
    }
    this.renderBrief(save);
  }
  renderBrief(save) {
    const m = this.missions.find(x => x.id === this.sel), sv = save[m.id] || {}, box = $('clBrief');
    const plan = missionPlan(m);
    const icon = d => `<svg viewBox="0 0 24 24"><path d="${d}" fill="currentColor"/></svg>`;
    const I = { pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z', clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.4 3.6 2.1-1 1.7L11 13V6h2z', rain: 'M6 14a5 5 0 0 1 .6-10 6 6 0 0 1 11.2 2A4 4 0 0 1 18 14zm1 2 1.5 1-2 3-1.5-1zm5 0 1.5 1-2 3-1.5-1zm5 0 1.5 1-2 3-1.5-1z' };
    box.innerHTML = `<div class="clScroll">
      <div class="clKicker">작전 ${String(m.no).padStart(2, '0')} · 브리핑</div>
      <h2 class="clTitle">${esc(m.title)}</h2>
      <div class="clMeta"><span>${icon(I.pin)}${esc(m.place || '')}</span><span>${icon(I.clock)}${esc(m.time || '')}</span><span>${icon(I.rain)}${esc(m.weather || '')}</span></div>
      <div class="clMapWrap"><canvas id="clMap"></canvas><div class="clMapTag">작전 지도</div></div>
      <p class="clText">${esc(m.brief)}</p>
      <div class="clCols">
        <ol class="clObj">${plan.map((o, i) => `<li class="${i === plan.length - 1 ? 'exfil' : ''}">${esc(o.label)}</li>`).join('')}</ol>
        <dl class="clInfo">
          <dt>적 병력</dt><dd>${esc(m.force || '')}</dd>
          <dt>장비</dt><dd>${esc(m.loadout || '')}</dd>
          <dt>최고 기록</dt><dd>${sv.best ? `<span class="miniMed ${sv.best.medal}"></span>${MEDAL_NAME[sv.best.medal]} 훈장 · ${fmtTime(sv.best.time)} · 명중률 ${sv.best.acc}%` : '없음'}</dd>
        </dl>
      </div></div>
      <div class="clActs">
        ${sv.cp != null ? `<button class="btn" id="clCont">이어하기 · ${sv.cp + 1}단계 체크포인트</button>` : ''}
        <button class="btn primary big" id="clGo">${sv.cp != null ? '처음부터 시작' : '작전 시작'}</button>
      </div>`;
    drawTacMap($('clMap'), this.level, m, this.here);
    const wire = (id, fn) => { const b = $(id); if (!b) return; b.addEventListener('pointerdown', e => { b.pt = e.pointerType; }); b.addEventListener('click', () => fn(b.pt)); };
    wire('clGo', pt => this.onStart(m, null, pt));
    wire('clCont', pt => this.onStart(m, sv.cp, pt));
  }
}

// ───── 결과 보고 ─────
export function showResult(def, res, prevBest) {
  const MED = res.medal;
  $('btnResNext').hidden = false; $('btnResNext').textContent = '다음 작전 · 준비 중'; $('btnResNext').disabled = !def.next; $('btnResNext').classList.toggle('primary', !!def.next); $('btnResRetry').classList.toggle('primary', !def.next); $('btnResQuit').textContent = '작전 목록'; $('btnResRetry').textContent = '다시 하기'; $('result').classList.remove('raid');   // 급습 결과 화면과 같은 틀
  { const st = document.querySelector('#result .dbStamp'); st.textContent = '작전 성공'; st.classList.remove('fail'); }
  $('resKicker').textContent = `${def.story ? def.sub : def.chapter || `작전 ${String(def.no).padStart(2, '0')}`} · 결과 보고`;
  if (def.story || def.chapter) { $('btnResQuit').textContent = '로비로'; $('btnResNext').textContent = def.next?.t || '다음 이야기 · 준비 중'; $('btnResRetry').textContent = '처음부터 다시'; }
  $('resTitle').textContent = def.title;
  $('resMedal').innerHTML = medalSVG(MED);
  $('resMedalName').innerHTML = `<b>${MEDAL_NAME[MED]} 훈장</b><span>${{ gold: '완벽한 작전 수행', silver: '임무 완수', bronze: '고전 끝의 임무 완수' }[MED]}</span>`;
  const crit = [
    [res.retries === 0, '재시도 없이 완료', 'gold'],
    [res.acc >= 35, `명중률 35% 이상 (${res.acc}%)`, 'gold'],
    [res.retries <= 2, `재시도 2회 이하 (${res.retries}회)`, 'silver'],
  ];
  $('resCrit').innerHTML = crit.map(([ok, t, k]) => `<li class="${ok ? 'ok' : 'no'}"><i></i><span>${t}</span><em class="${k}">${MEDAL_NAME[k]}</em></li>`).join('');
  const tiles = [
    ['걸린 시간', res.time, v => fmtTime(v), prevBest && res !== prevBest ? `최고 ${fmtTime(prevBest.time)}` : ''],
    ['처치', res.kills, v => Math.round(v), ''],
    ['헤드샷', res.heads, v => Math.round(v), res.kills ? `처치의 ${Math.round(res.heads / res.kills * 100)}%` : ''],
    ['명중률', res.acc, v => Math.round(v) + '%', `${res.hits ?? 0} / ${res.shots ?? 0}발`],
    ['재시도', res.retries, v => Math.round(v) + '회', res.retries ? '체크포인트에서 다시' : '한 번도 쓰러지지 않음'],
  ];
  $('resTable').innerHTML = tiles.map(([k, , , sub], i) => `<div class="dbTile" style="--d:${0.35 + i * 0.08}s"><span>${k}</span><b data-i="${i}">0</b><small>${sub}</small></div>`).join('');
  const nums = [...$('resTable').querySelectorAll('b')], t0 = performance.now();
  const tick = now => {
    const k = Math.min(1, (now - t0 - 350) / 900), e = 1 - Math.pow(1 - Math.max(0, k), 3);
    tiles.forEach(([, v, f], i) => { nums[i].textContent = f(v * e); });
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const isNew = !prevBest || res === prevBest || (prevBest && ({ gold: 3, silver: 2, bronze: 1 }[MED] > { gold: 3, silver: 2, bronze: 1 }[prevBest.medal] || (MED === prevBest.medal && res.time < prevBest.time)));
  $('resBest').innerHTML = !prevBest ? '<span class="newRec">첫 완료</span> 이 기록이 최고 기록으로 저장됐습니다'
    : isNew ? `<span class="newRec">신기록</span> 이전 최고 ${MEDAL_NAME[prevBest.medal]} 훈장 · ${fmtTime(prevBest.time)}`
      : `최고 기록 ${MEDAL_NAME[prevBest.medal]} 훈장 · ${fmtTime(prevBest.time)} · 명중률 ${prevBest.acc}%`;
  const r = $('result'); r.classList.remove('play'); void r.offsetWidth; r.classList.add('play');
}
