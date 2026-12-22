// 계정 창 · 계급장 · 경험치 팝업
import { levelOf, MAX_LV } from '../meta/progress.js';

const $ = id => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 계급장 (SVG): 훈련병 빈 원 · 병 1~4 줄 · 부사관 갈매기 · 준위 마름모 테두리 · 위관 마름모 · 영관 꽃 · 장성 별
export function insignia(idx) {
  const G = '#f0b429', S = '#d9dde2';
  const row = (n, f, w = 10) => Array.from({ length: n }, (_, i) => f(20 - (n - 1) * w / 2 + i * w)).join('');
  let body = '';
  if (idx === 0) body = `<circle cx="20" cy="20" r="9" fill="none" stroke="${S}" stroke-width="2.5"/>`;
  else if (idx <= 4) body = Array.from({ length: idx }, (_, i) => `<rect x="9" y="${20 - idx * 3.5 + i * 7 + 1}" width="22" height="4.5" rx="1" fill="${S}"/>`).join('');
  else if (idx <= 8) { const n = idx - 4; body = Array.from({ length: n }, (_, i) => `<path d="M8 ${12 + i * 6} L20 ${20 + i * 6} L32 ${12 + i * 6}" fill="none" stroke="${G}" stroke-width="3.2" stroke-linejoin="round"/>`).join(''); }
  else if (idx === 9) body = `<path d="M20 9 L29 20 L20 31 L11 20 Z" fill="none" stroke="${G}" stroke-width="2.6"/><circle cx="20" cy="20" r="2.4" fill="${G}"/>`;
  else if (idx <= 12) body = row(idx - 9, x => `<path d="M${x} 13 L${x + 4.5} 20 L${x} 27 L${x - 4.5} 20 Z" fill="${S}"/>`);
  else if (idx <= 15) body = row(idx - 12, x => `<g fill="${G}">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(x + 3 * Math.sin(a * Math.PI / 180)).toFixed(1)}" cy="${(20 - 3 * Math.cos(a * Math.PI / 180)).toFixed(1)}" r="2.3"/>`).join('')}</g>`);
  else { const n = idx - 15, w = n > 2 ? 8.5 : 11; body = row(n, x => { const pts = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 1.9 : 4.6, a = k * Math.PI / 5; pts.push((x + r * Math.sin(a)).toFixed(1) + ',' + (20 - r * Math.cos(a)).toFixed(1)); } return `<polygon points="${pts.join(' ')}" fill="${S}"/>`; }, w); }
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${body}</svg>`;
}
export const lvLine = (L) => L.lv >= MAX_LV ? `Lv ${L.lv} · 최고 레벨` : `Lv ${L.lv} · ${L.into.toLocaleString()} / ${L.need.toLocaleString()} XP`;

// 판이 끝난 뒤 경험치 팝업
let popT = 0;
export function showXp(res, lines, extra = '') {
  const el = $('xpPop');
  if (!res) {   // 경험치 없이 재화만
    el.innerHTML = `<div class="xpTop"><div><b>보상</b></div></div>${extra}`;
    el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(popT); popT = setTimeout(() => { el.hidden = true; }, 6500); return;
  }
  const { before: B, after: A, gained } = res;
  const up = A.lv > B.lv, rankUp = A.rank.idx > B.rank.idx;
  el.innerHTML = `<div class="xpTop"><i class="rkIns">${insignia(A.rank.idx)}</i><div><b>${A.rank.name}</b><div style="color:var(--hud-dim);font-size:12px">${lvLine(A)}</div></div><div class="xpGain">+${gained.toLocaleString()} XP</div></div>
    ${lines?.length ? `<ul>${lines.map(l => `<li>${esc(l[0])}<i>${l[1] > 0 ? '+' : ''}${l[1].toLocaleString()}</i></li>`).join('')}</ul>` : ''}
    <div class="xpBar"><span style="width:${up ? 0 : Math.round(B.frac * 100)}%"></span></div>
    ${up ? `<div class="xpUp">${rankUp ? `진급! ${A.rank.name}` : 'LEVEL UP'} · Lv ${A.lv}</div>` : ''}${extra}`;
  el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  requestAnimationFrame(() => requestAnimationFrame(() => { const s = el.querySelector('.xpBar span'); if (s) s.style.width = Math.round(A.frac * 100) + '%'; }));
  clearTimeout(popT); popT = setTimeout(() => { el.hidden = true; }, up ? 9000 : 7500);
}

// 계정 창
export function setupAccountUI(acc, { onClose } = {}) {
  let mode = 'in', busy = false;
  const msg = (t, ok) => { $('acMsg').textContent = t || ''; $('acMsg').classList.toggle('ok', !!ok); };
  const setMode = (m) => {
    mode = m;
    for (const b of document.querySelectorAll('.acTabs button')) b.classList.toggle('sel', b.dataset.m === m);
    $('acTitle').textContent = m === 'up' ? '새 계정 만들기' : '로그인';
    $('acGo').textContent = m === 'up' ? '계정 만들기' : '로그인';
    $('acPw2L').hidden = m !== 'up'; $('acReset').hidden = m === 'up' || !acc.cloud;
    $('acPw').autocomplete = m === 'up' ? 'new-password' : 'current-password';
    msg('');
  };
  const note = () => acc.cloud && !acc.offline
    ? '계정은 서버에 저장되어 다른 기기에서도 같은 이메일·비밀번호로 로그인할 수 있습니다. 한 번 로그인한 기기에서는 다시 묻지 않습니다.'
    : acc.cloud ? '로그인 서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침하세요.'
    : '지금은 계정이 이 기기에만 저장됩니다 (서버 연결 준비 중). 비밀번호는 암호화(해시)해서 보관하며, 한 번 로그인하면 이 기기에서는 다시 묻지 않습니다.';
  const draw = () => {
    const me = !!acc.user;
    $('acForm').hidden = me; $('acMe').hidden = !me;
    if (me) {
      const L = acc.level, p = acc.prog;
      $('acTitle').textContent = '내 계정';
      $('acCard').innerHTML = `<i class="rkIns">${insignia(L.rank.idx)}</i><div><b>${esc(L.rank.name)} ${esc(acc.callsign)}</b><span>${esc(acc.user.email)}</span><span>${lvLine(L)}</span><span>출격 ${p.plays | 0}회 · 처치 ${(p.kills | 0).toLocaleString()} · 작전 성공 ${p.wins | 0}${acc.user.cloud ? ' · 서버 저장' : ' · 이 기기 저장'}</span></div>`;
    } else setMode(mode);
    $('acNote').textContent = note();
  };
  const open = (force = false) => {
    draw(); $('acX').hidden = force; $('acGuest').hidden = !force && !acc.user ? false : !!acc.user;
    $('acct').hidden = false;
    if (!acc.user && !matchMedia('(pointer: coarse)').matches) setTimeout(() => { try { $('acEmail').focus({ preventScroll: true }); } catch (e) {} }, 50);   // 터치 기기는 키보드가 바로 뜨지 않게
  };
  const close = () => { $('acct').hidden = true; onClose?.(); };
  for (const b of document.querySelectorAll('.acTabs button')) b.addEventListener('click', () => setMode(b.dataset.m));
  $('acForm').addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return;
    const em = $('acEmail').value, pw = $('acPw').value;
    if (mode === 'up' && pw !== $('acPw2').value) { msg('비밀번호 확인이 다릅니다.'); return; }
    busy = true; $('acGo').disabled = true; msg(mode === 'up' ? '계정을 만드는 중…' : '로그인 중…', true);
    try {
      if (mode === 'up') await acc.signUp(em, pw); else await acc.signIn(em, pw);
      $('acPw').value = $('acPw2').value = ''; msg('');
      close();
    } catch (err) { msg(err.message || String(err)); }
    busy = false; $('acGo').disabled = false;
  });
  $('acGuest').addEventListener('click', () => { acc.guest(); close(); });
  $('acReset').addEventListener('click', async () => {
    try { await acc.resetPassword($('acEmail').value); msg('비밀번호 재설정 메일을 보냈습니다.', true); } catch (err) { msg(err.message); }
  });
  $('acOut').addEventListener('click', async () => { await acc.signOut(); draw(); open(true); });
  $('acClose').addEventListener('click', close);
  $('acX').addEventListener('click', close);
  // 입력 칸에서 누른 키가 게임(로비 Space·Enter 등)으로 새지 않게
  for (const ev of ['keydown', 'keyup']) $('acct').addEventListener(ev, (e) => e.stopPropagation());
  return { open, close, get isOpen() { return !$('acct').hidden; } };
}
