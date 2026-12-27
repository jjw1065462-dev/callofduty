// 타이틀, 일시정지, 설정, 조작법 화면
import { settings, setSetting, resetSettings, onSettings, enterTest } from '../settings.js';
import { askCode } from './codePad.js';

const SCHEMA = [
  { group: '게임', items: [
    { k: 'difficulty', label: '적 난이도 (현장 진압 · 캠페인)', type: 'select', options: [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']],
      note: '적의 명중률, 반응 속도, 사격 빈도, 시야 거리가 달라집니다.' },
  ] },
  { group: '조작', items: [
    { k: 'controlMode', label: '조작 모드', type: 'select', options: [['auto', '자동 (입력에 따라)'], ['keyboard', '키보드 전용'], ['hybrid', '키보드 + 터치 보조'], ['touch', '터치 전용']],
      note: '자동: 키보드만 쓰면 버튼 숨김, 터치하면 버튼 표시, 둘 다 쓰면 사격·조준 버튼만 표시' },
    { k: 'keyTurnSpeed', label: '키보드 회전 속도 (J / ;)', type: 'range', min: 0.4, max: 2, step: 0.1 },
    { k: 'touchSens', label: '터치 시점 감도', type: 'range', min: 0.3, max: 2.5, step: 0.1 },
    { k: 'mouseSens', label: '마우스 감도', type: 'range', min: 0.2, max: 3, step: 0.1 },
  ] },
  { group: '조준 보정', items: [
    { k: 'autoPitch', label: '자동 상하 조준', type: 'toggle', note: '정면의 표적 높이로 시점을 자동으로 맞춥니다. 마우스로 조준하면 꺼집니다.' },
    { k: 'aimAssist', label: '조준 자석 강도', type: 'range', min: 0, max: 1, step: 0.05 },
    { k: 'autoFire', label: '자동 사격', type: 'toggle', note: '조준점에 표적이 들어오면 자동으로 쏩니다.' },
    { k: 'fireAds', label: '사격 시 자동 정조준', type: 'toggle', note: '사격 버튼을 누르는 동안 자동으로 정조준합니다. 조준 버튼을 따로 누를 필요가 없습니다.' },
  ] },
  { group: '터치 화면', items: [
    { k: 'joystick', label: '이동 조이스틱', type: 'select', options: [['floating', '누른 곳에 나타남'], ['fixed', '고정 위치']] },
    { k: 'buttonScale', label: '버튼 크기', type: 'range', min: 0.7, max: 1.4, step: 0.05 },
    { k: 'buttonOpacity', label: '버튼 투명도', type: 'range', min: 0.2, max: 1, step: 0.05 },
  ] },
  { group: '화면', items: [
    { k: 'quality', label: '그래픽 품질', type: 'select', options: [['low', '낮음 (그림자 끔)'], ['medium', '중간'], ['high', '높음']], note: '부드러운 가장자리(안티에일리어싱)는 새로고침 후 적용됩니다. 아이패드가 버벅이거나 튕기면 낮음으로 바꾸세요.' },
    { k: 'autoFull', label: '자동 전체화면', type: 'toggle', note: '게임을 시작할 때 전체화면으로 바꿉니다. 아이패드 크롬처럼 지원하지 않는 브라우저는 홈 화면에 추가해 실행하세요.' },
    { k: 'fov', label: '시야각', type: 'range', min: 65, max: 95, step: 1 },
    { k: 'crosshair', label: '조준점 모양', type: 'select', options: [['0', '십자'], ['1', '십자 + 점'], ['2', '원 + 점'], ['3', 'T자'], ['4', 'X자']] },
    { k: 'bike3p', label: '오토바이 3인칭 시점', type: 'toggle', note: '끄면 1인칭입니다. 오토바이를 타고 있을 때 시점 버튼(T)으로도 바꿀 수 있습니다.' },
    { k: 'showFps', label: 'FPS 표시', type: 'toggle' },
  ] },
  { group: '소리', items: [{ k: 'volume', label: '음량', type: 'range', min: 0, max: 1, step: 0.05 }] },
  { group: '튜토리얼 · 계정', items: [
    { k: '@tutBasic', label: '기본 튜토리얼', type: 'button', text: '다시 하기', note: '훈련소에서 장애물 코스 · 실탄 포복 · 사격 · 수류탄 · 공중 지원 · 최종 시험까지 차례로 훈련합니다.' },
    { k: '@tutRaid', label: '현장 진압 튜토리얼', type: 'button', text: '다시 하기', note: '문 · 외치기 · 수갑 · 보고 · 무기 회수 · 교전 규칙 · 부상을 연습합니다.' },
    { k: '@acct', label: '계정', type: 'button', text: '만들기 · 로그인', note: '튜토리얼을 마친 뒤 만들지 않았어도 언제든 여기서 만들 수 있습니다.' },
  ] },
  { group: '테스트', items: [{ k: 'unlockAll', label: '테스트 모드', type: 'toggle', code: true, note: '잠긴 무기·스트라타젬도 전부 씁니다. 켤 때 암호 코드 4자리가 필요합니다. 구매 기록과 재화는 그대로 남습니다.' }] },
];

const $ = id => document.getElementById(id);

export class Menu {
  constructor(handlers) {
    this.h = handlers; // { start(mode), resume, retry, quit, fullscreen, campaign, resultRetry }
    this.stack = [];
    this.buildSettings();
    document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => this.open(b.dataset.open)));
    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => this.back()));
    $('btnRetry').addEventListener('pointerdown', e => { this.lastPointer = e.pointerType; });
    $('btnRetry').addEventListener('click', () => this.h.retry(this.lastPointer));
    $('btnDeadQuit').addEventListener('click', () => this.h.quit());
    $('btnResRetry').addEventListener('pointerdown', e => { this.lastPointer = e.pointerType; });
    $('btnResRetry').addEventListener('click', () => this.h.resultRetry(this.lastPointer));
    $('btnResQuit').addEventListener('click', () => this.h.quit());
    $('btnResNext').addEventListener('click', () => this.h.resultNext?.());
    $('btnResume').addEventListener('pointerdown', e => { this.lastPointer = e.pointerType; });
    $('btnResume').addEventListener('click', () => this.h.resume(this.lastPointer));
    $('btnQuit').addEventListener('click', () => this.h.quit());
    $('btnFull').addEventListener('click', () => this.h.fullscreen());
    $('btnReset').addEventListener('click', () => { resetSettings(); this.refresh(); });
    onSettings(() => this.refresh());
  }

  show(id) { for (const s of ['title', 'pause', 'settings', 'help', 'dead', 'result', 'fsHelp']) $(s).hidden = s !== id; this.current = id; }
  hideAll() { this.show(null); this.stack = []; }
  open(id) { if (this.current) this.stack.push(this.current); this.show(id); }
  back() { this.show(this.stack.pop() || null); }

  buildSettings() {
    const body = $('settingsBody');
    this.ctrls = {};
    body.innerHTML = '';
    for (const g of SCHEMA) {
      const sec = document.createElement('div'); sec.className = 'sgroup';
      sec.innerHTML = `<h3>${g.group}</h3>`;
      for (const it of g.items) {
        const row = document.createElement('div'); row.className = 'srow';
        const id = 'set-' + it.k;
        const label = document.createElement('label'); label.htmlFor = id; label.textContent = it.label;
        const ctl = document.createElement('div'); ctl.className = 'ctl';
        let input, out;
        if (it.type === 'select') {
          input = document.createElement('select'); input.id = id;
          for (const [v, t] of it.options) { const o = document.createElement('option'); o.value = v; o.textContent = t; input.append(o); }
          input.addEventListener('change', () => setSetting(it.k, it.k === 'crosshair' ? +input.value : input.value));
        } else if (it.type === 'range') {
          input = document.createElement('input'); input.type = 'range'; input.id = id;
          Object.assign(input, { min: it.min, max: it.max, step: it.step });
          out = document.createElement('output');
          input.addEventListener('input', () => { setSetting(it.k, +input.value); });
        } else if (it.type === 'button') {   // 누르면 하는 일은 main.js 에서 (h.action)
          input = document.createElement('button'); input.type = 'button'; input.className = 'btn sBtn'; input.id = id; input.textContent = it.text; let pt = 'mouse';
          input.addEventListener('pointerdown', e => { pt = e.pointerType; }); input.addEventListener('click', () => this.h.action?.(it.k.slice(1), pt));
        } else {
          input = document.createElement('button'); input.type = 'button'; input.className = 'toggle'; input.id = id;
          input.setAttribute('role', 'switch');
          input.addEventListener('click', () => { if (it.code && !settings[it.k]) return askCode({ title: '테스트 모드', text: '암호 코드 4자리를 입력하세요', check: enterTest }); setSetting(it.k, !settings[it.k]); });
        }
        ctl.append(input); if (out) ctl.append(out);
        row.append(label, ctl);
        if (it.note) { const n = document.createElement('div'); n.className = 'snote'; n.textContent = it.note; row.append(n); }
        sec.append(row);
        this.ctrls[it.k] = { it, input, out };
      }
      body.append(sec);
    }
    this.refresh();
  }
  refresh() {
    for (const { it, input, out } of Object.values(this.ctrls)) {
      if (it.type === 'button') continue;
      const v = settings[it.k];
      if (it.type === 'select') input.value = String(v);
      else if (it.type === 'range') { input.value = v; out.textContent = it.k === 'fov' ? v + '°' : (+v).toFixed(it.step < 0.1 ? 2 : 1); }
      else { input.classList.toggle('on', !!v); input.setAttribute('aria-checked', !!v); }
    }
  }
}
