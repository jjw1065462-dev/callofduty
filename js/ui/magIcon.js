// 탄창 모양 아이콘 (HUD · 장비 화면): 채움이 남은 탄만큼 내려감. 한 발씩 넣는 총은 탄 하나하나가 켜지고 꺼짐
const SHAPE = {
  // [너비, 높이, 테두리, 채움이 움직이는 위 · 아래 끝, 덧선]
  box: [24, 40, 'M4 2h15v14c0 7 1 13 3.4 19L8.4 39C5.4 32 4 25 4 16z', 3, 38, 'M7.6 8h8M7.6 14h8M8 20h8.2M9 26h8.2M10.4 32h8.2'],
  pistol: [22, 40, 'M7 2h11l2.6 32H22v4H6.6v-4H8z', 3, 37, 'M11 9h5M11.4 15h5M11.8 21h5M12.2 27h5'],
  drum: [40, 40, 'M14 1h12v7.3A15.5 15.5 0 1 1 14 8.3z', 3, 38, 'M20 15.5a7.3 7.3 0 1 0 .01 0zM20 20.6a2.2 2.2 0 1 0 .01 0z'],
  crate: [40, 40, 'M3 9h34v29H3z', 10, 37, 'M12 9V5h16v4M9 16h22M9 22h22M9 28h22'],
  tank: [24, 40, 'M8 7V2h8v5c4 1 6 4 6 8v18c0 3-2 5-5 5H7c-3 0-5-2-5-5V15c0-4 2-7 6-8z', 7, 37, 'M2.5 18h19M2.5 29h19'],
  rocket: [20, 40, 'M10 1c4 4 6 8 6 13l-2.6 5V31l4.6 6v2H2v-2l4.6-6V19L4 14C4 9 6 5 10 1z', 2, 38, 'M4.5 14h11'],
  round: [16, 40, 'M8 1c3 4 4 8 4 13l2 4v18h.6v3H1.4v-3H2V18l2-4C4 9 5 5 8 1z', 2, 38, 'M4 14h8M2 35.5h12'],
};
let uid = 0;
// 아이콘 하나 → { el, set(남은 탄) }
export function magIcon(shape, mag) {
  const box = document.createElement('span'); box.className = 'magIc ' + shape;
  if (shape === 'shell') {   // 산탄 · 유탄 · 쌍발: 탄이 옆으로 누워 쌓임
    const rows = mag > 4 ? Math.ceil(mag / 2) : mag, cols = mag > 4 ? 2 : 1, h = Math.min(11, 40 / rows), W = 22 * cols + (cols - 1) * 3, r = [];
    for (let i = 0; i < mag; i++) { const x = Math.floor(i / rows) * 25, y = 40 - h * (i % rows + 1) + 1, t = h - 2; r.push(`<path d="M${x + 1} ${y}h4v${t}h-4zM${x + 6} ${y}h12a3 ${t / 2} 0 0 1 0 ${t}h-12z"/>`); }
    box.innerHTML = `<svg viewBox="0 0 ${W} 40" style="aspect-ratio:${W}/40">${r.join('')}</svg>`;
    const P = [...box.querySelectorAll('path')];
    return { el: box, set: (n) => P.forEach((p, i) => p.classList.toggle('on', i < n)) };
  }
  const [w, h, d, a, b, x] = SHAPE[shape] || SHAPE.box, id = 'mgc' + (++uid);
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h}"><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><rect class="bg" width="${w}" height="${h}"/><rect class="fl" width="${w}" height="${h}"/></g><path class="rb" d="${x}"/><path class="ln" d="${d}"/></svg>`;
  const f = box.querySelector('.fl');
  return { el: box, set: (n) => { const k = Math.max(0, Math.min(1, n / mag)); f.style.transform = `translateY(${k <= 0 ? h : a + (b - a) * (1 - k)}px)`; } };
}
