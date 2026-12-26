// 암호 코드 입력 창: 숫자 자판 (손가락 · 마우스) + 키보드 숫자 · 지우기 · Enter · Esc
//   askCode({ title, text, check(code) → 맞으면 true, len }) → Promise<boolean>
let box = null;
export function askCode({ title, text, check, len = 4 }) {
  if (box) return Promise.resolve(false);
  return new Promise((done) => {
    let v = '', busy = false;
    box = document.createElement('div'); box.className = 'codePad';
    box.innerHTML = `<div class="cpBox" role="dialog" aria-modal="true" aria-label="${title}"><h3>${title}</h3><p>${text}</p><div class="cpDots">${'<i></i>'.repeat(len)}</div><small class="cpMsg" aria-live="polite"></small>`
      + `<div class="cpKeys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, '<'].map(k => `<button type="button" data-k="${k}" class="${typeof k === 'number' ? '' : 'fn'}">${k === 'x' ? '취소' : k === '<' ? '지우기' : k}</button>`).join('')}</div></div>`;
    document.body.append(box);
    const dots = [...box.querySelectorAll('.cpDots i')], msg = box.querySelector('.cpMsg'), panel = box.firstChild;
    const draw = () => dots.forEach((d, i) => { d.textContent = v[i] ?? ''; d.className = i < v.length ? 'on' : ''; });
    const close = (ok) => { removeEventListener('keydown', key, true); box.remove(); box = null; done(ok); };
    const put = (k) => {
      if (busy) return;
      if (k === 'x') return close(false);
      if (k === '<') { v = v.slice(0, -1); return draw(); }
      if (v.length >= len) return;
      v += k; msg.textContent = ''; draw();
      if (v.length < len) return;
      busy = true; const ok = check(v);
      panel.classList.add(ok ? 'ok' : 'no'); msg.textContent = ok ? '확인되었습니다' : '코드가 맞지 않습니다';
      setTimeout(() => { busy = false; if (ok) return close(true); v = ''; panel.classList.remove('no'); draw(); }, ok ? 450 : 700);
    };
    function key(e) {
      e.stopPropagation(); const k = e.key;
      if (/^[0-9]$/.test(k)) put(k); else if (k === 'Backspace') put('<'); else if (k === 'Escape') put('x'); else if (k !== 'Tab' && k !== 'Enter' && k !== ' ') return; else if (k !== 'Tab') return;
      if (k !== 'Tab') e.preventDefault();
    }
    addEventListener('keydown', key, true);
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) put(b.dataset.k); else if (e.target === box) put('x'); });
  });
}
