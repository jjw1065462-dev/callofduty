// 하던 게임 저장 · 이어하기: 브라우저가 탭을 닫거나(메모리 부족) 그래픽이 끊겨도 처음부터 다시 하지 않게
//   몇 초마다 지금 판을 이 기기에 적어 둠 → 다시 열리면 같은 맵 · 같은 배치로 불러와 '일시정지'로 멈춰 둠 → 누르면 이어서
//   정상으로 끝나거나 타이틀로 나가면 지움. 무엇을 적고 어떻게 되돌리는지는 각 모드(strike.saveRun · raidPeople.saveRun)와 main.js 의 snapRun / restoreRun
import { LITE, PHONE } from '../settings.js';

const KEY = 'cityfront.resume.v1' + (PHONE ? '.phone' : LITE ? '.ipad' : '');
const KEEP = 30 * 60000;   // 30분 지난 것은 버림
const MAX_TRY = 2;         // 이어하기를 연달아 두 번 실패하면(불러오다 또 꺼짐) 자동으로는 하지 않고 물어봄

export const resume = {
  t: 0, off: false, tries: 0,
  read() {
    try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && Date.now() - c.at < KEEP) return c; if (c) localStorage.removeItem(KEY); } catch (e) {}
    return null;
  },
  write(c) { if (this.off || !c) return; try { localStorage.setItem(KEY, JSON.stringify({ ...c, at: Date.now() })); } catch (e) {} },
  clear() { this.tries = 0; try { localStorage.removeItem(KEY); } catch (e) {} },
  // 이어하기를 시작할 때마다 셈 (30초 넘게 잘 돌아가면 다음 저장이 0 으로 되돌림)
  tried(c) { c.tries = (c.tries | 0) + 1; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} },
  auto(c) { return (c.tries | 0) < MAX_TRY; },
  // 지금 페이지의 맵이 저장한 판의 맵과 같은지
  same(c, id) { return ['map', 'rm', 'seed', 'diff', 'mp', 'mis'].every(k => String(c.id?.[k] ?? '') === String(id[k] ?? '')); },
  url(c) { const q = new URLSearchParams(); for (const k of ['map', 'rm', 'seed', 'diff', 'mp', 'mis']) if (c.id?.[k] != null && c.id[k] !== '') q.set(k, c.id[k]); q.set('resume', '1'); return location.pathname + '?' + q; },
  // 로비에서 묻는 창: 이어서 할지 그만둘지
  ask(c, yes) {
    const b = document.getElementById('resumeAsk'), m = Math.max(0, Math.round((Date.now() - c.at) / 60000));
    document.getElementById('resumeWhat').textContent = `${c.name}${c.time ? ` · ${Math.floor(c.time / 60)}분 ${String(Math.floor(c.time % 60)).padStart(2, '0')}초 진행` : ''} · ${m ? m + '분 전' : '방금'}`;
    b.hidden = false;
    document.getElementById('resumeYes').onclick = () => { b.hidden = true; yes(); };
    document.getElementById('resumeNo').onclick = () => { b.hidden = true; this.clear(); };
  },
};
