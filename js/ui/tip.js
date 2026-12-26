// 설명 풍선: data-tip="…" 이 붙은 것에 마우스를 올리거나 손가락을 대면 뜸 (터치는 손을 떼도 잠깐 남음)
let box = null, now = null, timer = 0;
// 화면이 다시 그려져 붙어 있던 것이 사라지면 같이 닫음 (떠 있는 동안만 지켜봄)
const gone = new MutationObserver(() => { if (now && !now.isConnected) hide(); });
const hide = () => { clearTimeout(timer); gone.disconnect(); now = null; if (box) box.hidden = true; };
function show(el, touch) {
  if (!box) { box = document.createElement('div'); box.id = 'tipBox'; box.setAttribute('role', 'tooltip'); document.body.appendChild(box); }
  clearTimeout(timer); now = el; box.innerHTML = el.dataset.tip; box.hidden = false;
  const r = el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, m = 10;
  const up = r.top - h - m > 6;   // 위에 자리가 없으면 아래로
  box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  box.style.top = (up ? r.top - h - m : r.bottom + m) + 'px';
  gone.observe(document.body, { childList: true, subtree: true }); if (touch) timer = setTimeout(hide, 4500);
}
export function setupTips() {
  const at = (e) => e.target.closest?.('[data-tip]');
  addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = at(e); if (el) { if (el !== now) show(el, false); } else if (now) hide(); }, true);
  addEventListener('pointerdown', (e) => { const el = at(e); if (el && e.pointerType !== 'mouse') show(el, true); else if (now && !el) hide(); }, true);
  // 표시를 누른 것이 바깥 버튼(카드 고르기 등)까지 가지 않게
  addEventListener('click', (e) => { if (at(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('scroll', hide, true); addEventListener('keydown', hide, true); addEventListener('resize', hide);
}
