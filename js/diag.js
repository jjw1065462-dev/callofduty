// 기기 진단: 오류·그래픽 문맥 손실을 화면에 보여 줌 (아이패드처럼 콘솔을 볼 수 없는 기기용)
// 일반 스크립트로 가장 먼저 실행 → 모듈 불러오기 실패까지 잡음. ?debug 면 항상 표시
(function () {
  var log = [], box = null, pill = null, open = false, errs = 0, fps = 0, lastF = 0, shown = false, DEBUG = /[?&]debug\b/.test(location.search);
  var PHONE = /(^|\/)phone(\.html)?$/i.test(location.pathname) || /[?&]phone\b/.test(location.search);
  var LITE = PHONE || /(^|\/)ipad(\.html)?$/i.test(location.pathname) || /[?&]lite\b/.test(location.search);
  var t0 = Date.now(), SKEY = PHONE ? 'cityfront.phone.settings.v1' : LITE ? 'cityfront.ipad.settings.v1' : 'cityfront.settings.v1', LKEY = 'cityfront.ctxlost';
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  var gpuInfo = null;
  function gpu() {
    if (gpuInfo) return gpuInfo;
    return gpuInfo = gpu0();
  }
  function gpu0() {
    try {
      var c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return 'WebGL 없음';
      var d = gl.getExtension('WEBGL_debug_renderer_info'), r = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      var s = (gl instanceof (window.WebGL2RenderingContext || Object) ? 'WebGL2' : 'WebGL1') + ' · ' + r + ' · 텍스처 ' + gl.getParameter(gl.MAX_TEXTURE_SIZE) +
        ' · float선형 ' + (gl.getExtension('OES_texture_float_linear') ? 'O' : 'X');
      var l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext();
      return s;
    } catch (e) { return 'GPU 정보 실패: ' + e.message; }
  }
  function quality() { try { return (JSON.parse(localStorage.getItem(SKEY) || '{}').quality) || '기본'; } catch (e) { return '?'; } }
  // 평소엔 왼쪽 아래 작은 배지만 (화면을 가리지 않게), 누르면 펼침
  function ensurePill() {
    if (pill || !document.body) return;
    pill = document.createElement('button');
    pill.style.cssText = 'position:fixed;left:max(6px,env(safe-area-inset-left));bottom:max(6px,env(safe-area-inset-bottom));z-index:99999;font:11px/1 ui-monospace,Menlo,monospace;color:#fff;background:rgba(120,20,20,.75);border:1px solid rgba(255,140,140,.6);border-radius:12px;padding:5px 9px;pointer-events:auto';
    pill.onclick = function (e) { e.stopPropagation(); open = !open; render(); };
    pill.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    document.body.appendChild(pill);
  }
  function pillText() { if (pill) pill.textContent = (errs ? '⚠ 문제 ' + errs + '건' : '진단') + (fps ? ' · ' + fps + 'fps · ' + (window.__cfJs || 0).toFixed(0) + 'ms · 해상도 ' + (window.__cfScale || '') : '') + (open ? ' ▾' : ' ▸'); }
  function render() {
    ensurePill(); pillText();
    if (!open) { if (box) box.style.display = 'none'; return; }
    if (!box) {
      box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));z-index:99999;max-height:60vh;overflow:auto;background:rgba(20,8,8,.94);color:#fdd;border:1px solid #c55;border-radius:6px;padding:10px 12px;font:12px/1.5 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-all;-webkit-user-select:text;user-select:text';
      (document.body || document.documentElement).appendChild(box);
    }
    box.style.display = 'block';
    var v = window.__cfVersion || '?';
    box.innerHTML = '<b style="color:#fff">문제 진단 (이 화면을 캡처해서 보내 주세요)</b>\n' +
      esc('v' + v + ' · ' + innerWidth + '×' + innerHeight + ' @' + devicePixelRatio + ' · 화질 ' + quality() + (PHONE ? ' · 휴대폰판' : LITE ? ' · 아이패드판' : '') + (sessionForce() ? ' (이번만 낮음)' : '') + '\n' + gpu() + '\n' + navigator.userAgent) + '\n\n' +
      '<span id="cfDiagBeat" style="color:#9fd"></span>\n' + log.slice().reverse().map(function (l) { return esc(l); }).join('\n') +
      '\n\n<button id="cfDiagLow" style="font:inherit;padding:6px 10px;margin-right:6px;background:#3a3f46;color:#fff;border:1px solid #777;border-radius:4px">낮은 화질로 다시 시작</button><button id="cfDiagClose" style="font:inherit;padding:6px 10px;background:#3a3f46;color:#fff;border:1px solid #777;border-radius:4px">접기</button>';
    document.getElementById('cfDiagClose').onclick = function () { open = false; render(); };
    document.getElementById('cfDiagLow').onclick = function () { setLow(); location.reload(); };
  }
  function sessionForce() { try { return sessionStorage.getItem('cityfront.forceLow') === '1'; } catch (e) { return false; } }
  function setLow() { try { var s = JSON.parse(localStorage.getItem(SKEY) || '{}'); s.quality = 'low'; localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {} }
  function add(kind, msg) {
    var t = ((Date.now() - t0) / 1000).toFixed(1);
    log.push('[' + t + 's] ' + kind + ': ' + String(msg).slice(0, 400));
    if (log.length > 30) log.shift();
    if (shown || DEBUG) render();
  }
  function show() { shown = true; errs++; if (document.body) render(); else addEventListener('DOMContentLoaded', render); }
  addEventListener('error', function (e) {
    if (e.target && e.target !== window && (e.target.src || e.target.href)) { add('불러오기 실패', e.target.src || e.target.href); show(); return; }
    add('오류', (e.message || e.error) + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : '')); show();
  }, true);
  addEventListener('unhandledrejection', function (e) { var r = e.reason; add('오류(비동기)', r && (r.stack || r.message) || r); show(); });
  var ce = console.error, cw = console.warn;
  console.error = function () { var m = Array.prototype.join.call(arguments, ' '); add('콘솔 오류', m); if (/WebGL|Shader|THREE|program/i.test(m)) show(); return ce.apply(console, arguments); };
  console.warn = function () { var m = Array.prototype.join.call(arguments, ' '); if (/WebGL|Shader|THREE/i.test(m) && !/no image data/.test(m)) add('경고', m); return cw.apply(console, arguments); };
  window.__diag = {
    add: add, show: show,
    // 그래픽 문맥 손실(대개 GPU 메모리 부족): 게임 중(live)이면 main.js 가 저장 · 멈춤 · 되살리기를 맡고 여기서는 기록만.
    //   로딩 중이면 처음 한 번은 낮은 화질로 다시 시작, 또 잃으면 진단 화면
    lost: function (live) {
      add('그래픽 문맥 손실', '로드 후 ' + ((Date.now() - t0) / 1000).toFixed(0) + '초');
      var n = 0; try { n = +sessionStorage.getItem(LKEY) || 0; sessionStorage.setItem(LKEY, n + 1); } catch (e) {}
      if (n > 0 || LITE) { try { sessionStorage.setItem('cityfront.forceLow', '1'); } catch (e) {} }
      if (live) { why = '그래픽 문맥 손실'; return; }
      if (n === 0 && document.visibilityState === 'visible') {
        try { sessionStorage.setItem('cityfront.forceLow', '1'); } catch (e) {}
        why = '그래픽 문맥 손실 → 낮은 화질로 자동 재시작';
        setTimeout(function () { location.reload(); }, 300);
      } else { open = true; show(); }
    },
    // 첫 화면이 정상으로 그려지면 손실 횟수 초기화 (몇 분 뒤)
    ok: function () { setTimeout(function () { try { sessionStorage.removeItem(LKEY); } catch (e) {} }, 120000); },
  };
  // 비정상 종료 기록: 2초마다 지금 상태를 저장하고, 정상적으로 떠날 때(새로고침·닫기)만 '정상' 표시
  //   → 다음 접속 때 '정상' 표시가 없으면 브라우저가 탭을 강제로 닫은 것(대개 메모리 부족)
  var RKEY = 'cityfront.lastRun', why = '';
  function snap(clean) {
    try {
      var g = window.__game, pm = performance.memory;
      localStorage.setItem(RKEY, JSON.stringify({ v: window.__cfVersion || '?', at: Date.now(), up: Math.round((Date.now() - t0) / 1000), clean: clean ? 1 : 0, why: why,
        st: g ? g.state : ((document.getElementById('loadText') || {}).textContent || '로딩'), fps: fps, sc: window.__cfScale || '', q: quality(),
        heap: pm ? Math.round(pm.usedJSHeapSize / 1e6) : 0, errs: errs, lite: LITE ? 1 : 0 }));
    } catch (e) {}
  }
  try {
    var prev = JSON.parse(localStorage.getItem(RKEY) || 'null');
    if (prev && !prev.clean && Date.now() - prev.at < 30 * 60000) {
      add('지난 실행이 갑자기 끝남', 'v' + prev.v + ' · 접속 ' + prev.up + '초 뒤 · 상태 ' + prev.st + ' · ' + prev.fps + 'fps · 해상도 ' + prev.sc + ' · 화질 ' + prev.q + (prev.heap ? ' · JS ' + prev.heap + 'MB' : '') + ' (브라우저가 탭을 닫음 → 대개 메모리 부족)');
      // 10분 안에 두 번째면 이번 접속만 낮은 화질로 (불러오다 또 꺼지는 것을 막음)
      var K = 'cityfront.kills', kl = JSON.parse(localStorage.getItem(K) || '[]').filter(function (t) { return Date.now() - t < 600000; }); kl.push(Date.now()); localStorage.setItem(K, JSON.stringify(kl));
      if (kl.length > 1) sessionStorage.setItem('cityfront.forceLow', '1');
      if (!Object.keys(localStorage).some(function (k) { return k.indexOf('cityfront.resume.v1') === 0; })) show();   // 하던 게임이 있으면 이어하기 화면이 알려 주므로 빨간 배지는 띄우지 않음
    } else if (prev && prev.why) add('지난 실행', prev.why + ' · 접속 ' + prev.up + '초 뒤 · 상태 ' + prev.st);
  } catch (e) {}
  setInterval(function () { snap(false); }, 2000);
  addEventListener('pagehide', function () { snap(true); });
  addEventListener('beforeunload', function () { snap(true); });
  // 살아 있는지: 1초마다 경과 시간·그린 프레임 수 갱신 (숫자가 멈추면 그 단계에서 멈춘 것)
  setInterval(function () { var f = window.__cfFrames || 0; fps = f - lastF; lastF = f; if (shown || DEBUG) pillText(); var b = document.getElementById('cfDiagBeat'); if (b) b.textContent = '경과 ' + ((Date.now() - t0) / 1000).toFixed(0) + '초 · 그린 프레임 ' + (window.__cfFrames || 0) + ' · ' + (document.getElementById('loadText') || {}).textContent; }, 1000);
  if (DEBUG) { open = true; if (document.body) render(); else addEventListener('DOMContentLoaded', render); }
})();
