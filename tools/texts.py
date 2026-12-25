#!/usr/bin/env python3
"""게임에 나오는 한글 문장을 모두 뽑아 번호를 붙임 / 고친 문장을 다시 넣음.

  python3 tools/texts.py export          → docs/texts.md (사람이 읽는 목록) + tools/texts.json (번호 → 파일·위치·원문)
  python3 tools/texts.py apply 고친.md     → 고친 목록(같은 번호 형식 'T0001 | 문장')을 코드에 다시 넣음
"""
import json, os, re, sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HAN = re.compile(r'[\uac00-\ud7a3]')
SKIP = re.compile(r'(sheet|anatomy|gear-|zombie-rig|diag|firebaseConfig|assets/materials|zombieModel|zombieMesh)', re.I)   # 시트(모델 보기) 전용·내부 이름
SHADER = re.compile(r'gl_|#include|uniform |\bvec[234]\b|\bfloat ')

FILES = {   # 파일 → 어디에 쓰이는지
  'index.html': '화면 틀 (로비 메뉴·버튼·설명·창 제목·조작법 등 HTML 에 직접 적힌 문구)',
  'js/main.js': '게임 진행 (로딩 문구, 결과·전사 창, 모드 이름, 로비 표시 등)',
  'js/ui/menu.js': '설정 화면 (항목 이름·설명)',
  'js/ui/hud.js': '전투 화면 표시 (안내·알림·킬 표시 등)',
  'js/ui/campaignUI.js': '캠페인 로비·작전 결과 화면',
  'js/ui/accountUI.js': '계정 창·경험치 팝업',
  'js/ui/bigMap.js': '전체 지도 (Tab)',
  'js/meta/account.js': '계정 오류·안내 문구',
  'js/meta/progress.js': '계급 이름·경험치 내역',
  'js/campaign/missions.js': '캠페인 작전 정의 (작전 이름·브리핑·목표·무전 대사)',
  'js/campaign/mission.js': '캠페인 진행 문구',
  'js/campaign/comms.js': '무전·목표 표시',
  'js/campaign/intro.js': '인트로 영상 자막',
  'js/modes/strike.js': '강습 작전 (목표 이름·무전·배너·알림)',
  'js/modes/insertion.js': '낙하산 투입 안내',
  'js/modes/difficulty.js': '난이도 이름·설명',
  'js/modes/stratagems.js': '지원 요청(스트라타젬) 이름·설명',
  'js/weapons/config.js': '무기 이름·설명',
  'js/weapons/weapons.js': '무기 안내 문구',
  'js/enemies/zombies.js': '좀비 종류 이름',
  'js/assets/forkliftHD.js': '3D 맵 안의 글자 (지게차 표시)',
  'js/assets/propsHD.js': '3D 맵 안의 글자 (표지판·상자 글씨)',
  'js/assets/vehicleHD.js': '3D 맵 안의 글자 (번호판)',
  'js/world/night.js': '3D 맵 안의 글자 (가게 간판)',
  'js/world/level.js': '3D 맵 안의 글자 (표지판·간판)',
  'js/world/campaignMap.js': '3D 맵 안의 글자 (캠페인 항구 간판·표지판)',
  'js/world/blackTide.js': '3D 맵 안의 글자 (캠페인 시설 표지판)',
  'js/world/ship.js': '3D 맵 안의 글자 (화물선 표지)',
  'js/world/zone/places.js': '좀비 맵 장소 이름 · 간판', 'js/world/zone/city.js': '좀비 맵 도심 장소 이름 · 간판',
}

def js_strings(src):
    """주석은 건너뛰고 문자열 리터럴 (시작 위치, 끝 위치, 따옴표, 내용) 을 돌려줌"""
    out, i, n = [], 0, len(src)
    prev = ''   # 마지막 의미 있는 문자 (정규식 판별)
    while i < n:
        c = src[i]
        if c == '/' and src.startswith('//', i):
            j = src.find('\n', i); i = n if j < 0 else j; continue
        if c == '/' and src.startswith('/*', i):
            j = src.find('*/', i + 2); i = n if j < 0 else j + 2; continue
        if c == '/' and (prev in '(,=:[!&|?{};+-*%<>~^' or prev == '' or re.search(r'(return|typeof|case)\s*$', src[max(0, i - 8):i])):
            j = i + 1; cls = False
            while j < n and src[j] != '\n':
                if src[j] == '\\': j += 2; continue
                if src[j] == '[': cls = True
                elif src[j] == ']': cls = False
                elif src[j] == '/' and not cls: break
                j += 1
            i = j + 1; prev = 'x'; continue
        if c in '\'"`':
            q, j = c, i + 1; depth = 0
            while j < n:
                d = src[j]
                if d == '\\': j += 2; continue
                if q == '`' and src.startswith('${', j): depth += 1; j += 2; continue
                if q == '`' and depth and d == '}': depth -= 1; j += 1; continue
                if d == q and not depth: break
                if q != '`' and d == '\n': break
                j += 1
            out.append((i, j + 1, q, src[i + 1:j])); i = j + 1; prev = 'x'; continue
        if not c.isspace(): prev = c
        i += 1
    return out

KEYS = [   # (정규식, 상황 이름) — 문자열 바로 앞의 코드로 어디에 쓰이는지 짐작
  (r'startTimer', '타이머 표시'), (r'end\(false', '작전 실패 이유'), (r'radio\w*\s*\(|\.say\s*\(', '무전 대사'), (r'waveBanner\s*\(|banner', '화면 중앙 큰 배너'),
  (r'toast|notice|hud\.msg|flash\w*\(|pop\w*\(', '화면 알림'), (r'obj\w*\s*[:(]|objective|goal', '목표 표시'),
  (r'prompt|label\s*[:=]', '상호작용·항목 이름'), (r'title\s*[:=]|Title', '제목'), (r'desc\w*\s*[:=]|brief|note\s*:', '설명'),
  (r'name\s*:', '이름'), (r'textContent|innerHTML|innerText', '화면 문구'), (r'throw|Error\(', '오류 안내'), (r'bar\(|loadStep|loadText', '로딩 문구'),
]
KEYNAME = {'title': '제목', 'sub': '부제', 'place': '작전 장소', 'time': '시각', 'weather': '날씨', 'force': '적 전력', 'loadout': '장비', 'brief': '브리핑',
  'obj': '목표 표시', 'desc': '설명', 'name': '이름', 'short': '짧은 이름', 'label': '항목 이름', 'note': '설명', 'hint': '도움말', 'text': '문구', 'cap': '자막',
  'tip': '도움말', 'msg': '알림', 'en': '영문 제목', 'role': '역할', 'cat': '분류', 'why': '실패 이유', 'line': '대사', 'say': '대사', 'sign': '간판 글자'}
def guess(line):
    sp = re.findall(r"['\"]([A-Z][A-Z0-9 _-]{1,20})['\"]\s*,\s*$", line)
    if sp: return f'무전 대사 (말하는 사람 {sp[-1]})'
    if re.search(r'startTimer|end\(false', line): pass
    elif re.search(r'Radio|radio', line): return '무전 대사'
    k = re.findall(r'([A-Za-z_]\w*)\s*:\s*$', line)
    if k and k[-1] in KEYNAME: return KEYNAME[k[-1]]
    for pat, name in KEYS:
        if re.search(pat, line): return name
    return '문구'

class H(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.items = []; s.stack = []
    def handle_starttag(s, tag, attrs):
        a = dict(attrs); s.stack.append((tag, a.get('id') or a.get('class') or ''))
        for k in ('placeholder', 'aria-label', 'title'):
            if a.get(k) and HAN.search(a[k]): s.items.append((s.getpos()[0], f'<{tag}> {k} 속성', a[k]))
    def handle_endtag(s, tag):
        while s.stack and s.stack.pop()[0] != tag: pass
    def handle_data(s, d):
        t = ' '.join(d.split())
        if t and HAN.search(t) and not (s.stack and s.stack[-1][0] in ('script', 'style')):
            where = ' > '.join(f'{a}#{b}' if b else a for a, b in s.stack[-3:])
            s.items.append((s.getpos()[0], where, t))

def collect():
    items = []
    h = H(); src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(); h.feed(src)
    for ln, where, t in h.items: items.append({'file': 'index.html', 'line': ln, 'ctx': 'HTML ' + where, 'text': t, 'kind': 'html'})
    paths = sorted(p for p in (os.path.relpath(os.path.join(dp, f), ROOT) for dp, _, fs in os.walk(os.path.join(ROOT, 'js')) for f in fs if f.endswith('.js')) if not SKIP.search(p))
    paths.sort(key=lambda p: (list(FILES).index(p) if p in FILES else 99, p))
    for p in paths:
        src = open(os.path.join(ROOT, p), encoding='utf-8').read()
        for a, b, q, body in js_strings(src):
            if not HAN.search(body) or SHADER.search(body): continue
            ln = src.count('\n', 0, a) + 1
            ls = src.rfind('\n', 0, a) + 1; le = src.find('\n', a); line = src[ls:le if le >= 0 else None]
            if re.search(r'console\.|__diag|mark\(', src[ls:a]): continue
            before = src[max(ls, a - 60):a].strip()
            items.append({'file': p, 'line': ln, 'ctx': guess(src[ls:a]) + ' — `' + before[-48:].replace('`', "'") + '`', 'text': body, 'kind': 'js', 'q': q})
    for k, it in enumerate(items, 1): it['id'] = f'T{k:04d}'
    return items

def export():
    items = collect()
    os.makedirs(os.path.join(ROOT, 'docs'), exist_ok=True)
    json.dump(items, open(os.path.join(ROOT, 'tools', 'texts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    L = ['# CITY FRONT 게임 문구 목록', '',
         f'게임에 나오는 한글 문장 {len(items)}개. 형식: `번호 | 문장` (그 아래 줄 `↳` 는 어디에 쓰이는지).', '',
         '## 고칠 때 규칙 (Gemini 에게 같이 보내 주세요)',
         '- **번호(T0001 …)와 `|` 는 그대로 두고, `|` 뒤 문장만 고칩니다.** `↳` 줄은 지워도 됩니다.',
         '- `${...}` 는 게임이 숫자·이름을 끼워 넣는 자리입니다. **글자 하나도 바꾸지 말고** 위치만 옮길 수 있습니다.',
         '- `<b>`, `<br>`, `\\n` 같은 표시는 그대로 둡니다. 키 이름(WASD, Tab, Z, Esc 등)과 영어 호출부호(ACTUAL, WRAITH 등)도 그대로 둡니다.',
         '- 한 문장을 지나치게 길게 늘리지 마세요 (화면 칸이 좁은 곳이 많습니다). 고칠 필요 없는 줄은 그대로 두면 됩니다.',
         '- 다 고친 뒤 전체 목록을 같은 형식으로 돌려주면, `python3 tools/texts.py apply 파일` 로 게임에 한 번에 넣습니다.', '']
    cur = None
    for it in items:
        if it['file'] != cur:
            cur = it['file']; L += ['', f'## {cur}', f'_{FILES.get(cur, "기타 게임 문구")}_', '']
        t = it['text'].replace('\n', '\\n')
        L.append(f"{it['id']} | {t}")
        L.append(f"↳ {it['ctx']} ({cur}:{it['line']})")
    open(os.path.join(ROOT, 'docs', 'texts.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print(len(items), 'texts')

def apply(path):
    items = {it['id']: it for it in json.load(open(os.path.join(ROOT, 'tools', 'texts.json'), encoding='utf-8'))}
    new = {}
    for ln in open(path, encoding='utf-8'):
        m = re.match(r'\s*(T\d{4})\s*\| ?(.*)$', ln.rstrip('\r\n'))
        if m: new[m.group(1)] = m.group(2).replace('\\n', '\n')
    by_file, bad = {}, []
    for k, t in new.items():
        it = items.get(k)
        if not it or t == it['text']: continue
        if set(re.findall(r'\$\{[^}]*\}', t)) != set(re.findall(r'\$\{[^}]*\}', it['text'])): bad.append(k); continue
        by_file.setdefault(it['file'], []).append((it, t))
    for f, lst in by_file.items():
        p = os.path.join(ROOT, f); src = open(p, encoding='utf-8').read()
        for it, t in lst:
            if it['kind'] == 'js':
                q = it['q']; esc = t if q == '`' else t.replace('\\', '\\\\').replace(q, '\\' + q).replace('\n', '\\n')
                old = q + it['text'] + q
                if old not in src: bad.append(it['id']); continue
                src = src.replace(old, q + esc + q, 1)
            else:
                m = re.search(r'\s+'.join(map(re.escape, it['text'].split(' '))), src)   # HTML 은 줄바꿈·여러 칸이 한 칸으로 보임
                if not m: bad.append(it['id']); continue
                src = src[:m.start()] + t + src[m.end():]
        open(p, 'w', encoding='utf-8').write(src)
    print('applied', sum(len(v) for v in by_file.values()), 'changes; skipped', bad)

if __name__ == '__main__':
    if sys.argv[1:2] == ['apply']: apply(sys.argv[2])
    else: export()
