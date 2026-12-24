// 계정 창 · 계급장 · 경험치 팝업
import { levelOf, MAX_LV } from '../meta/progress.js';
import { cleanName, NAME_MAX } from '../meta/account.js';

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
  const el = $('xpPop'), dead = $('dead'), res0 = !dead.hidden;
  // 결과 창이 떠 있으면 그 옆에 붙어 있고(가리지 않게), 아니면 위쪽에 잠깐 떴다 사라짐
  (res0 ? dead : document.body).append(el); el.classList.toggle('in', res0);
  const hide = (ms) => { clearTimeout(popT); if (!res0) popT = setTimeout(() => { el.hidden = true; }, ms); };
  if (!res) {   // 경험치 없이 재화만
    el.innerHTML = `<div class="xpTop"><div><b>보상</b></div></div>${extra}`;
    el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    hide(6500); return;
  }
  const { before: B, after: A, gained } = res;
  const up = A.lv > B.lv, rankUp = A.rank.idx > B.rank.idx;
  el.innerHTML = `<div class="xpTop"><i class="rkIns">${insignia(A.rank.idx)}</i><div><b>${A.rank.name}</b><div style="color:var(--hud-dim);font-size:12px">${lvLine(A)}</div></div><div class="xpGain">+${gained.toLocaleString()} XP</div></div>
    ${lines?.length ? `<ul>${lines.map(l => `<li>${esc(l[0])}<i>${l[1] > 0 ? '+' : ''}${l[1].toLocaleString()}</i></li>`).join('')}</ul>` : ''}
    <div class="xpBar"><span style="width:${up ? 0 : Math.round(B.frac * 100)}%"></span></div>
    ${up ? `<div class="xpUp">${rankUp ? `진급! ${A.rank.name}` : 'LEVEL UP'} · Lv ${A.lv}</div>` : ''}${extra}`;
  el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  requestAnimationFrame(() => requestAnimationFrame(() => { const s = el.querySelector('.xpBar span'); if (s) s.style.width = Math.round(A.frac * 100) + '%'; }));
  hide(up ? 9000 : 7500);
}

// 계정 창
//   로그인 · 새 계정 만들기 · 내 계정(이름 바꾸기 · 비밀번호 바꾸기 메일 · 로그아웃 · 삭제)
//   move: 서버가 생기기 전에 이 기기에 만든 계정을 서버 계정으로 옮기기 (이메일은 그대로, 비밀번호만 입력)
export function setupAccountUI(acc, { onClose, onState } = {}) {
  let mode = 'in', busy = false, move = false, wantMove = false;
  const msg = (t, ok) => { $('acMsg').textContent = t || ''; $('acMsg').classList.toggle('ok', !!ok); };
  const say = (t, ok) => { $('acMsg2').textContent = t || ''; $('acMsg2').classList.toggle('ok', !!ok); };
  const setMode = (m) => {
    mode = m;
    for (const b of document.querySelectorAll('.acTabs button')) b.classList.toggle('sel', b.dataset.m === m);
    $('acTitle').textContent = move ? '서버 계정으로 옮기기' : m === 'up' ? '새 계정 만들기' : '로그인';
    $('acGo').textContent = move ? (m === 'up' ? '이 기록으로 계정 만들기' : '로그인하고 기록 합치기') : m === 'up' ? '계정 만들기' : '로그인';
    $('acPw2L').hidden = $('acNameL').hidden = m !== 'up'; $('acReset').hidden = m === 'up' || !acc.cloud;
    $('acPw').autocomplete = m === 'up' ? 'new-password' : 'current-password';
    msg('');
  };
  const note = () => move ? '지금까지는 계정이 이 기기에만 있었습니다. 비밀번호를 정하면 레벨 · 재화 · 산 물건이 그대로 서버 계정으로 옮겨지고, 다른 기기에서도 로그인할 수 있습니다.'
    : acc.cloud ? '계정과 진행도는 서버에 저장되어 다른 기기에서도 같은 이메일·비밀번호로 이어서 할 수 있습니다. 한 번 로그인한 기기에서는 다시 묻지 않습니다.'
    : '지금은 계정이 이 기기에만 저장됩니다 (서버 연결 준비 중). 비밀번호는 암호화(해시)해서 보관하며, 한 번 로그인하면 이 기기에서는 다시 묻지 않습니다.';
  const card = () => {
    const L = acc.level, p = acc.prog, bad = ['offline', 'expired', 'error'].includes(acc.sync);
    $('acCard').innerHTML = `<i class="rkIns">${insignia(L.rank.idx)}</i><div><b>${esc(L.rank.name)} ${esc(acc.callsign)}</b><span>${esc(acc.user.email)}</span><span>${lvLine(L)}</span><span>출격 ${p.plays | 0}회 · 처치 ${(p.kills | 0).toLocaleString()} · 작전 성공 ${p.wins | 0}</span><span class="${acc.user.cloud ? 'acSync' : ''}${bad ? ' bad' : ''}">${esc(acc.stateText)}</span></div>`;
  };
  const draw = () => {
    const again = !!acc.user?.cloud && acc.sync === 'expired', me = !!acc.user && !move && !again;
    $('acForm').hidden = me; $('acMe').hidden = !me; $('acDelBox').hidden = true; say('');
    if (me) {
      $('acTitle').textContent = '내 계정'; card();
      $('acNick').value = acc.nick; $('acMove').hidden = !acc.canUpgrade; $('acPwMail').hidden = !acc.user.cloud;
    } else {
      if (acc.user) $('acEmail').value = acc.user.email;
      $('acName').value = acc.nick;
      setMode(move ? 'up' : again ? 'in' : mode);
      if (move) msg('비밀번호를 정하면 이 기기의 기록이 서버 계정으로 옮겨집니다.', true);
      if (again) msg('로그인이 만료됐습니다. 다시 로그인하면 이 기기의 기록도 합쳐집니다.');
    }
    $('acNote').textContent = note();
  };
  const open = (force = false) => {
    move = wantMove; wantMove = false;
    draw(); $('acX').hidden = force; $('acGuest').hidden = !!acc.user;
    $('acct').hidden = false;
    if (!$('acForm').hidden && !matchMedia('(pointer: coarse)').matches) setTimeout(() => { try { $($('acEmail').value ? 'acPw' : 'acEmail').focus({ preventScroll: true }); } catch (e) {} }, 50);   // 터치 기기는 키보드가 바로 뜨지 않게
  };
  const clear = () => { for (const k of ['acPw', 'acPw2', 'acDelPw']) $(k).value = ''; };
  const close = () => { $('acct').hidden = true; clear(); onClose?.(); };
  acc.onSync = () => { if (!$('acct').hidden && !$('acMe').hidden) card(); onState?.(); };
  for (const b of document.querySelectorAll('.acTabs button')) b.addEventListener('click', () => setMode(b.dataset.m));
  $('acForm').addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return;
    const em = $('acEmail').value, pw = $('acPw').value, up = mode === 'up';
    if (up && cleanName($('acName').value).length < 2) { msg(`대원 이름을 2~${NAME_MAX}자로 정하세요 (한글 · 영문 · 숫자).`); return; }
    if (up && pw !== $('acPw2').value) { msg('비밀번호 확인이 다릅니다.'); return; }
    busy = true; $('acGo').disabled = true; msg(up ? '계정을 만드는 중…' : '로그인 중…', true);
    try {
      if (up) await acc.signUp(em, pw, $('acName').value); else await acc.signIn(em, pw);
      clear(); msg(''); move = false;
      if (acc.user.cloud && acc.sync !== 'saved') { draw(); $('acX').hidden = false; say(up ? '계정은 만들었지만 기록을 서버에 저장하지 못했습니다. 잠시 뒤 자동으로 다시 저장합니다.' : '로그인했지만 서버 기록을 받아 오지 못했습니다. 잠시 뒤 자동으로 다시 받습니다.'); }
      else close();
    } catch (err) { if (err.code === 'EMAIL_EXISTS') setMode('in'); msg(err.message || String(err)); }
    busy = false; $('acGo').disabled = false;
  });
  $('acGuest').addEventListener('click', () => { acc.guest(); close(); });
  const mail = async (em, out) => { try { await acc.resetPassword(em); out('비밀번호를 바꾸는 메일을 보냈습니다. 메일이 안 보이면 스팸함도 확인하세요.', true); } catch (err) { out(err.message); } };
  $('acReset').addEventListener('click', () => mail($('acEmail').value, msg));
  $('acPwMail').addEventListener('click', () => mail(acc.user.email, say));
  $('acMove').addEventListener('click', () => { move = true; draw(); });
  $('acNickGo').addEventListener('click', () => {
    const n = cleanName($('acNick').value); if (n.length < 2) { say(`대원 이름은 2~${NAME_MAX}자입니다 (한글 · 영문 · 숫자).`); return; }
    acc.setName(n); $('acNick').value = n; card(); say('이름을 바꿨습니다.', true);
  });
  $('acNick').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) $('acNickGo').click(); });
  $('acOut').addEventListener('click', async () => { if (busy) return; busy = true; $('acOut').disabled = true; say('기록을 저장하고 로그아웃하는 중…', true); await acc.signOut(); $('acOut').disabled = false; busy = false; mode = 'in'; $('acEmail').value = ''; draw(); open(true); });
  $('acDel').addEventListener('click', () => { const b = $('acDelBox'); b.hidden = !b.hidden; $('acDelPw').value = ''; say(''); if (!b.hidden) b.scrollIntoView({ block: 'nearest' }); });
  $('acDelGo').addEventListener('click', async () => {
    if (busy) return; if (!$('acDelPw').value) { say('비밀번호를 입력하세요.'); return; }
    busy = true; $('acDelGo').disabled = true; say('계정을 지우는 중…', true);
    try { await acc.remove($('acDelPw').value); clear(); mode = 'in'; $('acEmail').value = ''; open(true); msg('계정과 기록을 지웠습니다.', true); } catch (err) { say(err.message); }
    busy = false; $('acDelGo').disabled = false;
  });
  $('acClose').addEventListener('click', close);
  $('acX').addEventListener('click', () => { if (move) { move = false; mode = 'in'; } close(); });
  // 입력 칸에서 누른 키가 게임(로비 Space·Enter 등)으로 새지 않게
  for (const ev of ['keydown', 'keyup']) $('acct').addEventListener(ev, (e) => e.stopPropagation());
  return { open, close, move: () => { wantMove = true; open(false); }, get isOpen() { return !$('acct').hidden; } };
}
