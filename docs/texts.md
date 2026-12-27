# CITY FRONT 게임 문구 목록

게임에 나오는 한글 문장 3882개. 형식: `번호 | 문장` (그 아래 줄 `↳` 는 어디에 쓰이는지).

## 고칠 때 규칙 (Gemini 에게 같이 보내 주세요)
- **번호(T0001 …)와 `|` 는 그대로 두고, `|` 뒤 문장만 고칩니다.** `↳` 줄은 지워도 됩니다.
- `${...}` 는 게임이 숫자·이름을 끼워 넣는 자리입니다. **글자 하나도 바꾸지 말고** 위치만 옮길 수 있습니다.
- `<b>`, `<br>`, `\n` 같은 표시는 그대로 둡니다. 키 이름(WASD, Tab, Z, Esc 등)과 영어 호출부호(ACTUAL, WRAITH 등)도 그대로 둡니다.
- 한 문장을 지나치게 길게 늘리지 마세요 (화면 칸이 좁은 곳이 많습니다). 고칠 필요 없는 줄은 그대로 두면 됩니다.
- 다 고친 뒤 전체 목록을 같은 형식으로 돌려주면, `python3 tools/texts.py apply 파일` 로 게임에 한 번에 넣습니다.


## index.html
_화면 틀 (로비 메뉴·버튼·설명·창 제목·조작법 등 HTML 에 직접 적힌 문구)_

T0001 | Shift 숨 참기
↳ HTML div#scopeOv > div#breath > span (index.html:32)
T0002 | 사격장 · 베타
↳ HTML div#hud > div#topLeft > div#modeLabel (index.html:38)
T0003 | 처치 0 · 헤드샷 0 · 명중률 0%
↳ HTML div#hud > div#topLeft > div#score (index.html:39)
T0004 | 남은 사람
↳ HTML <div> aria-label 속성 (index.html:40)
T0005 | 남은 용의자
↳ HTML div#topLeft > div#raidLeft > span#s (index.html:40)
T0006 | 남은 민간인
↳ HTML div#topLeft > div#raidLeft > span#c (index.html:40)
T0007 | 남은 어린이
↳ HTML div#topLeft > div#raidLeft > span#k (index.html:40)
T0008 | 서기
↳ HTML div#vitals > div#vrow st > span#stText (index.html:50)
T0009 | 은신
↳ HTML div#hud > div#stealth > span#stealthText (index.html:53)
T0010 | 돌격소총
↳ HTML div#hud > div#weaponBox > div#weaponName (index.html:56)
T0011 | R 재장전
↳ HTML body > div#hud > div#reloadHint (index.html:65)
T0012 | 야간투시
↳ HTML body > div#hud > div#nvTag (index.html:66)
T0013 | 탄약 보급
↳ HTML div#hud > div#prompt > span (index.html:67)
T0014 | 목표
↳ HTML div#hud > div#objective > span#lbl (index.html:72)
T0015 | 일시정지
↳ HTML <button> aria-label 속성 (index.html:75)
T0016 | 전체 지도
↳ HTML <button> aria-label 속성 (index.html:76)
T0017 | 전체화면
↳ HTML <button> aria-label 속성 (index.html:77)
T0018 | 화면을 클릭하면 조작이 시작됩니다
↳ HTML html > body > div#clickHint (index.html:80)
T0019 | 임무 1 · 검은 밀물
↳ HTML div#intro > div#introCard > span (index.html:86)
T0020 | 클릭 · 탭 · 아무 키 — 건너뛰기
↳ HTML body > div#intro > div#skip (index.html:87)
T0021 | 사격
↳ HTML body > div#touch > button#tFire (index.html:95)
T0022 | 조준
↳ HTML body > div#touch > button#tAds (index.html:96)
T0023 | 점프
↳ HTML body > div#touch > button#tJump (index.html:97)
T0024 | 앉기
↳ HTML body > div#touch > button#tCrouch (index.html:98)
T0025 | 다이브
↳ HTML body > div#touch > button#tDive (index.html:99)
T0026 | 좌석
↳ HTML body > div#touch > button#tSeat (index.html:100)
T0027 | 재장전
↳ HTML body > div#touch > button#tReload (index.html:101)
T0028 | 무기
↳ HTML body > div#touch > button#tWeapon (index.html:102)
T0029 | 보급
↳ HTML body > div#touch > button#tInteract (index.html:103)
T0030 | 대거
↳ HTML body > div#touch > button#tMelee (index.html:104)
T0031 | 야투
↳ HTML body > div#touch > button#tNV (index.html:105)
T0032 | 손전등
↳ HTML body > div#touch > button#tLight (index.html:106)
T0033 | 보급
↳ HTML body > div#touch > button#tPack (index.html:109)
T0034 | 분대
↳ HTML body > div#touch > button#tSquad (index.html:110)
T0035 | 치료
↳ HTML body > div#touch > button#tHeal (index.html:111)
T0036 | 불러오는 중…
↳ HTML body > div#loading > div#loadText (index.html:118)
T0037 | 홈 화면에 추가해서 실행하는 것을 권장합니다.
↳ HTML div#title > div#a2hs > b (index.html:123)
T0038 | 앱처럼 전체화면으로 고정되고, 조작 중에 화면이 풀리지 않습니다.
↳ HTML body > div#title > div#a2hs (index.html:123)
T0039 | 사파리: 위쪽
↳ HTML div#title > div#a2hs > span#a2hsHow (index.html:123)
T0040 | 공유 버튼
↳ HTML div#a2hs > span#a2hsHow > b (index.html:123)
T0041 | (네모 위 화살표) →
↳ HTML div#title > div#a2hs > span#a2hsHow (index.html:123)
T0042 | 홈 화면에 추가
↳ HTML div#a2hs > span#a2hsHow > b (index.html:123)
T0043 | · 크롬:
↳ HTML div#title > div#a2hs > span#a2hsHow (index.html:123)
T0044 | ⋮ 메뉴
↳ HTML div#a2hs > span#a2hsHow > b (index.html:123)
T0045 | 홈 화면에 추가
↳ HTML div#a2hs > span#a2hsHow > b (index.html:123)
T0046 | 지금 추가
↳ HTML div#title > div#a2hs > button#a2hsGo (index.html:123)
T0047 | 닫기
↳ HTML <button> aria-label 속성 (index.html:123)
T0048 | 설정
↳ HTML <button> aria-label 속성 (index.html:143)
T0049 | 설정
↳ HTML <button> title 속성 (index.html:143)
T0050 | 조작법
↳ HTML <button> aria-label 속성 (index.html:144)
T0051 | 조작법
↳ HTML <button> title 속성 (index.html:144)
T0052 | 전체화면
↳ HTML <button> aria-label 속성 (index.html:145)
T0053 | 전체화면
↳ HTML <button> title 속성 (index.html:145)
T0054 | 전체화면
↳ HTML div#pfIcons > button#btnFull > span#fsLabel (index.html:145)
T0055 | 현장 진압
↳ HTML div#opsGrid lzRow > button#btnRaid > b (index.html:168)
T0056 | 실내 근접 전술 · 체포 · 교전 규칙
↳ HTML div#opsGrid lzRow > button#btnRaid > span (index.html:168)
T0057 | 세계 수호
↳ HTML div#opsGrid lzRow > button#btnPvez > b (index.html:169)
T0058 | 끝없는 좀비 공습 방어
↳ HTML div#opsGrid lzRow > button#btnPvez > span (index.html:169)
T0059 | 합동 정찰 · 같이 하기
↳ HTML div#opsGrid lzRow > button#btnCoop > b (index.html:170)
T0060 | 최대 4명 · 방 코드로 참가
↳ HTML div#opsGrid lzRow > button#btnCoop > span (index.html:170)
T0061 | 사격장
↳ HTML div#opsGrid lzRow > button#btnPlay > b (index.html:171)
T0062 | 사격 및 조작 연습
↳ HTML div#opsGrid lzRow > button#btnPlay > span (index.html:171)
T0063 | 기본 맵 불러오기
↳ HTML section#pOps > div#opsOther > button#clOther (index.html:173)
T0064 | 샘플은 세계 수호에서 줍고
↳ HTML div#clBody > section#pHangar > p#hgHint (index.html:189)
T0065 | 탈출하면
↳ HTML section#pHangar > p#hgHint > b (index.html:189)
T0066 | 남음 ·
↳ HTML div#clBody > section#pHangar > p#hgHint (index.html:189)
T0067 | 희귀 샘플
↳ HTML section#pHangar > p#hgHint > b#rare (index.html:189)
T0068 | 은 난이도 8+ 보스
↳ HTML div#clBody > section#pHangar > p#hgHint (index.html:189)
T0069 | 같이 하기
↳ HTML div#clDeploy > button#clCoop > b (index.html:195)
T0070 | 멀티 · 최대 4명 · 방 코드
↳ HTML div#clDeploy > button#clCoop > span (index.html:195)
T0071 | 패시브 효과
↳ HTML div#oprScreen > div#oprDetail > div#odHead (index.html:206)
T0072 | 배경 및 인간사 ▾
↳ HTML div#oprScreen > div#oprDetail > button#odBioBtn (index.html:207)
T0073 | ↑↓ 대원 바꾸기 · Esc 로비
↳ HTML div#oprScreen > div#oprHint > span#kbOnly (index.html:209)
T0074 | 좌우로 밀어 대원 바꾸기
↳ HTML div#oprScreen > div#oprHint > span#tOnly (index.html:209)
T0075 | ← 로비
↳ HTML div#oprScreen > div#oprSide > button#oprBack (index.html:211)
T0076 | OPERATORS · 대원 선택
↳ HTML div#oprScreen > div#oprSide > div#clKicker (index.html:212)
T0077 | 고른 대원의 능력이 출격할 때 적용되고, 팔(소매 · 피부 · 문신)이 1인칭 화면에 그대로 나옵니다.
↳ HTML div#oprScreen > div#oprSide > p#oprNote (index.html:214)
T0078 | 일시정지
↳ HTML div#pause > div#panel > h2#pauseTitle (index.html:221)
T0079 | 계속하기
↳ HTML div#panel > div#col gap > button#btnResume (index.html:224)
T0080 | 설정
↳ HTML div#panel > div#col gap > button#btn (index.html:225)
T0081 | 조작법
↳ HTML div#panel > div#col gap > button#btn (index.html:226)
T0082 | 전체화면
↳ HTML div#panel > div#col gap > button#btnFullP (index.html:227)
T0083 | 작전 철수 (실패 처리)
↳ HTML div#panel > div#col gap > button#btnRaidOut (index.html:228)
T0084 | 타이틀로
↳ HTML div#panel > div#col gap > button#btnQuit (index.html:229)
T0085 | 하던 게임이 있습니다
↳ HTML div#resumeAsk > div#panel > h2 (index.html:236)
T0086 | 이어서 하기
↳ HTML div#panel > div#col gap > button#resumeYes (index.html:239)
T0087 | 그만두기
↳ HTML div#panel > div#col gap > button#resumeNo (index.html:240)
T0088 | 잠깐 멈춤
↳ HTML div#gfxLost > div#panel > h2 (index.html:247)
T0089 | 그래픽을 다시 불러오는 중입니다.
↳ HTML div#gfxLost > div#panel > p#pnote (index.html:248)
T0090 | 진행 상황은 저장했습니다. 끝나면 멈춘 채로 기다립니다.
↳ HTML div#panel > p#pnote > br (index.html:248)
T0091 | 전체화면
↳ HTML div#fsHelp > div#panel > h2 (index.html:254)
T0092 | 이 브라우저는 웹페이지 전체화면을 지원하지 않아요.
↳ HTML div#fsHelp > div#panel > p#fsText (index.html:255)
T0093 | 아이패드:
↳ HTML br > br > b (index.html:256)
T0094 | Safari 또는 Chrome의
↳ HTML p#fsText > br > br (index.html:256)
T0095 | 공유 버튼
↳ HTML br > br > b (index.html:256)
T0096 | (네모 위 화살표) →
↳ HTML p#fsText > br > br (index.html:256)
T0097 | 홈 화면에 추가
↳ HTML br > br > b (index.html:256)
T0098 | 를 누르고, 홈 화면에 생긴
↳ HTML p#fsText > br > br (index.html:256)
T0099 | 아이콘으로 실행하면 주소창 없이 화면 전체로 열려요.
↳ HTML p#fsText > br > br (index.html:257)
T0100 | (아이패드판 페이지에서 추가하면 아이패드판으로 열려요)
↳ HTML br > br > br (index.html:257)
T0101 | 닫기
↳ HTML div#panel > div#col gap > button#btn primary (index.html:259)
T0102 | 설정
↳ HTML div#panel wide > div#phead > h2 (index.html:265)
T0103 | 닫기
↳ HTML div#panel wide > div#phead > button#btn (index.html:265)
T0104 | 기본값으로
↳ HTML div#panel wide > div#row gap end > button#btnReset (index.html:267)
T0105 | 완료
↳ HTML div#panel wide > div#row gap end > button#btn primary (index.html:267)
T0106 | 조작법
↳ HTML div#panel wide > div#phead > h2 (index.html:273)
T0107 | 닫기
↳ HTML div#panel wide > div#phead > button#btn (index.html:273)
T0108 | 키보드 (왼손)
↳ HTML div#scrollBody helpGrid > section > h3 (index.html:275)
T0109 | 이동
↳ HTML table > tr > td (index.html:276)
T0110 | 점프
↳ HTML table > tr > td (index.html:277)
T0111 | 달리기
↳ HTML table > tr > td (index.html:278)
T0112 | 앉기 / 일어서기 · 빠르게 두 번: 엎드려 포복
↳ HTML table > tr > td (index.html:279)
T0113 | 주무기 · 소음 권총 · 지원 무기 · 수류탄 · 섬광탄 · 근접 무기
↳ HTML table > tr > td (index.html:280)
T0114 | 스트라타젬 단말기 (세계 수호) — WASD·방향키로 코드 입력 → 사격(K)으로 신호기를 던져 떨어진 자리에 호출 ·
↳ HTML table > tr > td (index.html:281)
T0115 | 발밑에 바로 호출
↳ HTML table > tr > td (index.html:281)
T0116 | 치료 주사기 (체력은 저절로 차지 않음 · 레이스 6개 · 베어·불워크 4개 · 보급에서 채움)
↳ HTML table > tr > td (index.html:282)
T0117 | 근접 무기로 빠르게 치기 (뒤에서 / 눈치 못 챈 적은 한 번에)
↳ HTML table > tr > td (index.html:283)
T0118 | 직전 무기
↳ HTML table > tr > td (index.html:284)
T0119 | 재장전
↳ HTML table > tr > td (index.html:285)
T0120 | 상호작용 (탄약 보급 · 지원 무기 줍기)
↳ HTML table > tr > td (index.html:286)
T0121 | 야간 투시경 켜기 / 끄기
↳ HTML table > tr > td (index.html:287)
T0122 | 일시정지 (신호기를 들고 있을 때 P 는 제자리 호출)
↳ HTML table > tr > td (index.html:288)
T0123 | 키보드 (오른손)
↳ HTML div#scrollBody helpGrid > section > h3 (index.html:290)
T0124 | 왼쪽으로 회전
↳ HTML table > tr > td (index.html:291)
T0125 | 사격 · 투척 (누르고 있으면 연사 / 쿠킹)
↳ HTML table > tr > td (index.html:292)
T0126 | 정조준 (누르는 동안)
↳ HTML table > tr > td (index.html:293)
T0127 | 오른쪽으로 회전
↳ HTML table > tr > td (index.html:294)
T0128 | 위아래 조준은 앞에 있는 표적 높이로 자동 보정됩니다. 정조준을 0.6초 유지하면 머리를 노립니다. 수류탄 각도도 자동입니다.
↳ HTML div#scrollBody helpGrid > section > p#note (index.html:296)
T0129 | 마우스 (PC)
↳ HTML div#scrollBody helpGrid > section > h3 (index.html:297)
T0130 | 이동
↳ HTML table > tr > td (index.html:298)
T0131 | 시점
↳ HTML table > tr > td (index.html:298)
T0132 | 왼쪽 클릭
↳ HTML table > tr > td (index.html:299)
T0133 | 사격
↳ HTML table > tr > td (index.html:299)
T0134 | 오른쪽 클릭
↳ HTML table > tr > td (index.html:300)
T0135 | 정조준
↳ HTML table > tr > td (index.html:300)
T0136 | 마우스로 조준하면 자동 보정이 꺼집니다.
↳ HTML div#scrollBody helpGrid > section > p#note (index.html:301)
T0137 | 터치
↳ HTML div#scrollBody helpGrid > section > h3 (index.html:302)
T0138 | 왼쪽 아래
↳ HTML table > tr > td (index.html:303)
T0139 | 이동 조이스틱 (앞쪽
↳ HTML table > tr > td (index.html:303)
T0140 | 달리기 원
↳ HTML tr > td > b (index.html:303)
T0141 | 위까지 끌어 올리면 달리기, 내리면 걷기)
↳ HTML table > tr > td (index.html:303)
T0142 | 오른쪽 드래그
↳ HTML table > tr > td (index.html:304)
T0143 | 시점 (위아래 드래그 시 자동 보정 1.5초 멈춤)
↳ HTML table > tr > td (index.html:304)
T0144 | 사격 버튼
↳ HTML table > tr > td (index.html:305)
T0145 | 누른 채로 끌면 시점도 함께 회전
↳ HTML table > tr > td (index.html:305)
T0146 | 조준 버튼
↳ HTML table > tr > td (index.html:306)
T0147 | 한 번 탭하면 정조준 유지, 다시 탭하면 해제 (달리기·무기 교체 시 자동 해제)
↳ HTML table > tr > td (index.html:306)
T0148 | 수류탄 + 위아래 드래그
↳ HTML table > tr > td (index.html:307)
T0149 | 던지는 거리 직접 조절
↳ HTML table > tr > td (index.html:307)
T0150 | 야투 버튼 (오른쪽 위)
↳ HTML table > tr > td (index.html:308)
T0151 | 야간 투시경 켜기 / 끄기
↳ HTML table > tr > td (index.html:308)
T0152 | 앉기 버튼
↳ HTML table > tr > td (index.html:309)
T0153 | 한 번: 앉기 / 일어서기 · 빠르게 두 번: 엎드리기
↳ HTML table > tr > td (index.html:309)
T0154 | 대거 버튼
↳ HTML table > tr > td (index.html:310)
T0155 | 들고 있는 근접 무기로 치기 (뒤에서 치면 한 번에)
↳ HTML table > tr > td (index.html:310)
T0156 | 터치 버튼 표시 방식은 설정 → 조작 모드에서 고릅니다.
↳ HTML div#scrollBody helpGrid > section > p#note (index.html:311)
T0157 | 전술 지도
↳ HTML div#bigMap > div#bmHead > b (index.html:319)
T0158 | 드래그·방향키: 이동 · 휠: 확대 · Tab: 닫기
↳ HTML div#bigMap > div#bmHead > span#bmHint (index.html:319)
T0159 | 목표
↳ HTML div#bigMap > div#bmLegend > span (index.html:320)
T0160 | 탈출
↳ HTML div#bigMap > div#bmLegend > span (index.html:320)
T0161 | 적 출현 지역
↳ HTML div#bigMap > div#bmLegend > span (index.html:320)
T0162 | 나
↳ HTML div#bigMap > div#bmLegend > span (index.html:320)
T0163 | 강하 지점 고르기
↳ HTML div#bigMap > div#bmPlan > b (index.html:322)
T0164 | 지도를 눌러
↳ HTML div#bigMap > div#bmPlan > p (index.html:324)
T0165 | 강하 지점
↳ HTML div#bmPlan > p > em (index.html:324)
T0166 | 을 고르세요. 수송기가 그 위에서 떨궈 줍니다.
↳ HTML div#bigMap > div#bmPlan > p (index.html:324)
T0167 | 부가 목표는 한 곳만 알려져 있음 · 나머지는 돌아다니며 찾기 (45m 안에서 발견). 정찰 부가 목표를 끝내면 전부 지도에 표시. 붉은 사각은 적 거점 — 생산 구조물을 부수면 증원이 끊김. 샘플은 탈출해야 남음.
↳ HTML div#bigMap > div#bmPlan > p#bmNote (index.html:326)
T0168 | 출격 준비
↳ HTML div#bmPlan > div#bmPlanBtns > button#bmGo (index.html:327)
T0169 | 그만두기
↳ HTML div#bmPlan > div#bmPlanBtns > button#bmLobby (index.html:327)
T0170 | 확대
↳ HTML <button> aria-label 속성 (index.html:329)
T0171 | 축소
↳ HTML <button> aria-label 속성 (index.html:329)
T0172 | 내 위치
↳ HTML <button> aria-label 속성 (index.html:329)
T0173 | 닫기
↳ HTML div#bigMap > div#bmBtns > button#bmX (index.html:329)
T0174 | TASK FORCE 09 · 대원 등록
↳ HTML div#acHead > div > small (index.html:335)
T0175 | 로그인
↳ HTML div#acHead > div > h2#acTitle (index.html:335)
T0176 | 닫기
↳ HTML <button> aria-label 속성 (index.html:335)
T0177 | 로그인
↳ HTML form#acForm > div#acTabs > button#sel (index.html:337)
T0178 | 새 계정 만들기
↳ HTML form#acForm > div#acTabs > button (index.html:337)
T0179 | 이메일
↳ HTML div#panel acctBox > form#acForm > label (index.html:338)
T0180 | 대원 이름
↳ HTML div#panel acctBox > form#acForm > label#acNameL (index.html:339)
T0181 | 다른 대원에게 보이는 이름
↳ HTML <input> placeholder 속성 (index.html:339)
T0182 | 비밀번호
↳ HTML div#panel acctBox > form#acForm > label (index.html:340)
T0183 | 6자 이상
↳ HTML <input> placeholder 속성 (index.html:340)
T0184 | 비밀번호 확인
↳ HTML div#panel acctBox > form#acForm > label#acPw2L (index.html:341)
T0185 | 로그인
↳ HTML div#panel acctBox > form#acForm > button#acGo (index.html:343)
T0186 | 게스트로 계속
↳ HTML form#acForm > div#acLinks > button#acGuest (index.html:344)
T0187 | 비밀번호 재설정
↳ HTML form#acForm > div#acLinks > button#acReset (index.html:344)
T0188 | 대원 이름
↳ HTML div#acMe > div#acNick > label (index.html:349)
T0189 | 2~12자
↳ HTML <input> placeholder 속성 (index.html:349)
T0190 | 바꾸기
↳ HTML div#acNick > input#acNick > button#acNickGo (index.html:349)
T0191 | 서버 계정으로 옮기기 (다른 기기에서도 사용)
↳ HTML div#panel acctBox > div#acMe > button#acMove (index.html:350)
T0192 | 비밀번호 바꾸기
↳ HTML div#acMe > div#acLinks > button#acPwMail (index.html:352)
T0193 | 계정 삭제
↳ HTML div#acMe > div#acLinks > button#acDel (index.html:352)
T0194 | 레벨 · 재화 · 산 물건이 모두 지워지고 되돌릴 수 없습니다.
↳ HTML div#acMe > div#acDelBox > p (index.html:353)
T0195 | 비밀번호 확인
↳ HTML <input> placeholder 속성 (index.html:353)
T0196 | 완전히 삭제
↳ HTML div > input#acDelPw > button#acDelGo (index.html:353)
T0197 | 로그아웃
↳ HTML div#acMe > div#acEnd > button#acOut (index.html:354)
T0198 | 닫기
↳ HTML div#acMe > div#acEnd > button#acClose (index.html:354)
T0199 | 사망
↳ HTML div#dead > div#panel > h2#deadTitle (index.html:361)
T0200 | 자기 수류탄에 당했습니다.
↳ HTML div#dead > div#panel > p#deadText (index.html:361)
T0201 | 잠시 후 다시 시작합니다…
↳ HTML div#dead > div#panel > p#deadNote (index.html:361)
T0202 | 다시 하기
↳ HTML div#panel > div#deadBtns > button#btnRetry (index.html:362)
T0203 | 다른 임무 고르기
↳ HTML div#panel > div#deadBtns > button#btnDeadMap (index.html:362)
T0204 | 타이틀로
↳ HTML div#panel > div#deadBtns > button#btnDeadQuit (index.html:362)
T0205 | 결과 보고
↳ HTML div#dbHead > div > div#resKicker (index.html:368)
T0206 | 임무 완료
↳ HTML div#dbHead > div > h2#resTitle (index.html:368)
T0207 | 작전 성공
↳ HTML div#debrief > div#dbHead > div#dbStamp (index.html:369)
T0208 | 작전 목록
↳ HTML div#debrief > div#dbFoot > button#btnResQuit (index.html:375)
T0209 | 다음 작전 · 준비 중
↳ HTML div#debrief > div#dbFoot > button#btnResNext (index.html:375)
T0210 | 다시 하기
↳ HTML div#debrief > div#dbFoot > button#btnResRetry (index.html:375)
T0211 | 가로로 돌려주세요
↳ HTML div#rotate > div#panel > h2 (index.html:380)
T0212 | 이 게임은 가로 화면에서 플레이합니다.
↳ HTML div#rotate > div#panel > p (index.html:380)

## js/main.js
_게임 진행 (로딩 문구, 결과·전사 창, 모드 이름, 로비 표시 등)_

T0213 | 물리 엔진 준비 중…
↳ 로딩 문구 — `await loadStep(0.1,` (js/main.js:131)
T0214 | 그래픽 준비 중…
↳ 로딩 문구 — `await loadStep(0.35,` (js/main.js:133)
T0215 | 텍스처 만드는 중…
↳ 로딩 문구 — `await loadStep(0.5,` (js/main.js:153)
T0216 | 도시 짓는 중…
↳ 로딩 문구 — `await loadStep(0.7,` (js/main.js:159)
T0217 | 병력 배치 중…
↳ 로딩 문구 — `await loadStep(0.85,` (js/main.js:196)
T0218 | 선행 · 
↳ 제목 — `st.seen !== false).map(st => ({ title: (st.pre ?` (js/main.js:262)
T0219 | 최종 · 
↳ 제목 — `p(st => ({ title: (st.pre ? '선행 · ' : st.final ?` (js/main.js:262)
T0220 | 레이스
↳ 문구 — `comms.near = new Set([` (js/main.js:355)
T0221 | 부상 치료
↳ 화면 알림 — `if (injuries.any) { injuries.reset(); hud.toast(` (js/main.js:374)
T0222 | ${WEAPONS[weapons.current].name} 재장전 중 — 중량 무기라 달리기 · 점프 · 다이빙 불가
↳ 화면 알림 — ` performance.now(); if (n - t > 2600) hud.toast(` (js/main.js:375)
T0223 | 다리 부상 — 점프 못 함 · 주사기로 치료
↳ 화면 알림 — ` t > 1500) { t = n; hud.toast(player.stims > 0 ?` (js/main.js:376)
T0224 | 다리 부상 — 점프 못 함
↳ 화면 알림 — `(player.stims > 0 ? '다리 부상 — 점프 못 함 · 주사기로 치료' :` (js/main.js:376)
T0225 | 점액을 밟음 — 움직임이 느려지고 달릴 수 없음
↳ 화면 알림 — ` = (zombies.slimeSaid | 0) + 1) <= 3) hud.toast(` (js/main.js:378)
T0226 | v${VERSION} 베타${PHONE ? ' · 휴대폰판' : LITE ? ' · 아이패드판' : ''}
↳ 화면 문구 — `$('version').textContent =` (js/main.js:403)
T0227 | 사격장 · 베타
↳ 문구 — `const MODE_LABEL = { range:` (js/main.js:455)
T0228 | 세계 수호 · 병사 · 베타
↳ 문구 — `const MODE_LABEL = { range: '사격장 · 베타', pve:` (js/main.js:455)
T0229 | 세계 수호 · 베타
↳ 문구 — `range: '사격장 · 베타', pve: '세계 수호 · 병사 · 베타', pvez:` (js/main.js:455)
T0230 | 현장 진압 · 베타
↳ 문구 — `ve: '세계 수호 · 병사 · 베타', pvez: '세계 수호 · 베타', raid:` (js/main.js:455)
T0231 | 기본 훈련
↳ 문구 — `타', pvez: '세계 수호 · 베타', raid: '현장 진압 · 베타', tut:` (js/main.js:455)
T0232 | 합동 정찰 · 멀티 시험
↳ 문구 — `호 · 베타', raid: '현장 진압 · 베타', tut: '기본 훈련', coop:` (js/main.js:455)
T0233 | 적 처치
↳ 문구 — `hud.killLabel =` (js/main.js:465)
T0234 | C 두 번: 엎드려 포복 · F: 근접 공격 (뒤에서 치면 한 번에)
↳ 화면 알림 — `eout(() => { if (state === 'playing') hud.toast(` (js/main.js:470)
T0235 | 다음 작전
↳ 제목 — `, load: loadCampaign, upcoming: [{ no: 3, title:` (js/main.js:475)
T0236 | 캠페인은 개편 중입니다
↳ 화면 알림 — `on campLocked() { audio.hudBlip?.(0); hud.toast(` (js/main.js:486)
T0237 | <b>캠페인 개편 중</b>  |  지금은 OPERATIONS 의 세계 수호를 플레이하세요
↳ 화면 알림 — `중입니다', 2.6); const c = $('clCur'); c.innerHTML =` (js/main.js:486)
T0238 | 이어서 하기
↳ 제목 — `: D.title, text: D.desc, btns: [...(cont ? [{ t:` (js/main.js:519)
T0239 | 처음부터
↳ 제목 — `ue, go: (p) => go(true, p) }] : []), { t: cont ?` (js/main.js:519)
T0240 | 시작
↳ 제목 — `p) => go(true, p) }] : []), { t: cont ? '처음부터' :` (js/main.js:519)
T0241 | 로비로
↳ 제목 — ` primary: !cont, go: (p) => go(false, p) }, { t:` (js/main.js:519)
T0242 | 임무 실패
↳ 제목 — `$('deadTitle').textContent =` (js/main.js:545)
T0243 | ${why} 마지막 체크포인트에서 다시 시작할 수 있습니다.
↳ 화면 문구 — `$('deadText').textContent =` (js/main.js:546)
T0244 | 체크포인트에서 다시
↳ 화면 문구 — `ns').hidden = false; $('btnRetry').textContent =` (js/main.js:547)
T0245 | <span class="dWar">지금은 전선이 아닌 주라 해방도는 오르지 않았습니다.</span>
↳ 문구 — ` = res.war, wl = !wr ? '' : wr.kind === 'none' ?` (js/main.js:622)
T0246 | <span class="dWar">${wr.kind === 'def' ? '방어도' : '해방도'} <b>+${pc(wr.gain)}%</b> → ${pc(wr.after)}%${wr.freed ? ' · 해방!' : wr.held ? ' · 방어 성공' : ''}</span>
↳ 문구 — `s="dWar">지금은 전선이 아닌 주라 해방도는 오르지 않았습니다.</span>' :` (js/main.js:622)
T0247 | 임무 실패
↳ 제목 — `$('deadTitle').textContent = !res.ok ?` (js/main.js:623)
T0248 | ${M.op} 완료
↳ 제목 — `e').textContent = !res.ok ? '임무 실패' : mr?.full ?` (js/main.js:623)
T0249 | 임무 성공
↳ 제목 — ` = !res.ok ? '임무 실패' : mr?.full ? '${M.op} 완료' :` (js/main.js:623)
T0250 |  · 샘플 ${res.samples} 확보
↳ 문구 — `const smp = (res.samples ?` (js/main.js:624)
T0251 |  · 샘플 ${res.samplesLost} 잃음
↳ 문구 — ` ? ' · 샘플 ${res.samples} 확보' : res.samplesLost ?` (js/main.js:624)
T0252 |  · 희귀 샘플 ${res.rare} 확보
↳ 문구 — ` · 샘플 ${res.samplesLost} 잃음' : '') + (res.rare ?` (js/main.js:624)
T0253 |  · 희귀 샘플 ${res.rareLost} 잃음
↳ 문구 — `are ? ' · 희귀 샘플 ${res.rare} 확보' : res.rareLost ?` (js/main.js:624)
T0254 | <span class="dTok">${mr.n > 1 ? `${mr.k}번째 임무 ` : ''}보상 ${curChip('tokens', mr.tok, true)}${mr.coins ? `작전 완료 ${curChip('coins', mr.coins, true)}` : ''}</span>
↳ 화면 문구 — `e ? '<b class="dOp">${opLine}</b>' : '') + (mr ?` (js/main.js:626)
T0255 | ${res.ok ? '탈출 완료.' : res.why}${mr && !mr.full ? ` 이 작전에 남은 임무 ${mr.n - mr.k}개 — 다음 임무는 토큰을 더 많이 줍니다.` : mr?.full ? ' 이 지역에 새 작전이 열렸습니다.' : !res.ok && opLine ? ' 진행도는 그대로입니다.' : ''}<br>거점 ${res.outposts}/${res.outpostsN}${smp} · 목표 ${res.done}/${res.total}${res.sideN ? ` (부가 ${res.side}/${res.sideN})` : ''} · 난이도 ${res.diff} · 처치 ${res.kills} (헤드샷 ${res.heads}) · 명중률 ${res.acc}% · 증원 사용 ${res.used} · ${m}분 ${String(sec).padStart(2, '0')}초
↳ 문구 — `+` (js/main.js:627)
T0256 | 방으로 돌아가기
↳ 화면 문구 — `en = false; $('btnRetry').textContent = coopOn ?` (js/main.js:628)
T0257 | 다음 임무 고르기
↳ 화면 문구 — `y').textContent = coopOn ? '방으로 돌아가기' : res.ok ?` (js/main.js:628)
T0258 | 다시 도전
↳ 화면 문구 — `t = coopOn ? '방으로 돌아가기' : res.ok ? '다음 임무 고르기' :` (js/main.js:628)
T0259 | ${{ pve: '세계 수호', raid: '현장 진압', mission: '캠페인', range: '사격장' }[kind] || '작전'} 정산
↳ 제목 — `AAR.set({ title:` (js/main.js:666)
T0260 | 자유 작전
↳ 문구 — `h)], mods: [], i: 0, n: 1, diff: BUILT_DIFF, op:` (js/main.js:706)
T0261 | 레벨이 다시 정해졌습니다
↳ 문구 — `warNews.note(` (js/main.js:723)
T0262 | 최고 레벨 80 → 100
↳ 문구 — `warNews.note('레벨이 다시 정해졌습니다',` (js/main.js:723)
T0263 | <div class="lvn"><span><small>예전</small><b>Lv ${n.from}</b></span><i></i><span class="to">${insignia(L.rank.idx)}<small>${L.rank.name}</small><b>Lv ${L.lv}</b></span></div><p class="wbLead">만렙이 100레벨로 늘고, 레벨마다 필요한 경험치도 늘었습니다. 모은 경험치 <b>${n.xp.toLocaleString()}</b>은 그대로이고, 레벨만 새 기준으로 다시 계산했습니다. 이미 받은 장비와 재화는 바뀌지 않습니다.</p>
↳ 문구 — `warNews.note('레벨이 다시 정해졌습니다', '최고 레벨 80 → 100',` (js/main.js:723)
T0264 | 확인
↳ 문구 — `기준으로 다시 계산했습니다. 이미 받은 장비와 재화는 바뀌지 않습니다.</p>', [[` (js/main.js:723)
T0265 | <div class="opCard on"><b>${M.free ? M.op : missionPlace(M)}</b><span>${M.free ? '' : `${M.op} · 임무 ${M.i + 1}/${M.n} · `}난이도 ${M.diff} ${DIFFS[M.diff].name}</span>${M.mods.map(k => `<em>${MODS[k].name}<i>${MODS[k].desc}</i></em>`).join('')}</div>
↳ 화면 문구 — `$('bmOps').innerHTML =` (js/main.js:734)
T0266 | <li class="op">작전 · ${O.name} <i>${O.desc}</i></li>
↳ 문구 — `const items = O ? [` (js/main.js:738)
T0267 | <li>선행 ${i + 1} · ${st.title}${pl(st)}</li>
↳ 문구 — ` <i>${O.desc}</i></li>', ...O.pre.map((st, i) =>` (js/main.js:738)
T0268 | <li class="fin">최종 · ${O.final.title}${pl(O.final)}${O.pre.length ? ' <i>선행을 다 끝내야 열림</i>' : ''}</li>
↳ 문구 — ` '<li>선행 ${i + 1} · ${st.title}${pl(st)}</li>'),` (js/main.js:738)
T0269 | <li class="side">부가 · ${st.title}</li>
↳ 문구 — `items.push(...kn.map(st =>` (js/main.js:740)
T0270 | <li class="side">부가 목표 ${nSide - kn.length}곳 더 — 위치 모름</li>
↳ 문구 — `if (nSide > kn.length) items.push(` (js/main.js:741)
T0271 | <li class="drop">강하 지점 ${S.zoneLabel(planPick.x, planPick.z) || ''}</li>
↳ 문구 — `items.push(` (js/main.js:743)
T0272 | <li class="warn">거기는 내릴 수 없어 가장 가까운 빈터로 옮김</li>
↳ 문구 — `if (!planPick.ok) items.push(` (js/main.js:745)
T0273 | <li class="warn">목표와 40m 안 — 내리자마자 교전</li>
↳ 문구 — `if (near) items.push(` (js/main.js:746)
T0274 | 그만두기
↳ 화면 문구 — `$('bmLobby').textContent = cs.on ?` (js/main.js:754)
T0275 | 작전 지도로
↳ 화면 문구 — `$('bmLobby').textContent = cs.on ? '그만두기' :` (js/main.js:754)
T0276 | <li class="warn">강하 지점은 방장이 고릅니다. 방장이 출격하면 바로 함께 강하합니다</li>
↳ 문구 — `$('bmPlanList').insertAdjacentHTML('afterbegin',` (js/main.js:760)
T0277 | 준비 완료 ${g.filter(q => cs.rdy?.has(q.slot)).length} / ${g.length} · 모두 기다리지 않아도 출격할 수 있습니다
↳ 문구 — `ter.filter(q => q.slot) || []; return g.length ?` (js/main.js:765)
T0278 | 출격 준비
↳ 제목 — `title:` (js/main.js:771)
T0279 | 지도 보기
↳ 제목 — `title: '출격 준비', back: wait ?` (js/main.js:771)
T0280 | 강하 지점
↳ 제목 — `title: '출격 준비', back: wait ? '지도 보기' :` (js/main.js:771)
T0281 | 강하
↳ 제목 — `le: '출격 준비', back: wait ? '지도 보기' : '강하 지점', go:` (js/main.js:771)
T0282 | ${M.free ? M.op : missionPlace(M)} · ${MIS_NAME(M.key)} · 난이도 ${M.diff}
↳ 문구 — `sub: M ?` (js/main.js:772)
T0283 | 방장이 출격하면 바로 함께 강하합니다
↳ 설명 — `NAME(M.key)} · 난이도 ${M.diff}' : '', note: wait ?` (js/main.js:772)
T0284 | 증원 투입. 남은 증원 ${strike.lives}.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `comms.triggerRadioComms('TF-09 HQ',` (js/main.js:810)
T0285 | 맵이 맞지 않습니다
↳ 화면 알림 — `if (!ZONE) { hud.toast(` (js/main.js:813)
T0286 | 감염체 처치
↳ 문구 — `hud.stealthMode = false; hud.killLabel =` (js/main.js:819)
T0287 | 세계 수호 · 멀티
↳ 화면 문구 — `$('modeLabel').textContent =` (js/main.js:821)
T0288 | 분대와 함께 작전 지역으로…
↳ 로딩 문구 — `bar(0.05,` (js/main.js:827)
T0289 | 감염체 정보 받는 중…
↳ 로딩 문구 — `bar(0.15,` (js/main.js:828)
T0290 | 수송기 준비 중… 
↳ 로딩 문구 — `e.root, scene, true]], (k) => bar(0.3 + k * 0.4,` (js/main.js:829)
T0291 | 부대 배치 중…
↳ 로딩 문구 — `bar(0.75,` (js/main.js:830)
T0292 | 작전 지도 준비 중…
↳ 로딩 문구 — `et i = 0; i < 6; i++) { bar(0.75 + i / 6 * 0.25,` (js/main.js:835)
T0293 | 완료
↳ 로딩 문구 — `bar(1,` (js/main.js:836)
T0294 | 작전을 시작하지 못했습니다: 
↳ 화면 알림 — `coop.open(); hud.toast(` (js/main.js:843)
T0295 | 감염체 처치
↳ 문구 — `'zombie'; hud.killLabel = variant === 'zombie' ?` (js/main.js:871)
T0296 | 적 처치
↳ 문구 — `ud.killLabel = variant === 'zombie' ? '감염체 처치' :` (js/main.js:871)
T0297 | 작전 지역으로 이동 중…
↳ 로딩 문구 — `bar(0.05,` (js/main.js:881)
T0298 | 감염체 정보 받는 중…
↳ 로딩 문구 — `if (variant === 'zombie') { bar(0.15,` (js/main.js:882)
T0299 | 수송기 준비 중… 
↳ 로딩 문구 — `e.root, scene, true]], (k) => bar(0.3 + k * 0.4,` (js/main.js:883)
T0300 | 부대 배치 중…
↳ 로딩 문구 — `bar(0.75,` (js/main.js:884)
T0301 | 하던 자리로 돌아가는 중…
↳ 로딩 문구 — `et i = 0; i < 6; i++) { bar(0.75 + i / 6 * 0.25,` (js/main.js:892)
T0302 | 완료
↳ 로딩 문구 — `bar(1,` (js/main.js:893)
T0303 | 작전 지도 준비 중…
↳ 로딩 문구 — `et i = 0; i < 6; i++) { bar(0.75 + i / 6 * 0.25,` (js/main.js:896)
T0304 | 완료
↳ 로딩 문구 — `bar(1,` (js/main.js:897)
T0305 | 표적 처치
↳ 문구 — `hud.killLabel =` (js/main.js:908)
T0306 | 사격장
↳ 제목 — `prep.open({ title:` (js/main.js:911)
T0307 | 연습할 장비를 고르세요
↳ 부제 — `prep.open({ title: '사격장', sub:` (js/main.js:911)
T0308 | 로비
↳ 제목 — `.open({ title: '사격장', sub: '연습할 장비를 고르세요', back:` (js/main.js:911)
T0309 | 사격장 들어가기
↳ 제목 — `tle: '사격장', sub: '연습할 장비를 고르세요', back: '로비', go:` (js/main.js:911)
T0310 | 훈련소 준비 중…
↳ 화면 문구 — `ound(k * 100) + '%'; $('loadText').textContent =` (js/main.js:935)
T0311 | 감염체 처치
↳ 문구 — `hud.killLabel =` (js/main.js:945)
T0312 | 훈련 완료
↳ 문구 — `tutScreen({ tag:` (js/main.js:956)
T0313 | 기본 훈련을 마쳤습니다
↳ 제목 — `tutScreen({ tag: '훈련 완료', title:` (js/main.js:956)
T0314 | 이제 계정을 만들면 레벨 · 재화 · 산 장비가 저장되고, 다른 기기에서도 이어서 할 수 있습니다. 지금 만들지 않아도 설정에서 언제든 만들 수 있습니다.
↳ 제목 — `ag: '훈련 완료', title: '기본 훈련을 마쳤습니다', text: need ?` (js/main.js:956)
T0315 | 로비에서 작전을 고르세요. 훈련은 설정에서 언제든 다시 할 수 있습니다.
↳ 제목 — ` 이어서 할 수 있습니다. 지금 만들지 않아도 설정에서 언제든 만들 수 있습니다.' :` (js/main.js:956)
T0316 | 계정 만들기
↳ 문구 — `btns: need ? [{ t:` (js/main.js:957)
T0317 | 나중에
↳ 문구 — ` go: () => { tutNext = 'acct'; quit(); } }, { t:` (js/main.js:957)
T0318 | 로비로
↳ 문구 — ` () => { tutNext = 'later'; quit(); } }] : [{ t:` (js/main.js:957)
T0319 | 걸린 시간 ${Math.floor(s / 60)}분 ${s % 60}초 · 감염체 처치 ${stats.kills}
↳ 문구 — `1, stats.hits / stats.shots) * 100) : 0, out = [` (js/main.js:963)
T0320 | 명중률 ${acc}% · 포복 구간 재시도 ${course.fails}번
↳ 문구 — `r(s / 60)}분 ${s % 60}초 · 감염체 처치 ${stats.kills}',` (js/main.js:963)
T0321 | 첫 수료 보상: 킬 크레딧 ${GRAD.credits} · 경험치 ${GRAD.xp}
↳ 문구 — `s; account.award(GRAD.xp); eco.save(); out.push(` (js/main.js:964)
T0322 | 훈련소
↳ 제목 — `tutScreen({ tag: 'CAMP STONE MESA', title:` (js/main.js:972)
T0323 | 하던 훈련을 이어서 할 수 있습니다.
↳ 제목 — `tag: 'CAMP STONE MESA', title: '훈련소', text: at ?` (js/main.js:972)
T0324 | 정문에서 교관이 기다리고 있습니다.
↳ 제목 — `itle: '훈련소', text: at ? '하던 훈련을 이어서 할 수 있습니다.' :` (js/main.js:972)
T0325 | 이어서 하기
↳ 제목 — `있습니다.' : '정문에서 교관이 기다리고 있습니다.', btns: [{ t: at ?` (js/main.js:972)
T0326 | 훈련 시작
↳ 제목 — `문에서 교관이 기다리고 있습니다.', btns: [{ t: at ? '이어서 하기' :` (js/main.js:972)
T0327 | 처음부터
↳ 제목 — `ue, go: (p) => start('tut', p) }, ...(at ? [{ t:` (js/main.js:972)
T0328 | 로비로
↳ 제목 — `} catch (e) {} start('tut', p); } }] : []), { t:` (js/main.js:972)
T0329 | 현장 진압 훈련
↳ 제목 — `tutScreen({ tag: 'TASK FORCE 09', title:` (js/main.js:989)
T0330 | 하던 훈련을 이어서 할 수 있습니다.
↳ 제목 — `: 'TASK FORCE 09', title: '현장 진압 훈련', text: at ?` (js/main.js:989)
T0331 | 현장 진압은 용의자와 민간인이 섞여 있는 건물에 들어가 모두 확보하는 작전입니다. 쏘기 전에 외치는 것이 기본입니다. 실제 작전에 나가기 전에 훈련장을 한 바퀴 돕니다.
↳ 제목 — ` '현장 진압 훈련', text: at ? '하던 훈련을 이어서 할 수 있습니다.' :` (js/main.js:989)
T0332 | 실탄 사격장 · 엄폐와 기울이기 · 암실 표적 식별
↳ 제목 — `실제 작전에 나가기 전에 훈련장을 한 바퀴 돕니다.', list: at ? [] : [` (js/main.js:989)
T0333 | 문 열기와 부수기 · 섬광탄 · 민간인과 용의자 다루기
↳ 제목 — `list: at ? [] : ['실탄 사격장 · 엄폐와 기울이기 · 암실 표적 식별',` (js/main.js:989)
T0334 | 교전 규칙 · 부상 치료 · 킬하우스 최종 시험
↳ 제목 — `기 · 암실 표적 식별', '문 열기와 부수기 · 섬광탄 · 민간인과 용의자 다루기',` (js/main.js:989)
T0335 | 이어서 하기
↳ 문구 — `btns: [{ t: at ?` (js/main.js:990)
T0336 | 훈련 시작
↳ 문구 — `btns: [{ t: at ? '이어서 하기' :` (js/main.js:990)
T0337 | 처음부터
↳ 문구 — `' : '훈련 시작', primary: true, go }, ...(at ? [{ t:` (js/main.js:990)
T0338 | 건너뛰고 현장 진압으로
↳ 문구 — `UT_ATR); } catch (e) {} go(p2); } }] : []), { t:` (js/main.js:990)
T0339 | 훈련장 준비 중…
↳ 화면 문구 — `style.width = '60%'; $('loadText').textContent =` (js/main.js:996)
T0340 | 현장 진압 훈련
↳ 화면 문구 — `= input.lookDY = 0; $('modeLabel').textContent =` (js/main.js:1004)
T0341 | 최종 시험 · 등급 ${R.grade}
↳ 문구 — `tutScreen({ tag: R ?` (js/main.js:1010)
T0342 | 훈련 완료
↳ 문구 — `tutScreen({ tag: R ? '최종 시험 · 등급 ${R.grade}' :` (js/main.js:1010)
T0343 | 현장 진압 훈련을 마쳤습니다
↳ 제목 — `g: R ? '최종 시험 · 등급 ${R.grade}' : '훈련 완료', title:` (js/main.js:1010)
T0344 | 훈련은 설정에서 언제든 다시 할 수 있습니다.
↳ 문구 — `ade}' : '훈련 완료', title: '현장 진압 훈련을 마쳤습니다', text:` (js/main.js:1010)
T0345 | 점수 ${R.total} · 걸린 시간 ${Math.floor(R.time / 60)}분 ${R.time % 60}초
↳ 문구 — `list: R ? [` (js/main.js:1011)
T0346 | 용의자 ${q.susN}명: 체포 ${q.arrested + q.incap} · 사살 ${q.killed}
↳ 문구 — `시간 ${Math.floor(R.time / 60)}분 ${R.time % 60}초',` (js/main.js:1011)
T0347 | 민간인 ${q.safe}/${q.civN}명 확보
↳ 문구 — `명: 체포 ${q.arrested + q.incap} · 사살 ${q.killed}',` (js/main.js:1011)
T0348 | 부당한 무력 사용 ${R.events.length}건 (${bad}점)
↳ 문구 — `'민간인 ${q.safe}/${q.civN}명 확보', R.events.length ?` (js/main.js:1011)
T0349 | 부당한 무력 사용 없음
↳ 문구 — `th ? '부당한 무력 사용 ${R.events.length}건 (${bad}점)' :` (js/main.js:1011)
T0350 | 최종 시험은 건너뛰었습니다
↳ 문구 — `events.length}건 (${bad}점)' : '부당한 무력 사용 없음'] : [` (js/main.js:1011)
T0351 | 현장 진압 시작
↳ 문구 — `btns: [{ t:` (js/main.js:1012)
T0352 | 시험 다시 보기
↳ 문구 — `idUrl(getRaidMap(), T ? 'touch' : p2); } }, { t:` (js/main.js:1012)
T0353 | 로비로
↳ 문구 — ` raidTutRun(T ? 'touch' : p2, 'exam'); } }, { t:` (js/main.js:1012)
T0354 | 환영합니다, 신입 대원
↳ 제목 — `tutScreen({ tag: 'TASK FORCE 09', title:` (js/main.js:1017)
T0355 | 작전에 나가기 전에 훈련소 캠프 스톤 메사에서 기본 훈련을 받습니다. 한 단계씩 따라 하면 되고, 아는 단계는 건너뛸 수 있습니다.
↳ 문구 — `g: 'TASK FORCE 09', title: '환영합니다, 신입 대원', text:` (js/main.js:1017)
T0356 | 장애물 코스 · 실탄 포복 · 부상 치료
↳ 제목 — `니다. 한 단계씩 따라 하면 되고, 아는 단계는 건너뛸 수 있습니다.', list: [` (js/main.js:1017)
T0357 | 권총과 소총 · 수류탄 · 살아 있는 감염체
↳ 제목 — `는 건너뛸 수 있습니다.', list: ['장애물 코스 · 실탄 포복 · 부상 치료',` (js/main.js:1017)
T0358 | 공중 지원 · 증원 · 기관총 투하 · 최종 시험
↳ 제목 — `코스 · 실탄 포복 · 부상 치료', '권총과 소총 · 수류탄 · 살아 있는 감염체',` (js/main.js:1017)
T0359 | 훈련 시작
↳ 문구 — `btns: [{ t:` (js/main.js:1018)
T0360 | 건너뛰기
↳ 문구 — `mary: true, go: (pt) => start('tut', pt) }, { t:` (js/main.js:1018)
T0361 | 이미 계정이 있음
↳ 문구 — `, pt) }, { t: '건너뛰기', go: () => skip('') }, { t:` (js/main.js:1018)
T0362 | 표적 처치
↳ 문구 — `hud.killLabel =` (js/main.js:1027)
T0363 | 방장에게서 작전 정보를 받는 중…
↳ 화면 문구 — `style.width = '40%'; $('loadText').textContent =` (js/main.js:1042)
T0364 | 일어남 — 치료 주사기로 회복하세요
↳ 화면 알림 — `) { injuries.reset(); audio.pickup(); hud.toast(` (js/main.js:1063)
T0365 | 쓰러짐
↳ 문구 — `const t = m.st === 'down' ? [` (js/main.js:1072)
T0366 | ${h.name} 이(가) 일으키는 중
↳ 문구 — `const t = m.st === 'down' ? ['쓰러짐', h ?` (js/main.js:1072)
T0367 | 동료가 다가와 일으켜 줄 수 있습니다
↳ 문구 — `= 'down' ? ['쓰러짐', h ? '${h.name} 이(가) 일으키는 중' :` (js/main.js:1072)
T0368 | ${sp.name} 관전 중
↳ 문구 — `} 이(가) 일으키는 중' : '동료가 다가와 일으켜 줄 수 있습니다'] : [sp ?` (js/main.js:1072)
T0369 | 전투 불능
↳ 문구 — `가 다가와 일으켜 줄 수 있습니다'] : [sp ? '${sp.name} 관전 중' :` (js/main.js:1072)
T0370 | ${T ? '오른쪽 버튼' : '클릭 · F'}: 다음 동료
↳ 문구 — `ame} 관전 중' : '전투 불능', sp ? cr.ups().length > 1 ?` (js/main.js:1072)
T0371 | 작전이 끝날 때까지 지켜봅니다
↳ 문구 — `ngth > 1 ? '${T ? '오른쪽 버튼' : '클릭 · F'}: 다음 동료' :` (js/main.js:1072)
T0372 | 볼 수 있는 동료가 없습니다
↳ 문구 — `쪽 버튼' : '클릭 · F'}: 다음 동료' : '작전이 끝날 때까지 지켜봅니다' :` (js/main.js:1072)
T0373 | 멀티 방 ${coop.net.code}
↳ 이름 — `room', code: coop.net.code, did: coop.did, name:` (js/main.js:1094)
T0374 | 현장 진압 · ${opName(SEED)}
↳ 이름 — `eturn { ...base, mode: 'raid', ph: 'plan', name:` (js/main.js:1100)
T0375 | 현장 진압 · ${opName(SEED)}
↳ 이름 — `return { ...base, mode: 'raid', ph: 'run', name:` (js/main.js:1102)
T0376 | 좀비 작전 · ${opRun.m.free ? '' : missionPlace(opRun.m) + ' · '}${strike.op?.name || ''}
↳ 이름 — `const b2 = { ...base, mode: 'pvez', name:` (js/main.js:1105)
T0377 | 사격장
↳ 이름 — `eturn { ...base, mode: 'range', ph: 'run', name:` (js/main.js:1110)
T0378 | 이어서 하기
↳ 제목 — `$('pauseTitle').textContent =` (js/main.js:1127)
T0379 | 게임이 갑자기 끊겨 마지막 상태로 되돌렸습니다.<br>지금은 멈춰 있습니다. 준비되면 <b>계속하기</b>를 누르세요.
↳ 화면 문구 — `$('pauseNote').innerHTML =` (js/main.js:1128)
T0380 | <br>메모리가 모자라 이번 접속만 화질을 낮췄습니다.
↳ 화면 문구 — `춰 있습니다. 준비되면 <b>계속하기</b>를 누르세요.' + (sessionLow ?` (js/main.js:1128)
T0381 | 처치
↳ 문구 — `hud.killLabel =` (js/main.js:1160)
T0382 | ${E.name}으로 진입 — 
↳ 화면 알림 — `hud.toast(` (js/main.js:1171)
T0383 | 행동 버튼: 외치기 · 문 · 수갑(길게) · 보고 · 회수 / 문 앞 램 · ◀ ▶ 기울이기 · 손전등
↳ 화면 알림 — `me}으로 진입 — ' + (pt === 'touch' || pt === 'pen' ?` (js/main.js:1171)
T0384 | F: 외치기 · 문 · 수갑(길게) · 보고 · 회수 / G 배터링 램 · Q/E 기울이기 · T 손전등
↳ 화면 알림 — `문 · 수갑(길게) · 보고 · 회수 / 문 앞 램 · ◀ ▶ 기울이기 · 손전등' :` (js/main.js:1171)
T0385 | 쓰러진 채 나갔던 작전 — 이번 판은 관전합니다
↳ 화면 알림 — ` && cr.late) { cr.goDown(); cr.out(); hud.toast(` (js/main.js:1172)
T0386 | 쓰러짐 — 이 단계부터 다시
↳ 화면 알림 — `eapons.refill(); if (!rCourse.died()) hud.toast(` (js/main.js:1178)
T0387 | 작전 실패
↳ 제목 — `$('deadTitle').textContent =` (js/main.js:1181)
T0388 | 대원이 쓰러졌습니다.
↳ 제목 — `xtContent = '작전 실패'; $('deadText').textContent =` (js/main.js:1181)
T0389 | 결과 보고로 넘어갑니다…
↳ 화면 문구 — `$('deadNote').textContent =` (js/main.js:1182)
T0390 | 대원 사망
↳ 문구 — `const why2 = { dead:` (js/main.js:1192)
T0391 | 분대 전원 쓰러짐
↳ 문구 — `const why2 = { dead: '대원 사망', down:` (js/main.js:1192)
T0392 | 철수 — 건물을 확보하지 못함
↳ 문구 — `hy2 = { dead: '대원 사망', down: '분대 전원 쓰러짐', abort:` (js/main.js:1192)
T0393 | 인질 사망
↳ 문구 — `own: '분대 전원 쓰러짐', abort: '철수 — 건물을 확보하지 못함', ok:` (js/main.js:1192)
T0394 | 어린이를 연달아 쏨
↳ 문구 — `사망', kid: (cr.on ? '${cr.nameOf(by)} · ' : '') +` (js/main.js:1192)
T0395 | 일시정지
↳ 제목 — `t').hidden = true; $('pauseTitle').textContent =` (js/main.js:1218)
T0396 | 같이 하는 중이라 작전은 계속 진행됩니다.
↳ 화면 문구 — `e').hidden = false; $('pauseNote').textContent =` (js/main.js:1219)
T0397 | 닫기
↳ 문구 — `if (AAR.pending) AAR.run(` (js/main.js:1252)
T0398 | 전체화면 끄기
↳ 화면 문구 — `ectorAll('.fsLabel')) b.textContent = isFull() ?` (js/main.js:1275)
T0399 | 전체화면
↳ 화면 문구 — `sLabel')) b.textContent = isFull() ? '전체화면 끄기' :` (js/main.js:1275)
T0400 | 위쪽 <b>공유 버튼</b>(네모 위 화살표) → <b>홈 화면에 추가</b> → 홈 화면의 CITY FRONT 아이콘으로 실행
↳ 화면 문구 — `if (device.isIOS) $('a2hsHow').innerHTML =` (js/main.js:1283)
T0401 | 다른 임무 고르기
↳ 문구 — `{ audio.init(); const pt = e.pointerType; leave(` (js/main.js:1307)
T0402 | 로비로
↳ 화면 문구 — `e' && stats.kills) grant('range', stats); leave(` (js/main.js:1308)
T0403 | 로비에서 할 수 있음
↳ 화면 문구 — `' + k].input, t = b.textContent; b.textContent =` (js/main.js:1314)
T0404 | 쓰러짐 ${Math.ceil(m.bleed)}
↳ 문구 — ` 'up' && m.here) ? null : m.st === 'down' ? { t:` (js/main.js:1334)
T0405 | 전투 불능
↳ 문구 — `il(m.bleed)}', c: 'dn' } : m.st === 'out' ? { t:` (js/main.js:1334)
T0406 | 신호 없음
↳ 문구 — `m.st === 'out' ? { t: '전투 불능', c: 'out' } : { t:` (js/main.js:1334)
T0407 | 프롤로그 1
↳ 문구 — `{ id: 'p1', no:` (js/main.js:1350)
T0408 | 해로 크릭
↳ 제목 — `{ id: 'p1', no: '프롤로그 1', title:` (js/main.js:1350)
T0409 | 버지니아주 해로 크릭 // 05:52
↳ 부제 — `{ id: 'p1', no: '프롤로그 1', title: '해로 크릭', sub:` (js/main.js:1350)
T0410 | 갓 임관한 레이스 소위가 부소대장 헤이즈 중사와 함께 2소대를 이끌고 첫 전투에 나선다. 여덟 시까지 본대가 지나갈 길을 열어야 한다. 돌아올 거라고 생각하는 사람은 아무도 없다.
↳ 설명 — `버지니아주 해로 크릭 // 05:52', img: 'camp_p1.jpg', desc:` (js/main.js:1350)
T0411 | 주인공
↳ 제목 — `갈 길을 열어야 한다. 돌아올 거라고 생각하는 사람은 아무도 없다.', foot: [[` (js/main.js:1350)
T0412 | 레이스 소위
↳ 제목 — `어야 한다. 돌아올 거라고 생각하는 사람은 아무도 없다.', foot: [['주인공',` (js/main.js:1350)
T0413 | 인원
↳ 제목 — `고 생각하는 사람은 아무도 없다.', foot: [['주인공', '레이스 소위'], [` (js/main.js:1350)
T0414 | 1명
↳ 제목 — `는 사람은 아무도 없다.', foot: [['주인공', '레이스 소위'], ['인원',` (js/main.js:1350)
T0415 | 프롤로그 2
↳ 문구 — `{ id: 'p2', no:` (js/main.js:1351)
T0416 | 준비 중
↳ 제목 — `{ id: 'p2', no: '프롤로그 2', title:` (js/main.js:1351)
T0417 | 다음 업데이트
↳ 부제 — `{ id: 'p2', no: '프롤로그 2', title: '준비 중', sub:` (js/main.js:1351)
T0418 | 니콜 소령의 팀. 다음 업데이트에서 이어집니다.
↳ 설명 — `: '다음 업데이트', img: 'mis_x.jpg', soon: true, desc:` (js/main.js:1351)
T0419 | 처치 ${b.kills} · 명중률 ${b.acc}%
↳ 문구 — `if (b) parts.push(` (js/main.js:1355)
T0420 | 이 기기 최고 기록: ${parts.join(' / ')}
↳ 화면 문구 — `$('bestLine').textContent = parts.length ?` (js/main.js:1356)
T0421 | 게스트 · 로그인
↳ 화면 문구 — `extContent = account.user ? account.user.email :` (js/main.js:1360)
T0422 | 내 계정
↳ 화면 문구 — `trls['@acct'].input.textContent = account.user ?` (js/main.js:1360)
T0423 | 만들기 · 로그인
↳ 화면 문구 — `ct'].input.textContent = account.user ? '내 계정' :` (js/main.js:1360)
T0424 | <div class="pfTop"><i class="pfAv"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg><u></u></i><div class="pfId"><b>${account.callsign}</b><span>LV. ${L.lv}${account.stateShort}</span></div></div>\n      <div class="pfXp"><div class="pfBar"><span style="width:${Math.round(L.frac * 100)}%"></span></div><em>${lvLine(L).replace(/^Lv \d+ · /, '')}</em></div>\n      <div class="pfRow"><span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>캠페인 ${done}/${CH.length} 완료</span></div>
↳ 화면 문구 — `$('clProfile').innerHTML =` (js/main.js:1361)
T0425 | 준비 중
↳ 문구 — `(), st = chState(c), R = $('chRow'), N = { soon:` (js/main.js:1388)
T0426 | 진행 중
↳ 문구 — `te(c), R = $('chRow'), N = { soon: '준비 중', cont:` (js/main.js:1388)
T0427 | 완료
↳ 문구 — `chRow'), N = { soon: '준비 중', cont: '진행 중', done:` (js/main.js:1388)
T0428 | 준비 중
↳ 화면 문구 — `$('clStartT').textContent = c.soon ?` (js/main.js:1393)
T0429 | 이어서 하기 [SPACE]
↳ 화면 문구 — `.textContent = c.soon ? '준비 중' : st === 'cont' ?` (js/main.js:1393)
T0430 | 시작 [SPACE]
↳ 화면 문구 — `on ? '준비 중' : st === 'cont' ? '이어서 하기 [SPACE]' :` (js/main.js:1393)
T0431 | 다음 업데이트
↳ 화면 문구 — `작 [SPACE]'; $('clStartS').textContent = c.soon ?` (js/main.js:1393)
T0432 | ${c.no}부 · ${c.title}
↳ 화면 문구 — `$('clStartS').textContent = c.soon ? '다음 업데이트' :` (js/main.js:1393)
T0433 | <b>준비 중</b>  |  다음 업데이트에서 이어집니다
↳ 화면 문구 — `$('clCur').innerHTML = c.soon ?` (js/main.js:1394)
T0434 | SELECTED: <b>${c.no}부 · ${c.title}</b>  |  맵을 불러옵니다
↳ 화면 문구 — `L = c.soon ? '<b>준비 중</b>  |  다음 업데이트에서 이어집니다' :` (js/main.js:1394)
T0435 | 포트 그레이헤이븐 // 훈련
↳ 부제 — `range: { sub:` (js/main.js:1398)
T0436 | 가만히 있는 표적으로 사격과 조작을 연습합니다.
↳ 설명 — `range: { sub: '포트 그레이헤이븐 // 훈련', desc:` (js/main.js:1398)
T0437 | 맵
↳ 설명 — `련', desc: '가만히 있는 표적으로 사격과 조작을 연습합니다.', foot: [[` (js/main.js:1398)
T0438 | 포트 그레이헤이븐
↳ 설명 — `desc: '가만히 있는 표적으로 사격과 조작을 연습합니다.', foot: [['맵',` (js/main.js:1398)
T0439 | 표적
↳ 설명 — `으로 사격과 조작을 연습합니다.', foot: [['맵', '포트 그레이헤이븐'], [` (js/main.js:1398)
T0440 | 고정
↳ 설명 — `과 조작을 연습합니다.', foot: [['맵', '포트 그레이헤이븐'], ['표적',` (js/main.js:1398)
T0441 | 시간
↳ 설명 — `니다.', foot: [['맵', '포트 그레이헤이븐'], ['표적', '고정'], [` (js/main.js:1398)
T0442 | 제한 없음
↳ 설명 — ` foot: [['맵', '포트 그레이헤이븐'], ['표적', '고정'], ['시간',` (js/main.js:1398)
T0443 | 포트 그레이헤이븐 // PVE
↳ 부제 — `pve: { sub:` (js/main.js:1399)
T0444 | 수송기에서 낙하산으로 강하해 무장 병력의 거점을 무너뜨리고 헬기로 탈출하는 작전.
↳ 설명 — `포트 그레이헤이븐 // PVE', bdg: 'PvE', line: true, desc:` (js/main.js:1399)
T0445 | TF-09 가 무장 조직이 차지한 건물에 들어가 현장을 진압합니다. 먼저 한 번 외치고, 따르면 수갑. 안 따르거나, 적이 한 번이라도 쏘면 사살해도 됩니다. 몇 발만 맞아도 쓰러지니 문과 모퉁이를 천천히 여세요. 용의자는 작은 건물에 5~11명, 협동 권장 건물에 20명 이상.
↳ 설명 — `raid: { maps: true, sub: '', bdg: 'NEW', desc:` (js/main.js:1400)
T0446 | 조작
↳ 설명 — ` 용의자는 작은 건물에 5~11명, 협동 권장 건물에 20명 이상.', foot: [[` (js/main.js:1400)
T0447 | F 외치기 · 문 · 수갑 · 보고 · 회수 / G 배터링 램 / Q·E 기울이기 / T 손전등
↳ 설명 — ` 작은 건물에 5~11명, 협동 권장 건물에 20명 이상.', foot: [['조작',` (js/main.js:1400)
T0448 | 인원
↳ 설명 — `· 수갑 · 보고 · 회수 / G 배터링 램 / Q·E 기울이기 / T 손전등'], [` (js/main.js:1400)
T0449 | 1~4명 (멀티는 같이 하기)
↳ 설명 — `· 보고 · 회수 / G 배터링 램 / Q·E 기울이기 / T 손전등'], ['인원',` (js/main.js:1400)
T0450 | 미국 50개 주 // PVE
↳ 부제 — `pvez: { war: true, sub:` (js/main.js:1401)
T0451 | 작전 지도에서 주와 도시, 난이도, 임무를 고르고 낙하산으로 강하합니다. 몰려드는 감염체를 뚫고 목표를 끝낸 뒤 헬기로 탈출하세요. 한 작전의 임무를 이어서 깰수록 미션 토큰을 더 많이 줍니다.
↳ 설명 — ` true, sub: '미국 50개 주 // PVE', bdg: 'NEW', desc:` (js/main.js:1401)
T0452 | 멀티 // 시험판 M1
↳ 부제 — `coop: { sub:` (js/main.js:1402)
T0453 | 방을 만들고 6자리 코드로 친구를 불러 같은 맵을 함께 돌아다닙니다. 서로의 대원 · 움직임 · 조준 · 핑을 확인하는 시험 단계 (적 · 목표 없음).
↳ 설명 — `coop: { sub: '멀티 // 시험판 M1', bdg: 'MULTI', desc:` (js/main.js:1402)
T0454 | 인원
↳ 설명 — `움직임 · 조준 · 핑을 확인하는 시험 단계 (적 · 목표 없음).', foot: [[` (js/main.js:1402)
T0455 | 최대 4명
↳ 설명 — ` 조준 · 핑을 확인하는 시험 단계 (적 · 목표 없음).', foot: [['인원',` (js/main.js:1402)
T0456 | 맵
↳ 설명 — `는 시험 단계 (적 · 목표 없음).', foot: [['인원', '최대 4명'], [` (js/main.js:1402)
T0457 | 격리구역 7지구
↳ 설명 — `· 목표 없음).', foot: [['인원', '최대 4명'], ['맵', ZONE ?` (js/main.js:1402)
T0458 | 포트 발틱
↳ 설명 — `oot: [['인원', '최대 4명'], ['맵', ZONE ? '격리구역 7지구' :` (js/main.js:1402)
T0459 | 연결
↳ 설명 — ` '최대 4명'], ['맵', ZONE ? '격리구역 7지구' : '포트 발틱'], [` (js/main.js:1402)
T0460 | <span class="rs">${m.sub} · </span>${m.size} · ${m.feel} · 난이도 <b>${m.level}</b>${m.co ? ' · <b>협동 권장</b>' : ''}${b ? ` · 최고 <b>${b.grade}</b> ${b.total}점` : ''}
↳ 화면 문구 — `taset.rm === m.id); $('raidMapInfo').innerHTML =` (js/main.js:1409)
T0461 | 난이도
↳ 문구 — `const d = getDiff(), foot = I.war ? [[` (js/main.js:1410)
T0462 | 끝낸 작전
↳ 문구 — `t = I.war ? [['난이도', '${d} ${DIFFS[d].name}'], [` (js/main.js:1410)
T0463 | 인원
↳ 문구 — `reduce((n, k) => n + (eco.e.ops[k] >> 3), 0)], [` (js/main.js:1410)
T0464 | 1~4명
↳ 문구 — `e((n, k) => n + (eco.e.ops[k] >> 3), 0)], ['인원',` (js/main.js:1410)
T0465 | 작전 지도 [SPACE]
↳ 화면 문구 — `$('clStartT').textContent = I.war ?` (js/main.js:1411)
T0466 | 같이 하기 [SPACE]
↳ 화면 문구 — `t = I.war ? '작전 지도 [SPACE]' : opSel === 'coop' ?` (js/main.js:1411)
T0467 | 지역 · 난이도 · 임무 고르기
↳ 화면 문구 — `OY [SPACE]'; $('clStartS').textContent = I.war ?` (js/main.js:1411)
T0468 | 방 만들기 · 코드로 참가
↳ 화면 문구 — `I.war ? '지역 · 난이도 · 임무 고르기' : opSel === 'coop' ?` (js/main.js:1411)
T0469 | ${OPN[opSel]} 시작
↳ 화면 문구 — ` 임무 고르기' : opSel === 'coop' ? '방 만들기 · 코드로 참가' :` (js/main.js:1411)
T0470 | 사격장
↳ 문구 — `'raid', 'pvez', 'coop', 'range'], OPN = { range:` (js/main.js:1414)
T0471 | 세계 수호 · 병사
↳ 문구 — `z', 'coop', 'range'], OPN = { range: '사격장', pve:` (js/main.js:1414)
T0472 | 현장 진압
↳ 문구 — `, OPN = { range: '사격장', pve: '세계 수호 · 병사', raid:` (js/main.js:1414)
T0473 | 세계 수호
↳ 문구 — `: '사격장', pve: '세계 수호 · 병사', raid: '현장 진압', pvez:` (js/main.js:1414)
T0474 | 합동 정찰 · 같이 하기
↳ 문구 — `세계 수호 · 병사', raid: '현장 진압', pvez: '세계 수호', coop:` (js/main.js:1414)
T0475 | 작전 ${String(m.no).padStart(2, '0')} · ${m.title}
↳ 화면 문구 — `id === 'ops' ? OPN[opSel] : id === 'camp' ? (m ?` (js/main.js:1435)
T0476 | 캠페인
↳ 화면 문구 — `${String(m.no).padStart(2, '0')} · ${m.title}' :` (js/main.js:1435)
T0477 | 맵을 불러옵니다
↳ 화면 문구 — ` opSel !== 'pvez' && (CAMPUI || ZONE || RAID)) ?` (js/main.js:1435)
T0478 | 지역을 고르세요
↳ 화면 문구 — ` '맵을 불러옵니다' : opSel === 'pvez' && id === 'ops' ?` (js/main.js:1435)
T0479 | 매칭 대기 중
↳ 화면 문구 — ` opSel === 'pvez' && id === 'ops' ? '지역을 고르세요' :` (js/main.js:1435)
T0480 | SELECTED MODE: ${OPN[opSel]}${(opSel === 'pve' ? !CAMP : opSel === 'pvez' ? !ZONE : CAMPUI || ZONE) ? ' — 맵을 불러옵니다' : ''}
↳ 화면 문구 — `if (0) $('clCur').textContent = id === 'ops' ?` (js/main.js:1438)
T0481 | OPERATION BLACK TIDE — 캠페인 맵을 불러옵니다
↳ 문구 — `'0')} — ${m.title}${m.en ? ' · ' + m.en : ''}' :` (js/main.js:1439)
T0482 | STORE · 스토어
↳ 문구 — `{WEAPONS[SLOT_ORDER[0]].name}' : id === 'pass' ?` (js/main.js:1439)
T0483 | HANGAR · 격납고
↳ 문구 — `d === 'pass' ? 'STORE · 스토어' : id === 'hangar' ?` (js/main.js:1439)
T0484 | TASK FORCE 09 · 출격 대원: ${opById(settings.operator).name}
↳ 문구 — `TORE · 스토어' : id === 'hangar' ? 'HANGAR · 격납고' :` (js/main.js:1439)
T0485 | ${op.rank} ${op.rankEn}<br>역할: ${op.role}
↳ 화면 문구 — `$('odSub').innerHTML =` (js/main.js:1460)
T0486 | <div class="odStat">방어구<span style="grid-column:2/4;color:#fff;font-weight:700">${op.cls} (${op.clsEn})</span></div>
↳ 화면 문구 — `$('odStats').innerHTML =` (js/main.js:1462)
T0487 | 방어력
↳ 로딩 문구 — `+ bar(` (js/main.js:1463)
T0488 | 이동 속도
↳ 로딩 문구 — `어력', op.stats.armor, 200, op.stats.armor) + bar(` (js/main.js:1463)
T0489 | 스태미나 회복
↳ 로딩 문구 — `p.stats.speed - 350, 250, op.stats.speed) + bar(` (js/main.js:1463)
T0490 | 배경 및 인간사 ${b.hidden ? '▾' : '▴'}
↳ 화면 문구 — `.hidden = !b.hidden; $('odBioBtn').textContent =` (js/main.js:1473)
T0491 | 다음 업데이트에서 이어집니다
↳ 화면 알림 — `(); if (c.soon) { audio.hudBlip?.(0); hud.toast(` (js/main.js:1490)
T0492 | 동료 배낭에서 보급 꺼내기 · 남은 ${S.bn}
↳ 항목 이름 — `return { type: 'pve', label:` (js/main.js:1680)
T0493 | 손가락으로 끌기: 이동 · 두 손가락: 확대
↳ 화면 문구 — `; $('bmHint').textContent = uiMode === 'touch' ?` (js/main.js:1690)
T0494 | 우클릭 드래그·방향키: 이동 · 휠: 확대 · Tab/M: 닫기
↳ 화면 문구 — `iMode === 'touch' ? '손가락으로 끌기: 이동 · 두 손가락: 확대' :` (js/main.js:1690)
T0495 | 치료 주사기 · 남은 ${player.stims}
↳ 화면 알림 — `if (player.heal()) { audio.pickup(); hud.toast(` (js/main.js:1717)
T0496 | 치료 주사기가 없습니다 · 보급에서 채우세요
↳ 화면 알림 — ` if (!player.dead) hud.toast(player.stims <= 0 ?` (js/main.js:1718)
T0497 | 다친 곳이 없습니다
↳ 화면 알림 — `보급에서 채우세요' : player.health >= player.healthMax ?` (js/main.js:1718)
T0498 | 시점
↳ 문구 — `bike'); const nm = pveh.ride.v.kind === 'bike' ?` (js/main.js:1763)
T0499 | 좌석
↳ 문구 — ` const nm = pveh.ride.v.kind === 'bike' ? '시점' :` (js/main.js:1763)
T0500 | 제동
↳ 문구 — `const jn = pveh.ride.role === 'drive' ?` (js/main.js:1764)
T0501 | 점프
↳ 문구 — `const jn = pveh.ride.role === 'drive' ? '제동' :` (js/main.js:1764)
T0502 | 점프
↳ 문구 — `hidden = true; $('tJump').firstChild.nodeValue =` (js/main.js:1767)
T0503 | 시험용 지원 무기: ${WEAPONS[SUPPORT[i]].name} (3번) · 다시 E: 다음 무기
↳ 화면 알림 — `h) { weapons.giveSupport(SUPPORT[i]); hud.toast(` (js/main.js:1778)
T0504 | 지원 무기 반납 · 탄약 보급 완료
↳ 화면 알림 — `else { weapons.clearGear(); hud.toast(` (js/main.js:1779)
T0505 | 탄약 · 수류탄 · 주사기 · 방탄 보급 완료
↳ 화면 알림 — `or = player.armorMax; audio.pickup(); hud.toast(` (js/main.js:1781)
T0506 | 다음
↳ 상호작용·항목 이름 — `' && uiMode === 'touch' && cr.ups().length > 1 ?` (js/main.js:1852)
T0507 | 제압
↳ 문구 — `t || tdTarget || vPrompt) { const t = tdTarget ?` (js/main.js:1855)
T0508 | 놓기
↳ 문구 — `t ? '제압' : !it ? (pveh.ride ? pveh.ride.v.post ?` (js/main.js:1855)
T0509 | 내리기
↳ 문구 — `' : !it ? (pveh.ride ? pveh.ride.v.post ? '놓기' :` (js/main.js:1855)
T0510 | 잡기
↳ 문구 — `h.ride.v.post ? '놓기' : '내리기' : vPrompt.includes(` (js/main.js:1855)
T0511 | 잡기
↳ 문구 — `v.post ? '놓기' : '내리기' : vPrompt.includes('잡기') ?` (js/main.js:1855)
T0512 | 타기
↳ 문구 — `? '놓기' : '내리기' : vPrompt.includes('잡기') ? '잡기' :` (js/main.js:1855)
T0513 | 보급
↳ 문구 — `? '잡기' : '타기') : it.act || (it.type === 'ammo' ?` (js/main.js:1855)
T0514 | 조작
↳ 문구 — `: '타기') : it.act || (it.type === 'ammo' ? '보급' :` (js/main.js:1855)
T0515 | 앉기
↳ 문구 — `{ const t = [` (js/main.js:1857)
T0516 | 앉음
↳ 문구 — `{ const t = ['앉기',` (js/main.js:1857)
T0517 | 엎드림
↳ 문구 — `{ const t = ['앉기', '앉음',` (js/main.js:1857)
T0518 | 램
↳ 문구 — ` 0 : Math.ceil(weapons.stakeCd()), t = raid.on ?` (js/main.js:1911)
T0519 | 초
↳ 문구 — `eapons.stakeCd()), t = raid.on ? '램' : cd ? cd +` (js/main.js:1911)
T0520 | 맨손 제압
↳ 상호작용·항목 이름 — `dt, { player, weapons, stats, prompt: tdTarget ?` (js/main.js:1912)
T0521 | 탄약 보급
↳ 상호작용·항목 이름 — `d.prompt(uiMode === 'touch') : it ? (it.label ||` (js/main.js:1912)
T0522 | ${c.clear != null ? '철수까지 ' + Math.ceil(c.clear) + '초 · ' : ''}보고 ${c.rep}/${Math.max(c.met, c.rep)} · 무기 ${c.wep.got}/${c.wep.seen} · 수갑 ${c.cuffs} · ${fmtT(people.time)}
↳ 문구 — `ounts(), leftC = c.left - c.leftS - c.leftK, t =` (js/main.js:1914)
T0523 | 전사
↳ 제목 — `$('deadTitle').textContent =` (js/main.js:1924)
T0524 | 남은 증원 ${strike.lives}
↳ 화면 문구 — `$('deadText').textContent =` (js/main.js:1925)
T0525 | 동료가 증원(↑↓→←↑)을 부르면 그 자리로 다시 투입합니다 · 모두 쓰러지면 자동 투입
↳ 화면 문구 — `Note').textContent = cs.on ? (cs.othersAlive() ?` (js/main.js:1926)
T0526 | 분대 전원이 쓰러짐 — 잠시 후 다시 투입합니다…
↳ 화면 문구 — `증원(↑↓→←↑)을 부르면 그 자리로 다시 투입합니다 · 모두 쓰러지면 자동 투입' :` (js/main.js:1926)
T0527 | 잠시 후 수송기에서 낙하산으로 다시 투입합니다…
↳ 화면 문구 — `두 쓰러지면 자동 투입' : '분대 전원이 쓰러짐 — 잠시 후 다시 투입합니다…') :` (js/main.js:1926)
T0528 | 잠시 후 다시 시작합니다…
↳ 화면 문구 — `$('deadNote').textContent =` (js/main.js:1932)
T0529 | 적에게 당했습니다.
↳ 문구 — `const cause = player.lastCause === 'enemy' ?` (js/main.js:1933)
T0530 | 자기 수류탄에 당했습니다.
↳ 문구 — ` = player.lastCause === 'enemy' ? '적에게 당했습니다.' :` (js/main.js:1933)
T0531 | 전사
↳ 제목 — `$('deadTitle').textContent = btns ?` (js/main.js:1935)
T0532 | 사망
↳ 제목 — `$('deadTitle').textContent = btns ? '전사' :` (js/main.js:1935)
T0533 | ${cause} 마지막 체크포인트에서 다시 시작할 수 있습니다.
↳ 화면 문구 — `$('deadText').textContent = camp ?` (js/main.js:1936)
T0534 | 체크포인트에서 다시
↳ 화면 문구 — `$('btnRetry').textContent = camp ?` (js/main.js:1938)
T0535 | 다시 하기
↳ 화면 문구 — `('btnRetry').textContent = camp ? '체크포인트에서 다시' :` (js/main.js:1938)
T0536 | 이어서 하기
↳ 제목 — `te === 'paused') { $('pauseTitle').textContent =` (js/main.js:2083)
T0537 | 그래픽이 잠깐 끊겨 멈춰 두었습니다.<br>준비되면 <b>계속하기</b>를 누르세요.
↳ 제목 — `ote').hidden = false; $('pauseNote').innerHTML =` (js/main.js:2083)
T0538 | 화면 오류로 빛 번짐 효과를 껐습니다
↳ 화면 알림 — `pose(); post.mode = null; resize(); hud.toast?.(` (js/main.js:2095)
T0539 | 프레임 유지를 위해 빛 번짐 효과를 껐습니다
↳ 화면 알림 — `hud.toast?.(autoTier === 1 ?` (js/main.js:2111)
T0540 | 프레임 유지를 위해 그림자를 껐습니다
↳ 화면 알림 — `?.(autoTier === 1 ? '프레임 유지를 위해 빛 번짐 효과를 껐습니다' :` (js/main.js:2111)
T0541 | 텍스처·소리 받는 중…
↳ 로딩 문구 — `await loadStep(0.9,` (js/main.js:2129)
T0542 | 그래픽 준비 중… 
↳ 화면 문구 — ` * 0.1) * 100 + '%'; $('loadText').textContent =` (js/main.js:2134)
T0543 | 튜토리얼 준비 중…
↳ 로딩 문구 — `await loadStep(1,` (js/main.js:2144)
T0544 | 튜토리얼 준비 중…
↳ 로딩 문구 — `await loadStep(1, firstTut ?` (js/main.js:2147)
T0545 | 완료
↳ 로딩 문구 — `await loadStep(1, firstTut ? '튜토리얼 준비 중…' :` (js/main.js:2147)
T0546 | 불러오기 실패: 
↳ 화면 문구 — `$('loadText').textContent =` (js/main.js:2217)
T0547 |  (Safari 16.4 이상 / 최신 크롬이 필요합니다)
↳ 화면 문구 — `nt = '불러오기 실패: ' + (err && err.message || err) +` (js/main.js:2217)

## js/ui/menu.js
_설정 화면 (항목 이름·설명)_

T0548 | 게임
↳ 문구 — `{ group:` (js/ui/menu.js:6)
T0549 | 적 난이도 (현장 진압 · 캠페인)
↳ 항목 이름 — `{ k: 'difficulty', label:` (js/ui/menu.js:7)
T0550 | 쉬움
↳ 상호작용·항목 이름 — `장 진압 · 캠페인)', type: 'select', options: [['easy',` (js/ui/menu.js:7)
T0551 | 보통
↳ 상호작용·항목 이름 — `: 'select', options: [['easy', '쉬움'], ['normal',` (js/ui/menu.js:7)
T0552 | 어려움
↳ 상호작용·항목 이름 — `ons: [['easy', '쉬움'], ['normal', '보통'], ['hard',` (js/ui/menu.js:7)
T0553 | 적의 명중률, 반응 속도, 사격 빈도, 시야 거리가 달라집니다.
↳ 설명 — `note:` (js/ui/menu.js:8)
T0554 | 조작
↳ 문구 — `{ group:` (js/ui/menu.js:10)
T0555 | 조작 모드
↳ 항목 이름 — `{ k: 'controlMode', label:` (js/ui/menu.js:11)
T0556 | 자동 (입력에 따라)
↳ 상호작용·항목 이름 — `bel: '조작 모드', type: 'select', options: [['auto',` (js/ui/menu.js:11)
T0557 | 키보드 전용
↳ 상호작용·항목 이름 — ` options: [['auto', '자동 (입력에 따라)'], ['keyboard',` (js/ui/menu.js:11)
T0558 | 키보드 + 터치 보조
↳ 상호작용·항목 이름 — `동 (입력에 따라)'], ['keyboard', '키보드 전용'], ['hybrid',` (js/ui/menu.js:11)
T0559 | 터치 전용
↳ 상호작용·항목 이름 — ` '키보드 전용'], ['hybrid', '키보드 + 터치 보조'], ['touch',` (js/ui/menu.js:11)
T0560 | 자동: 키보드만 쓰면 버튼 숨김, 터치하면 버튼 표시, 둘 다 쓰면 사격·조준 버튼만 표시
↳ 설명 — `note:` (js/ui/menu.js:12)
T0561 | 키보드 회전 속도 (J / ;)
↳ 항목 이름 — `{ k: 'keyTurnSpeed', label:` (js/ui/menu.js:13)
T0562 | 터치 시점 감도
↳ 항목 이름 — `{ k: 'touchSens', label:` (js/ui/menu.js:14)
T0563 | 마우스 감도
↳ 항목 이름 — `{ k: 'mouseSens', label:` (js/ui/menu.js:15)
T0564 | 조준 보정
↳ 문구 — `{ group:` (js/ui/menu.js:17)
T0565 | 자동 상하 조준
↳ 항목 이름 — `{ k: 'autoPitch', label:` (js/ui/menu.js:18)
T0566 | 정면의 표적 높이로 시점을 자동으로 맞춥니다. 마우스로 조준하면 꺼집니다.
↳ 설명 — `Pitch', label: '자동 상하 조준', type: 'toggle', note:` (js/ui/menu.js:18)
T0567 | 조준 자석 강도
↳ 항목 이름 — `{ k: 'aimAssist', label:` (js/ui/menu.js:19)
T0568 | 자동 사격
↳ 항목 이름 — `{ k: 'autoFire', label:` (js/ui/menu.js:20)
T0569 | 조준점에 표적이 들어오면 자동으로 쏩니다.
↳ 설명 — `autoFire', label: '자동 사격', type: 'toggle', note:` (js/ui/menu.js:20)
T0570 | 사격 시 자동 정조준
↳ 항목 이름 — `{ k: 'fireAds', label:` (js/ui/menu.js:21)
T0571 | 사격 버튼을 누르는 동안 자동으로 정조준합니다. 조준 버튼을 따로 누를 필요가 없습니다.
↳ 설명 — `ds', label: '사격 시 자동 정조준', type: 'toggle', note:` (js/ui/menu.js:21)
T0572 | 터치 화면
↳ 문구 — `{ group:` (js/ui/menu.js:23)
T0573 | 이동 조이스틱
↳ 항목 이름 — `{ k: 'joystick', label:` (js/ui/menu.js:24)
T0574 | 누른 곳에 나타남
↳ 상호작용·항목 이름 — `이동 조이스틱', type: 'select', options: [['floating',` (js/ui/menu.js:24)
T0575 | 고정 위치
↳ 상호작용·항목 이름 — `, options: [['floating', '누른 곳에 나타남'], ['fixed',` (js/ui/menu.js:24)
T0576 | 버튼 크기
↳ 항목 이름 — `{ k: 'buttonScale', label:` (js/ui/menu.js:25)
T0577 | 버튼 투명도
↳ 항목 이름 — `{ k: 'buttonOpacity', label:` (js/ui/menu.js:26)
T0578 | 화면
↳ 문구 — `{ group:` (js/ui/menu.js:28)
T0579 | 그래픽 품질
↳ 항목 이름 — `{ k: 'quality', label:` (js/ui/menu.js:29)
T0580 | 낮음 (그림자 끔)
↳ 상호작용·항목 이름 — `bel: '그래픽 품질', type: 'select', options: [['low',` (js/ui/menu.js:29)
T0581 | 중간
↳ 상호작용·항목 이름 — `ct', options: [['low', '낮음 (그림자 끔)'], ['medium',` (js/ui/menu.js:29)
T0582 | 높음
↳ 상호작용·항목 이름 — `'low', '낮음 (그림자 끔)'], ['medium', '중간'], ['high',` (js/ui/menu.js:29)
T0583 | 부드러운 가장자리(안티에일리어싱)는 새로고침 후 적용됩니다. 아이패드가 버벅이거나 튕기면 낮음으로 바꾸세요.
↳ 설명 — `자 끔)'], ['medium', '중간'], ['high', '높음']], note:` (js/ui/menu.js:29)
T0584 | 자동 전체화면
↳ 항목 이름 — `{ k: 'autoFull', label:` (js/ui/menu.js:30)
T0585 | 게임을 시작할 때 전체화면으로 바꿉니다. 아이패드 크롬처럼 지원하지 않는 브라우저는 홈 화면에 추가해 실행하세요.
↳ 설명 — `toFull', label: '자동 전체화면', type: 'toggle', note:` (js/ui/menu.js:30)
T0586 | 시야각
↳ 항목 이름 — `{ k: 'fov', label:` (js/ui/menu.js:31)
T0587 | 조준점 모양
↳ 항목 이름 — `{ k: 'crosshair', label:` (js/ui/menu.js:32)
T0588 | 십자
↳ 상호작용·항목 이름 — `label: '조준점 모양', type: 'select', options: [['0',` (js/ui/menu.js:32)
T0589 | 십자 + 점
↳ 상호작용·항목 이름 — `양', type: 'select', options: [['0', '십자'], ['1',` (js/ui/menu.js:32)
T0590 | 원 + 점
↳ 상호작용·항목 이름 — `', options: [['0', '십자'], ['1', '십자 + 점'], ['2',` (js/ui/menu.js:32)
T0591 | T자
↳ 상호작용·항목 이름 — `', '십자'], ['1', '십자 + 점'], ['2', '원 + 점'], ['3',` (js/ui/menu.js:32)
T0592 | X자
↳ 상호작용·항목 이름 — `', '십자 + 점'], ['2', '원 + 점'], ['3', 'T자'], ['4',` (js/ui/menu.js:32)
T0593 | 오토바이 3인칭 시점
↳ 항목 이름 — `{ k: 'bike3p', label:` (js/ui/menu.js:33)
T0594 | 끄면 1인칭입니다. 오토바이를 타고 있을 때 시점 버튼(T)으로도 바꿀 수 있습니다.
↳ 설명 — `3p', label: '오토바이 3인칭 시점', type: 'toggle', note:` (js/ui/menu.js:33)
T0595 | FPS 표시
↳ 항목 이름 — `{ k: 'showFps', label:` (js/ui/menu.js:34)
T0596 | 소리
↳ 문구 — `{ group:` (js/ui/menu.js:36)
T0597 | 음량
↳ 항목 이름 — `{ group: '소리', items: [{ k: 'volume', label:` (js/ui/menu.js:36)
T0598 | 튜토리얼 · 계정
↳ 문구 — `{ group:` (js/ui/menu.js:37)
T0599 | 기본 튜토리얼
↳ 항목 이름 — `{ k: '@tutBasic', label:` (js/ui/menu.js:38)
T0600 | 다시 하기
↳ 문구 — `tBasic', label: '기본 튜토리얼', type: 'button', text:` (js/ui/menu.js:38)
T0601 | 훈련소에서 장애물 코스 · 실탄 포복 · 사격 · 수류탄 · 공중 지원 · 최종 시험까지 차례로 훈련합니다.
↳ 설명 — ` '기본 튜토리얼', type: 'button', text: '다시 하기', note:` (js/ui/menu.js:38)
T0602 | 현장 진압 튜토리얼
↳ 항목 이름 — `{ k: '@tutRaid', label:` (js/ui/menu.js:39)
T0603 | 다시 하기
↳ 문구 — `aid', label: '현장 진압 튜토리얼', type: 'button', text:` (js/ui/menu.js:39)
T0604 | 문 · 외치기 · 수갑 · 보고 · 무기 회수 · 교전 규칙 · 부상을 연습합니다.
↳ 설명 — `장 진압 튜토리얼', type: 'button', text: '다시 하기', note:` (js/ui/menu.js:39)
T0605 | 계정
↳ 항목 이름 — `{ k: '@acct', label:` (js/ui/menu.js:40)
T0606 | 만들기 · 로그인
↳ 문구 — `{ k: '@acct', label: '계정', type: 'button', text:` (js/ui/menu.js:40)
T0607 | 튜토리얼을 마친 뒤 만들지 않았어도 언제든 여기서 만들 수 있습니다.
↳ 설명 — `: '계정', type: 'button', text: '만들기 · 로그인', note:` (js/ui/menu.js:40)
T0608 | 테스트
↳ 문구 — `{ group:` (js/ui/menu.js:42)
T0609 | 테스트 모드
↳ 항목 이름 — `{ group: '테스트', items: [{ k: 'unlockAll', label:` (js/ui/menu.js:42)
T0610 | 잠긴 무기·스트라타젬도 전부 씁니다. 켤 때 암호 코드 4자리가 필요합니다. 구매 기록과 재화는 그대로 남습니다.
↳ 설명 — `bel: '테스트 모드', type: 'toggle', code: true, note:` (js/ui/menu.js:42)
T0611 | 테스트 모드
↳ 제목 — `code && !settings[it.k]) return askCode({ title:` (js/ui/menu.js:101)
T0612 | 암호 코드 4자리를 입력하세요
↳ 문구 — `s[it.k]) return askCode({ title: '테스트 모드', text:` (js/ui/menu.js:101)

## js/ui/hud.js
_전투 화면 표시 (안내·알림·킬 표시 등)_

T0613 | 서기
↳ 문구 — `[` (js/ui/hud.js:49)
T0614 | 앉기
↳ 문구 — `[` (js/ui/hud.js:50)
T0615 | 엎드림
↳ 문구 — `[` (js/ui/hud.js:51)
T0616 | 표적 처치
↳ 문구 — `this.killLabel =` (js/ui/hud.js:60)
T0617 | <div class="pk"><b>배낭</b><i class="ic"></i><span></span><u><s></s></u></div>
↳ 화면 문구 — `Of?.(k)) || WEAPONS[k].short}</div>').join('') +` (js/ui/hud.js:73)
T0618 | <i class="ic">${ICON[weapon] || ''}</i><i class="ic sk">${ICON.skull}</i>${this.killLabel}${head ? ' <b>헤드샷</b>' : ''}
↳ 화면 문구 — `d.innerHTML =` (js/ui/hud.js:89)
T0619 |  <small class="penTag p${w.pen}">관통 ${ARMOR[w.pen]}</small>
↳ 화면 문구 — `= w.name + (w.pen != null && w.kind !== 'none' ?` (js/ui/hud.js:129)
T0620 |  <small class="penTag wt${isLight(key) ? 'L' : 'H'}">${isLight(key) ? '경량' : '중량'}</small>
↳ 화면 문구 — `mall>' : '') + (w.kind !== 'none' && !w.hidden ?` (js/ui/hud.js:129)
T0621 | 초
↳ 문구 — `]; if (i === 5) { if (scd) el.dataset.cd = scd +` (js/ui/hud.js:136)
T0622 | 재장전 중…
↳ 화면 문구 — `et.k = v; e.reloadHint.textContent = v === 'r' ?` (js/ui/hud.js:143)
T0623 | 탄약 없음 · 보급 상자를 찾으세요
↳ 화면 문구 — `textContent = v === 'r' ? '재장전 중…' : v === 'e' ?` (js/ui/hud.js:143)
T0624 | 탄약 배낭을 메야 쏠 수 있습니다
↳ 화면 문구 — ` v === 'e' ? '탄약 없음 · 보급 상자를 찾으세요' : v === 'p' ?` (js/ui/hud.js:143)
T0625 | 배낭 탄약 없음 · 보급 상자를 찾으세요
↳ 화면 문구 — ` v === 'p' ? '탄약 배낭을 메야 쏠 수 있습니다' : v === 'pe' ?` (js/ui/hud.js:143)
T0626 | 연료 없음 · 연료통 배낭이나 보급 상자가 필요합니다
↳ 화면 문구 — `== 'pe' ? '배낭 탄약 없음 · 보급 상자를 찾으세요' : v === 'f' ?` (js/ui/hud.js:143)
T0627 | R 재장전
↳ 화면 문구 — ` : v === 'f' ? '연료 없음 · 연료통 배낭이나 보급 상자가 필요합니다' :` (js/ui/hud.js:143)
T0628 | 처치 ${stats.kills} · 헤드샷 ${stats.heads} · 명중률 ${acc}%
↳ 문구 — `const sc = this.scoreFn ? this.scoreFn(acc) :` (js/ui/hud.js:161)
T0629 | <small>×</small>${s.mag}<small>발</small>
↳ 화면 문구 — `s.mag === 0 ? 'none' : ''; e.reserve.innerHTML =` (js/ui/hud.js:199)
T0630 | <small>×</small>${n}${w.perShell ? '<small>발</small>' : ''}
↳ 화면 문구 — `e = n === 0 ? 'none' : ''; e.reserve.innerHTML =` (js/ui/hud.js:200)
T0631 | ${t}<small>초</small><em>재충전 중</em>
↳ 화면 문구 — ` + (t ? ' none' : ''); e.reserve.innerHTML = t ?` (js/ui/hud.js:207)
T0632 | 준비<em>꽂고 기폭</em>
↳ 화면 문구 — `TML = t ? '${t}<small>초</small><em>재충전 중</em>' :` (js/ui/hud.js:207)
T0633 | ${pc}<small>%</small><em>${feed ? '배낭 연료' : '총 안 연료'}</em>
↳ 화면 문구 — `(pc === 0 ? ' none' : ''); e.reserve.innerHTML =` (js/ui/hud.js:214)
T0634 | ${pc}<small>%</small><em>배낭 탄약</em>
↳ 화면 문구 — `(pc === 0 ? ' none' : ''); e.reserve.innerHTML =` (js/ui/hud.js:221)
T0635 | 없음
↳ 화면 문구 — `rt + (P.key === 'suppack' ? ' ${P.fuel}' : '') :` (js/ui/hud.js:229)
T0636 | 발각
↳ 문구 — `const txt = { seen:` (js/ui/hud.js:273)
T0637 | 수색 중
↳ 문구 — `const txt = { seen: '발각', search:` (js/ui/hud.js:273)
T0638 | 의심
↳ 문구 — `const txt = { seen: '발각', search: '수색 중', sus:` (js/ui/hud.js:273)
T0639 | 은신
↳ 문구 — `{ seen: '발각', search: '수색 중', sus: '의심', hidden:` (js/ui/hud.js:273)

## js/ui/campaignUI.js
_캠페인 로비·작전 결과 화면_

T0640 | 금
↳ 문구 — `export const MEDAL_NAME = { gold:` (js/ui/campaignUI.js:5)
T0641 | 은
↳ 문구 — `export const MEDAL_NAME = { gold: '금', silver:` (js/ui/campaignUI.js:5)
T0642 | 동
↳ 문구 — `t MEDAL_NAME = { gold: '금', silver: '은', bronze:` (js/ui/campaignUI.js:5)
T0643 | 시내
↳ 문구 — `labels: [[` (js/ui/campaignUI.js:51)
T0644 | 정문
↳ 문구 — `labels: [['시내', -50, 87], [` (js/ui/campaignUI.js:51)
T0645 | 컨테이너 야적장
↳ 문구 — `labels: [['시내', -50, 87], ['정문', 24, 46], [` (js/ui/campaignUI.js:51)
T0646 | 항만운영사무소
↳ 문구 — ` -50, 87], ['정문', 24, 46], ['컨테이너 야적장', 0, 0], [` (js/ui/campaignUI.js:51)
T0647 | 서부 화물창고
↳ 문구 — `46], ['컨테이너 야적장', 0, 0], ['항만운영사무소', -81, 45], [` (js/ui/campaignUI.js:51)
T0648 | 저장 탱크
↳ 문구 — `, ['항만운영사무소', -81, 45], ['서부 화물창고', -129, 48], [` (js/ui/campaignUI.js:51)
T0649 | 제4부두 창고
↳ 문구 — `5], ['서부 화물창고', -129, 48], ['저장 탱크', 125, 10], [` (js/ui/campaignUI.js:51)
T0650 | 바다
↳ 문구 — ` 48], ['저장 탱크', 125, 10], ['제4부두 창고', 76, 46], [` (js/ui/campaignUI.js:51)
T0651 | 화물선 SEA WRAITH
↳ 문구 — `labels: [[` (js/ui/campaignUI.js:53)
T0652 | 선교
↳ 문구 — `labels: [['화물선 SEA WRAITH', 0, -60], [` (js/ui/campaignUI.js:53)
T0653 | 2번 화물칸
↳ 문구 — `물선 SEA WRAITH', 0, -60], ['선교', -38.7, -59.8], [` (js/ui/campaignUI.js:53)
T0654 | 부두
↳ 문구 — `, ['선교', -38.7, -59.8], ['2번 화물칸', -4, -48.2], [` (js/ui/campaignUI.js:53)
T0655 | 현문 계단
↳ 문구 — `-59.8], ['2번 화물칸', -4, -48.2], ['부두', 0, -12], [` (js/ui/campaignUI.js:53)
T0656 | 출발
↳ 문구 — `e = '#9fd0ff'; c.textAlign = 'left'; c.fillText(` (js/ui/campaignUI.js:99)
T0657 | 탈
↳ 문구 — `erif'; c.textAlign = 'center'; c.fillText(last ?` (js/ui/campaignUI.js:108)
T0658 | <span class="chip live">진행 중 · ${sv.cp + 1}단계</span>
↳ 문구 — `const status = sv.cp != null ?` (js/ui/campaignUI.js:129)
T0659 | <span class="chip">최고 ${fmtTime(sv.best.time)}</span>
↳ 문구 — ` live">진행 중 · ${sv.cp + 1}단계</span>' : sv.best ?` (js/ui/campaignUI.js:129)
T0660 | <span class="chip new">새 작전</span>
↳ 문구 — `ass="chip">최고 ${fmtTime(sv.best.time)}</span>' :` (js/ui/campaignUI.js:129)
T0661 | <span class="clNo">${String(u.no).padStart(2, '0')}</span><span class="clTxt"><b>${esc(u.title)}</b><small>준비 중</small></span><span class="clLock"><svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2 0h6V7a3 3 0 0 0-6 0z" fill="currentColor"/></svg></span>
↳ 화면 문구 — `b.innerHTML =` (js/ui/campaignUI.js:137)
T0662 | <div class="clScroll">\n      <div class="clKicker">작전 ${String(m.no).padStart(2, '0')} · 브리핑</div>\n      <h2 class="clTitle">${esc(m.title)}</h2>\n      <div class="clMeta"><span>${icon(I.pin)}${esc(m.place || '')}</span><span>${icon(I.clock)}${esc(m.time || '')}</span><span>${icon(I.rain)}${esc(m.weather || '')}</span></div>\n      <div class="clMapWrap"><canvas id="clMap"></canvas><div class="clMapTag">작전 지도</div></div>\n      <p class="clText">${esc(m.brief)}</p>\n      <div class="clCols">\n        <ol class="clObj">${plan.map((o, i) => `<li class="${i === plan.length - 1 ? 'exfil' : ''}">${esc(o.label)}</li>`).join('')}</ol>\n        <dl class="clInfo">\n          <dt>적 병력</dt><dd>${esc(m.force || '')}</dd>\n          <dt>장비</dt><dd>${esc(m.loadout || '')}</dd>\n          <dt>최고 기록</dt><dd>${sv.best ? `<span class="miniMed ${sv.best.medal}"></span>${MEDAL_NAME[sv.best.medal]} 훈장 · ${fmtTime(sv.best.time)} · 명중률 ${sv.best.acc}%` : '없음'}</dd>\n        </dl>\n      </div></div>\n      <div class="clActs">\n        ${sv.cp != null ? `<button class="btn" id="clCont">이어하기 · ${sv.cp + 1}단계 체크포인트</button>` : ''}\n        <button class="btn primary big" id="clGo">${sv.cp != null ? '처음부터 시작' : '작전 시작'}</button>\n      </div>
↳ 화면 문구 — `box.innerHTML =` (js/ui/campaignUI.js:147)
T0663 | 작전 목록
↳ 화면 문구 — `').hidden = false; $('btnResQuit').textContent =` (js/ui/campaignUI.js:175)
T0664 | 다시 하기
↳ 화면 문구 — `ontent = '작전 목록'; $('btnResRetry').textContent =` (js/ui/campaignUI.js:175)
T0665 | 작전 성공
↳ 화면 문구 — `rySelector('#result .dbStamp'); st.textContent =` (js/ui/campaignUI.js:176)
T0666 | ${def.story ? def.sub : `작전 ${String(def.no).padStart(2, '0')}`} · 결과 보고
↳ 화면 문구 — `$('resKicker').textContent =` (js/ui/campaignUI.js:177)
T0667 | 로비로
↳ 화면 문구 — `if (def.story) { $('btnResQuit').textContent =` (js/ui/campaignUI.js:178)
T0668 | 다음 이야기 · 준비 중
↳ 화면 문구 — `xtContent = '로비로'; $('btnResNext').textContent =` (js/ui/campaignUI.js:178)
T0669 | 처음부터 다시
↳ 화면 문구 — ` '다음 이야기 · 준비 중'; $('btnResRetry').textContent =` (js/ui/campaignUI.js:178)
T0670 | <b>${MEDAL_NAME[MED]} 훈장</b><span>${{ gold: '완벽한 작전 수행', silver: '임무 완수', bronze: '고전 끝의 임무 완수' }[MED]}</span>
↳ 화면 문구 — `$('resMedalName').innerHTML =` (js/ui/campaignUI.js:181)
T0671 | 재시도 없이 완료
↳ 문구 — `[res.retries === 0,` (js/ui/campaignUI.js:183)
T0672 | 명중률 35% 이상 (${res.acc}%)
↳ 문구 — `[res.acc >= 35,` (js/ui/campaignUI.js:184)
T0673 | 재시도 2회 이하 (${res.retries}회)
↳ 문구 — `[res.retries <= 2,` (js/ui/campaignUI.js:185)
T0674 | 걸린 시간
↳ 문구 — `[` (js/ui/campaignUI.js:189)
T0675 | 최고 ${fmtTime(prevBest.time)}
↳ 문구 — ` v => fmtTime(v), prevBest && res !== prevBest ?` (js/ui/campaignUI.js:189)
T0676 | 처치
↳ 문구 — `[` (js/ui/campaignUI.js:190)
T0677 | 헤드샷
↳ 문구 — `[` (js/ui/campaignUI.js:191)
T0678 | 처치의 ${Math.round(res.heads / res.kills * 100)}%
↳ 문구 — `헤드샷', res.heads, v => Math.round(v), res.kills ?` (js/ui/campaignUI.js:191)
T0679 | 명중률
↳ 문구 — `[` (js/ui/campaignUI.js:192)
T0680 | ${res.hits ?? 0} / ${res.shots ?? 0}발
↳ 문구 — `['명중률', res.acc, v => Math.round(v) + '%',` (js/ui/campaignUI.js:192)
T0681 | 재시도
↳ 문구 — `[` (js/ui/campaignUI.js:193)
T0682 | 회
↳ 문구 — `['재시도', res.retries, v => Math.round(v) +` (js/ui/campaignUI.js:193)
T0683 | 체크포인트에서 다시
↳ 문구 — `retries, v => Math.round(v) + '회', res.retries ?` (js/ui/campaignUI.js:193)
T0684 | 한 번도 쓰러지지 않음
↳ 문구 — `ath.round(v) + '회', res.retries ? '체크포인트에서 다시' :` (js/ui/campaignUI.js:193)
T0685 | <span class="newRec">첫 완료</span> 이 기록이 최고 기록으로 저장됐습니다
↳ 화면 문구 — `$('resBest').innerHTML = !prevBest ?` (js/ui/campaignUI.js:204)
T0686 | <span class="newRec">신기록</span> 이전 최고 ${MEDAL_NAME[prevBest.medal]} 훈장 · ${fmtTime(prevBest.time)}
↳ 문구 — `: isNew ?` (js/ui/campaignUI.js:205)
T0687 | 최고 기록 ${MEDAL_NAME[prevBest.medal]} 훈장 · ${fmtTime(prevBest.time)} · 명중률 ${prevBest.acc}%
↳ 문구 — `:` (js/ui/campaignUI.js:206)

## js/ui/accountUI.js
_계정 창·경험치 팝업_

T0688 | Lv ${L.lv} · 최고 레벨
↳ 문구 — `export const lvLine = (L) => L.lv >= MAX_LV ?` (js/ui/accountUI.js:22)
T0689 | 서버 계정으로 옮기기
↳ 제목 — `$('acTitle').textContent = move ?` (js/ui/accountUI.js:34)
T0690 | 새 계정 만들기
↳ 제목 — `extContent = move ? '서버 계정으로 옮기기' : m === 'up' ?` (js/ui/accountUI.js:34)
T0691 | 로그인
↳ 제목 — `move ? '서버 계정으로 옮기기' : m === 'up' ? '새 계정 만들기' :` (js/ui/accountUI.js:34)
T0692 | 이 기록으로 계정 만들기
↳ 화면 문구 — `$('acGo').textContent = move ? (m === 'up' ?` (js/ui/accountUI.js:35)
T0693 | 로그인하고 기록 합치기
↳ 화면 문구 — `Content = move ? (m === 'up' ? '이 기록으로 계정 만들기' :` (js/ui/accountUI.js:35)
T0694 | 계정 만들기
↳ 화면 문구 — `'이 기록으로 계정 만들기' : '로그인하고 기록 합치기') : m === 'up' ?` (js/ui/accountUI.js:35)
T0695 | 로그인
↳ 화면 문구 — `만들기' : '로그인하고 기록 합치기') : m === 'up' ? '계정 만들기' :` (js/ui/accountUI.js:35)
T0696 | 지금까지는 계정이 이 기기에만 있었습니다. 비밀번호를 정하면 레벨 · 재화 · 산 물건이 그대로 서버 계정으로 옮겨지고, 다른 기기에서도 로그인할 수 있습니다.
↳ 문구 — `const note = () => move ?` (js/ui/accountUI.js:40)
T0697 | 계정과 진행도는 서버에 저장되어 다른 기기에서도 같은 이메일·비밀번호로 이어서 할 수 있습니다. 한 번 로그인한 기기에서는 다시 묻지 않습니다.
↳ 문구 — `: acc.cloud ?` (js/ui/accountUI.js:41)
T0698 | 지금은 계정이 이 기기에만 저장됩니다 (서버 연결 준비 중). 비밀번호는 암호화(해시)해서 보관하며, 한 번 로그인하면 이 기기에서는 다시 묻지 않습니다.
↳ 문구 — `:` (js/ui/accountUI.js:42)
T0699 | <i class="rkIns">${insignia(L.rank.idx)}</i><div><b>${esc(L.rank.name)} ${esc(acc.callsign)}</b><span>${esc(acc.user.email)}</span><span>${lvLine(L)}</span><span>출격 ${p.plays | 0}회 · 처치 ${(p.kills | 0).toLocaleString()} · 작전 성공 ${p.wins | 0}</span><span class="${acc.user.cloud ? 'acSync' : ''}${bad ? ' bad' : ''}">${esc(acc.stateText)}</span></div>
↳ 화면 문구 — `$('acCard').innerHTML =` (js/ui/accountUI.js:45)
T0700 | 내 계정
↳ 제목 — `$('acTitle').textContent =` (js/ui/accountUI.js:51)
T0701 | 비밀번호를 정하면 이 기기의 기록이 서버 계정으로 옮겨집니다.
↳ 문구 — `if (move) msg(` (js/ui/accountUI.js:57)
T0702 | 로그인이 만료됐습니다. 다시 로그인하면 이 기기의 기록도 합쳐집니다.
↳ 문구 — `if (again) msg(` (js/ui/accountUI.js:58)
T0703 | 대원 이름을 2~${NAME_MAX}자로 정하세요 (한글 · 영문 · 숫자).
↳ 문구 — ` cleanName($('acName').value).length < 2) { msg(` (js/ui/accountUI.js:75)
T0704 | 비밀번호 확인이 다릅니다.
↳ 문구 — `if (up && pw !== $('acPw2').value) { msg(` (js/ui/accountUI.js:76)
T0705 | 계정을 만드는 중…
↳ 문구 — `busy = true; $('acGo').disabled = true; msg(up ?` (js/ui/accountUI.js:77)
T0706 | 로그인 중…
↳ 문구 — `'acGo').disabled = true; msg(up ? '계정을 만드는 중…' :` (js/ui/accountUI.js:77)
T0707 | 계정은 만들었지만 기록을 서버에 저장하지 못했습니다. 잠시 뒤 자동으로 다시 저장합니다.
↳ 문구 — `ed') { draw(); $('acX').hidden = false; say(up ?` (js/ui/accountUI.js:81)
T0708 | 로그인했지만 서버 기록을 받아 오지 못했습니다. 잠시 뒤 자동으로 다시 받습니다.
↳ 문구 — `만들었지만 기록을 서버에 저장하지 못했습니다. 잠시 뒤 자동으로 다시 저장합니다.' :` (js/ui/accountUI.js:81)
T0709 | 비밀번호를 바꾸는 메일을 보냈습니다. 메일이 안 보이면 스팸함도 확인하세요.
↳ 문구 — `ut) => { try { await acc.resetPassword(em); out(` (js/ui/accountUI.js:87)
T0710 | 대원 이름은 2~${NAME_MAX}자입니다 (한글 · 영문 · 숫자).
↳ 문구 — `ame($('acNick').value); if (n.length < 2) { say(` (js/ui/accountUI.js:92)
T0711 | 이름을 바꿨습니다.
↳ 문구 — `.setName(n); $('acNick').value = n; card(); say(` (js/ui/accountUI.js:93)
T0712 | 기록을 저장하고 로그아웃하는 중…
↳ 문구 — `n; busy = true; $('acOut').disabled = true; say(` (js/ui/accountUI.js:96)
T0713 | 비밀번호를 입력하세요.
↳ 문구 — `f (busy) return; if (!$('acDelPw').value) { say(` (js/ui/accountUI.js:99)
T0714 | 계정을 지우는 중…
↳ 문구 — `busy = true; $('acDelGo').disabled = true; say(` (js/ui/accountUI.js:100)
T0715 | 계정과 기록을 지웠습니다.
↳ 문구 — ` 'in'; $('acEmail').value = ''; open(true); msg(` (js/ui/accountUI.js:101)

## js/ui/bigMap.js
_전체 지도 (Tab)_

T0716 | 탈출 지점
↳ 문구 — `t = '600 12px system-ui, sans-serif'; label(on ?` (js/ui/bigMap.js:131)
T0717 | 탈출 지점 (목표 완료 후)
↳ 문구 — `2px system-ui, sans-serif'; label(on ? '탈출 지점' :` (js/ui/bigMap.js:131)
T0718 | 부가 · 
↳ 문구 — `600 12px system-ui, sans-serif'; label((t.side ?` (js/ui/bigMap.js:141)
T0719 | 제압한 거점
↳ 문구 — `'600 11px system-ui, sans-serif'; label(o.done ?` (js/ui/bigMap.js:148)
T0720 | 강하 지점
↳ 문구 — `.font = '700 13px system-ui, sans-serif'; label(` (js/ui/bigMap.js:161)

## js/meta/account.js
_계정 오류·안내 문구_

T0721 | 이 브라우저는 안전한 비밀번호 저장을 지원하지 않습니다 (https 로 접속하세요).
↳ 오류 안내 — `if (!crypto?.subtle) throw new Error(` (js/meta/account.js:33)
T0722 | 대원
↳ 문구 — `(this.user.email.split('@')[0]).toUpperCase() ||` (js/meta/account.js:62)
T0723 |  · 다시 로그인 필요
↳ 문구 — `his.user?.cloud ? '' : this.sync === 'expired' ?` (js/meta/account.js:63)
T0724 |  · 오프라인
↳ 문구 — `ed' ? ' · 다시 로그인 필요' : this.sync === 'offline' ?` (js/meta/account.js:63)
T0725 | 이 기기에만 저장
↳ 문구 — `if (!this.user?.cloud) return` (js/meta/account.js:65)
T0726 | 서버 저장
↳ 문구 — `return { idle:` (js/meta/account.js:66)
T0727 | 서버에 저장 중…
↳ 문구 — `return { idle: '서버 저장', busy:` (js/meta/account.js:66)
T0728 | 서버에 저장됨
↳ 문구 — `eturn { idle: '서버 저장', busy: '서버에 저장 중…', saved:` (js/meta/account.js:66)
T0729 | 오프라인 · 연결되면 자동 저장
↳ 문구 — `', busy: '서버에 저장 중…', saved: '서버에 저장됨', offline:` (js/meta/account.js:66)
T0730 | 로그인 만료 · 다시 로그인하세요
↳ 문구 — `서버에 저장됨', offline: '오프라인 · 연결되면 자동 저장', expired:` (js/meta/account.js:66)
T0731 | 서버 저장 실패 · 이 기기에는 저장됨
↳ 문구 — `되면 자동 저장', expired: '로그인 만료 · 다시 로그인하세요', error:` (js/meta/account.js:66)
T0732 | 이메일 형식이 올바르지 않습니다.
↳ 오류 안내 — `if (!EMAIL_RE.test(email)) throw new Error(` (js/meta/account.js:87)
T0733 | 비밀번호는 ${PW_MIN}자 이상이어야 합니다.
↳ 오류 안내 — `if (String(pw).length < PW_MIN) throw new Error(` (js/meta/account.js:88)
T0734 | 이 기기에 이미 있는 계정입니다. 로그인하세요.
↳ 오류 안내 — `if (users[email]) throw new Error(` (js/meta/account.js:99)
T0735 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 오류 안내 — `w)) throw new Error(ls.get(K_USERS, {})[email] ?` (js/meta/account.js:114)
T0736 | 이 기기에 없는 계정입니다. (아직 서버 연결 전이라 계정은 만든 기기에서만 쓸 수 있습니다)
↳ 오류 안내 — `et(K_USERS, {})[email] ? '이메일 또는 비밀번호가 틀렸습니다.' :` (js/meta/account.js:114)
T0737 | 비밀번호 재설정 메일은 서버 계정에서만 됩니다. 이 기기 계정은 새로 만들어야 합니다.
↳ 오류 안내 — `if (!this.cloud) throw new Error(` (js/meta/account.js:126)
T0738 | 재설정 메일을 받을 이메일을 먼저 입력하세요.
↳ 오류 안내 — `if (!EMAIL_RE.test(email)) throw new Error(` (js/meta/account.js:127)
T0739 | 다른 계정입니다.
↳ 오류 안내 — `if (r.uid !== u.id) throw new Error(` (js/meta/account.js:140)
T0740 | 비밀번호가 틀렸습니다.
↳ 오류 안내 — `ait this._localOk(u.email, pw)) throw new Error(` (js/meta/account.js:144)

## js/meta/progress.js
_계급 이름·경험치 내역_

T0741 | 훈련병
↳ 문구 — `[1,` (js/meta/progress.js:7)
T0742 | 이등병
↳ 문구 — `[1, '훈련병', 'RCT'], [3,` (js/meta/progress.js:7)
T0743 | 일등병
↳ 문구 — `[1, '훈련병', 'RCT'], [3, '이등병', 'PVT'], [6,` (js/meta/progress.js:7)
T0744 | 상등병
↳ 문구 — `CT'], [3, '이등병', 'PVT'], [6, '일등병', 'PFC'], [10,` (js/meta/progress.js:7)
T0745 | 병장
↳ 문구 — `T'], [6, '일등병', 'PFC'], [10, '상등병', 'CPL'], [15,` (js/meta/progress.js:7)
T0746 | 하사
↳ 문구 — `[20,` (js/meta/progress.js:8)
T0747 | 중사
↳ 문구 — `[20, '하사', 'SSG'], [25,` (js/meta/progress.js:8)
T0748 | 상사
↳ 문구 — `[20, '하사', 'SSG'], [25, '중사', 'SFC'], [31,` (js/meta/progress.js:8)
T0749 | 원사
↳ 문구 — `SG'], [25, '중사', 'SFC'], [31, '상사', 'MSG'], [37,` (js/meta/progress.js:8)
T0750 | 준위
↳ 문구 — `FC'], [31, '상사', 'MSG'], [37, '원사', 'SGM'], [43,` (js/meta/progress.js:8)
T0751 | 소위
↳ 문구 — `[49,` (js/meta/progress.js:9)
T0752 | 중위
↳ 문구 — `[49, '소위', '2LT'], [55,` (js/meta/progress.js:9)
T0753 | 대위
↳ 문구 — `[49, '소위', '2LT'], [55, '중위', '1LT'], [61,` (js/meta/progress.js:9)
T0754 | 소령
↳ 문구 — `LT'], [55, '중위', '1LT'], [61, '대위', 'CPT'], [67,` (js/meta/progress.js:9)
T0755 | 중령
↳ 문구 — `LT'], [61, '대위', 'CPT'], [67, '소령', 'MAJ'], [73,` (js/meta/progress.js:9)
T0756 | 대령
↳ 문구 — `[79,` (js/meta/progress.js:10)
T0757 | 준장
↳ 문구 — `[79, '대령', 'COL'], [84,` (js/meta/progress.js:10)
T0758 | 소장
↳ 문구 — `[79, '대령', 'COL'], [84, '준장', 'BG'], [89,` (js/meta/progress.js:10)
T0759 | 중장
↳ 문구 — `'COL'], [84, '준장', 'BG'], [89, '소장', 'MG'], [94,` (js/meta/progress.js:10)
T0760 | 대장
↳ 문구 — `'BG'], [89, '소장', 'MG'], [94, '중장', 'LTG'], [98,` (js/meta/progress.js:10)
T0761 | 작전 참가
↳ 문구 — `lines.push([` (js/meta/progress.js:34)
T0762 | 처치
↳ 문구 — `lines.push(['작전 참가', 150], [` (js/meta/progress.js:34)
T0763 | 헤드샷
↳ 문구 — `lines.push(['작전 참가', 150], ['처치', k * 12], [` (js/meta/progress.js:34)
T0764 | 목표 달성
↳ 문구 — `'작전 참가', 150], ['처치', k * 12], ['헤드샷', h * 6], [` (js/meta/progress.js:34)
T0765 | 탈출 성공
↳ 문구 — `if (r.ok) lines.push([` (js/meta/progress.js:35)
T0766 | 난이도 ${r.diff} 배율 ×${mul}
↳ 문구 — `if (mul !== 1 && base > 0) lines.push([` (js/meta/progress.js:37)
T0767 | 작전 참가
↳ 문구 — `lines.push([` (js/meta/progress.js:39)
T0768 | 임무 점수 ${r.total}
↳ 문구 — `if (r.ok) lines.push([` (js/meta/progress.js:40)
T0769 | 건물 확보
↳ 문구 — `push(['임무 점수 ${r.total}', (r.total | 0) * 10], [` (js/meta/progress.js:40)
T0770 | 등급 ${r.grade}
↳ 문구 — `.total}', (r.total | 0) * 10], ['건물 확보', 500], [` (js/meta/progress.js:40)
T0771 | 체포
↳ 문구 — `: 400, B: 250, C: 120, D: 50 }[r.grade] || 0], [` (js/meta/progress.js:40)
T0772 | 임무 점수 ${r.total} (실패)
↳ 문구 — `else lines.push([` (js/meta/progress.js:41)
T0773 | 작전 완료
↳ 문구 — `lines.push([` (js/meta/progress.js:43)
T0774 | 처치
↳ 문구 — `lines.push(['작전 완료', 800], [` (js/meta/progress.js:43)
T0775 | 헤드샷
↳ 문구 — `lines.push(['작전 완료', 800], ['처치', k * 10], [` (js/meta/progress.js:43)
T0776 | 표적 처치
↳ 문구 — `lines.push([` (js/meta/progress.js:45)

## js/campaign/missions.js
_캠페인 작전 정의 (작전 이름·브리핑·목표·무전 대사)_

T0777 | 블랙 타이드 · 프롤로그
↳ 제목 — `id: 'bt', no: 0, map: 'campaign', title:` (js/campaign/missions.js:11)
T0778 | 포트 그레이헤이븐 상륙 · 제1 관제탑 접근
↳ 부제 — `블랙 타이드 · 프롤로그', en: 'OPERATION BLACK TIDE', sub:` (js/campaign/missions.js:11)
T0779 | 포트 그레이헤이븐 · 메릴랜드주
↳ 작전 장소 — `place:` (js/campaign/missions.js:12)
T0780 | 02:40 상륙
↳ 시각 — `place: '포트 그레이헤이븐 · 메릴랜드주', time:` (js/campaign/missions.js:12)
T0781 | 비 · 짙은 해무
↳ 날씨 — ` '포트 그레이헤이븐 · 메릴랜드주', time: '02:40 상륙', weather:` (js/campaign/missions.js:12)
T0782 | 카론 PMC 경계병 약 10명
↳ 적 전력 — `force:` (js/campaign/missions.js:13)
T0783 | 소음기 돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1
↳ 장비 — `force: '카론 PMC 경계병 약 10명', loadout:` (js/campaign/missions.js:13)
T0784 | 무장 용병 조직 카론 PMC가 미국 메릴랜드주의 산업 항구 포트 그레이헤이븐을 점거했다. 놈들의 재밍 때문에 위성 시야가 막혀 있다. 태스크포스 09의 WRAITH는 고무보트로 서쪽 외곽 부두에 상륙해, 보초를 피해 컨테이너 사이로 제1 관제탑까지 접근한다. (작전 시작 시 35초 인트로 — Space / Esc 길게 눌러 건너뛰기)
↳ 브리핑 — `brief:` (js/campaign/missions.js:14)
T0785 | 제1 관제탑 침투
↳ 목표 표시 — `obj:` (js/campaign/missions.js:36)
T0786 | 보초 둘이 정면에 붙어 있다. 소음기를 써. 시체는 컨테이너 그늘에 남겨.
↳ 무전 대사 (말하는 사람 OVERLORD) — `{ after: 9, radio: [['OVERLORD',` (js/campaign/missions.js:39)
T0787 | 서쪽 구역 이상 없음. 다음 교대는 0300.
↳ 무전 대사 (말하는 사람 CHARON ACTUAL) — `each: [-100, -12, 14], radio: [['CHARON ACTUAL',` (js/campaign/missions.js:40)
T0788 | 관제탑 도착 확인. 다음 지시를 기다려라, 레이스.
↳ 무전 대사 (말하는 사람 OVERLORD) — `done: [['OVERLORD',` (js/campaign/missions.js:42)
T0789 | 검은 밀물
↳ 제목 — `id: 'm1', no: 1, map: 'campaign', title:` (js/campaign/missions.js:47)
T0790 | 항만운영사무소 서버의 화물 기록 확보
↳ 부제 — `1', no: 1, map: 'campaign', title: '검은 밀물', sub:` (js/campaign/missions.js:47)
T0791 | 포트 그레이헤이븐 · 제3부두
↳ 작전 장소 — `place:` (js/campaign/missions.js:48)
T0792 | 02:40 작전 개시
↳ 시각 — `place: '포트 그레이헤이븐 · 제3부두', time:` (js/campaign/missions.js:48)
T0793 | 비 · 짙은 안개
↳ 날씨 — `포트 그레이헤이븐 · 제3부두', time: '02:40 작전 개시', weather:` (js/campaign/missions.js:48)
T0794 | BLACK TIDE 무장대원 약 30명 (증원 포함)
↳ 적 전력 — `force:` (js/campaign/missions.js:49)
T0795 | 돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1
↳ 장비 — `force: 'BLACK TIDE 무장대원 약 30명 (증원 포함)', loadout:` (js/campaign/missions.js:49)
T0796 | 불법 무장조직 BLACK TIDE가 밤사이 제3부두를 장악하고 밀수 화물을 빼돌리고 있다. 시가지의 검문소와 항만 정문을 지나 서쪽 끝 항만운영사무소 서버에서 화물 기록을 확보한 뒤, 서쪽 안벽의 보트로 빠져나온다. 들키지 않고 다가가면 훨씬 수월하다.
↳ 브리핑 — `brief:` (js/campaign/missions.js:50)
T0797 | RED HAWK, 여기는 LIGHTHOUSE. BLACK TIDE가 제3부두를 통째로 장악했다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:100)
T0798 | 정규군이 아니다. 밀수와 무기 거래로 먹고사는 불법 무장조직이다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:101)
T0799 | 항만운영사무소 서버에 놈들 화물 기록이 있다. 그걸 가져와야 한다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:102)
T0800 | 대로를 따라 남쪽으로. 교차로에 검문소가 있다. 소음 권총과 대거로 조용히 처리해도 된다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:103)
T0801 | 교차로 검문소 제압
↳ 목표 표시 — `obj:` (js/campaign/missions.js:106)
T0802 | 검문소 정리 확인. 정문은 대로 끝이다. 초소에 경비가 붙어 있다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:108)
T0803 | 정문 경비 제거
↳ 목표 표시 — `obj:` (js/campaign/missions.js:113)
T0804 | 정문 확보. 사무소는 서쪽 끝, 주차장 뒤 건물이다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:119)
T0805 | 야적장에 순찰조가 돈다. 조용히 지나가든 정리하든 네 판단이다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:120)
T0806 | 항만운영사무소로 이동
↳ 목표 표시 — `obj:` (js/campaign/missions.js:123)
T0807 | 건물 안에 놈들이 있다. 방 하나씩 확실히 정리해.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:127)
T0808 | 사무소 제압
↳ 목표 표시 — `obj:` (js/campaign/missions.js:129)
T0809 | 서버실은 북서쪽 구석이다. 단말에 연결해.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:134)
T0810 | 서버실 단말에서 자료 내려받기
↳ 목표 표시 — `obj:` (js/campaign/missions.js:136)
T0811 | 연결됐다. 다 받으려면 1분쯤 걸린다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:141)
T0812 | BLACK TIDE 증원이 몰려온다. 버텨, RED HAWK!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:142)
T0813 | 자료를 받는 동안 사무소 사수
↳ 목표 표시 — `obj:` (js/campaign/missions.js:144)
T0814 | 다운로드
↳ 항목 이름 — `until: { hold: { time: 55, label:` (js/campaign/missions.js:145)
T0815 | 자료 확보 확인. 잘했다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:146)
T0816 | 서쪽 안벽 끝에 보트가 기다린다. 컨테이너 사이로 빠져나가.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:150)
T0817 | 탈출 지점으로 이동 (서쪽 안벽 보트)
↳ 목표 표시 — `obj:` (js/campaign/missions.js:151)
T0818 | 매복이다! 컨테이너 사이를 조심해.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `, 16], spawn: ['ambush'], radio: [['LIGHTHOUSE',` (js/campaign/missions.js:153)
T0819 | 탑승 확인. 수고했다, RED HAWK.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:154)
T0820 | 유령 화물선
↳ 제목 — `id: 'm2', no: 2, map: 'ship', title:` (js/campaign/missions.js:161)
T0821 | 밀수선 SEA WRAITH 장악 · 무기 화물 확인
↳ 부제 — ` 'm2', no: 2, map: 'ship', title: '유령 화물선', sub:` (js/campaign/missions.js:161)
T0822 | 포트 그레이헤이븐 · 화물선 SEA WRAITH
↳ 작전 장소 — `place:` (js/campaign/missions.js:162)
T0823 | 04:10 작전 개시
↳ 시각 — `place: '포트 그레이헤이븐 · 화물선 SEA WRAITH', time:` (js/campaign/missions.js:162)
T0824 | 비 · 바다 안개
↳ 날씨 — `· 화물선 SEA WRAITH', time: '04:10 작전 개시', weather:` (js/campaign/missions.js:162)
T0825 | BLACK TIDE 무장대원 약 25명 (증원 포함)
↳ 적 전력 — `force:` (js/campaign/missions.js:163)
T0826 | 돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1
↳ 장비 — `force: 'BLACK TIDE 무장대원 약 25명 (증원 포함)', loadout:` (js/campaign/missions.js:163)
T0827 | 사무소에서 빼낸 화물 기록이 한 척의 배를 가리킨다. 안벽에 붙은 화물선 SEA WRAITH가 오늘 새벽 무기를 싣고 출항한다. 부두 경비를 지우고 현문 계단으로 올라가 갑판을 제압한 뒤, 선교에서 항해 기록을 받고 2번 화물칸의 화물을 확인해 폭약을 설치한다. 폭약이 자리 잡을 때까지 화물칸을 지키고 배에서 내려 부두 동쪽 차량으로 빠져나온다.
↳ 브리핑 — `brief:` (js/campaign/missions.js:164)
T0828 | RED HAWK, 사무소 자료가 맞았다. 무기는 안벽의 화물선 SEA WRAITH에 실렸다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:216)
T0829 | 날이 밝기 전에 출항한다. 그 전에 배를 잡아야 한다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:217)
T0830 | 현문 계단은 안벽 서쪽이다. 계단 아래와 부두에 경비가 있다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:218)
T0831 | 부두 경비 제거
↳ 목표 표시 — `obj:` (js/campaign/missions.js:221)
T0832 | 부두 정리 확인. 계단으로 올라가.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:223)
T0833 | 현문 계단으로 승선
↳ 목표 표시 — `obj:` (js/campaign/missions.js:228)
T0834 | 갑판에 올랐다. 컨테이너와 해치 턱을 엄폐물로 써. 선교에서 내려다보고 있을 수 있다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:233)
T0835 | 갑판 제압
↳ 목표 표시 — `obj:` (js/campaign/missions.js:234)
T0836 | 선교는 선미 거주구 꼭대기다. 바깥 계단으로 올라가 항해 기록을 받아.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:239)
T0837 | 선교에서 항해 기록 내려받기
↳ 목표 표시 — `obj:` (js/campaign/missions.js:241)
T0838 | 기록 수신. 목적지가 찍혀 있다… 좋아.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:243)
T0839 | 화물은 2번 화물칸. 열린 해치의 북쪽 끝에 내려가는 계단이 있다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:247)
T0840 | 2번 화물칸으로 내려가기
↳ 목표 표시 — `obj:` (js/campaign/missions.js:249)
T0841 | 화물칸 제압
↳ 목표 표시 — `obj:` (js/campaign/missions.js:253)
T0842 | 밀수 화물 확인
↳ 목표 표시 — `obj:` (js/campaign/missions.js:259)
T0843 | 군용 소총이다. 상자 수백 개.
↳ 무전 대사 (말하는 사람 RED HAWK) — `done: [['RED HAWK',` (js/campaign/missions.js:261)
T0844 | 확인했다. 폭약을 설치해. 놈들이 수밀문으로 몰려온다!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `'RED HAWK', '군용 소총이다. 상자 수백 개.'], ['LIGHTHOUSE',` (js/campaign/missions.js:261)
T0845 | 폭약이 자리 잡을 때까지 화물칸 사수
↳ 목표 표시 — `obj:` (js/campaign/missions.js:264)
T0846 | 폭약 설치
↳ 항목 이름 — `until: { hold: { time: 40, label:` (js/campaign/missions.js:265)
T0847 | 폭약 준비 완료. 배에서 내려, 지금!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:266)
T0848 | 하선 후 부두 동쪽 차량으로 탈출
↳ 목표 표시 — `obj:` (js/campaign/missions.js:270)
T0849 | 갑판에 증원! 현문 계단까지 뚫고 나가!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `.4], spawn: ['exitDeck'], radio: [['LIGHTHOUSE',` (js/campaign/missions.js:273)
T0850 | 부두에도 놈들이다. 차까지 달려!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `-1, 3], spawn: ['quay2'], radio: [['LIGHTHOUSE',` (js/campaign/missions.js:274)
T0851 | 탑승 확인. 3, 2, 1…
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:276)
T0852 | SEA WRAITH는 오늘 아무 데도 못 간다. 수고했다, RED HAWK.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `'LIGHTHOUSE', '탑승 확인. 3, 2, 1…'], ['LIGHTHOUSE',` (js/campaign/missions.js:276)

## js/campaign/mission.js
_캠페인 진행 문구_

T0853 | 체크포인트 · 탄약 보급
↳ 화면 알림 — `this.c.hud.toast(` (js/campaign/mission.js:86)
T0854 | 제한 시간 초과
↳ 타이머 표시 — `el, s.timer.sec, () => this.fail(s.timer.fail ||` (js/campaign/mission.js:97)
T0855 | 남은 적 ${left}
↳ 화면 중앙 큰 배너 — `this.c.hud.waveBanner(left ?` (js/campaign/mission.js:232)
T0856 | ${u.hold.label || '진행'} ${pct}%
↳ 화면 중앙 큰 배너 — `this.c.hud.waveBanner(` (js/campaign/mission.js:242)

## js/campaign/comms.js
_무전·목표 표시_

T0857 | 적 무전 감청
↳ 화면 문구 — `; this.tag.textContent = near ? '' : r.hostile ?` (js/campaign/comms.js:57)
T0858 | 보안 채널
↳ 화면 문구 — `extContent = near ? '' : r.hostile ? '적 무전 감청' :` (js/campaign/comms.js:57)
T0859 | <span class="lbl">작전 목표</span><div class="objLine"><span id="objText"></span><span id="objDist"></span></div><div class="objOld"></div>
↳ 화면 문구 — `o.innerHTML =` (js/campaign/comms.js:141)

## js/campaign/intro.js
_인트로 영상 자막_

T0860 | 레이스, 이곳은 오버로드. 포트 그레이헤이븐 외곽 접안 확인했다. 전파 방해 때문에 위성 시야가 제한적이다.
↳ 문구 — `[12, OV,` (js/campaign/intro.js:33)
T0861 | 제1 관제탑에 침투해 재밍 장치를 무력화해라. 교전은 최소화한다.
↳ 문구 — `[27, OV,` (js/campaign/intro.js:34)
T0862 | 길게 눌러 건너뛰기
↳ 화면 문구 — `n>' + (matchMedia('(pointer: coarse)').matches ?` (js/campaign/intro.js:50)
T0863 | Space / Esc 길게 — 건너뛰기
↳ 화면 문구 — `ia('(pointer: coarse)').matches ? '길게 눌러 건너뛰기' :` (js/campaign/intro.js:50)
T0864 | 태스크포스 09 · 단독 침투 — WRAITH
↳ 화면 문구 — `0'; this.cap.querySelector('span').textContent =` (js/campaign/intro.js:154)
T0865 | 침묵의 상륙
↳ 문구 — `once('act', 1.8, () => comms.showAct(1,` (js/campaign/intro.js:156)

## js/modes/strike.js
_세계 수호 (목표 이름·무전·배너·알림)_

T0866 | 증원
↳ 이름 — `const REINF = { id: 'reinf', name:` (js/modes/strike.js:16)
T0867 | 통신 중계기 파괴
↳ 제목 — `{ id: 'relay', title:` (js/modes/strike.js:65)
T0868 | 유류 탱크 폭파
↳ 제목 — `{ id: 'fuel', title:` (js/modes/strike.js:67)
T0869 | 박격포 진지 제거
↳ 제목 — `{ id: 'mortar', title:` (js/modes/strike.js:69)
T0870 | 관제탑 재밍 장치 파괴
↳ 제목 — `{ id: 'tower', title:` (js/modes/strike.js:71)
T0871 | 서버 자료 확보
↳ 제목 — `{ id: 'data', title:` (js/modes/strike.js:73)
T0872 | 위성 송신
↳ 이름 — `uplink: { name:` (js/modes/strike.js:216)
T0873 | 송신 단말기를 가동해 위치 신호를 보낸다
↳ 설명 — `uplink: { name: '위성 송신', desc:` (js/modes/strike.js:216)
T0874 | 가스관 폭파
↳ 이름 — `pipeline: { name:` (js/modes/strike.js:217)
T0875 | 적 보급 가스관 분기점을 폭파한다
↳ 설명 — `pipeline: { name: '가스관 폭파', desc:` (js/modes/strike.js:217)
T0876 | 착륙장 개방
↳ 이름 — `lz: { name:` (js/modes/strike.js:218)
T0877 | 대형 수송 헬기가 내릴 착륙 지대를 연다
↳ 설명 — `lz: { name: '착륙장 개방', desc:` (js/modes/strike.js:218)
T0878 | 시료 회수
↳ 이름 — `recover: { name:` (js/modes/strike.js:219)
T0879 | 연구소에 남은 시료를 회수 지점까지 옮긴다
↳ 설명 — `recover: { name: '시료 회수', desc:` (js/modes/strike.js:219)
T0880 | 지원 과부하
↳ 이름 — `cd: { name:` (js/modes/strike.js:225)
T0881 | 스트라타젬 쿨타임 +50%
↳ 설명 — `cd: { name: '지원 과부하', desc:` (js/modes/strike.js:225)
T0882 | 짙은 연무
↳ 이름 — `fog: { name:` (js/modes/strike.js:226)
T0883 | 지도에 주 목표가 대략적인 붉은 원으로만 보임 (가까이 가야 정확히)
↳ 설명 — `fog: { name: '짙은 연무', desc:` (js/modes/strike.js:226)
T0884 | 병력 부족
↳ 이름 — `lives: { name:` (js/modes/strike.js:227)
T0885 | 증원 −1
↳ 설명 — `lives: { name: '병력 부족', desc:` (js/modes/strike.js:227)
T0886 | 통신 제한
↳ 이름 — `calls: { name:` (js/modes/strike.js:228)
T0887 | 스트라타젬 한 칸 적음
↳ 설명 — `calls: { name: '통신 제한', desc:` (js/modes/strike.js:228)
T0888 | 경계 강화
↳ 이름 — `patrol: { name:` (js/modes/strike.js:229)
T0889 | 순찰 · 증원이 1.5배 잦음
↳ 설명 — `patrol: { name: '경계 강화', desc:` (js/modes/strike.js:229)
T0890 | 시간 압박
↳ 이름 — `time: { name:` (js/modes/strike.js:230)
T0891 | 작전 시간 −25%
↳ 설명 — `time: { name: '시간 압박', desc:` (js/modes/strike.js:230)
T0892 | ${s.holdLabel || '방어'} 시작 — ${s.holdSec}초 동안 지켜라.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `closeTerm(); comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:296)
T0893 | ${c.label} 다시 들기
↳ 상호작용·항목 이름 — `tY(p.y + 0.6); c.it.enabled = true; c.it.label =` (js/modes/strike.js:299)
T0894 | 동료가 기폭 장치를 설치했다. 12초! 분기점에서 떨어져!
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `led = false; comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:302)
T0895 | 동료가 희귀 샘플 +${it.pve.r} · 샘플 +${it.pve.n}
↳ 화면 알림 — ` this.rare += it.pve.r | 0; hud.toast(it.pve.r ?` (js/modes/strike.js:305)
T0896 | 동료가 샘플 +${it.pve.n} (지금 ${this.samples})
↳ 화면 알림 — `r ? '동료가 희귀 샘플 +${it.pve.r} · 샘플 +${it.pve.n}' :` (js/modes/strike.js:305)
T0897 | 반응이 잠잠해졌다. 잠깐 숨 돌리고 탄약 챙겨.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — ` if (m.on) { comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:309)
T0898 | 잠잠해짐 · 잠시 적이 늘지 않음
↳ 무전 대사 — `, '반응이 잠잠해졌다. 잠깐 숨 돌리고 탄약 챙겨.', 3.5); hud.toast(` (js/modes/strike.js:309)
T0899 | 다시 몰려온다! 준비해.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `2.4); } else comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:309)
T0900 | 헬기 KESTREL
↳ 무전 대사 — `') { this.exfilT = m.T; comms.triggerRadioComms(` (js/modes/strike.js:310)
T0901 | 탈출 요청 수신. ${Math.round(m.T)}초 뒤 도착. 착륙 지점을 지켜라.
↳ 무전 대사 — `ilT = m.T; comms.triggerRadioComms('헬기 KESTREL',` (js/modes/strike.js:310)
T0902 | 헬기가 올 때까지 버티기
↳ 무전 대사 — `지점을 지켜라.', 4); this.c.objective.updateObjective(` (js/modes/strike.js:310)
T0903 | 동료가 증원을 불렀습니다
↳ 화면 알림 — `p[0], m.p[2]); else if (!player.dead) hud.toast(` (js/modes/strike.js:312)
T0904 | 동료가 배낭에서 보급을 꺼내 감 · 남은 보급 ${P.fuel}
↳ 화면 알림 — ` 'suppack' && P.fuel > 0) { P.fuel--; hud.toast(` (js/modes/strike.js:316)
T0905 | ${c.label} 다시 들기
↳ 상호작용·항목 이름 — `p); c.it.pos.copy(p).setY(y + 0.6); c.it.label =` (js/modes/strike.js:359)
T0906 | 증원 병력을 모두 잃었습니다.
↳ 작전 실패 이유 — `his.lives < 0) { this.lives = 0; this.end(false,` (js/modes/strike.js:388)
T0907 | <div class="pvHead"><b>세계 수호</b><span id="pvLives"></span></div><ol id="pvObjs"></ol>
↳ 화면 문구 — `box.innerHTML =` (js/modes/strike.js:401)
T0908 | <li class="${s.done ? 'done' : s === this.cur ? 'cur' : ''}${s.side ? ' opt' : ''}${s.locked ? ' wait' : ''}">${s.pre ? '<small>선행</small> ' : s.final ? '<small>최종</small> ' : ''}${s.title}${s.locked ? ' <em>잠김</em>' : s.prog ? ` <em>${s.prog}</em>` : ''}</li>
↳ 문구 — `const li = (s) =>` (js/modes/strike.js:447)
T0909 | <li class="sub opt${left.length ? '' : ' done'}">부가 ${side.length - left.length}/${side.length} · 발견 ${found}/${side.length} · 폭발물로 파괴${kn.length ? ` <em>${kn[0].title}</em>` : left.length ? ' <em>남은 곳은 돌아다니며 찾기</em>' : ''}</li>
↳ 문구 — `L.push(` (js/modes/strike.js:454)
T0910 | <li class="sub opt">적 거점 ${O.filter(o => o.cleared).length}/${O.length} 제압 · 샘플 ${this.samples | 0}${this.rare ? ` · 희귀 ${this.rare}` : ''}${this.mods?.length ? ' · ' + this.mods.map(k => MODS[k].name).join(' · ') : ''}</li>
↳ 문구 — `if (O.length || this.samples) L.push(` (js/modes/strike.js:457)
T0911 | <li class="${this.phase === 'exfil' ? 'cur' : ''}${this.sites.every(s => s.done || s.side) ? '' : ' wait'}">탈출${this.exfilT != null && this.phase === 'exfil' ? ` <em>${this.exfilT > 0 ? Math.ceil(this.exfilT) + '초' : '탑승!'}</em>` : ''}</li>
↳ 문구 — `plice(this.sites.filter(s => !s.side).length, 0,` (js/modes/strike.js:458)
T0912 | 증원 
↳ 문구 — `const lv =` (js/modes/strike.js:461)
T0913 | 전차 격파! 잘했다.
↳ 무전 대사 — `riggerRadioComms('TF-09 HQ', v.kind === 'tank' ?` (js/modes/strike.js:552)
T0914 | 장갑차 격파.
↳ 무전 대사 — `('TF-09 HQ', v.kind === 'tank' ? '전차 격파! 잘했다.' :` (js/modes/strike.js:552)
T0915 | 훈련 단말기
↳ 짧은 이름 — ` V(x, y, z), codes, round: 0, inp: '', m, short:` (js/modes/strike.js:585)
T0916 | 훈련 단말기 접속
↳ 항목 이름 — `', id: 'pv_' + id, pos: V(x, y + 1.1, z), label:` (js/modes/strike.js:586)
T0917 | 작전 시간
↳ 타이머 표시 — `comms.startTimer(` (js/modes/strike.js:606)
T0918 | 작전 시간이 다 됐습니다.
↳ 타이머 표시 — `|| 1)), () => { if (!this.guest) this.end(false,` (js/modes/strike.js:606)
T0919 | 낙하 투입. 작전: ${O.name}. ${O.pre.length ? `먼저 선행 목표 — ${preT}. 그다음 ${O.final.title}.` : `목표: ${O.final.title}.`} 부가 목표는 ${nSide}곳, 위치를 아는 건 한 곳뿐이다.${this.variant === 'zombie' ? ' 머리를 노려라.' : ''}
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:609)
T0920 | 작전 ${O.name} · 선행 ${O.pre.length} · 부가 ${nSide} · 난이도 ${D.n} ${D.name}
↳ 목표 표시 — `objective.updateObjective(` (js/modes/strike.js:610)
T0921 | 자료 내려받기
↳ 상호작용·항목 이름 — `srv.enabled = false; delete srv.pve; srv.label =` (js/modes/strike.js:633)
T0922 | 폭약 설치
↳ 항목 이름 — `'pv_' + s.id + s.targets.length, pos: pp, label:` (js/modes/strike.js:670)
T0923 | 자료 업로드 시작
↳ 상호작용·항목 이름 — `v.pve = { site: s, kind: 'upload' }; srv.label =` (js/modes/strike.js:676)
T0924 | ${label} 들기
↳ 문구 — `bel }; c.it = item(s, p.clone().setY(p.y + 0.6),` (js/modes/strike.js:705)
T0925 | 단말기
↳ 상호작용·항목 이름 — `st terminal = (id, p, title, { hold = 0, label =` (js/modes/strike.js:708)
T0926 | 위성 송신
↳ 문구 — `erminal', p, title), { holdSec: hold, holdLabel:` (js/modes/strike.js:709)
T0927 | ${label} 접속
↳ 문구 — `s.it = item(s, p.clone().setY(p.y + 1.1),` (js/modes/strike.js:715)
T0928 | 발전기 가동
↳ 문구 — `d, 'fuel', gp, title), { holdSec: 20, holdLabel:` (js/modes/strike.js:739)
T0929 | 발전기
↳ 짧은 이름 — `0, holdLabel: '발전기 가동', term: gp.clone(), short:` (js/modes/strike.js:739)
T0930 | 연료 셀
↳ 문구 — `s.cells.push(cell(s, q, fuelCellModel(),` (js/modes/strike.js:744)
T0931 | 발전기
↳ 문구 — `s.dest = gp.clone(); s.destName =` (js/modes/strike.js:747)
T0932 | 레이더
↳ 짧은 이름 — `n: true, place: this.zoneLabel(p.x, p.z), short:` (js/modes/strike.js:752)
T0933 | 위성 송신 단말기 가동
↳ 문구 — `if (key === 'uplink') final = terminal('fin', F,` (js/modes/strike.js:759)
T0934 | 송신 단말기
↳ 항목 이름 — `단말기 가동', { hold: Math.round(40 + n0 * 5), label:` (js/modes/strike.js:759)
T0935 | 가스관 분기점 폭파
↳ 문구 — `final = Object.assign(base('fin', 'detonate', F,` (js/modes/strike.js:761)
T0936 | 분기점
↳ 짧은 이름 — `se('fin', 'detonate', F, '가스관 분기점 폭파'), { short:` (js/modes/strike.js:761)
T0937 | 기폭 장치 설치
↳ 문구 — `inal.it = item(final, F.clone().setY(F.y + 1.3),` (js/modes/strike.js:763)
T0938 | 착륙 지대 확보
↳ 문구 — `final = Object.assign(base('fin', 'zone', F,` (js/modes/strike.js:767)
T0939 | 착륙 지대 확보
↳ 문구 — `, { holdSec: Math.round(50 + n0 * 7), holdLabel:` (js/modes/strike.js:767)
T0940 | 착륙 지대
↳ 짧은 이름 — `l: '착륙 지대 확보', holdR: R, term: F.clone(), short:` (js/modes/strike.js:767)
T0941 | 바이러스 시료 회수
↳ 문구 — `final = carry('fin', F, b || F, Z ?` (js/modes/strike.js:773)
T0942 | 시제 장비 회수
↳ 문구 — `nal = carry('fin', F, b || F, Z ? '바이러스 시료 회수' :` (js/modes/strike.js:773)
T0943 | 시료
↳ 문구 — `', F, b || F, Z ? '바이러스 시료 회수' : '시제 장비 회수', Z ?` (js/modes/strike.js:773)
T0944 | 시제 장비
↳ 문구 — ` || F, Z ? '바이러스 시료 회수' : '시제 장비 회수', Z ? '시료' :` (js/modes/strike.js:773)
T0945 | 회수 지점
↳ 문구 — `'시제 장비 회수', Z ? '시료' : '시제 장비', canisterModel(),` (js/modes/strike.js:773)
T0946 | 암호 장비 회수
↳ 문구 — `if (k === 'crypto') { st = carry(id, p, F,` (js/modes/strike.js:782)
T0947 | 암호 장비
↳ 문구 — `=== 'crypto') { st = carry(id, p, F, '암호 장비 회수',` (js/modes/strike.js:782)
T0948 | 송신 단말기
↳ 문구 — `(id, p, F, '암호 장비 회수', '암호 장비', canisterModel(),` (js/modes/strike.js:782)
T0949 | 폭약 운반
↳ 문구 — `se if (k === 'explosive') { st = carry(id, p, F,` (js/modes/strike.js:783)
T0950 | 폭약 상자
↳ 문구 — `=== 'explosive') { st = carry(id, p, F, '폭약 운반',` (js/modes/strike.js:783)
T0951 | 분기점
↳ 문구 — ` carry(id, p, F, '폭약 운반', '폭약 상자', crateModel(),` (js/modes/strike.js:783)
T0952 | 착륙장 전원 복구
↳ 문구 — `(k === 'power') st = power(id, p, key === 'lz' ?` (js/modes/strike.js:784)
T0953 | 연구소 전원 복구
↳ 문구 — `key === 'lz' ? '착륙장 전원 복구' : key === 'recover' ?` (js/modes/strike.js:784)
T0954 | 송신소 전원 복구
↳ 문구 — ` '착륙장 전원 복구' : key === 'recover' ? '연구소 전원 복구' :` (js/modes/strike.js:784)
T0955 | 위치 신호 안테나 정렬
↳ 문구 — `= 'dish') st = points(id, p, key === 'recover' ?` (js/modes/strike.js:785)
T0956 | 중계 안테나 3기 정렬
↳ 문구 — `ints(id, p, key === 'recover' ? '위치 신호 안테나 정렬' :` (js/modes/strike.js:785)
T0957 | 안테나
↳ 문구 — `? '위치 신호 안테나 정렬' : '중계 안테나 3기 정렬', 3, dishModel,` (js/modes/strike.js:785)
T0958 | 정렬
↳ 문구 — `호 안테나 정렬' : '중계 안테나 3기 정렬', 3, dishModel, '안테나',` (js/modes/strike.js:785)
T0959 | 가스관 밸브 3곳 잠그기
↳ 문구 — `else if (k === 'valves') st = points(id, p,` (js/modes/strike.js:786)
T0960 | 밸브
↳ 문구 — ` = points(id, p, '가스관 밸브 3곳 잠그기', 3, valveModel,` (js/modes/strike.js:786)
T0961 | 잠그기
↳ 문구 — `nts(id, p, '가스관 밸브 3곳 잠그기', 3, valveModel, '밸브',` (js/modes/strike.js:786)
T0962 | 착륙 유도등 3개 켜기
↳ 문구 — `else if (k === 'lights') st = points(id, p,` (js/modes/strike.js:787)
T0963 | 유도등
↳ 문구 — `ints(id, p, '착륙 유도등 3개 켜기', 3, beaconLightModel,` (js/modes/strike.js:787)
T0964 | 켜기
↳ 문구 — `, p, '착륙 유도등 3개 켜기', 3, beaconLightModel, '유도등',` (js/modes/strike.js:787)
T0965 | 제어실 차단 코드 입력
↳ 문구 — `odes') st = terminal(id, p, key === 'pipeline' ?` (js/modes/strike.js:788)
T0966 | 보안문 해제 코드 입력
↳ 문구 — `nal(id, p, key === 'pipeline' ? '제어실 차단 코드 입력' :` (js/modes/strike.js:788)
T0967 | 제어 단말기
↳ 항목 이름 — `ine' ? '제어실 차단 코드 입력' : '보안문 해제 코드 입력', { label:` (js/modes/strike.js:788)
T0968 | 감시 레이더 파괴
↳ 문구 — `else if (k === 'radar') st = radar(id, p, Z ?` (js/modes/strike.js:789)
T0969 | 대공 레이더 파괴
↳ 문구 — `=== 'radar') st = radar(id, p, Z ? '감시 레이더 파괴' :` (js/modes/strike.js:789)
T0970 | 적 거점 · ${['', '경', '중', '대'][size]}
↳ 제목 — `const o = this.makeSite({ id: 'op' + i, title:` (js/modes/strike.js:809)
T0971 | 감염 둥지
↳ 문구 — `, cleared: false, spawnT: rnd(6, 12), short: Z ?` (js/modes/strike.js:811)
T0972 | 막사
↳ 문구 — ` false, spawnT: rnd(6, 12), short: Z ? '감염 둥지' :` (js/modes/strike.js:811)
T0973 | 샘플 줍기 (+${size})
↳ 항목 이름 — `p' + i, pos: sp.clone().setY(sp.y + 0.5), label:` (js/modes/strike.js:816)
T0974 | ${o.title} 발견 · 생산 구조물(${o.short})을 폭발물로 부수면 증원이 끊김
↳ 화면 알림 — `dead && !this.drop) { o.known = true; hud.toast(` (js/modes/strike.js:827)
T0975 | ${o.title}에서 병력이 계속 나온다. ${o.short}을 날려 버려.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `told = true; comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:840)
T0976 | ${o.title} 생산 구조물 ${o.targets.length - left}/${o.targets.length}
↳ 화면 알림 — `if (left) { this.c.hud.toast(` (js/modes/strike.js:846)
T0977 | ${o.title} 제압. 그쪽 증원이 끊긴다. (거점 ${done}/${O.length})
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:849)
T0978 | 거점을 절반 넘게 잃자 놈들이 반격한다! 대규모 병력 접근!
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:853)
T0979 | 상자 열기
↳ 항목 이름 — `poi' + i, pos: c.clone().setY(c.y + 0.7), label:` (js/modes/strike.js:869)
T0980 | 보급 상자 · 탄약 · 수류탄 보충, 주사기 +1
↳ 화면 알림 — `timMax || 4, (player.stims | 0) + 1); hud.toast(` (js/modes/strike.js:880)
T0981 | 샘플 +${k} (지금 ${this.samples}) · 탈출해야 보상으로 남음
↳ 화면 알림 — `s += k; this.tx({ k: 'psmp', n: k }); hud.toast(` (js/modes/strike.js:881)
T0982 | 무기 상자 · ${WEAPONS[k].name} — E 로 줍기
↳ 화면 알림 — `k, P.at.clone().add(V(0.8, 0.3, 0))); hud.toast(` (js/modes/strike.js:882)
T0983 | 정찰 정보 확보 · 지도에 남은 목표 · 적 거점 · 관심 지점 표시
↳ 화면 알림 — `this.c.hud.toast(` (js/modes/strike.js:889)
T0984 | 단말기 닫기
↳ 상호작용·항목 이름 — `this.term = s; s.inp = ''; s.it.label =` (js/modes/strike.js:902)
T0985 | ${this.term.short || '단말기'} 접속
↳ 상호작용·항목 이름 — `erm?.it && !this.term.hold) this.term.it.label =` (js/modes/strike.js:906)
T0986 | 송신 시작. ${s.holdSec}초 동안 단말기 곁을 지켜라. 놈들이 신호를 듣고 몰려온다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:918)
T0987 | <b>${s.short || '단말기'} · 인증 ${s.round + 1}/${s.codes.length}</b><div class="tcode">${[...want].map((c, i) => `<em class="${i < s.inp.length ? 'on' : ''}">${ARROW[c]}</em>`).join('')}</div><span>${touch ? '화살표 버튼으로 입력 · 멀어지면 닫힘' : 'WASD · 방향키로 입력 · E 닫기'}</span>
↳ 화면 문구 — `T.innerHTML =` (js/modes/strike.js:930)
T0988 | 동료가 들고 있음
↳ 화면 알림 — `if (c.by != null) { this.c.hud.toast(` (js/modes/strike.js:936)
T0989 | ${c.label} 운반 중 · 달릴 수 없음 · ${s.destName}(으)로
↳ 화면 알림 — `this.c.hud.toast(` (js/modes/strike.js:940)
T0990 | ${c.label} 확보. ${s.destName}까지 옮겨라. 떨어뜨리지 마.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `true; this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:941)
T0991 | ${c.label} 다시 들기
↳ 상호작용·항목 이름 — `tY(p.y + 0.6); c.it.enabled = true; c.it.label =` (js/modes/strike.js:948)
T0992 | 연료 다 꽂았다. 발전기 가동 ${s.holdSec}초, 곁을 지켜라. 소리를 듣고 몰려온다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:963)
T0993 | 연료 셀 하나 꽂았다. 남은 것 ${s.cells.length - n}개.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — ` else this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:966)
T0994 | 적 전차 접근! 중장갑이다 — 로켓 · 공중 폭격으로. 뒤쪽 엔진 덮개가 약하다.
↳ 무전 대사 — `.triggerRadioComms('TF-09 HQ', kind === 'tank' ?` (js/modes/strike.js:1033)
T0995 | 적 장갑차 접근! 경장갑 — 기관총 · 유탄 · 수류탄이면 뚫린다. 병력을 태우고 있다.
↳ 무전 대사 — `적 전차 접근! 중장갑이다 — 로켓 · 공중 폭격으로. 뒤쪽 엔진 덮개가 약하다.' :` (js/modes/strike.js:1033)
T0996 | 장갑차에서 병력이 내린다!
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `if (k) comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1046)
T0997 | 증원 병력을 모두 잃었습니다.
↳ 작전 실패 이유 — `his.lives < 0) { this.lives = 0; this.end(false,` (js/modes/strike.js:1079)
T0998 | 증원 투입. 남은 증원 ${this.lives}.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1093)
T0999 | 이미 모두 가득 찼습니다
↳ 화면 알림 — `apons.supplyBox(); if (!got.length) { hud.toast(` (js/modes/strike.js:1103)
T1000 | ${T.r ? `희귀 샘플 +${T.r} · ` : ''}샘플 +${T.n}${T.r ? '' : ` (지금 ${this.samples})`} · 탈출해야 보상으로 남음
↳ 화면 알림 — `hud.toast(` (js/modes/strike.js:1109)
T1001 | 기폭 장치 설치 · 12초 — 25m 밖으로 물러나세요!
↳ 화면 알림 — `hud.toast(` (js/modes/strike.js:1114)
T1002 | 기폭 장치 작동. 12초! 최대한 멀리 떨어져!
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1115)
T1003 | 업로드 시작. 단말기 곁을 지켜라. 적이 몰려온다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `ristTap?.(); comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1129)
T1004 | ${WEAPONS[T.weapon].name} 장착 · 3번
↳ 화면 알림 — `hud.toast(` (js/modes/strike.js:1137)
T1005 | 이미 가득 찬 배낭을 메고 있습니다
↳ 화면 알림 — `= (T.fuel ?? max)) { hud.toast(old.fuel >= max ?` (js/modes/strike.js:1144)
T1006 | 메고 있는 배낭에 ${{ 연료: '연료가', 탄약: '탄약이', 보급: '보급이' }[P.unit]} 더 많습니다
↳ 화면 알림 — `.toast(old.fuel >= max ? '이미 가득 찬 배낭을 메고 있습니다' :` (js/modes/strike.js:1144)
T1007 | ${P.name} 착용 · 보급 ${weapons.pack.fuel}개 · ${document.body.classList.contains('touchUI') ? '보급 버튼' : 'B'}: 꺼내 쓰기
↳ 화면 알림 — `const G = WEAPONS[P.feeds]; hud.toast(!G ?` (js/modes/strike.js:1147)
T1008 | ${P.name} 착용 · ${SLOT_ORDER[2] === P.feeds ? `${G.name}에 연결됨` : `${G.name}을(를) 들면 이어집니다`}
↳ 화면 알림 — `t.contains('touchUI') ? '보급 버튼' : 'B'}: 꺼내 쓰기' :` (js/modes/strike.js:1147)
T1009 | 이미 모두 가득 찼습니다
↳ 화면 알림 — `if (!got.length) { hud.toast(` (js/modes/strike.js:1153)
T1010 | ${got.join(' · ')} · 남은 상자 ${it.pod.items.filter(q => q.enabled).length}
↳ 화면 알림 — `hud.toast(` (js/modes/strike.js:1155)
T1011 | 폭약 설치 · 6초 뒤 폭발 — 물러나세요
↳ 화면 알림 — `audio.pin?.(); hud.toast(` (js/modes/strike.js:1160)
T1012 | 하나 처리. 남은 것도 끝내.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `ts.length}'; comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1198)
T1013 | 잠김 — 선행 목표 ${left.length}개를 먼저: ${left.map(x => x.title).join(' · ')}
↳ 화면 알림 — `this.c.hud.toast(` (js/modes/strike.js:1202)
T1014 | ${s.title} 완료 — 정찰 정보 확보. 남은 목표 · 적 거점 · 관심 지점을 지도에 띄웠다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `al(); this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1211)
T1015 | 부가 목표 ${s.title} 완료. 잘했다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `side) this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1212)
T1016 | 최종 목표 열림 · ${O.final.title}
↳ 화면 알림 — `ked) { O.final.locked = false; this.c.hud.toast(` (js/modes/strike.js:1215)
T1017 | 선행 목표 모두 완료. ${O.final.title} 준비됐다 — 이동해.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `, 3); this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1215)
T1018 | ${s.title} 완료. 남은 선행 목표 ${rem}.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `else this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1216)
T1019 | ${O.name} 성공! 놈들이 전부 몰려온다 — 탈출 지점으로 이동, 헬기를 부른다. 남은 부가 목표는 선택이다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1220)
T1020 | 탈출 지점으로 이동
↳ 목표 표시 — `exfilT = null; this.c.objective.updateObjective(` (js/modes/strike.js:1224)
T1021 | ${C.name} 재사용 대기 ${Math.ceil(this.cool[done])}초
↳ 화면 알림 — `if (this.cool[done] > 0) { this.c.hud.toast(` (js/modes/strike.js:1253)
T1022 | 쓰러진 동료가 없습니다
↳ 화면 알림 — `ead() : this.cs?.anyDead())) { this.c.hud.toast(` (js/modes/strike.js:1254)
T1023 | ${this.airMine && !Object.keys(this.airHold).length ? '' : '동료의 '}공중 지원이 이미 진행 중 · ${Math.ceil(wait)}초 뒤에 다시
↳ 화면 알림 — `airBusy(wait) { this.c.hud.toast(` (js/modes/strike.js:1287)
T1024 | 동료가 먼저 공중 지원을 불러 내 요청은 취소됨 · 쿨타임은 돌지 않음
↳ 화면 알림 — `if (n) { this.c.hud.toast(` (js/modes/strike.js:1298)
T1025 | ${C.name} 진입 ${delay}초. 지뢰 지대 표시 — 밟지 마.
↳ 문구 — `const msg = C.mines ?` (js/modes/strike.js:1357)
T1026 | ${C.name} 투하 ${delay}초! 반경 ${C.danger}m 밖으로 — 엎드려라!
↳ 문구 — `name} 진입 ${delay}초. 지뢰 지대 표시 — 밟지 마.' : C.nuke ?` (js/modes/strike.js:1357)
T1027 | ${C.name} 진입 ${delay}초. 위험 반경 ${C.danger}m, 엄폐하라.
↳ 문구 — `반경 ${C.danger}m 밖으로 — 엎드려라!' : C.cat === 'air' ?` (js/modes/strike.js:1357)
T1028 | ${C.name} 공수 투하 요청 확인. 수송기 진입 중.
↳ 문구 — ` 반경 ${C.danger}m, 엄폐하라.' : C.cat === 'vehicle' ?` (js/modes/strike.js:1357)
T1029 | ${C.name} 요청 확인. ${delay}초.
↳ 문구 — `'vehicle' ? '${C.name} 공수 투하 요청 확인. 수송기 진입 중.' :` (js/modes/strike.js:1357)
T1030 | 전투기 HAWK
↳ 무전 대사 — `p?.(); comms.triggerRadioComms(C.cat === 'air' ?` (js/modes/strike.js:1358)
T1031 | ⚠ ${C.name} — 지뢰는 나도 밟으면 터짐
↳ 화면 알림 — `if (C.cat === 'air') this.c.hud.toast(C.mines ?` (js/modes/strike.js:1359)
T1032 | ⚠ ${C.name} — 위험 반경 ${C.danger}m · 나도 다침${C.nuke ? ' · Alt 다이브로 피해 감소' : ''}
↳ 화면 알림 — `.toast(C.mines ? '⚠ ${C.name} — 지뢰는 나도 밟으면 터짐' :` (js/modes/strike.js:1359)
T1033 | ⚠ 동료의 ${C.name} — 위험 반경 ${C.danger}m
↳ 화면 알림 — `era.position) < C.danger + 25) this.c.hud.toast(` (js/modes/strike.js:1392)
T1034 | ${W.name} 줍기
↳ 항목 이름 — `nd01(), pos: p.clone().add(V(0, 0.5, 0)), label:` (js/modes/strike.js:1536)
T1035 | ${W.name}을(를) 떨어뜨림 · 그 자리에서 다시 주울 수 있음
↳ 화면 알림 — `if (dropped) this.c.hud.toast(` (js/modes/strike.js:1544)
T1036 | ${P.name} 메기
↳ 항목 이름 — `nd01(), pos: p.clone().add(V(0, 0.4, 0)), label:` (js/modes/strike.js:1548)
T1037 | 보급 상자 챙기기
↳ 문구 — ` kind: 'supply', plus: val(up, 'mag', 'uses') },` (js/modes/strike.js:1562)
T1038 | ${PACKS[k].name} 메기
↳ 문구 — `kPack(k), { kind: 'pack', pack: k, fuel: null },` (js/modes/strike.js:1563)
T1039 | ${W.name} 꺼내기
↳ 문구 — `Gun(key), { kind: 'weapon', weapon: key, ammo },` (js/modes/strike.js:1566)
T1040 | ${PACKS[W.pack].name} 메기
↳ 문구 — `ck), { kind: 'pack', pack: W.pack, fuel: null },` (js/modes/strike.js:1567)
T1041 | 거치포 설치 완료. 방패 뒤로 가서 잡아.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `f (!F.ghost) comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1603)
T1042 | 보급품 도착. 상자는 네 개다.
↳ 무전 대사 — `ggerRadioComms('TF-09 HQ', F.kind === 'supply' ?` (js/modes/strike.js:1611)
T1043 | ${F.kind.startsWith('pack:') ? PACKS[F.kind.slice(5)].name : WEAPONS[F.kind.slice(7)].name} 도착. 포드에서 꺼내.
↳ 무전 대사 — `HQ', F.kind === 'supply' ? '보급품 도착. 상자는 네 개다.' :` (js/modes/strike.js:1611)
T1044 | 두 손 다 날아갔다! 이제 핵을 못 가린다. 가슴을 집중 사격해!
↳ 문구 — `] ? 'hand2' : 'hand1', z.lost[1] && z.lost[-1] ?` (js/modes/strike.js:1724)
T1045 | 손이 터져 나갔다! 남은 손도 날려 버리면 핵을 못 가린다.
↳ 문구 — `t[-1] ? '두 손 다 날아갔다! 이제 핵을 못 가린다. 가슴을 집중 사격해!' :` (js/modes/strike.js:1724)
T1046 | 기가 워커가 잔해를 던진다! 떨어지는 그림자를 보고 옆으로 피해!
↳ 오류 안내 — `if (ev === 'throw') say('throw',` (js/modes/strike.js:1725)
T1047 | 빠른 놈들이 온다. 낮게 달려 오는 것들 조심해.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `0 }); if (n) comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1794)
T1048 | 초대형 반응... 기가 워커다! 공중 폭격을 아껴 둬. 가슴 핵이 약점.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `s.yawTo(q)); comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1804)
T1049 | 유도등
↳ 문구 — `= false; v.m.lamp.material.color.set(s.vName ===` (js/modes/strike.js:1813)
T1050 | ${s.vName || '밸브'} 하나 끝. 남은 것 ${s.valves.length - n}개.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `lse { this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1819)
T1051 | 반응이 잠잠해졌다. 잠깐 숨 돌리고 탄약 챙겨.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `on) { this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1827)
T1052 | 잠잠해짐 · 잠시 적이 늘지 않음
↳ 무전 대사 — `잠잠해졌다. 잠깐 숨 돌리고 탄약 챙겨.', 3.5); this.c.hud.toast(` (js/modes/strike.js:1827)
T1053 | 다시 몰려온다! 준비해.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `else this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1828)
T1054 | 적 신호탄! 증원 병력이 온다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1846)
T1055 | ${s.holdLabel || '자료 업로드'} ${s.prog}${me || !this.coopOn ? '' : ' · 동료가 지키는 중'}
↳ 화면 중앙 큰 배너 — `ner(on || (this.coopOn && this.anyNear(tp, R)) ?` (js/modes/strike.js:1962)
T1056 | ${s.holdLabel || '업로드'} 멈춤 — ${s.kind === 'zone' ? '파란 원 안으로' : s.kind === 'fuel' ? '발전기 곁으로' : '단말기 곁으로'}
↳ 화면 중앙 큰 배너 — `g}${me || !this.coopOn ? '' : ' · 동료가 지키는 중'}' :` (js/modes/strike.js:1962)
T1057 | ${c.label} 운반 중 · ${s.destName}까지 ${Math.round(d)}m
↳ 화면 중앙 큰 배너 — `ld && !x.done) && !this.turning) hud.waveBanner(` (js/modes/strike.js:1972)
T1058 | 착륙 지대 확보 시작. ${s.holdSec}초 동안 원 안에서 버텨라. 원 밖으로 나가면 멈춘다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:1980)
T1059 | 기폭까지 ${Math.max(0, sec)}초 — ${d < 25 ? `너무 가까움 (${Math.round(d)}m)` : '안전 거리'}
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/strike.js:1990)
T1060 | ${s.vName || '밸브'} ${s.vVerb || '잠그기'} 멈춤 — 곁에 머물러야 함
↳ 화면 중앙 큰 배너 — `r(null); if (!player.dead && !s.done) hud.toast(` (js/modes/strike.js:2010)
T1061 | ${s.vName || '밸브'} ${s.vVerb || '잠그기'} ${Math.min(100, Math.floor(v.t / 3 * 100))}%
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/strike.js:2013)
T1062 | 초
↳ 문구 — `const ct = cd > 0 ? Math.ceil(cd) +` (js/modes/strike.js:2051)
T1063 | 같은 줄 탭: 취소
↳ 문구 — `const hint = this.aimCall >= 0 ? (touch ?` (js/modes/strike.js:2058)
T1064 | Z: 취소 · P: 발밑에 호출
↳ 문구 — `nt = this.aimCall >= 0 ? (touch ? '같은 줄 탭: 취소' :` (js/modes/strike.js:2058)
T1065 | 화살표로 코드 입력 · 목록 탭: 닫기
↳ 문구 — `소' : 'Z: 취소 · P: 발밑에 호출') : this.menu ? (touch ?` (js/modes/strike.js:2058)
T1066 | WASD·방향키로 코드 입력 · Z 닫기
↳ 문구 — `: this.menu ? (touch ? '화살표로 코드 입력 · 목록 탭: 닫기' :` (js/modes/strike.js:2058)
T1067 | 목록을 탭해 스트라타젬
↳ 문구 — ` 목록 탭: 닫기' : 'WASD·방향키로 코드 입력 · Z 닫기') : touch ?` (js/modes/strike.js:2058)
T1068 | Z 스트라타젬
↳ 문구 — `D·방향키로 코드 입력 · Z 닫기') : touch ? '목록을 탭해 스트라타젬' :` (js/modes/strike.js:2058)
T1069 | <b>${this.calls[this.aimCall].name}</b> 신호기 · ${touch ? '사격 버튼: 던지기' : '사격(K · 클릭): 던지기 · P: 발밑에 바로'}
↳ 문구 — `const armTxt = this.aimCall >= 0 ?` (js/modes/strike.js:2062)
T1070 | 연무 속 목표 확인 · ${s.title}
↳ 화면 알림 — `.at[2] - pp.z) < 60) { s.seen = true; hud.toast(` (js/modes/strike.js:2073)
T1071 | 부가 목표 발견 · ${s.title}
↳ 화면 알림 — `hud.toast(` (js/modes/strike.js:2078)
T1072 | 새 부가 목표 확인: ${s.title}. 폭발물로 날려 버려.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `tle}', 2.6); comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:2078)
T1073 | 헬기 KESTREL
↳ 무전 대사 — `xf', T: this.exfilT }); comms.triggerRadioComms(` (js/modes/strike.js:2124)
T1074 | 탈출 요청 수신. ${this.D.exfil}초 뒤 도착. 착륙 지점을 지켜라.
↳ 무전 대사 — `exfilT }); comms.triggerRadioComms('헬기 KESTREL',` (js/modes/strike.js:2124)
T1075 | 헬기가 올 때까지 버티기
↳ 목표 표시 — `this.c.objective.updateObjective(` (js/modes/strike.js:2125)
T1076 | 헬기 도착까지 ${Math.ceil(this.exfilT)}초
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/strike.js:2132)
T1077 | 헬기 KESTREL
↳ 무전 대사 — `comms.triggerRadioComms(` (js/modes/strike.js:2138)
T1078 | 접근 중. 옆문 열었다, 바로 타라.
↳ 무전 대사 — `comms.triggerRadioComms('헬기 KESTREL',` (js/modes/strike.js:2138)
T1079 | 헬기에 탑승
↳ 목표 표시 — `exfilT <= 0) { this.c.objective.updateObjective(` (js/modes/strike.js:2140)
T1080 | 탑승 완료 · 동료를 기다리는 중
↳ 화면 알림 — `!this.boarded) { this.boarded = true; hud.toast(` (js/modes/strike.js:2155)
T1081 | 탑승 완료 · 동료 기다리는 중 — ${left}초 뒤 이륙
↳ 화면 중앙 큰 배너 — `hud.waveBanner(this.boarded ?` (js/modes/strike.js:2159)
T1082 | 헬기에 탑승하라! ${left}초 뒤 이륙
↳ 화면 중앙 큰 배너 — ` 완료 · 동료 기다리는 중 — ${left}초 뒤 이륙' : this.coopOn ?` (js/modes/strike.js:2159)
T1083 | 헬기에 탑승하라!
↳ 화면 중앙 큰 배너 — ` 이륙' : this.coopOn ? '헬기에 탑승하라! ${left}초 뒤 이륙' :` (js/modes/strike.js:2159)

## js/modes/insertion.js
_낙하산 투입 안내_

T1084 | 초록 불 · 점프! [점프]
↳ 화면 중앙 큰 배너 — `hud.waveBanner(this.green ?` (js/modes/insertion.js:282)
T1085 | 강하 대기 · 빨간 불
↳ 화면 중앙 큰 배너 — `hud.waveBanner(this.green ? '초록 불 · 점프! [점프]' :` (js/modes/insertion.js:282)
T1086 | 자유 낙하 · 고도 ${Math.round(alt)}m · [점프] 낙하산
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/insertion.js:304)
T1087 | 낙하산 · 고도 ${Math.round(alt)}m
↳ 화면 중앙 큰 배너 — `if (this.stage === 'chute') hud.waveBanner(` (js/modes/insertion.js:334)

## js/modes/difficulty.js
_난이도 이름·설명_

T1088 | 워커
↳ 문구 — `export const KIND_NAME = { walker:` (js/modes/difficulty.js:8)
T1089 | 아머
↳ 문구 — `export const KIND_NAME = { walker: '워커', armor:` (js/modes/difficulty.js:8)
T1090 | 헌터
↳ 문구 — `KIND_NAME = { walker: '워커', armor: '아머', hunter:` (js/modes/difficulty.js:8)
T1091 | 대시
↳ 문구 — `{ walker: '워커', armor: '아머', hunter: '헌터', dash:` (js/modes/difficulty.js:8)
T1092 | 하이
↳ 문구 — `커', armor: '아머', hunter: '헌터', dash: '대시', high:` (js/modes/difficulty.js:8)
T1093 | 워리어
↳ 문구 — `, hunter: '헌터', dash: '대시', high: '하이', warrior:` (js/modes/difficulty.js:8)
T1094 | 브루저
↳ 문구 — `dash: '대시', high: '하이', warrior: '워리어', bruiser:` (js/modes/difficulty.js:8)
T1095 | 차저
↳ 문구 — `: '하이', warrior: '워리어', bruiser: '브루저', charger:` (js/modes/difficulty.js:8)
T1096 | 기가
↳ 문구 — `ior: '워리어', bruiser: '브루저', charger: '차저', giga:` (js/modes/difficulty.js:8)
T1097 | 시타델
↳ 문구 — `iser: '브루저', charger: '차저', giga: '기가', citadel:` (js/modes/difficulty.js:8)
T1098 | 정찰
↳ 문구 — `L(1,` (js/modes/difficulty.js:12)
T1099 | 소탕
↳ 문구 — `L(2,` (js/modes/difficulty.js:13)
T1100 | 교전
↳ 문구 — `L(3,` (js/modes/difficulty.js:14)
T1101 | 강습
↳ 문구 — `L(4,` (js/modes/difficulty.js:15)
T1102 | 격전
↳ 문구 — `L(5,` (js/modes/difficulty.js:16)
T1103 | 섬멸
↳ 문구 — `L(6,` (js/modes/difficulty.js:17)
T1104 | 사투
↳ 문구 — `L(7,` (js/modes/difficulty.js:18)
T1105 | 재앙
↳ 문구 — `L(8,` (js/modes/difficulty.js:19)
T1106 | 지옥
↳ 문구 — `L(9,` (js/modes/difficulty.js:20)
T1107 | 종말
↳ 문구 — `L(10,` (js/modes/difficulty.js:21)

## js/modes/stratagems.js
_지원 요청(스트라타젬) 이름·설명_

T1108 | 저격소총
↳ 이름 — `sniper:   { name:` (js/modes/stratagems.js:7)
T1109 | 유탄발사기
↳ 이름 — `launcher: { name:` (js/modes/stratagems.js:8)
T1110 | 화염방사기
↳ 이름 — `flamer:   { name:` (js/modes/stratagems.js:9)
T1111 | 기관총
↳ 이름 — `mg:       { name:` (js/modes/stratagems.js:10)
T1112 | 경기관총
↳ 이름 — `lmg:      { name:` (js/modes/stratagems.js:11)
T1113 | 미니건
↳ 이름 — `minigun:  { name:` (js/modes/stratagems.js:12)
T1114 | 로켓발사기
↳ 이름 — `rocket:   { name:` (js/modes/stratagems.js:13)
T1115 | 일회용 고폭탄 발사기
↳ 이름 — `dhe:      { name:` (js/modes/stratagems.js:14)
T1116 | 4연장 레이저 유도 미사일
↳ 이름 — `qmsl:     { name:` (js/modes/stratagems.js:15)
T1117 | 집속탄 로켓 발사기
↳ 이름 — `crocket:  { name:` (js/modes/stratagems.js:17)
T1118 | 점착 유탄 발사기
↳ 이름 — `stickygl: { name:` (js/modes/stratagems.js:18)
T1119 | 대전차 고폭탄 발사기
↳ 이름 — `athe:     { name:` (js/modes/stratagems.js:19)
T1120 | 크리메이터
↳ 이름 — `cremator: { name:` (js/modes/stratagems.js:21)
T1121 | 중기관총
↳ 이름 — `hmg:      { name:` (js/modes/stratagems.js:23)
T1122 | 맥시건
↳ 이름 — `maxigun:  { name:` (js/modes/stratagems.js:24)
T1123 | 보급 배낭
↳ 이름 — `suppack:  { name:` (js/modes/stratagems.js:26)
T1124 | 공중 정밀 타격
↳ 이름 — `strike:   { pen: 3, name:` (js/modes/stratagems.js:29)
T1125 | 공중 기총 소사
↳ 이름 — `gunrun:   { pen: 3, name:` (js/modes/stratagems.js:30)
T1126 | 공중 집속탄 폭격
↳ 이름 — `cluster:  { pen: 1, name:` (js/modes/stratagems.js:31)
T1127 | 공중 융단 폭격
↳ 이름 — `barrage:  { pen: 3, name:` (js/modes/stratagems.js:32)
T1128 | 공중 네이팜 폭격
↳ 이름 — `napalm:   { pen: 2, name:` (js/modes/stratagems.js:33)
T1129 | 공중 백린탄 투하
↳ 이름 — `wpdrop:   { pen: 2, name:` (js/modes/stratagems.js:35)
T1130 | 공중 소이탄 폭격
↳ 이름 — `incbomb:  { pen: 2, name:` (js/modes/stratagems.js:36)
T1131 | 공중 개틀링 집중 타격
↳ 이름 — `gatling:  { pen: 3, name:` (js/modes/stratagems.js:38)
T1132 | 공중 전술핵
↳ 이름 — `nuke:     { pen: 3, name:` (js/modes/stratagems.js:40)
T1133 | 공중 대인 지뢰 투하
↳ 이름 — `apmines:  { pen: 1, name:` (js/modes/stratagems.js:42)
T1134 | 경량 오토바이
↳ 이름 — `bike:     { name:` (js/modes/stratagems.js:44)
T1135 | 경량 공수 차량
↳ 이름 — `lav:      { name:` (js/modes/stratagems.js:45)
T1136 | 전술 공수 차량
↳ 이름 — `tav:      { name:` (js/modes/stratagems.js:46)
T1137 | 차량 중기관총
↳ 이름 — `elay: 3.5, color: 0xffc040, veh: 'tav', guns: [[` (js/modes/stratagems.js:46)
T1138 | 경량 공수 전차
↳ 이름 — `ltank:    { pen: 3, name:` (js/modes/stratagems.js:47)
T1139 | 주포
↳ 이름 — `ay: 3.5, color: 0xffc040, veh: 'ltank', guns: [[` (js/modes/stratagems.js:47)
T1140 | 동축 기관총
↳ 이름 — `xffc040, veh: 'ltank', guns: [['주포', 'ptank'], [` (js/modes/stratagems.js:47)
T1141 | 기관총 포탑
↳ 이름 — `sentry:   { pen: 1, name:` (js/modes/stratagems.js:49)
T1142 | 개틀링 센트리
↳ 이름 — `gsentry:  { pen: 1, name:` (js/modes/stratagems.js:50)
T1143 | 로켓 포탑
↳ 이름 — `rsentry:  { pen: 3, name:` (js/modes/stratagems.js:51)
T1144 | 중기관총 거치포
↳ 이름 — `mgpost:   { pen: 3, name:` (js/modes/stratagems.js:53)
T1145 | 보급 투하
↳ 이름 — `supply:   { name:` (js/modes/stratagems.js:55)
T1146 | 지원 무기
↳ 문구 — `export const CAT_NAME = { weapon:` (js/modes/stratagems.js:65)
T1147 | 공중 지원
↳ 문구 — `export const CAT_NAME = { weapon: '지원 무기', air:` (js/modes/stratagems.js:65)
T1148 | 포탑
↳ 문구 — `_NAME = { weapon: '지원 무기', air: '공중 지원', sentry:` (js/modes/stratagems.js:65)
T1149 | 방어
↳ 문구 — `n: '지원 무기', air: '공중 지원', sentry: '포탑', defense:` (js/modes/stratagems.js:65)
T1150 | 보급
↳ 문구 — `r: '공중 지원', sentry: '포탑', defense: '방어', supply:` (js/modes/stratagems.js:65)
T1151 | 차량
↳ 문구 — `try: '포탑', defense: '방어', supply: '보급', vehicle:` (js/modes/stratagems.js:65)
T1152 | 먼 거리에서 한 발로 적을 눕히는 볼트액션 소총입니다. 고배율 조준경 덕에 정밀하고, 한 발의 위력이 엄청나 중장갑도 뚫고 지나갑니다. 대신 한 발마다 노리쇠를 당겨야 해서 가까이 몰려드는 무리에는 약합니다.
↳ 문구 — `sniper:` (js/modes/stratagems.js:119)
T1153 | 유탄 네 발을 넣고 쏘는 펌프식 발사기입니다. 무리 한가운데를 통째로 날리고 일반 장갑도 뚫지만, 유탄을 한 발씩 채워야 하고 발밑에서 터지면 자신도 다칩니다.
↳ 문구 — `launcher:` (js/modes/stratagems.js:120)
T1154 | 가까운 거리를 불바다로 만드는 분사형 무기입니다. 여럿을 한꺼번에 태우고 불이 붙은 적은 계속 피해를 입지만, 사거리가 짧고 장갑에는 통하지 않습니다.
↳ 문구 — `flamer:` (js/modes/stratagems.js:121)
T1155 | 100발 드럼 탄창을 쓰는 묵직한 기본형 기관총입니다. 한 발 한 발이 강해 일반 장갑까지 뚫지만, 무겁고 반동이 있으며 재장전이 오래 걸립니다.
↳ 문구 — `mg:` (js/modes/stratagems.js:122)
T1156 | 일반적인 기관총보다 높은 연사율과 많은 탄창 수를 지닌 특화형 모델입니다. 가볍고 인체공학적인 설계 덕에 재장전이 빠르지만, 다소 약한 단발 화력을 지니고 있습니다.
↳ 문구 — `lmg:` (js/modes/stratagems.js:123)
T1157 | 여러 총열이 돌며 분당 1,800발을 쏟아붓는 회전식 기관총입니다. 탄창 하나에 500발이 들어 화력이 끊기지 않지만, 쏘기 전에 예열이 필요하고 들고 있으면 걸음이 크게 느려집니다.
↳ 문구 — `minigun:` (js/modes/stratagems.js:124)
T1158 | 쌍발 노즐로 굵은 불기둥을 뿜는 중화염방사기입니다. 앞에 있는 적을 한꺼번에 태우고 중장갑까지 녹이며, 차저나 기가 워커처럼 덩치 큰 적에게는 두 배로 셉니다. 총에 달린 연료는 금방 떨어지지만, 포드 반대쪽에 실려 온 연료통 배낭을 메면 재장전 없이 1분 동안 태울 수 있습니다.
↳ 문구 — `cremator:` (js/modes/stratagems.js:125)
T1159 | 중장갑까지 뚫는 로켓을 곧게 쏘아 보내는 발사기입니다. 차저 워커처럼 단단한 적을 상대하기 좋지만, 한 발마다 재장전해야 하고 탄이 모두 여섯 발뿐입니다.
↳ 문구 — `rocket:` (js/modes/stratagems.js:126)
T1160 | 한 발 쏘고 버리는 일회용 발사기 두 개가 한 번에 떨어집니다. 포물선으로 빠르게 날아가 넓은 범위에 강한 피해를 입히고 일반 장갑도 뚫지만, 대기 시간이 조금 깁니다.
↳ 문구 — `dhe:` (js/modes/stratagems.js:127)
T1161 | 미사일 관 네 개를 묶은 유도 발사기입니다. 조준선 가까이 있는 적을 레이저로 잡아 주고, 쏜 미사일은 스스로 따라가 꽂혀 중장갑에도 큰 구멍을 냅니다. 대신 네 발이 전부라 다시 채울 수 없고, 다 쏘면 발사기를 버립니다.
↳ 문구 — `qmsl:` (js/modes/stratagems.js:128)
T1162 | 맞은 자리에서 자탄을 옆으로 흩뿌리는 특화형 로켓 발사기입니다. 직격하면 중장갑까지 뚫고 주변 무리도 함께 쓸어 내지만, 재장전하는 동안 움직일 수 없습니다.
↳ 문구 — `crocket:` (js/modes/stratagems.js:129)
T1163 | 맞은 자리에 붙었다가 잠시 뒤 터지는 유탄을 쏘는 발사기입니다. 적의 몸이나 벽에 정확히 붙여 터뜨릴 수 있지만, 바로 터지지 않아 달려드는 적에게는 한 박자 늦습니다.
↳ 문구 — `stickygl:` (js/modes/stratagems.js:130)
T1164 | 가장 단단한 적을 노리는 대전차 발사기입니다. 직격하면 엄청난 피해를 주고 대기 시간도 짧지만, 한 번에 두 발뿐이라 빗나가면 손해가 큽니다.
↳ 문구 — `athe:` (js/modes/stratagems.js:131)
T1165 | 전술 공수 차량에 달리던 중기관총을 손에 들게 만든 무기입니다. 한 발 한 발이 아주 무거워 중장갑까지 뚫고 사거리도 길지만, 연사가 기관총보다 느리고 들고 있으면 걸음이 무거워집니다.
↳ 문구 — `hmg:` (js/modes/stratagems.js:132)
T1166 | 미니건보다 더 빠르고 더 센 회전식 중화기입니다. 함께 실려 온 탄약 배낭에서 바로 탄을 받아 재장전 없이 삼천 발을 쏟아붓고 일반 장갑까지 뚫습니다. 대신 배낭을 메지 않으면 한 발도 쏠 수 없고, 다시 부르기까지 아주 오래 걸립니다.
↳ 문구 — `maxigun:` (js/modes/stratagems.js:133)
T1167 | 전투기 한 대가 조준한 곳에 폭탄 세 발을 떨어뜨립니다. 중장갑까지 뚫고 대기 시간도 짧아 어디에나 쓰기 좋지만, 떨어지기까지 시간이 걸려 달리는 무리는 놓치기 쉽습니다.
↳ 문구 — `strike:` (js/modes/stratagems.js:134)
T1168 | 전투기가 기관포로 땅을 한 줄로 길게 훑고 지나갑니다. 중장갑도 뚫고 대기 시간이 아주 짧아 자주 부를 수 있지만, 폭이 좁고 한 발의 위력은 폭탄보다 약합니다.
↳ 문구 — `gunrun:` (js/modes/stratagems.js:135)
T1169 | 공격기가 천천히 날며 개틀링 기관포를 한 줄에 집중해서 퍼붓습니다. 기총 소사보다 훨씬 아프고 오래 이어지며 중장갑도 뚫지만, 두들기는 폭이 좁아 큰 적의 발을 묶어 둔 자리에 부르는 것이 좋습니다.
↳ 문구 — `gatling:` (js/modes/stratagems.js:136)
T1170 | 공중에서 열린 통이 작은 폭탄을 넓게 흩뿌립니다. 넓게 퍼진 무리를 한 번에 정리하기 좋지만, 경장갑까지만 뚫어 단단한 적에게는 통하지 않습니다.
↳ 문구 — `cluster:` (js/modes/stratagems.js:137)
T1171 | 전투기 두 대가 나란히 날며 폭탄을 줄지어 떨어뜨립니다. 넓고 긴 구역을 중장갑째로 갈아엎지만, 위험 범위가 아주 넓어 충분히 물러나 있어야 합니다.
↳ 문구 — `barrage:` (js/modes/stratagems.js:138)
T1172 | 떨어진 자리를 한동안 불바다로 만드는 소이 폭탄입니다. 길목을 막고 무리를 태우는 데 뛰어나지만, 불길은 아군을 가리지 않고 중장갑에는 통하지 않습니다.
↳ 문구 — `napalm:` (js/modes/stratagems.js:139)
T1173 | 공중에서 터지며 백린을 넓게 흩뿌리는 폭탄 다섯 발을 떨어뜨립니다. 백린이 묻은 적은 오랫동안 계속 타들어 가 덩치 큰 무리에 좋지만, 폭발 자체는 작아 바로 쓰러뜨리지는 못합니다.
↳ 문구 — `wpdrop:` (js/modes/stratagems.js:140)
T1174 | 전투기 세 대가 아주 넓은 구역에 소이탄을 쏟아붓습니다. 넓은 폭발과 함께 휘말린 적 모두에게 불을 붙이지만, 불길은 터진 직후 잠깐뿐이라 길목을 막아 두지는 못합니다.
↳ 문구 — `incbomb:` (js/modes/stratagems.js:141)
T1175 | 작전의 흐름을 한 번에 바꾸는 전술핵 한 발을 떨어뜨립니다. 아주 넓은 범위를 쓸어버리고 가운데에서는 기가 워커도 한 방에 쓰러지지만, 대기 시간이 15분이라 사실상 한 판에 한 번입니다.
↳ 문구 — `nuke:` (js/modes/stratagems.js:142)
T1176 | 전투기가 지나가며 대인 지뢰를 넓게 뿌립니다. 밟은 적을 큰 폭발로 날려 길목을 지키기 좋지만, 중장갑에는 거의 통하지 않고 대원이 밟아도 터집니다.
↳ 문구 — `apmines:` (js/modes/stratagems.js:143)
T1177 | 혼자 타는 가벼운 오토바이입니다. 어떤 차량보다 빠르고 대기 시간도 짧지만, 장갑이 없어 쉽게 부서지고 빠른 속도로 부딪히면 탑승자가 튕겨 나가 제법 다칩니다.
↳ 문구 — `bike:` (js/modes/stratagems.js:144)
T1178 | 네 명이 타는 빠른 공수 차량입니다. 빠르게 달릴수록 세게 들이받아 하이 워커까지 치어 넘기지만, 지붕이 없고 달린 무기도 없습니다.
↳ 문구 — `lav:` (js/modes/stratagems.js:145)
T1179 | 뒤에 중기관총을 단 전투용 공수 차량입니다. 달리면서 중장갑까지 뚫는 묵직한 사격을 퍼붓지만, 사수가 따로 있어야 하고 탄이 정해져 있습니다.
↳ 문구 — `tav:` (js/modes/stratagems.js:146)
T1180 | 하늘에서 떨어뜨릴 수 있게 가볍게 만든 2인용 경전차입니다. 궤도로 달리며 튼튼하고 주포가 중장갑까지 뚫으며 부딪혀도 탑승자가 다치지 않지만, 느리고 대기 시간이 깁니다.
↳ 문구 — `ltank:` (js/modes/stratagems.js:147)
T1181 | 스스로 적을 찾아 쏘는 기본형 기관총 포탑입니다. 등 뒤나 길목을 맡기기 좋지만, 탄이 넉넉하지 않고 단단한 적에게는 힘이 부족합니다.
↳ 문구 — `sentry:` (js/modes/stratagems.js:148)
T1182 | 미니건을 얹은 포탑입니다. 700발을 엄청난 속도로 쏟아부어 몰려드는 무리를 막아 내지만, 한 발의 위력이 약하고 쏘기 전에 총열이 도는 시간이 필요합니다.
↳ 문구 — `gsentry:` (js/modes/stratagems.js:149)
T1183 | 크고 단단한 적을 로켓으로 노리는 포탑입니다. 중장갑도 뚫고 사거리가 길지만, 로켓이 열두 발뿐이고 가까이 있는 아군도 폭발에 휘말립니다.
↳ 문구 — `rsentry:` (js/modes/stratagems.js:150)
T1184 | 보급 상자 두 개를 등에 메고 다니는 배낭입니다. 원할 때 언제든 하나씩 꺼내 탄약 절반, 수류탄과 주사기 두 개씩, 방탄판 일부를 채웁니다. 포드의 보급 상자를 챙길 때마다 한 칸씩 다시 차지만, 배낭 칸을 차지해서 연료통이나 탄약 배낭과 같이 멜 수 없습니다.
↳ 문구 — `suppack:` (js/modes/stratagems.js:151)
T1185 | 방패 뒤에 서서 쏘는 쌍열 중기관총입니다. 중장갑까지 뚫는 탄 600발을 쉬지 않고 퍼붓고 정면 공격을 막아 주지만, 자리를 옮길 수 없고 받침대가 천천히 돌아 옆과 뒤가 약합니다. 탄을 다 쓰면 그대로 버려집니다.
↳ 문구 — `mgpost:` (js/modes/stratagems.js:152)
T1186 | 보급 상자 네 개를 실은 포드를 떨어뜨립니다. 상자 하나마다 탄약 절반, 수류탄과 주사기 두 개씩, 방탄판 일부를 채워 줍니다. 모든 대원에게 기본으로 지급되며 칸을 차지하지 않습니다.
↳ 문구 — `supply:` (js/modes/stratagems.js:153)
T1187 | 차체
↳ 문구 — `const veh = (hp, armor, kmh, seats) => [[` (js/modes/stratagems.js:156)
T1188 | 장갑
↳ 문구 — ` veh = (hp, armor, kmh, seats) => [['차체', hp], [` (js/modes/stratagems.js:156)
T1189 | 최고 속도
↳ 문구 — `or, kmh, seats) => [['차체', hp], ['장갑', armor], [` (js/modes/stratagems.js:156)
T1190 | 탑승
↳ 문구 — `, hp], ['장갑', armor], ['최고 속도', '${kmh}km/h'], [` (js/modes/stratagems.js:156)
T1191 | ${seats}명
↳ 문구 — `, ['장갑', armor], ['최고 속도', '${kmh}km/h'], ['탑승',` (js/modes/stratagems.js:156)
T1192 | 폭탄
↳ 문구 — `strike: [[` (js/modes/stratagems.js:158)
T1193 | 3발
↳ 문구 — `strike: [['폭탄',` (js/modes/stratagems.js:158)
T1194 | 폭발 반경
↳ 문구 — `strike: [['폭탄', '3발'], [` (js/modes/stratagems.js:158)
T1195 | 기관포
↳ 문구 — `gunrun: [[` (js/modes/stratagems.js:159)
T1196 | 20발
↳ 문구 — `gunrun: [['기관포',` (js/modes/stratagems.js:159)
T1197 | 훑는 길이
↳ 문구 — `gunrun: [['기관포', '20발'], [` (js/modes/stratagems.js:159)
T1198 | 기관포
↳ 문구 — `gatling: [[` (js/modes/stratagems.js:160)
T1199 | 40발
↳ 문구 — `gatling: [['기관포',` (js/modes/stratagems.js:160)
T1200 | 탄착 범위
↳ 문구 — `gatling: [['기관포', '40발'], [` (js/modes/stratagems.js:160)
T1201 | 이어지는 시간
↳ 문구 — `atling: [['기관포', '40발'], ['탄착 범위', '32 × 7m'], [` (js/modes/stratagems.js:160)
T1202 | 4.6초
↳ 문구 — `'기관포', '40발'], ['탄착 범위', '32 × 7m'], ['이어지는 시간',` (js/modes/stratagems.js:160)
T1203 | 자탄
↳ 문구 — `cluster: [[` (js/modes/stratagems.js:161)
T1204 | 30발
↳ 문구 — `cluster: [['자탄',` (js/modes/stratagems.js:161)
T1205 | 범위
↳ 문구 — `cluster: [['자탄', '30발'], [` (js/modes/stratagems.js:161)
T1206 | 약 50 × 25m
↳ 문구 — `cluster: [['자탄', '30발'], ['범위',` (js/modes/stratagems.js:161)
T1207 | 폭탄
↳ 문구 — `barrage: [[` (js/modes/stratagems.js:162)
T1208 | 16발
↳ 문구 — `barrage: [['폭탄',` (js/modes/stratagems.js:162)
T1209 | 폭발 반경
↳ 문구 — `barrage: [['폭탄', '16발'], [` (js/modes/stratagems.js:162)
T1210 | 소이탄
↳ 문구 — `napalm: [[` (js/modes/stratagems.js:163)
T1211 | 6발
↳ 문구 — `napalm: [['소이탄',` (js/modes/stratagems.js:163)
T1212 | 불타는 시간
↳ 문구 — `napalm: [['소이탄', '6발'], [` (js/modes/stratagems.js:163)
T1213 | 14초
↳ 문구 — `napalm: [['소이탄', '6발'], ['불타는 시간',` (js/modes/stratagems.js:163)
T1214 | 백린탄
↳ 문구 — `wpdrop: [[` (js/modes/stratagems.js:164)
T1215 | 5발
↳ 문구 — `wpdrop: [['백린탄',` (js/modes/stratagems.js:164)
T1216 | 백린 범위
↳ 문구 — `wpdrop: [['백린탄', '5발'], [` (js/modes/stratagems.js:164)
T1217 | 약 60 × 22m
↳ 문구 — `wpdrop: [['백린탄', '5발'], ['백린 범위',` (js/modes/stratagems.js:164)
T1218 | 타는 시간
↳ 문구 — `drop: [['백린탄', '5발'], ['백린 범위', '약 60 × 22m'], [` (js/modes/stratagems.js:164)
T1219 | 20초
↳ 문구 — `'백린탄', '5발'], ['백린 범위', '약 60 × 22m'], ['타는 시간',` (js/modes/stratagems.js:164)
T1220 | 소이탄
↳ 문구 — `incbomb: [[` (js/modes/stratagems.js:165)
T1221 | 24발
↳ 문구 — `incbomb: [['소이탄',` (js/modes/stratagems.js:165)
T1222 | 범위
↳ 문구 — `incbomb: [['소이탄', '24발'], [` (js/modes/stratagems.js:165)
T1223 | 약 85 × 50m
↳ 문구 — `incbomb: [['소이탄', '24발'], ['범위',` (js/modes/stratagems.js:165)
T1224 | 타는 시간
↳ 문구 — `ncbomb: [['소이탄', '24발'], ['범위', '약 85 × 50m'], [` (js/modes/stratagems.js:165)
T1225 | 7초
↳ 문구 — `[['소이탄', '24발'], ['범위', '약 85 × 50m'], ['타는 시간',` (js/modes/stratagems.js:165)
T1226 | 폭탄
↳ 문구 — `nuke: [[` (js/modes/stratagems.js:166)
T1227 | 1발
↳ 문구 — `nuke: [['폭탄',` (js/modes/stratagems.js:166)
T1228 | 폭발 반경
↳ 문구 — `nuke: [['폭탄', '1발'], [` (js/modes/stratagems.js:166)
T1229 | 지뢰
↳ 문구 — `apmines: [[` (js/modes/stratagems.js:167)
T1230 | 32개
↳ 문구 — `apmines: [['지뢰',` (js/modes/stratagems.js:167)
T1231 | 폭발 반경
↳ 문구 — `apmines: [['지뢰', '32개'], [` (js/modes/stratagems.js:167)
T1232 | 없음
↳ 문구 — `bike: veh(320,` (js/modes/stratagems.js:168)
T1233 | 경
↳ 문구 — `bike: veh(320, '없음', 120, 1), lav: veh(900,` (js/modes/stratagems.js:168)
T1234 | 경
↳ 문구 — `0, 1), lav: veh(900, '경', 85, 4), tav: veh(1100,` (js/modes/stratagems.js:168)
T1235 | 일반
↳ 문구 — `4), tav: veh(1100, '경', 80, 4), ltank: veh(2600,` (js/modes/stratagems.js:168)
T1236 | 담긴 보급
↳ 문구 — `suppack: [[` (js/modes/stratagems.js:169)
T1237 | 2개
↳ 문구 — `suppack: [['담긴 보급',` (js/modes/stratagems.js:169)
T1238 | 꺼내 쓰기
↳ 문구 — `suppack: [['담긴 보급', '2개'], [` (js/modes/stratagems.js:169)
T1239 | 다시 채우기
↳ 문구 — `suppack: [['담긴 보급', '2개'], ['꺼내 쓰기', 'B'], [` (js/modes/stratagems.js:169)
T1240 | 보급 상자 1개 = 1칸
↳ 문구 — `ck: [['담긴 보급', '2개'], ['꺼내 쓰기', 'B'], ['다시 채우기',` (js/modes/stratagems.js:169)
T1241 | 탄약
↳ 문구 — `mgpost: [[` (js/modes/stratagems.js:170)
T1242 | 600발
↳ 문구 — `mgpost: [['탄약',` (js/modes/stratagems.js:170)
T1243 | 재장전
↳ 문구 — `mgpost: [['탄약', '600발'], [` (js/modes/stratagems.js:170)
T1244 | 없음
↳ 문구 — `mgpost: [['탄약', '600발'], ['재장전',` (js/modes/stratagems.js:170)
T1245 | 내구도
↳ 문구 — `mgpost: [['탄약', '600발'], ['재장전', '없음'], [` (js/modes/stratagems.js:170)
T1246 | 사수
↳ 문구 — `탄약', '600발'], ['재장전', '없음'], ['내구도', '1,000'], [` (js/modes/stratagems.js:170)
T1247 | 1명
↳ 문구 — `'600발'], ['재장전', '없음'], ['내구도', '1,000'], ['사수',` (js/modes/stratagems.js:170)
T1248 | 겨누는 폭
↳ 문구 — `['재장전', '없음'], ['내구도', '1,000'], ['사수', '1명'], [` (js/modes/stratagems.js:170)
T1249 | 앞 45° · 받침대는 천천히 한 바퀴
↳ 문구 — `'없음'], ['내구도', '1,000'], ['사수', '1명'], ['겨누는 폭',` (js/modes/stratagems.js:170)
T1250 | 탄약
↳ 문구 — `sentry: [[` (js/modes/stratagems.js:171)
T1251 | 180발
↳ 문구 — `sentry: [['탄약',` (js/modes/stratagems.js:171)
T1252 | 사거리
↳ 문구 — `sentry: [['탄약', '180발'], [` (js/modes/stratagems.js:171)
T1253 | 작동 시간
↳ 문구 — `sentry: [['탄약', '180발'], ['사거리', '48m'], [` (js/modes/stratagems.js:171)
T1254 | 60초
↳ 문구 — `ntry: [['탄약', '180발'], ['사거리', '48m'], ['작동 시간',` (js/modes/stratagems.js:171)
T1255 | 탄약
↳ 문구 — `gsentry: [[` (js/modes/stratagems.js:172)
T1256 | 700발
↳ 문구 — `gsentry: [['탄약',` (js/modes/stratagems.js:172)
T1257 | 사거리
↳ 문구 — `gsentry: [['탄약', '700발'], [` (js/modes/stratagems.js:172)
T1258 | 작동 시간
↳ 문구 — `gsentry: [['탄약', '700발'], ['사거리', '46m'], [` (js/modes/stratagems.js:172)
T1259 | 55초
↳ 문구 — `ntry: [['탄약', '700발'], ['사거리', '46m'], ['작동 시간',` (js/modes/stratagems.js:172)
T1260 | 로켓
↳ 문구 — `rsentry: [[` (js/modes/stratagems.js:173)
T1261 | 12발
↳ 문구 — `rsentry: [['로켓',` (js/modes/stratagems.js:173)
T1262 | 사거리
↳ 문구 — `rsentry: [['로켓', '12발'], [` (js/modes/stratagems.js:173)
T1263 | 작동 시간
↳ 문구 — `rsentry: [['로켓', '12발'], ['사거리', '70m'], [` (js/modes/stratagems.js:173)
T1264 | 75초
↳ 문구 — `entry: [['로켓', '12발'], ['사거리', '70m'], ['작동 시간',` (js/modes/stratagems.js:173)

## js/weapons/config.js
_무기 이름·설명_

T1265 | 없음
↳ 문구 — `export const ARMOR = [` (js/weapons/config.js:4)
T1266 | 경
↳ 문구 — `export const ARMOR = ['없음',` (js/weapons/config.js:4)
T1267 | 일반
↳ 문구 — `export const ARMOR = ['없음', '경',` (js/weapons/config.js:4)
T1268 | 중
↳ 문구 — `export const ARMOR = ['없음', '경', '일반',` (js/weapons/config.js:4)
T1269 | 돌격소총
↳ 이름 — `pen: 1, slot: 1, name:` (js/weapons/config.js:14)
T1270 | 소총
↳ 짧은 이름 — `pen: 1, slot: 1, name: '돌격소총', short:` (js/weapons/config.js:14)
T1271 | 소음 권총
↳ 이름 — `pen: 0, slot: 2, name:` (js/weapons/config.js:21)
T1272 | 소음권총
↳ 짧은 이름 — `pen: 0, slot: 2, name: '소음 권총', short:` (js/weapons/config.js:21)
T1273 | 개선형 소총
↳ 이름 — `pen: 2, slot: 1, name:` (js/weapons/config.js:30)
T1274 | 개선형
↳ 짧은 이름 — `pen: 2, slot: 1, name: '개선형 소총', short:` (js/weapons/config.js:30)
T1275 | 기관권총
↳ 이름 — `pen: 1, slot: 2, name:` (js/weapons/config.js:38)
T1276 | 기관권총
↳ 짧은 이름 — `pen: 1, slot: 2, name: '기관권총', short:` (js/weapons/config.js:38)
T1277 | 소이 돌격소총
↳ 이름 — `pen: 1, slot: 1, name:` (js/weapons/config.js:47)
T1278 | 소이소총
↳ 짧은 이름 — `pen: 1, slot: 1, name: '소이 돌격소총', short:` (js/weapons/config.js:47)
T1279 | 백린탄 권총
↳ 이름 — `pen: 2, slot: 2, name:` (js/weapons/config.js:56)
T1280 | 백린권총
↳ 짧은 이름 — `pen: 2, slot: 2, name: '백린탄 권총', short:` (js/weapons/config.js:56)
T1281 | 기관단총
↳ 이름 — `pen: 1, slot: 1, name:` (js/weapons/config.js:66)
T1282 | 기관단총
↳ 짧은 이름 — `pen: 1, slot: 1, name: '기관단총', short:` (js/weapons/config.js:66)
T1283 | 경량 자동 산탄총
↳ 이름 — `pen: 0, slot: 2, name:` (js/weapons/config.js:74)
T1284 | 자동산탄
↳ 짧은 이름 — `pen: 0, slot: 2, name: '경량 자동 산탄총', short:` (js/weapons/config.js:74)
T1285 | 전술 폭파 권총
↳ 이름 — `pen: 3, slot: 2, name:` (js/weapons/config.js:84)
T1286 | 폭파권총
↳ 짧은 이름 — `pen: 3, slot: 2, name: '전술 폭파 권총', short:` (js/weapons/config.js:84)
T1287 | 쌍발 소이 권총
↳ 이름 — `pen: 1, slot: 2, name:` (js/weapons/config.js:93)
T1288 | 소이권총
↳ 짧은 이름 — `pen: 1, slot: 2, name: '쌍발 소이 권총', short:` (js/weapons/config.js:93)
T1289 | 펌프 산탄총
↳ 이름 — `pen: 1, slot: 1, name:` (js/weapons/config.js:102)
T1290 | 산탄총
↳ 짧은 이름 — `pen: 1, slot: 1, name: '펌프 산탄총', short:` (js/weapons/config.js:102)
T1291 | 지정사수소총
↳ 이름 — `pen: 2, slot: 1, name:` (js/weapons/config.js:111)
T1292 | 폭발 지정사수소총
↳ 이름 — `pen: 2, slot: 1, name:` (js/weapons/config.js:119)
T1293 | 폭발DMR
↳ 짧은 이름 — `pen: 2, slot: 1, name: '폭발 지정사수소총', short:` (js/weapons/config.js:119)
T1294 | 저격소총
↳ 이름 — `pen: 3, slot: 3, name:` (js/weapons/config.js:127)
T1295 | 저격
↳ 짧은 이름 — `pen: 3, slot: 3, name: '저격소총', short:` (js/weapons/config.js:127)
T1296 | 유탄발사기
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:136)
T1297 | 유탄
↳ 짧은 이름 — `pen: 2, slot: 3, name: '유탄발사기', short:` (js/weapons/config.js:136)
T1298 | 기관총
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:144)
T1299 | 기관총
↳ 짧은 이름 — `pen: 2, slot: 3, name: '기관총', short:` (js/weapons/config.js:144)
T1300 | 경기관총
↳ 이름 — `pen: 1, slot: 3, name:` (js/weapons/config.js:152)
T1301 | 경기관총
↳ 짧은 이름 — `pen: 1, slot: 3, name: '경기관총', short:` (js/weapons/config.js:152)
T1302 | 미니건
↳ 이름 — `pen: 1, slot: 3, name:` (js/weapons/config.js:160)
T1303 | 미니건
↳ 짧은 이름 — `pen: 1, slot: 3, name: '미니건', short:` (js/weapons/config.js:160)
T1304 | 맥시건
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:168)
T1305 | 맥시건
↳ 짧은 이름 — `pen: 2, slot: 3, name: '맥시건', short:` (js/weapons/config.js:168)
T1306 | 중기관총
↳ 이름 — `...HMG, slot: 3, name:` (js/weapons/config.js:176)
T1307 | 중기관총
↳ 짧은 이름 — `...HMG, slot: 3, name: '중기관총', short:` (js/weapons/config.js:176)
T1308 | 화염방사기
↳ 이름 — `pen: 0, slot: 3, name:` (js/weapons/config.js:181)
T1309 | 화염
↳ 짧은 이름 — `pen: 0, slot: 3, name: '화염방사기', short:` (js/weapons/config.js:181)
T1310 | 크리메이터
↳ 이름 — `pen: 3, slot: 3, name:` (js/weapons/config.js:190)
T1311 | 크리메이터
↳ 짧은 이름 — `pen: 3, slot: 3, name: '크리메이터', short:` (js/weapons/config.js:190)
T1312 | 로켓발사기
↳ 이름 — `pen: 3, slot: 3, name:` (js/weapons/config.js:197)
T1313 | 로켓
↳ 짧은 이름 — `pen: 3, slot: 3, name: '로켓발사기', short:` (js/weapons/config.js:197)
T1314 | 집속탄 로켓 발사기
↳ 이름 — `pen: 3, slot: 3, name:` (js/weapons/config.js:207)
T1315 | 집속로켓
↳ 짧은 이름 — `pen: 3, slot: 3, name: '집속탄 로켓 발사기', short:` (js/weapons/config.js:207)
T1316 | 점착 유탄 발사기
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:216)
T1317 | 점착유탄
↳ 짧은 이름 — `pen: 2, slot: 3, name: '점착 유탄 발사기', short:` (js/weapons/config.js:216)
T1318 | 대전차 고폭탄 발사기
↳ 이름 — `pen: 3, slot: 3, name:` (js/weapons/config.js:226)
T1319 | 대전차
↳ 짧은 이름 — `pen: 3, slot: 3, name: '대전차 고폭탄 발사기', short:` (js/weapons/config.js:226)
T1320 | 일회용 고폭탄 발사기
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:235)
T1321 | 일회용
↳ 짧은 이름 — `pen: 2, slot: 3, name: '일회용 고폭탄 발사기', short:` (js/weapons/config.js:235)
T1322 | 4연장 레이저 유도 미사일
↳ 이름 — `pen: 3, slot: 3, name:` (js/weapons/config.js:245)
T1323 | 유도탄
↳ 짧은 이름 — `pen: 3, slot: 3, name: '4연장 레이저 유도 미사일', short:` (js/weapons/config.js:245)
T1324 | 지원 무기 없음
↳ 이름 — `nosupport: { slot: 3, name:` (js/weapons/config.js:252)
T1325 | 지원
↳ 짧은 이름 — `nosupport: { slot: 3, name: '지원 무기 없음', short:` (js/weapons/config.js:252)
T1326 | 고폭 수류탄
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:254)
T1327 | 수류탄
↳ 짧은 이름 — `pen: 2, slot: 3, name: '고폭 수류탄', short:` (js/weapons/config.js:254)
T1328 | 세열 수류탄
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:259)
T1329 | 세열
↳ 짧은 이름 — `pen: 2, slot: 3, name: '세열 수류탄', short:` (js/weapons/config.js:259)
T1330 | 점착 수류탄
↳ 이름 — `pen: 3, slot: 3, name:` (js/weapons/config.js:263)
T1331 | 점착
↳ 짧은 이름 — `pen: 3, slot: 3, name: '점착 수류탄', short:` (js/weapons/config.js:263)
T1332 | 충격 수류탄
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:267)
T1333 | 충격
↳ 짧은 이름 — `pen: 2, slot: 3, name: '충격 수류탄', short:` (js/weapons/config.js:267)
T1334 | 소형 네이팜
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:272)
T1335 | 네이팜
↳ 짧은 이름 — `pen: 2, slot: 3, name: '소형 네이팜', short:` (js/weapons/config.js:272)
T1336 | 백린 수류탄
↳ 이름 — `pen: 2, slot: 3, name:` (js/weapons/config.js:276)
T1337 | 백린탄
↳ 짧은 이름 — `pen: 2, slot: 3, name: '백린 수류탄', short:` (js/weapons/config.js:276)
T1338 | 차량 중기관총
↳ 이름 — `vhmg: { ...HMG, name:` (js/weapons/config.js:280)
T1339 | 중기관총
↳ 짧은 이름 — `vhmg: { ...HMG, name: '차량 중기관총', short:` (js/weapons/config.js:280)
T1340 | 쌍열 중기관총
↳ 이름 — `vpost: { ...HMG, name:` (js/weapons/config.js:282)
T1341 | 거치포
↳ 짧은 이름 — `vpost: { ...HMG, name: '쌍열 중기관총', short:` (js/weapons/config.js:282)
T1342 | 동축 기관총
↳ 이름 — `vcoax: { pen: 1, name:` (js/weapons/config.js:283)
T1343 | 동축MG
↳ 짧은 이름 — `vcoax: { pen: 1, name: '동축 기관총', short:` (js/weapons/config.js:283)
T1344 | 경량 전차 주포
↳ 이름 — `ptank: { pen: 3, name:` (js/weapons/config.js:284)
T1345 | 주포
↳ 짧은 이름 — `ptank: { pen: 3, name: '경량 전차 주포', short:` (js/weapons/config.js:284)
T1346 | 섬광탄
↳ 이름 — `pen: 0, slot: 4, name:` (js/weapons/config.js:286)
T1347 | 섬광탄
↳ 짧은 이름 — `pen: 0, slot: 4, name: '섬광탄', short:` (js/weapons/config.js:286)
T1348 | 전투 대거
↳ 이름 — `pen: 0, slot: 5, name:` (js/weapons/config.js:290)
T1349 | 대거
↳ 짧은 이름 — `pen: 0, slot: 5, name: '전투 대거', short:` (js/weapons/config.js:290)
T1350 | 마체테
↳ 이름 — `pen: 0, slot: 5, name:` (js/weapons/config.js:295)
T1351 | 마체테
↳ 짧은 이름 — `pen: 0, slot: 5, name: '마체테', short:` (js/weapons/config.js:295)
T1352 | 메이스
↳ 이름 — `pen: 2, slot: 5, name:` (js/weapons/config.js:299)
T1353 | 메이스
↳ 짧은 이름 — `pen: 2, slot: 5, name: '메이스', short:` (js/weapons/config.js:299)
T1354 | 전술 폭파 말뚝
↳ 이름 — `pen: 3, slot: 5, name:` (js/weapons/config.js:305)
T1355 | 폭파 말뚝
↳ 짧은 이름 — `pen: 3, slot: 5, name: '전술 폭파 말뚝', short:` (js/weapons/config.js:305)
T1356 | 한 발 쏘고 버림
↳ 문구 — `t capText = (w) => w.disposable ? (w.mag === 1 ?` (js/weapons/config.js:316)
T1357 | ${w.mag}발 · 재장전 없음
↳ 문구 — `) => w.disposable ? (w.mag === 1 ? '한 발 쏘고 버림' :` (js/weapons/config.js:316)
T1358 | 배낭 ${PACKS[w.pack].max}발 · 재장전 없음
↳ 문구 — ` 발 쏘고 버림' : '${w.mag}발 · 재장전 없음') : w.packOnly ?` (js/weapons/config.js:316)
T1359 | 연료 ${w.mag} · 배낭 ${PACKS[w.pack].max}
↳ 문구 — `낭 ${PACKS[w.pack].max}발 · 재장전 없음' : w.noReload ?` (js/weapons/config.js:316)
T1360 | ${w.mag}발 · 예비 ${w.spare}발
↳ 문구 — `w.mag} · 배낭 ${PACKS[w.pack].max}' : w.perShell ?` (js/weapons/config.js:316)
T1361 | 한 발씩 · 예비 ${w.mags}발
↳ 문구 — `l ? '${w.mag}발 · 예비 ${w.spare}발' : w.mag === 1 ?` (js/weapons/config.js:316)
T1362 | ${w.mag}발 × 탄창 ${w.mags}개
↳ 문구 — `pare}발' : w.mag === 1 ? '한 발씩 · 예비 ${w.mags}발' :` (js/weapons/config.js:316)
T1363 | 연료통 배낭
↳ 이름 — `fuelpack: { name:` (js/weapons/config.js:321)
T1364 | 연료통
↳ 짧은 이름 — `fuelpack: { name: '연료통 배낭', short:` (js/weapons/config.js:321)
T1365 | 연료
↳ 이름 — `fuelpack: { name: '연료통 배낭', short: '연료통', unit:` (js/weapons/config.js:321)
T1366 | 탄약 배낭
↳ 이름 — `ammopack: { name:` (js/weapons/config.js:322)
T1367 | 탄약
↳ 짧은 이름 — `ammopack: { name: '탄약 배낭', short:` (js/weapons/config.js:322)
T1368 | 탄약
↳ 이름 — `ammopack: { name: '탄약 배낭', short: '탄약', unit:` (js/weapons/config.js:322)
T1369 | 보급 배낭
↳ 이름 — `suppack: { name:` (js/weapons/config.js:323)
T1370 | 보급
↳ 짧은 이름 — `suppack: { name: '보급 배낭', short:` (js/weapons/config.js:323)
T1371 | 보급
↳ 이름 — `suppack: { name: '보급 배낭', short: '보급', unit:` (js/weapons/config.js:323)

## js/weapons/weapons.js
_무기 안내 문구_

T1372 | 방패를 들면 보조무기만 쓸 수 있습니다
↳ 화면 알림 — `ld && key === SLOT_ORDER[0]) this.ctx.hud.toast(` (js/weapons/weapons.js:177)
T1373 | 지원 무기 없음 · 세계 수호에서 스트라타젬으로 요청
↳ 화면 알림 — `if (w.kind === 'none') { this.ctx.hud.toast(` (js/weapons/weapons.js:180)
T1374 | ${w.short} 없음
↳ 화면 알림 — `his.state[key].count <= 0) { this.ctx.hud.toast(` (js/weapons/weapons.js:181)
T1375 | 탄약
↳ 문구 — `return [g.ammo &&` (js/weapons/weapons.js:256)
T1376 | 연료
↳ 문구 — `return [g.ammo && '탄약', g.fuel &&` (js/weapons/weapons.js:256)
T1377 | 수류탄 +${g.nades}
↳ 문구 — `turn [g.ammo && '탄약', g.fuel && '연료', g.nades &&` (js/weapons/weapons.js:256)
T1378 | 주사기 +${g.stims}
↳ 문구 — `& '연료', g.nades && '수류탄 +${g.nades}', g.stims &&` (js/weapons/weapons.js:256)
T1379 | 방탄 +${Math.round(ar)}
↳ 문구 — `nades}', g.stims && '주사기 +${g.stims}', ar > 0 &&` (js/weapons/weapons.js:256)
T1380 | 배낭 보급 +1
↳ 문구 — `}', ar > 0 && '방탄 +${Math.round(ar)}', g.pack &&` (js/weapons/weapons.js:256)
T1381 | 보급 배낭이 비었습니다 · 보급 상자를 챙기면 한 칸씩 참
↳ 화면 알림 — `if (P.fuel <= 0) { hud.toast(` (js/weapons/weapons.js:261)
T1382 | 이미 모두 가득 찼습니다
↳ 화면 알림 — `ox({ own: true }); if (!got.length) { hud.toast(` (js/weapons/weapons.js:262)
T1383 | ${got.join(' · ')} · 배낭에 남은 보급 ${P.fuel}
↳ 화면 알림 — `P.fuel--; audio.pickup(); hud.toast(` (js/weapons/weapons.js:263)
T1384 | ${WEAPONS[M].short} 재충전 완료
↳ 화면 알림 — `this.ctx.audio.hudBlip?.(1); this.ctx.hud.toast(` (js/weapons/weapons.js:270)
T1385 | 배낭 탄약 없음 · 보급 상자를 챙기면 가득 찹니다
↳ 화면 알림 — `) this.ctx.hud.toast(this.pack?.key === w.pack ?` (js/weapons/weapons.js:362)
T1386 | 탄약 배낭을 메야 쏠 수 있습니다
↳ 화면 알림 — `ey === w.pack ? '배낭 탄약 없음 · 보급 상자를 챙기면 가득 찹니다' :` (js/weapons/weapons.js:362)
T1387 | 연료 없음 · 보급 상자를 챙기면 배낭이 가득 찹니다
↳ 화면 알림 — `e if (w.noReload) this.ctx.hud.toast(this.pack ?` (js/weapons/weapons.js:362)
T1388 | 연료 없음 · 연료통 배낭이나 보급 상자가 필요합니다
↳ 화면 알림 — `st(this.pack ? '연료 없음 · 보급 상자를 챙기면 배낭이 가득 찹니다' :` (js/weapons/weapons.js:362)
T1389 | ${WEAPONS[k].short} 재충전 중 · ${Math.ceil(t)}초
↳ 화면 알림 — `); if (t <= 0) return false; this.ctx.hud.toast(` (js/weapons/weapons.js:571)

## js/enemies/zombies.js
_좀비 종류 이름_

T1390 | 워커
↳ 이름 — `walker: { name:` (js/enemies/zombies.js:24)
T1391 | 헌터 워커
↳ 이름 — `hunter: { name:` (js/enemies/zombies.js:25)
T1392 | 하이 워커
↳ 이름 — `high: { name:` (js/enemies/zombies.js:26)
T1393 | 브루저 워커
↳ 이름 — `bruiser: { name:` (js/enemies/zombies.js:27)
T1394 | 차저 워커
↳ 이름 — `charger: { name:` (js/enemies/zombies.js:28)
T1395 | 기가 워커
↳ 이름 — `giga: { name:` (js/enemies/zombies.js:29)
T1396 | 아머 워커
↳ 이름 — `armor: { name:` (js/enemies/zombies.js:31)
T1397 | 워리어 워커
↳ 이름 — `warrior: { name:` (js/enemies/zombies.js:32)
T1398 | 대시 워커
↳ 이름 — `dash: { name:` (js/enemies/zombies.js:33)
T1399 | 시타델 워커
↳ 이름 — `citadel: { name:` (js/enemies/zombies.js:35)

## js/world/campaignMap.js
_3D 맵 안의 글자 (캠페인 항구 간판·표지판)_

T1400 | 자료 내려받기
↳ 항목 이름 — ` id: 'server', pos: term, enabled: false, label:` (js/world/campaignMap.js:702)

## js/world/blackTide.js
_3D 맵 안의 글자 (캠페인 시설 표지판)_

T1401 | 화물 승강기 · 지하로
↳ 항목 이름 — ` + 1.4, 1.2, LF.z - 1.2), enabled: false, label:` (js/world/blackTide.js:214)
T1402 | 화물 승강기 · 지상으로
↳ 항목 이름 — `4, UG + 1.2, LF.z - 1.2), enabled: false, label:` (js/world/blackTide.js:215)
T1403 | 발사 저지 · 코드 입력
↳ 항목 이름 — `3(99.4, UG + 1.0, -18.5), enabled: false, label:` (js/world/blackTide.js:297)

## js/world/ship.js
_3D 맵 안의 글자 (화물선 표지)_

T1404 | 화물 확인
↳ 항목 이름 — ` 2, Y0 + 1.0, oz1 + 0.5), enabled: false, label:` (js/world/ship.js:189)
T1405 | 항해 기록 내려받기
↳ 항목 이름 — `(-39.2, BY + 1.0, -45.9), enabled: false, label:` (js/world/ship.js:306)

## js/world/zone/places.js
_좀비 맵 장소 이름 · 간판_

T1406 | 마을
↳ 문구 — `ctx.marks.push({ x: p.x, z: p.z, t:` (js/world/zone/places.js:55)
T1407 | 감염원 둥지 파괴 (${C} 구역)
↳ 제목 — `const title = kind === 'nest' ?` (js/world/zone/places.js:68)
T1408 | 생존자 무전 중계기 파괴 (${C} 구역)
↳ 제목 — `st' ? '감염원 둥지 파괴 (${C} 구역)' : kind === 'relay' ?` (js/world/zone/places.js:68)
T1409 | 재밍 장치 파괴 (${C} 구역)
↳ 제목 — `: kind === 'relay' ? '생존자 무전 중계기 파괴 (${C} 구역)' :` (js/world/zone/places.js:68)
T1410 | 제재소
↳ 문구 — `ctx, h = helpers(ctx), { rr } = kt; name(ctx, p,` (js/world/zone/places.js:71)
T1411 | 산림 관리소
↳ 문구 — `ers(ctx); name(ctx, p, ctx.bio.id === 'forest' ?` (js/world/zone/places.js:72)
T1412 | 산장
↳ 문구 — `ame(ctx, p, ctx.bio.id === 'forest' ? '산림 관리소' :` (js/world/zone/places.js:72)
T1413 | 피난민 야영지
↳ 문구 — `9 : 4, a0 = rand() * 6.28; if (big) name(ctx, p,` (js/world/zone/places.js:73)
T1414 | 모텔
↳ 문구 — `ctx), { rr, rand = ctx.rand } = kt; name(ctx, p,` (js/world/zone/places.js:74)
T1415 | 어촌
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:75)
T1416 | 배 수리소
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:76)
T1417 | 등대
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:77)
T1418 | 관측 기지
↳ 문구 — `d, kt, k } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:78)
T1419 | 연료 기지
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:79)
T1420 | 광산
↳ 문구 — `ctx, h = helpers(ctx), { rr } = kt; name(ctx, p,` (js/world/zone/places.js:80)
T1421 | 송신소
↳ 문구 — `nst { bd } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:81)
T1422 | 유전
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:83)
T1423 | 주유소
↳ 문구 — ` = helpers(ctx), { rr, pick } = kt; name(ctx, p,` (js/world/zone/places.js:84)
T1424 | 이동 주택 단지
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:85)
T1425 | 농장
↳ 문구 — `ctx, h = helpers(ctx), { rr } = kt; name(ctx, p,` (js/world/zone/places.js:86)
T1426 | 곡물 저장소
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:87)
T1427 | 교회
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:88)
T1428 | 늪 마을
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:89)
T1429 | 양수장
↳ 문구 — `{ bd, kt } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:90)
T1430 | 감시탑
↳ 문구 — `nst { bd } = ctx, h = helpers(ctx); name(ctx, p,` (js/world/zone/places.js:96)

## js/world/zone/city.js
_좀비 맵 도심 장소 이름 · 간판_

T1431 | 중앙 대로
↳ 문구 — `cstart(ctx) { ctx.marks.push({ x: 0, z: 27, t:` (js/world/zone/city.js:132)
T1432 | 주차장
↳ 문구 — `t.panel(0xb8b4ac), cl = C.conc(); nameAt(ctx, p,` (js/world/zone/city.js:138)
T1433 | 무너진 고층
↳ 문구 — ` cz] = [p.x + kt.rr(-3, 3), p.z]; nameAt(ctx, p,` (js/world/zone/city.js:149)
T1434 | 병원
↳ 문구 — `el(), m: C.mat.panel(0xf0ece4) }; nameAt(ctx, p,` (js/world/zone/city.js:152)
T1435 | 공사장
↳ 문구 — `yl = bd.flat(0xb88a20, 0.6, 0.2); nameAt(ctx, p,` (js/world/zone/city.js:157)
T1436 | 공원
↳ 문구 — ` = kt, F = bd.frame(p.x, p.z, 0); nameAt(ctx, p,` (js/world/zone/city.js:165)
T1437 | 버스 차고지
↳ 문구 — ` M = bd.MT, b = p.b, { rr } = kt; nameAt(ctx, p,` (js/world/zone/city.js:172)
T1438 | 고가도로 재밍 장치 파괴
↳ 제목 — `and() < 0.4) ctx.sites.push({ id: 'jamA', title:` (js/world/zone/city.js:212)

## js/campaign/battle.js
_기타 게임 문구_

T1439 | ${def.name} 부축해 일으키기
↳ 항목 이름 — `id, pos: s.root.position, enabled: false, label:` (js/campaign/battle.js:145)
T1440 | 구조
↳ 상호작용·항목 이름 — `bled: false, label: '${def.name} 부축해 일으키기', act:` (js/campaign/battle.js:145)
T1441 | 중상
↳ 문구 — `erial.map; s.dn = mk('✚ ' + def.name, '#ff7a5c',` (js/campaign/battle.js:155)
T1442 | 소대: 다시 레이스를 따라옵니다
↳ 화면 알림 — `this.hold) { this.hold = null; this.o.hud.toast(` (js/campaign/battle.js:200)
T1443 | 그쪽은 자리가 없습니다
↳ 화면 알림 — `if (k < 0) { this.o.hud.toast(` (js/campaign/battle.js:202)
T1444 | 소대: ${Math.round(flat(this.hold, this.o.player.position()))}m 앞 위치로 이동해 지킵니다
↳ 화면 알림 — `av.px(k), z: this.nav.pz(k) }; this.o.hud.toast(` (js/campaign/battle.js:203)
T1445 | ${s.def.name} 중상
↳ 무전 대사 — `this.o.radio?.(null,` (js/campaign/battle.js:225)
T1446 | ${s.def.name} 응급 처치 중…
↳ 화면 알림 — ` 0 }; this.o.audio.pickup?.(); this.o.hud.toast(` (js/campaign/battle.js:234)
T1447 | 고맙습니다, 소위님.
↳ 무전 대사 — `s.raise(A.s); this.aiding = null; o.radio?.(A.s,` (js/campaign/battle.js:268)

## js/campaign/cutscene.js
_기타 게임 문구_

T1448 | 길게 눌러 건너뛰기
↳ 화면 문구 — `n>' + (matchMedia('(pointer: coarse)').matches ?` (js/campaign/cutscene.js:22)
T1449 | Space / Esc 길게 — 건너뛰기
↳ 화면 문구 — `ia('(pointer: coarse)').matches ? '길게 눌러 건너뛰기' :` (js/campaign/cutscene.js:22)
T1450 | 레이스
↳ 화면 문구 — ` = text; this.sub.classList.toggle('me', who ===` (js/campaign/cutscene.js:39)
T1451 | 베어
↳ 화면 문구 — `e('me', who === '레이스' && !this.d.bear || who ===` (js/campaign/cutscene.js:39)

## js/campaign/prologue.js
_기타 게임 문구_

T1452 | 헤이즈
↳ 이름 — `{ id: 'hayes', name:` (js/campaign/prologue.js:19)
T1453 | 헤이즈 중사
↳ 이름 — `{ id: 'hayes', name: '헤이즈', full:` (js/campaign/prologue.js:19)
T1454 | 부소대장
↳ 역할 — ` id: 'hayes', name: '헤이즈', full: '헤이즈 중사', role:` (js/campaign/prologue.js:19)
T1455 | 휘태커
↳ 이름 — `{ id: 'whitaker', name:` (js/campaign/prologue.js:21)
T1456 | 휘태커 하사
↳ 이름 — `{ id: 'whitaker', name: '휘태커', full:` (js/campaign/prologue.js:21)
T1457 | 분대장
↳ 역할 — `: 'whitaker', name: '휘태커', full: '휘태커 하사', role:` (js/campaign/prologue.js:21)
T1458 | 파커
↳ 이름 — `{ id: 'parker', name:` (js/campaign/prologue.js:23)
T1459 | 파커 상병
↳ 이름 — `{ id: 'parker', name: '파커', full:` (js/campaign/prologue.js:23)
T1460 | 정찰병
↳ 역할 — `{ id: 'parker', name: '파커', full: '파커 상병', role:` (js/campaign/prologue.js:23)
T1461 | 콜린스
↳ 이름 — `{ id: 'collins', name:` (js/campaign/prologue.js:25)
T1462 | 콜린스 이병
↳ 이름 — `{ id: 'collins', name: '콜린스', full:` (js/campaign/prologue.js:25)
T1463 | 소총수
↳ 역할 — `d: 'collins', name: '콜린스', full: '콜린스 이병', role:` (js/campaign/prologue.js:25)
T1464 | 오티즈
↳ 이름 — `{ id: 'ortiz', name:` (js/campaign/prologue.js:27)
T1465 | 오티즈 병장
↳ 이름 — `{ id: 'ortiz', name: '오티즈', full:` (js/campaign/prologue.js:27)
T1466 | 의무병
↳ 역할 — ` id: 'ortiz', name: '오티즈', full: '오티즈 병장', role:` (js/campaign/prologue.js:27)
T1467 | 로하스
↳ 이름 — `{ id: 'rojas', name:` (js/campaign/prologue.js:29)
T1468 | 로하스 상병
↳ 이름 — `{ id: 'rojas', name: '로하스', full:` (js/campaign/prologue.js:29)
T1469 | 소총수
↳ 역할 — ` id: 'rojas', name: '로하스', full: '로하스 상병', role:` (js/campaign/prologue.js:29)
T1470 | 그랜트
↳ 이름 — `{ id: 'grant', name:` (js/campaign/prologue.js:31)
T1471 | 그랜트 일병
↳ 이름 — `{ id: 'grant', name: '그랜트', full:` (js/campaign/prologue.js:31)
T1472 | 통신병
↳ 역할 — ` id: 'grant', name: '그랜트', full: '그랜트 일병', role:` (js/campaign/prologue.js:31)
T1473 | 베넷
↳ 이름 — `{ id: 'bennett', name:` (js/campaign/prologue.js:33)
T1474 | 베넷 상병
↳ 이름 — `{ id: 'bennett', name: '베넷', full:` (js/campaign/prologue.js:33)
T1475 | 유탄수
↳ 역할 — ` id: 'bennett', name: '베넷', full: '베넷 상병', role:` (js/campaign/prologue.js:33)
T1476 | 맥케이
↳ 이름 — `{ id: 'mckay', name:` (js/campaign/prologue.js:35)
T1477 | 맥케이 일병
↳ 이름 — `{ id: 'mckay', name: '맥케이', full:` (js/campaign/prologue.js:35)
T1478 | 기관총 사수
↳ 역할 — ` id: 'mckay', name: '맥케이', full: '맥케이 일병', role:` (js/campaign/prologue.js:35)
T1479 | 도일
↳ 문구 — `...[['doyle',` (js/campaign/prologue.js:37)
T1480 | 하퍼
↳ 문구 — `...[['doyle', '도일', 's04+m16', 1.0], ['harper',` (js/campaign/prologue.js:37)
T1481 | 웹
↳ 문구 — `.0], ['harper', '하퍼', 's01+m08', 0.97], ['webb',` (js/campaign/prologue.js:37)
T1482 | 리드
↳ 문구 — ` 0.97], ['webb', '웹', 's03+o01', 1.03], ['reed',` (js/campaign/prologue.js:37)
T1483 |  일병
↳ 문구 — ` name, face, h], i) => ({ id, name, full: name +` (js/campaign/prologue.js:37)
T1484 | 2분대
↳ 역할 — `h], i) => ({ id, name, full: name + ' 일병', role:` (js/campaign/prologue.js:37)
T1485 | 대대 본부
↳ 문구 — `const HQ =` (js/campaign/prologue.js:40)
T1486 | 헤이즈 중사
↳ 문구 — `const HQ = '대대 본부', H =` (js/campaign/prologue.js:40)
T1487 | 휘태커 하사
↳ 문구 — `const HQ = '대대 본부', H = '헤이즈 중사', W =` (js/campaign/prologue.js:40)
T1488 | 레이스
↳ 문구 — `t HQ = '대대 본부', H = '헤이즈 중사', W = '휘태커 하사', ME =` (js/campaign/prologue.js:40)
T1489 | 오티즈 병장
↳ 문구 — `부', H = '헤이즈 중사', W = '휘태커 하사', ME = '레이스', OZ =` (js/campaign/prologue.js:40)
T1490 | 콜린스 이병
↳ 문구 — `', W = '휘태커 하사', ME = '레이스', OZ = '오티즈 병장', CO =` (js/campaign/prologue.js:40)
T1491 | 그랜트 일병
↳ 문구 — `, ME = '레이스', OZ = '오티즈 병장', CO = '콜린스 이병', GR =` (js/campaign/prologue.js:40)
T1492 | 콜드웰
↳ 문구 — `Z = '오티즈 병장', CO = '콜린스 이병', GR = '그랜트 일병', EN =` (js/campaign/prologue.js:40)
T1493 | 에즈라 콜드웰
↳ 이름 — ` cz - 2.2], yaw: PI, leash: 10, vip: true, name:` (js/campaign/prologue.js:56)
T1494 | 무장 조직 카론 · 지휘관
↳ 역할 — `PI, leash: 10, vip: true, name: '에즈라 콜드웰', role:` (js/campaign/prologue.js:56)
T1495 | 해로 크릭
↳ 제목 — `d: 'p1', no: 0, map: 'zone', story: 'p1', title:` (js/campaign/prologue.js:61)
T1496 | 프롤로그 1부
↳ 부제 — `, map: 'zone', story: 'p1', title: '해로 크릭', sub:` (js/campaign/prologue.js:61)
T1497 | 버지니아주 해로 크릭
↳ 작전 장소 — `ry: 'p1', title: '해로 크릭', sub: '프롤로그 1부', place:` (js/campaign/prologue.js:61)
T1498 | 갓 임관한 레이스 소위가 부소대장 헤이즈 중사와 함께 2소대를 이끌고 첫 전투에 나선다. 본대가 지나갈 길을 여덟 시까지 열어야 한다. 돌아올 거라고 생각하는 사람은 아무도 없다.
↳ 설명 — `desc:` (js/campaign/prologue.js:62)
T1499 | 해로 크릭
↳ 문구 — `{ cp: [...P(...FT.start), 0], act: [1,` (js/campaign/prologue.js:66)
T1500 | 소대를 이끌고 출발선까지 전진
↳ 목표 표시 — `rt), 0], act: [1, '해로 크릭', 'HARROW CREEK'], obj:` (js/campaign/prologue.js:66)
T1501 | 소대, 레이스 소위님 뒤로 붙어! 간격 벌리고!
↳ 무전 대사 — `radio: [[H,` (js/campaign/prologue.js:67)
T1502 | 소위님, H 를 누르면 저희를 원하는 자리로 보내실 수 있습니다. 한 번 더 누르면 다시 따라붙습니다.
↳ 무전 대사 — `radio: [[H, '소대, 레이스 소위님 뒤로 붙어! 간격 벌리고!'], [H,` (js/campaign/prologue.js:67)
T1503 | 들판을 건너 1차 방어선의 적 제압
↳ 목표 표시 — `{ cp: [...P(roadX(114), 113), 0], obj:` (js/campaign/prologue.js:68)
T1504 | 왼쪽 참호에 기관총 하나, 오른쪽에 하나. 포탄 구덩이랑 잔해를 타고 가야 합니다. 큰길로 뛰면 다 죽습니다.
↳ 무전 대사 — `radio: [[H,` (js/campaign/prologue.js:69)
T1505 | 두 조로 나눈다. 한 조가 쏘면 한 조가 뛴다. 출발!
↳ 무전 대사 — `나. 포탄 구덩이랑 잔해를 타고 가야 합니다. 큰길로 뛰면 다 죽습니다.'], [ME,` (js/campaign/prologue.js:69)
T1506 | 절반 왔습니다! 멈추지 마십시오!
↳ 무전 대사 — `triggers: [{ reach: [0, 84, 16], radio: [[H,` (js/campaign/prologue.js:70)
T1507 | 수류탄! 참호 안으로 던져!
↳ 무전 대사 — `지 마십시오!']] }, { reach: [0, 62, 18], radio: [[ME,` (js/campaign/prologue.js:70)
T1508 | 1차 방어선 확보! …처음치고는 나쁘지 않으십니다, 소위님.
↳ 무전 대사 — ` radio: [[ME, '수류탄! 참호 안으로 던져!']] }], done: [[H,` (js/campaign/prologue.js:70)
T1509 | 마을 큰길로 진입
↳ 목표 표시 — `{ cp: [...P(roadX(34) + 1, 33), 0], obj:` (js/campaign/prologue.js:71)
T1510 | 2소대, 본대가 출발했다. 여덟 시까지 해로 크릭 다리 북쪽 장벽을 치워라. 지원 병력은 없다.
↳ 무전 대사 — `radio: [[HQ,` (js/campaign/prologue.js:72)
T1511 | 너무 조용한데요, 소위님. 새소리도 안 들려요.
↳ 무전 대사 — `덟 시까지 해로 크릭 다리 북쪽 장벽을 치워라. 지원 병력은 없다.', 6], [CO,` (js/campaign/prologue.js:72)
T1512 | 콜린스, 입은 닫고 창문을 봐. …소위님은 제 옆에서 떨어지지 마십시오.
↳ 무전 대사 — `다.', 6], [CO, '너무 조용한데요, 소위님. 새소리도 안 들려요.'], [H,` (js/campaign/prologue.js:72)
T1513 | 매복에서 살아남기
↳ 목표 표시 — `{ obj:` (js/campaign/prologue.js:73)
T1514 | 사격 중지! 사격 중지! …정리됐습니다. 소대, 인원 보고!
↳ 목표 표시 — `mbush'], until: { kill: ['ambush'] }, done: [[W,` (js/campaign/prologue.js:73)
T1515 | 콜린스에게 가기
↳ 목표 표시 — `{ obj:` (js/campaign/prologue.js:74)
T1516 | 마을 북쪽 다리로 이동
↳ 목표 표시 — `{ cp: [...P(roadX(-8), -8), 0], obj:` (js/campaign/prologue.js:75)
T1517 | 소위님, 본부입니다. 매복은 예상했던 일이라고… 계속 진행하랍니다.
↳ 무전 대사 — `radio: [[GR,` (js/campaign/prologue.js:76)
T1518 | …예상했는데 말을 안 했다는 거군. 알았다고 전해.
↳ 무전 대사 — `, '소위님, 본부입니다. 매복은 예상했던 일이라고… 계속 진행하랍니다.'], [ME,` (js/campaign/prologue.js:76)
T1519 | 개울 건너편 진지 제압
↳ 목표 표시 — `{ cp: [...P(FT.bridge.x, -39), 0], obj:` (js/campaign/prologue.js:77)
T1520 | 건너편 콘크리트 벙커, 다리 오른쪽에 기관총! 다리 위는 숨을 데가 없습니다. 먼저 눌러 놓고 건너야 합니다.
↳ 무전 대사 — `radio: [[H,` (js/campaign/prologue.js:78)
T1521 | 여기서 화력으로 누른다. 기관총이 조용해지면 내가 먼저 건너겠다.
↳ 무전 대사 — `기관총! 다리 위는 숨을 데가 없습니다. 먼저 눌러 놓고 건너야 합니다.'], [ME,` (js/campaign/prologue.js:78)
T1522 | 장벽에 폭약 설치
↳ 목표 표시 — `{ cp: [...P(roadX(-78), -77), 0], obj:` (js/campaign/prologue.js:79)
T1523 | 장벽만 치우면 본대가 지나갈 수 있습니다. 폭약을 붙여 주십시오. 연결은 제가 합니다, 뛰지는 못해도 손은 멀쩡합니다.
↳ 무전 대사 — `ge'], until: { interact: 'charge' }, radio: [[H,` (js/campaign/prologue.js:79)
T1524 | 헤이즈가 폭약을 연결할 때까지 장벽 지키기
↳ 목표 표시 — `{ obj:` (js/campaign/prologue.js:80)
T1525 | 폭약 연결
↳ 항목 이름 — `[bx, bz - 14], until: { hold: { time: 38, label:` (js/campaign/prologue.js:80)
T1526 | 적 예비대가 내려옵니다! 제가 연결하는 동안 앞을 막아 주십시오!
↳ 무전 대사 — `e ? 4 : 6, gap: 2.4, minD: 18 } } }, radio: [[H,` (js/campaign/prologue.js:80)
T1527 | 연결됐습니다! 소위님, 먼저 다리로 가십시오! 바로 따라갑니다!
↳ 무전 대사 — `비대가 내려옵니다! 제가 연결하는 동안 앞을 막아 주십시오!']], done: [[H,` (js/campaign/prologue.js:80)
T1528 | 장벽에서 물러나기
↳ 목표 표시 — `{ obj:` (js/campaign/prologue.js:81)
T1529 | 소위님! 다리로 물러나셔야 터뜨립니다!
↳ 무전 대사 — ` -57, 5.5] }, triggers: [{ after: 9, radio: [[H,` (js/campaign/prologue.js:81)
T1530 | 2차 매복에서 살아남기
↳ 목표 표시 — `{ obj:` (js/campaign/prologue.js:82)
T1531 | 정리됐습니다! 소위님, 부소대장님이…
↳ 목표 표시 — `ush2'], until: { kill: ['ambush2'] }, done: [[W,` (js/campaign/prologue.js:82)
T1532 | 헤이즈에게 가기
↳ 목표 표시 — `{ obj:` (js/campaign/prologue.js:83)
T1533 | 격발기를 눌러 장벽 폭파
↳ 목표 표시 — `{ obj:` (js/campaign/prologue.js:84)
T1534 | 남은 표적
↳ 문구 — `{ cp: [...P(roadX(-90), -91), 0], act: [2,` (js/campaign/prologue.js:86)
T1535 | 예비 진지 돌파
↳ 목표 표시 — `0], act: [2, '남은 표적', 'HIGH-VALUE TARGET'], obj:` (js/campaign/prologue.js:86)
T1536 | 2소대, 지휘소는 특수부대 표적이다. 그 자리에서 대기하라. 반복한다, 대기하라.
↳ 무전 대사 — `radio: [[HQ,` (js/campaign/prologue.js:87)
T1537 | 본부, 감도가 나쁩니다. 다시 말해 주십시오.
↳ 무전 대사 — `지휘소는 특수부대 표적이다. 그 자리에서 대기하라. 반복한다, 대기하라.'], [ME,` (js/campaign/prologue.js:87)
T1538 | …소위님, 감도는 다섯에 다섯입니다.
↳ 무전 대사 — ` 대기하라.'], [ME, '본부, 감도가 나쁩니다. 다시 말해 주십시오.'], [W,` (js/campaign/prologue.js:87)
T1539 | 예비 진지 정리. 다음이 마지막입니다.
↳ 무전 대사 — `십시오.'], [W, '…소위님, 감도는 다섯에 다섯입니다.']], done: [[W,` (js/campaign/prologue.js:87)
T1540 | 적 지휘소로 진입
↳ 목표 표시 — `{ cp: [...P(roadX(-134), -133), 0], obj:` (js/campaign/prologue.js:88)
T1541 | 전 병력, 헬기가 올 때까지 농장을 지켜라. 저 소대는 이제 세 명뿐이다.
↳ 무전 대사 — `], until: { reach: [gx, -146, 7] }, radio: [[EN,` (js/campaign/prologue.js:88)
T1542 | 세 명이나 남았지.
↳ 무전 대사 — `까지 농장을 지켜라. 저 소대는 이제 세 명뿐이다.', null, true], [ME,` (js/campaign/prologue.js:88)
T1543 | 농장의 호위 병력 제압
↳ 목표 표시 — `{ cp: [...P(gx, -143), 0], obj:` (js/campaign/prologue.js:89)
T1544 | 왼쪽은 헛간, 오른쪽은 망루! 한꺼번에 들어가지 마십시오!
↳ 무전 대사 — ` ['yard'] }, triggers: [{ after: 14, radio: [[W,` (js/campaign/prologue.js:89)
T1545 | 본채에서 콜드웰 사살
↳ 목표 표시 — `{ cp: [...P(4, -172), 0], obj:` (js/campaign/prologue.js:90)
T1546 | 내가 본채로 들어간다. 둘은 앞뒤 문을 막아. 아무도 내보내지 마라.
↳ 무전 대사 — `radio: [[ME,` (js/campaign/prologue.js:91)
T1547 | …조심하십시오, 소위님.
↳ 무전 대사 — `, '내가 본채로 들어간다. 둘은 앞뒤 문을 막아. 아무도 내보내지 마라.'], [W,` (js/campaign/prologue.js:91)
T1548 | 표적 사살. 콜드웰은 죽었다.
↳ 무전 대사 — `도 내보내지 마라.'], [W, '…조심하십시오, 소위님.']], done: [[ME,` (js/campaign/prologue.js:91)
T1549 | …해내셨습니다. 정말로 해내셨어요.
↳ 무전 대사 — `오, 소위님.']], done: [[ME, '표적 사살. 콜드웰은 죽었다.'], [W,` (js/campaign/prologue.js:91)
T1550 | 격발기 누르기
↳ 항목 이름 — `os: V(...P(bx, bz + 14)), enabled: false, label:` (js/campaign/prologue.js:100)
T1551 | 폭파
↳ 상호작용·항목 이름 — `z + 14)), enabled: false, label: '격발기 누르기', act:` (js/campaign/prologue.js:100)
T1552 | 소위님! 소위님, 일어나세요! 여기 있으면…
↳ 무전 대사 — `[1.4, () => s.say(CO,` (js/campaign/prologue.js:150)
T1553 | 매복이다! 양쪽 건물! 엄폐해! 엄폐!
↳ 무전 대사 — `[4.6, () => s.say(W,` (js/campaign/prologue.js:158)
T1554 | 레이스! …레이스, 나 봐! 정신 차려!
↳ 문구 — `.position.z)), crouch: true, aim: 0 }; s.line(H,` (js/campaign/prologue.js:159)
T1555 | 헤이즈! 맞았어?
↳ 문구 — `[7.5, () => s.line(ME,` (js/campaign/prologue.js:163)
T1556 | …스친 겁니다. 움직이십시오, 소위님. 어서!
↳ 문구 — `[9.2, () => { s.line(H,` (js/campaign/prologue.js:164)
T1557 | 콜린스! 나 봐, 눈 감지 마! 지혈하고 있어, 괜찮아!
↳ 무전 대사 — `on(V()).add(V(0, 0.12, 0)), d: 0.52 }; s.say(OZ,` (js/campaign/prologue.js:167)
T1558 | 맥케이! 베넷! …대답이 없습니다! 2분대도 안 보입니다!
↳ 무전 대사 — `[16, () => s.say(GR,` (js/campaign/prologue.js:169)
T1559 | 숨이… 숨이 안 쉬어져요…
↳ 무전 대사 — `[22, () => s.say(CO,` (js/campaign/prologue.js:170)
T1560 | 소위님! 여기로 와 주십시오! 콜린스가…
↳ 무전 대사 — `s.say(OZ,` (js/campaign/prologue.js:177)
T1561 | 소위님… 다들… 괜찮습니까?
↳ 문구 — `[0.6, () => s.line(CO,` (js/campaign/prologue.js:182)
T1562 | 다 괜찮아. 말하지 마, 콜린스. 후송차가 오고 있다.
↳ 문구 — `[3.8, () => s.line(ME,` (js/campaign/prologue.js:183)
T1563 | 동생한테… 졸업식… 못 가서 미안하다고…
↳ 문구 — `o.reach = hand; cl.actor.cough = 0.3; s.line(CO,` (js/campaign/prologue.js:184)
T1564 | …맥이 없습니다. 전사했습니다.
↳ 문구 — `aim: 0, look: [face().x, face().z] }; s.line(OZ,` (js/campaign/prologue.js:186)
T1565 | 2분대
↳ 문구 — `des(a.def.id)), n = L.filter(a => a.def.role ===` (js/campaign/prologue.js:187)
T1566 | 전사 · 
↳ 화면 알림 — ` => a.def.role === '2분대').length; s.o.hud.toast(` (js/campaign/prologue.js:187)
T1567 | 2분대
↳ 화면 알림 — `hud.toast('전사 · ' + L.filter(a => a.def.role !==` (js/campaign/prologue.js:187)
T1568 |  외 2분대 ${n}명
↳ 화면 알림 — `= '2분대').map(a => a.def.name).join(' · ') + (n ?` (js/campaign/prologue.js:187)
T1569 | 중사님… 가슴이 피투성이입니다. 보여 주십시오.
↳ 문구 — `.4, look: [h.x, h.z], stop: 0.3 }); } s.line(OZ,` (js/campaign/prologue.js:188)
T1570 | 스친 거라니까. 콜린스나 덮어 줘, 오티즈.
↳ 문구 — `{ if (hy?.actor) hy.actor.cough = 0.1; s.line(H,` (js/campaign/prologue.js:190)
T1571 | 소위님… 폐를 뚫었습니다. 지금 후송하지 못하면… 한 시간도 어렵습니다.
↳ 문구 — `[22, () => s.line(OZ,` (js/campaign/prologue.js:191)
T1572 | 다 들립니다. …걸을 수 있습니다. 사십 분 뒤면 본대가 이 길로 들어옵니다.
↳ 문구 — `{ if (hy?.actor) hy.actor.cough = 0.2; s.line(H,` (js/campaign/prologue.js:192)
T1573 | …내 옆에서 떨어지지 마.
↳ 문구 — `apons.cineDown = 0; b.noTags = false; s.line(ME,` (js/campaign/prologue.js:194)
T1574 | 그거, 제가 하려던 말입니다.
↳ 문구 — `[33.2, () => s.line(H,` (js/campaign/prologue.js:195)
T1575 | 아까… 이름으로 부른 건 잊어 주십시오.
↳ 이름 — `!hy?.alive) return; s.seq([[0.5, () => s.line(H,` (js/campaign/prologue.js:201)
T1576 | 싫은데.
↳ 이름 — `으로 부른 건 잊어 주십시오.', 2.8)], [3.8, () => s.line(ME,` (js/campaign/prologue.js:201)
T1577 | …명령 불복종으로 적어 두겠습니다.
↳ 이름 — `{ if (hy.actor) hy.actor.cough = 0.15; s.line(H,` (js/campaign/prologue.js:201)
T1578 | 본부! 본부! 2차 매복이다! 지원을…
↳ 무전 대사 — `[0.9, () => s.say(GR,` (js/campaign/prologue.js:223)
T1579 | 레이스!
↳ 문구 — `ot, { run: true, sp: 5, stop: 0.35 }); s.line(H,` (js/campaign/prologue.js:224)
T1580 | 헤이즈!!
↳ 문구 — `[4.4, () => { s.line(ME,` (js/campaign/prologue.js:228)
T1581 | 양쪽 둑이다! 개울 밑에서 올라온다! 소위님, 응사하십시오!
↳ 무전 대사 — `layer.locked = 0; weapons.cineDown = 0; s.say(W,` (js/campaign/prologue.js:230)
T1582 | 중사님! 제가 누르고 있습니다! 소위님, 놈들을 막아 주십시오!
↳ 무전 대사 — `belly().add(V(0, 0.12, 0)), d: 0.52 }; s.say(OZ,` (js/campaign/prologue.js:231)
T1583 | 소위님… 중사님이 찾으십니다.
↳ 무전 대사 — `s.say(OZ,` (js/campaign/prologue.js:240)
T1584 | 오티즈… 됐어. 그만해.
↳ 문구 — `[0.8, () => s.line(H,` (js/campaign/prologue.js:244)
T1585 | 격발기… 여기요. 직접 누르셔야 합니다.
↳ 문구 — `?.clacker?.(hy); hy.actor.cough = 0.3; s.line(H,` (js/campaign/prologue.js:245)
T1586 | 받았어. 이제 버텨, 헤이즈. 명령이야.
↳ 문구 — `[7.2, () => s.line(ME,` (js/campaign/prologue.js:247)
T1587 | …그 명령은 못 지키겠습니다.
↳ 문구 — `[10.6, () => { hy.actor.cough = 0.2; s.line(H,` (js/campaign/prologue.js:248)
T1588 | 커피… 두 잔 산다고 하셨는데.
↳ 문구 — `[14.0, () => s.line(H,` (js/campaign/prologue.js:249)
T1589 | 살게. 몇 잔이든 살 테니까… 눈 감지 마.
↳ 문구 — `7.2, () => { hy.actor.o.reach = hand; s.line(ME,` (js/campaign/prologue.js:250)
T1590 | …살아서 가요, 레이스.
↳ 문구 — `[21.0, () => { hy.actor.cough = 0.4; s.line(H,` (js/campaign/prologue.js:251)
T1591 | …중사님. 중사님!
↳ 문구 — `aim: 0, look: [face().x, face().z] }; s.line(OZ,` (js/campaign/prologue.js:253)
T1592 | 전사 · 로하스 · 그랜트 · 헤이즈 중사 — 남은 사람 셋
↳ 화면 알림 — `b.kill('hayes', { quiet: true }); s.o.hud.toast(` (js/campaign/prologue.js:254)
T1593 | 소위님… 본대가 다리 앞까지 왔습니다.
↳ 무전 대사 — `전사 · 로하스 · 그랜트 · 헤이즈 중사 — 남은 사람 셋', 6); s.say(W,` (js/campaign/prologue.js:254)
T1594 | …모두 엎드려.
↳ 무전 대사 — `st(), pl = s.o.player, c = s.o.camera; s.say(ME,` (js/campaign/prologue.js:259)

## js/campaign/scenes1.js
_기타 게임 문구_

T1595 | 레이스
↳ 문구 — `const PI = Math.PI, HP = PI / 2, ME =` (js/campaign/scenes1.js:9)
T1596 | 헤이즈 중사
↳ 문구 — `const PI = Math.PI, HP = PI / 2, ME = '레이스', H =` (js/campaign/scenes1.js:9)
T1597 | 휘태커 하사
↳ 문구 — `h.PI, HP = PI / 2, ME = '레이스', H = '헤이즈 중사', W =` (js/campaign/scenes1.js:9)
T1598 | 콜린스 이병
↳ 문구 — ` 2, ME = '레이스', H = '헤이즈 중사', W = '휘태커 하사', CO =` (js/campaign/scenes1.js:9)
T1599 | 파커 상병
↳ 문구 — ` H = '헤이즈 중사', W = '휘태커 하사', CO = '콜린스 이병', PK =` (js/campaign/scenes1.js:9)
T1600 | 로하스 상병
↳ 문구 — ` W = '휘태커 하사', CO = '콜린스 이병', PK = '파커 상병', RO =` (js/campaign/scenes1.js:9)
T1601 | 오티즈 병장
↳ 문구 — `CO = '콜린스 이병', PK = '파커 상병', RO = '로하스 상병', OZ =` (js/campaign/scenes1.js:9)
T1602 | 대대 본부
↳ 문구 — `PK = '파커 상병', RO = '로하스 상병', OZ = '오티즈 병장', HQ =` (js/campaign/scenes1.js:9)
T1603 | 05:31 · 버지니아주 해로 크릭 남쪽
↳ 문구 — `T, cap: [1.2, 6.2,` (js/campaign/scenes1.js:68)
T1604 | 2소대 · 전방으로 이동 중
↳ 문구 — `T, cap: [1.2, 6.2, '05:31 · 버지니아주 해로 크릭 남쪽',` (js/campaign/scenes1.js:68)
T1605 | 저… 소위님도 첫 전투십니까?
↳ 문구 — `[4.2, CO,` (js/campaign/scenes1.js:70)
T1606 | …그래. 너도 그렇다고 들었다.
↳ 문구 — `[4.2, CO, '저… 소위님도 첫 전투십니까?', 2.4], [7.0, ME,` (js/campaign/scenes1.js:70)
T1607 | 네. 동생이 다음 달에 졸업하거든요. 그때까진 끝나겠죠?
↳ 문구 — `[10.2, CO,` (js/campaign/scenes1.js:71)
T1608 | 끝나긴 하겠지. 전쟁이든, 우리든.
↳ 문구 — ` 동생이 다음 달에 졸업하거든요. 그때까진 끝나겠죠?', 3.4], [14.2, PK,` (js/campaign/scenes1.js:71)
T1609 | 파커, 막내 겁주지 마.
↳ 문구 — `14.2, PK, '끝나긴 하겠지. 전쟁이든, 우리든.', 2.6], [17.2, H,` (js/campaign/scenes1.js:71)
T1610 | 2소대, 여기는 대대 본부. 본대가 여덟 시에 해로 크릭 다리를 지난다. 그 전에 길을 열어라. 지원 병력은 없다. 이상.
↳ 문구 — `[20.0, HQ,` (js/campaign/scenes1.js:72)
T1611 | 지원이 없다고? 카론 놈들이 참호를 세 겹이나 파 놨는데?
↳ 문구 — `[27.0, RO,` (js/campaign/scenes1.js:73)
T1612 | 위에서는 우리가 돌아올 거라고 생각 안 합니다, 소위님.
↳ 문구 — `[31.0, H,` (js/campaign/scenes1.js:74)
T1613 | …전부 데리고 돌아간다. 그게 내 계획이다.
↳ 문구 — `서는 우리가 돌아올 거라고 생각 안 합니다, 소위님.', 3.2], [34.6, ME,` (js/campaign/scenes1.js:74)
T1614 | 손은 떨고 계시면서요.
↳ 문구 — `[38.2, H,` (js/campaign/scenes1.js:75)
T1615 | …차가 흔들려서 그래.
↳ 문구 — `[38.2, H, '손은 떨고 계시면서요.', 2.2], [41.0, ME,` (js/campaign/scenes1.js:75)
T1616 | 턱끈 풀렸습니다. 가만히 계십시오.
↳ 문구 — `, 2.2], [41.0, ME, '…차가 흔들려서 그래.', 2], [43.5, H,` (js/campaign/scenes1.js:75)
T1617 | 그러는 너는 헬멧도 안 썼잖아.
↳ 문구 — `[46.8, ME,` (js/campaign/scenes1.js:76)
T1618 | 헬멧을 쓰면 소위님 말이 잘 안 들립니다.
↳ 문구 — `[46.8, ME, '그러는 너는 헬멧도 안 썼잖아.', 2.2], [49.2, H,` (js/campaign/scenes1.js:76)
T1619 | …됐습니다. 돌아가면 커피 한 잔 사시는 겁니다.
↳ 문구 — `[52.0, H,` (js/campaign/scenes1.js:77)
T1620 | 두 잔 살게.
↳ 문구 — `H, '…됐습니다. 돌아가면 커피 한 잔 사시는 겁니다.', 3], [55.4, ME,` (js/campaign/scenes1.js:77)
T1621 | 운전병
↳ 문구 — `시는 겁니다.', 3], [55.4, ME, '두 잔 살게.', 1.6], [59.6,` (js/campaign/scenes1.js:77)
T1622 | 다 왔습니다! 하차! 하차!
↳ 문구 — `', 3], [55.4, ME, '두 잔 살게.', 1.6], [59.6, '운전병',` (js/campaign/scenes1.js:77)
T1623 | 07:58 · 해로 크릭 다리
↳ 문구 — `T, cap: [1, 6,` (js/campaign/scenes1.js:108)
T1624 | 본대 통과
↳ 문구 — `T, cap: [1, 6, '07:58 · 해로 크릭 다리',` (js/campaign/scenes1.js:108)
T1625 | 2소대, 본대가 다리를 건넌다. 사백 명이 너희 덕에 산다.
↳ 문구 — `lines: [[2.2, HQ,` (js/campaign/scenes1.js:109)
T1626 | …지나갑니다. 헤이즈 중사님도 보셨어야 했는데.
↳ 문구 — `2소대, 본대가 다리를 건넌다. 사백 명이 너희 덕에 산다.', 4], [8.4, W,` (js/campaign/scenes1.js:109)
T1627 | 참고로, 적 지휘관 콜드웰이 십 분 뒤 헬기로 빠져나간다. 특수부대는 사십 분 거리다.
↳ 문구 — `, '…지나갑니다. 헤이즈 중사님도 보셨어야 했는데.', 3.4], [12.8, HQ,` (js/campaign/scenes1.js:109)
T1628 | 사십 분… 그럼 놓칩니다.
↳ 문구 — ` 분 뒤 헬기로 빠져나간다. 특수부대는 사십 분 거리다.', 5], [18.4, OZ,` (js/campaign/scenes1.js:109)
T1629 | 십 분이면 우리가 간다.
↳ 문구 — `], [18.4, OZ, '사십 분… 그럼 놓칩니다.', 2.3], [21.2, ME,` (js/campaign/scenes1.js:109)
T1630 | …셋이서 말입니까.
↳ 문구 — `.3], [21.2, ME, '십 분이면 우리가 간다.', 2.2], [23.8, W,` (js/campaign/scenes1.js:109)
T1631 | 셋이서.
↳ 문구 — `, 2.2], [23.8, W, '…셋이서 말입니까.', 1.8], [25.8, ME,` (js/campaign/scenes1.js:109)
T1632 | 사흘 뒤 · 전방 기지
↳ 문구 — `T, cap: [1.4, 6.4,` (js/campaign/scenes1.js:140)
T1633 | 훈장 수여식
↳ 문구 — `T, cap: [1.4, 6.4, '사흘 뒤 · 전방 기지',` (js/campaign/scenes1.js:140)
T1634 | 대대장
↳ 문구 — `[3.6,` (js/campaign/scenes1.js:142)
T1635 | 레이스 소위. 2소대가 연 길로, 본대 사백 명이 살아서 지나갔다.
↳ 문구 — `[3.6, '대대장',` (js/campaign/scenes1.js:142)
T1636 | 대대장
↳ 문구 — ` 소위. 2소대가 연 길로, 본대 사백 명이 살아서 지나갔다.', 4.4], [8.6,` (js/campaign/scenes1.js:142)
T1637 | 그리고 특수부대가 맡기로 했던 표적을, 소대 하나로 끝냈다.
↳ 문구 — `대가 연 길로, 본대 사백 명이 살아서 지나갔다.', 4.4], [8.6, '대대장',` (js/campaign/scenes1.js:142)
T1638 | 대대장
↳ 문구 — `[13.6,` (js/campaign/scenes1.js:143)
T1639 | 은성 훈장. 수훈 십자장. 그리고 전상장.
↳ 문구 — `[13.6, '대대장',` (js/campaign/scenes1.js:143)
T1640 | 대대장
↳ 문구 — `, '대대장', '은성 훈장. 수훈 십자장. 그리고 전상장.', 3.8], [21.8,` (js/campaign/scenes1.js:143)
T1641 | 오늘부로 두 계급 특진이다. 레이스 대위.
↳ 문구 — `, '은성 훈장. 수훈 십자장. 그리고 전상장.', 3.8], [21.8, '대대장',` (js/campaign/scenes1.js:143)
T1642 | 감사합니다. …하지만 이건 제 것이 아닙니다.
↳ 문구 — `[27.0, ME,` (js/campaign/scenes1.js:144)
T1643 | 대대장
↳ 문구 — `0, ME, '감사합니다. …하지만 이건 제 것이 아닙니다.', 3.8], [36.0,` (js/campaign/scenes1.js:144)
T1644 | …그래. 그래서 더 네가 달아야 한다. 저들 이름으로.
↳ 문구 — `'감사합니다. …하지만 이건 제 것이 아닙니다.', 3.8], [36.0, '대대장',` (js/campaign/scenes1.js:144)
T1645 | 대대장
↳ 문구 — `[40.2,` (js/campaign/scenes1.js:145)
T1646 | 하나가 더 있다. 특수작전사령부 전출 명령서다. 자네를 콕 집어 요청했더군. 오늘 밤 비행기다.
↳ 문구 — `[40.2, '대대장',` (js/campaign/scenes1.js:145)
T1647 | 소대, 차렷! 레이스 대위님께… 경례!
↳ 문구 — `[47.2, W,` (js/campaign/scenes1.js:146)
T1648 | 헤이즈 중사님이라면 이렇게 말했을 겁니다. 처음치고는… 나쁘지 않으셨다고.
↳ 문구 — `[47.2, W, '소대, 차렷! 레이스 대위님께… 경례!', 3], [51.8, W,` (js/campaign/scenes1.js:146)
T1649 | …전부 데리고 돌아온다고 했는데.
↳ 문구 — `렇게 말했을 겁니다. 처음치고는… 나쁘지 않으셨다고.', 4.6], [57.4, ME,` (js/campaign/scenes1.js:146)
T1650 | …두 잔 사기로 했잖아.
↳ 문구 — `[71.2, ME,` (js/campaign/scenes1.js:147)
T1651 | 프롤로그 1부
↳ 문구 — `o.audio.pickup?.(); }], [76.2, (c) => { c.title(` (js/campaign/scenes1.js:154)
T1652 | 해로 크릭
↳ 문구 — `ckup?.(); }], [76.2, (c) => { c.title('프롤로그 1부',` (js/campaign/scenes1.js:154)
T1653 | 끝
↳ 문구 — ` }], [76.2, (c) => { c.title('프롤로그 1부', '해로 크릭',` (js/campaign/scenes1.js:154)

## js/campaign/stage.js
_기타 게임 문구_

T1654 | 전 출 명 령 서
↳ 문구 — ` = '700 30px system-ui, sans-serif'; x.fillText(` (js/campaign/stage.js:94)
T1655 | 특수작전사령부
↳ 문구 — ` = '600 17px system-ui, sans-serif'; x.fillText(` (js/campaign/stage.js:94)
T1656 | 성명  레이스
↳ 문구 — ` = '600 18px system-ui, sans-serif'; x.fillText(` (js/campaign/stage.js:94)
T1657 | 계급  대위
↳ 문구 — `if'; x.fillText('성명  레이스', 60, 188); x.fillText(` (js/campaign/stage.js:94)

## js/campaign/story.js
_기타 게임 문구_

T1658 | 레이스
↳ 화면 문구 — ` = text; this.sub.classList.toggle('me', who ===` (js/campaign/story.js:66)
T1659 | ${s.def.name}, 맞았습니다! 누가 좀 가 봐!
↳ 무전 대사 — `this.battle.up[0]; if (m) this.say(m.def.full, [` (js/campaign/story.js:72)
T1660 | ${s.def.name} 쓰러졌습니다! 의무병!
↳ 무전 대사 — `(m.def.full, ['${s.def.name}, 맞았습니다! 누가 좀 가 봐!',` (js/campaign/story.js:72)
T1661 | ${s.def.name}이 피를 흘립니다. 엄호해!
↳ 무전 대사 — `맞았습니다! 누가 좀 가 봐!', '${s.def.name} 쓰러졌습니다! 의무병!',` (js/campaign/story.js:72)
T1662 | ${s.def.name}… 숨이 멎었습니다.
↳ 무전 대사 — `; if (m) setTimeout(() => this.say(m.def.full, [` (js/campaign/story.js:74)
T1663 | ${s.def.name}을 잃었습니다, 소위님.
↳ 무전 대사 — `his.say(m.def.full, ['${s.def.name}… 숨이 멎었습니다.',` (js/campaign/story.js:74)
T1664 | ${s.def.name}… 젠장. 계속 갑시다.
↳ 무전 대사 — `name}… 숨이 멎었습니다.', '${s.def.name}을 잃었습니다, 소위님.',` (js/campaign/story.js:74)
T1665 | 전사 · ${s.def.full || s.def.name}
↳ 무전 대사 — `or(Math.random() * 3)]), 900); this.o.hud.toast(` (js/campaign/story.js:74)

## js/enemies/boss.js
_기타 게임 문구_

T1666 | 투구
↳ 이름 — `helm: { name:` (js/enemies/boss.js:14)
T1667 | 가슴 장갑
↳ 이름 — ` 1900, bones: ['head', 'neck'] }, chest: { name:` (js/enemies/boss.js:14)
T1668 | 허리 장갑
↳ 이름 — `갑', hp: 3000, bones: ['chest'] }, waist: { name:` (js/enemies/boss.js:14)
T1669 | 등딱지
↳ 이름 — ` 1600, bones: ['hips', 'spine'] }, back: { name:` (js/enemies/boss.js:14)
T1670 | 왼쪽 어깨
↳ 이름 — `shL: { name:` (js/enemies/boss.js:15)
T1671 | 오른쪽 어깨
↳ 이름 — ` 어깨', hp: 1500, bones: ['uarmL'] }, shR: { name:` (js/enemies/boss.js:15)
T1672 | 왼팔
↳ 이름 — ` 어깨', hp: 1500, bones: ['uarmR'] }, arL: { name:` (js/enemies/boss.js:15)
T1673 | 오른팔
↳ 이름 — ` 1300, bones: ['farmL', 'handL'] }, arR: { name:` (js/enemies/boss.js:15)
T1674 | 왼쪽 허벅지
↳ 이름 — `thL: { name:` (js/enemies/boss.js:16)
T1675 | 오른쪽 허벅지
↳ 이름 — `벅지', hp: 1500, bones: ['thighL'] }, thR: { name:` (js/enemies/boss.js:16)
T1676 | 왼쪽 정강이
↳ 이름 — `벅지', hp: 1500, bones: ['thighR'] }, snL: { name:` (js/enemies/boss.js:16)
T1677 | 오른쪽 정강이
↳ 이름 — ` 1300, bones: ['calfL', 'footL'] }, snR: { name:` (js/enemies/boss.js:16)

## js/enemies/people.js
_기타 게임 문구_

T1678 | );\n  };\n  m.customProgramCacheKey = () => 'clothDye' + (kef ? 'K' : low ? 'L' : 'H');\n  return m;\n}\n\n// 병사 조끼만 떼어 낸 그물 (사람 모델의 뼈대 번호로). soldier: 장비를 입힌 병사 템플릿, tpl: 사람을 입힐 템플릿\nexport function vestFrom(soldier, tpl, lod = 1) {\n  const src = soldier.layerCtx.root.getObjectByName('gear_cloth'); if (!src) return null;\n  const ls = wornLods(src.geometry) || [src.geometry], g = ls[Math.min(lod, ls.length - 1)], A = g.attributes, ix = g.index.array, gid = A.gid.array;\n  const to = new Map(), idx = []; for (let f = 0; f < ix.length; f += 3) if (Math.round(gid[ix[f]]) === GEAR_ID.vest) for (let k = 0; k < 3; k++) { const v = ix[f + k]; if (!to.has(v)) to.set(v, to.size); idx.push(to.get(v)); }\n  if (!idx.length) return null;\n  const n = to.size, o = new THREE.BufferGeometry(), B0 = soldier.layerCtx.skeleton.bones, by = new Map(tpl.layerCtx.skeleton.bones.map((b, i) => [b.name, i])), map = B0.map(b => { for (let q = b; q; q = q.parent) if (by.has(q.name)) return by.get(q.name); return 0; });\n  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), G = new Float32Array(n).fill(GEAR_ID.vest);\n  for (const [v, i] of to) {\n    for (let k = 0; k < 3; k++) { N[i * 3 + k] = A.normal.array[v * 3 + k]; P[i * 3 + k] = A.position.array[v * 3 + k] + N[i * 3 + k] * 0.006; }\n    U[i * 2] = A.uv.array[v * 2]; U[i * 2 + 1] = A.uv.array[v * 2 + 1];\n    for (let k = 0; k < 4; k++) { SI[i * 4 + k] = map[A.skinIndex.array[v * 4 + k]]; SW[i * 4 + k] = A.skinWeight.array[v * 4 + k] / 255; }\n  }\n  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2));\n  o.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); o.setAttribute('gid', new THREE.BufferAttribute(G, 1)); o.setIndex(idx);\n  o.computeBoundingSphere();\n  return { geo: o, mat: src.material };\n}\nconst VTINT = [[0, 0, 0, 0], [0.3, 0.22, 0.12, 0.85], [0.1, 0.12, 0.07, 0.9], [0.2, 0.19, 0.16, 0.85]], vmats = [];   // 조끼 색: 검정 · 모래 · 국방 · 회갈\n\n// 복제한 병사 모델의 몸을 사람으로 바꿔 입힘 (같은 뼈대에 묶음)\nexport function wearPerson(model, fit, dye = null, vest = null) {\n  const body = model.getObjectByName('soldierBody');\n  const old = body.children.find(o => o.isSkinnedMesh);\n  // dye: 같은 모델을 두 번 쓸 때 옷(몸) 재질만 다른 색으로\n  const dyed = (q) => { const c = q.clone(); c.color.set(dye); return c; };\n  //   { c: 옷 색, k: 케피예 색 } 이면 손 · 신발은 두고 옷만 (중동 맵)\n  const mats = dye == null ? fit.mats : typeof dye === 'object' ? fit.mats.map(q => /keff/i.test(q.name) ? (dye.k ? clothDye(q, dye.k) : q) : q.name === 'body' && dye.c ? clothDye(q, dye.c, fit.id === 'a05') : q)\n    : fit.mats.map(q => /head|opacity/i.test(q.name) ? q : dyed(q));\n  const m = new THREE.SkinnedMesh(fit.geo, mats);\n  m.name = 'person'; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;\n  for (const o of [...body.children]) body.remove(o);\n  body.add(m); m.bind(old.skeleton, old.bindMatrix); Eyes.on(m);\n  if (vest) {\n    const { geo, mat, tint } = vest, t = tint % VTINT.length, z = () => new THREE.Vector4(0, 0, 0, 0);\n    if (!vmats[t]) { const U = { uTint: { value: [z(), z(), new THREE.Vector4(...VTINT[t]), z(), z(), z()] }, uVest: { value: 1 } }; vmats[t] = mat.clone(); vmats[t].onBeforeCompile = (sh) => wornHook(sh, U); vmats[t].customProgramCacheKey = () => 'wornTint'; }\n    const v = new THREE.SkinnedMesh(geo, vmats[t]); v.name = 'vestOnly'; v.castShadow = v.receiveShadow = true; v.frustumCulled = false; body.add(v); v.bind(old.skeleton, old.bindMatrix);\n  }\n  return m;\n}\n
↳ 문구 — `0.3)'}; if (!hand) diffuseColor.rgb *= uDye; }'}` (js/enemies/people.js:164)

## js/enemies/vehicles.js
_기타 게임 문구_

T1679 | 장갑차
↳ 이름 — `apc: { name:` (js/enemies/vehicles.js:17)
T1680 | 전차
↳ 이름 — `tank: { name:` (js/enemies/vehicles.js:18)
T1681 | ⚠ 전차가 조준 중 — 엄폐하거나 옆으로 피하세요
↳ 화면 알림 — `s.toldAim = performance.now(); this.c.hud.toast(` (js/enemies/vehicles.js:317)
T1682 | 튕김! ${v.D.name}${armor < v.D.armor ? ' 뒤쪽' : ''}은 ${ARMOR[armor]} 장갑 — 지금 무기 관통 ${ARMOR[pen]} · ${ARMOR[armor]} 이상이어야 피해
↳ 화면 알림 — `this.c.hud.toast(` (js/enemies/vehicles.js:361)
T1683 | ${v.D.name} · ${ARMOR[v.D.armor]}장갑 ${Math.ceil(v.hp / v.D.hp * 100)}%
↳ 문구 — `label(v) { return` (js/enemies/vehicles.js:364)

## js/meta/cloud.js
_기타 게임 문구_

T1684 | 이미 가입된 이메일입니다. 로그인하세요.
↳ 문구 — `EMAIL_EXISTS:` (js/meta/cloud.js:9)
T1685 | 이메일 형식이 올바르지 않습니다.
↳ 문구 — `INVALID_EMAIL:` (js/meta/cloud.js:10)
T1686 | 이메일을 입력하세요.
↳ 문구 — `MISSING_EMAIL:` (js/meta/cloud.js:11)
T1687 | 비밀번호가 너무 약합니다. 6자 이상으로 하세요.
↳ 문구 — `WEAK_PASSWORD:` (js/meta/cloud.js:12)
T1688 | 비밀번호 조건에 맞지 않습니다. 더 길게, 숫자와 글자를 섞어 보세요.
↳ 문구 — `PASSWORD_DOES_NOT_MEET_REQUIREMENTS:` (js/meta/cloud.js:13)
T1689 | 비밀번호를 입력하세요.
↳ 문구 — `MISSING_PASSWORD:` (js/meta/cloud.js:14)
T1690 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 문구 — `INVALID_PASSWORD:` (js/meta/cloud.js:15)
T1691 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 문구 — `EMAIL_NOT_FOUND:` (js/meta/cloud.js:16)
T1692 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 문구 — `INVALID_LOGIN_CREDENTIALS:` (js/meta/cloud.js:17)
T1693 | 사용이 멈춘 계정입니다.
↳ 문구 — `USER_DISABLED:` (js/meta/cloud.js:18)
T1694 | 시도가 너무 많습니다. 잠시 후 다시 해 보세요.
↳ 문구 — `TOO_MANY_ATTEMPTS_TRY_LATER:` (js/meta/cloud.js:19)
T1695 | 재설정 메일을 너무 많이 보냈습니다. 내일 다시 해 보세요.
↳ 문구 — `RESET_PASSWORD_EXCEED_LIMIT:` (js/meta/cloud.js:20)
T1696 | 서버에서 이메일 로그인이 꺼져 있습니다. (Firebase 설정 필요)
↳ 문구 — `OPERATION_NOT_ALLOWED:` (js/meta/cloud.js:21)
T1697 | 서버에서 로그인 기능이 아직 켜지지 않았습니다. (Firebase 설정 필요)
↳ 문구 — `CONFIGURATION_NOT_FOUND:` (js/meta/cloud.js:22)
T1698 | 서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요.
↳ 문구 — `offline:` (js/meta/cloud.js:23)
T1699 | 로그인이 만료됐습니다. 다시 로그인하세요.
↳ 문구 — `expired:` (js/meta/cloud.js:24)
T1700 | 로그인 서버 오류 (${detail || code})
↳ 문구 — `structor(code, detail = '') { super(MSG[code] ||` (js/meta/cloud.js:27)
T1701 | 저장소 ${r.j?.error?.status || r.status}
↳ 오류 안내 — `fline' : r.j?.error?.status || String(r.status),` (js/meta/cloud.js:114)

## js/meta/economy.js
_기타 게임 문구_

T1702 | 킬 크레딧
↳ 문구 — `export const CUR = { credits:` (js/meta/economy.js:18)
T1703 | 미션 토큰
↳ 문구 — `export const CUR = { credits: '킬 크레딧', tokens:` (js/meta/economy.js:18)
T1704 | 코인
↳ 문구 — `UR = { credits: '킬 크레딧', tokens: '미션 토큰', coins:` (js/meta/economy.js:18)
T1705 | 기본
↳ 이름 — `export const GRADES = { basic: { name:` (js/meta/economy.js:23)
T1706 | 에픽
↳ 이름 — `{ basic: { name: '기본', price: 0 }, epic: { name:` (js/meta/economy.js:23)
T1707 | 전설
↳ 이름 — `ic: { name: '에픽', price: 2000 }, legend: { name:` (js/meta/economy.js:23)
T1708 | 킬 크레딧 ${v}
↳ 이름 — `:base' + n, type: 'credit', key: 'credit', name:` (js/meta/economy.js:29)
T1709 | 패스를 여는 데 쓰는 킬 크레딧입니다. 받는 즉시 지갑에 들어갑니다.
↳ 설명 — `ey: 'credit', name: '킬 크레딧 ${v}', cost, v, desc:` (js/meta/economy.js:29)
T1710 | Volume 0: 사관학교
↳ 이름 — `{ id: 'base', name:` (js/meta/economy.js:32)
T1711 | 모든 대원에게 기본으로 지급되는 패스. 단계와 보상이 가장 많음
↳ 설명 — ` en: 'VOLUME 0 · ACADEMY', grade: 'basic', desc:` (js/meta/economy.js:32)
T1712 | 지정사수소총
↳ 문구 — `[W('dmr',` (js/meta/economy.js:34)
T1713 | 주무기 · 7.62mm 반자동 · 4배율
↳ 문구 — `[W('dmr', '지정사수소총', 4, 'primary',` (js/meta/economy.js:34)
T1714 | 유탄발사기
↳ 문구 — `imary', '주무기 · 7.62mm 반자동 · 4배율'), W('launcher',` (js/meta/economy.js:34)
T1715 | 지원 무기 스트라타젬
↳ 문구 — ` 반자동 · 4배율'), W('launcher', '유탄발사기', 5, 'strat',` (js/meta/economy.js:34)
T1716 | 체력 증강 Ⅰ
↳ 문구 — ` '지원 무기 스트라타젬'), CRED(1, 2, 400), BOOST('hp', 1,` (js/meta/economy.js:34)
T1717 | 체력 +4%
↳ 문구 — `D(1, 2, 400), BOOST('hp', 1, '체력 증강 Ⅰ', 3, 0.04,` (js/meta/economy.js:34)
T1718 | 재장전 숙련 Ⅰ
↳ 문구 — `체력 증강 Ⅰ', 3, 0.04, '체력 +4%'), BOOST('reload', 1,` (js/meta/economy.js:34)
T1719 | 탄창 재장전 3% 빠르게
↳ 문구 — `력 +4%'), BOOST('reload', 1, '재장전 숙련 Ⅰ', 4, 0.03,` (js/meta/economy.js:34)
T1720 | 펌프 산탄총
↳ 문구 — `[W('shotgun',` (js/meta/economy.js:35)
T1721 | 주무기 · 12게이지 · 근거리 일격
↳ 문구 — `[W('shotgun', '펌프 산탄총', 5, 'primary',` (js/meta/economy.js:35)
T1722 | 저격소총
↳ 문구 — ` 'primary', '주무기 · 12게이지 · 근거리 일격'), W('sniper',` (js/meta/economy.js:35)
T1723 | 지원 무기 스트라타젬
↳ 문구 — `2게이지 · 근거리 일격'), W('sniper', '저격소총', 5, 'strat',` (js/meta/economy.js:35)
T1724 | 기동 증강 Ⅰ
↳ 문구 — `지원 무기 스트라타젬'), CRED(2, 2, 400), BOOST('move', 1,` (js/meta/economy.js:35)
T1725 | 이동 속도 +2%
↳ 문구 — `2, 2, 400), BOOST('move', 1, '기동 증강 Ⅰ', 4, 0.02,` (js/meta/economy.js:35)
T1726 | 재장전 숙련 Ⅲ
↳ 문구 — `증강 Ⅰ', 4, 0.02, '이동 속도 +2%'), BOOST('reload', 3,` (js/meta/economy.js:35)
T1727 | 탄창 재장전 2% 더 빠르게
↳ 문구 — `도 +2%'), BOOST('reload', 3, '재장전 숙련 Ⅲ', 5, 0.02,` (js/meta/economy.js:35)
T1728 | 화염방사기
↳ 문구 — `[W('flamer',` (js/meta/economy.js:36)
T1729 | 지원 무기 스트라타젬
↳ 문구 — `[W('flamer', '화염방사기', 6, 'strat',` (js/meta/economy.js:36)
T1730 | 방탄 증강 Ⅰ
↳ 문구 — `원 무기 스트라타젬'), CRED(3, 3, 500), BOOST('armor', 1,` (js/meta/economy.js:36)
T1731 | 받는 피해 3% 감소
↳ 문구 — `, 3, 500), BOOST('armor', 1, '방탄 증강 Ⅰ', 6, 0.03,` (js/meta/economy.js:36)
T1732 | 지원 요청 숙련 Ⅰ
↳ 문구 — `탄 증강 Ⅰ', 6, 0.03, '받는 피해 3% 감소'), BOOST('cd', 1,` (js/meta/economy.js:36)
T1733 | 스트라타젬 대기 시간 3% 짧게
↳ 문구 — `해 3% 감소'), BOOST('cd', 1, '지원 요청 숙련 Ⅰ', 7, 0.03,` (js/meta/economy.js:36)
T1734 | 체력 증강 Ⅱ
↳ 문구 — `', 7, 0.03, '스트라타젬 대기 시간 3% 짧게'), BOOST('hp', 2,` (js/meta/economy.js:36)
T1735 | 체력 +3% 더
↳ 문구 — `기 시간 3% 짧게'), BOOST('hp', 2, '체력 증강 Ⅱ', 7, 0.03,` (js/meta/economy.js:36)
T1736 | 미니건
↳ 문구 — `[W('minigun',` (js/meta/economy.js:37)
T1737 | 지원 무기 스트라타젬
↳ 문구 — `[W('minigun', '미니건', 8, 'strat',` (js/meta/economy.js:37)
T1738 | 재장전 숙련 Ⅱ
↳ 문구 — ` 무기 스트라타젬'), CRED(4, 3, 500), BOOST('reload', 2,` (js/meta/economy.js:37)
T1739 | 탄창 재장전 3% 더 빠르게
↳ 문구 — `3, 500), BOOST('reload', 2, '재장전 숙련 Ⅱ', 7, 0.03,` (js/meta/economy.js:37)
T1740 | 기동 증강 Ⅱ
↳ 문구 — `', 7, 0.03, '탄창 재장전 3% 더 빠르게'), BOOST('move', 2,` (js/meta/economy.js:37)
T1741 | 이동 속도 +1% 더
↳ 문구 — `3% 더 빠르게'), BOOST('move', 2, '기동 증강 Ⅱ', 9, 0.01,` (js/meta/economy.js:37)
T1742 | 방탄 증강 Ⅱ
↳ 문구 — `강 Ⅱ', 9, 0.01, '이동 속도 +1% 더'), BOOST('armor', 2,` (js/meta/economy.js:37)
T1743 | 받는 피해 2% 더 감소
↳ 문구 — `도 +1% 더'), BOOST('armor', 2, '방탄 증강 Ⅱ', 9, 0.02,` (js/meta/economy.js:37)
T1744 | 로켓발사기
↳ 문구 — `[W('rocket',` (js/meta/economy.js:38)
T1745 | 지원 무기 스트라타젬
↳ 문구 — `[W('rocket', '로켓발사기', 10, 'strat',` (js/meta/economy.js:38)
T1746 | 지원 요청 숙련 Ⅱ
↳ 문구 — ` '지원 무기 스트라타젬'), CRED(5, 4, 600), BOOST('cd', 2,` (js/meta/economy.js:38)
T1747 | 스트라타젬 대기 시간 3% 더 짧게
↳ 문구 — ` 4, 600), BOOST('cd', 2, '지원 요청 숙련 Ⅱ', 10, 0.03,` (js/meta/economy.js:38)
T1748 | 방탄 증강 Ⅲ
↳ 문구 — ` 0.03, '스트라타젬 대기 시간 3% 더 짧게'), BOOST('armor', 3,` (js/meta/economy.js:38)
T1749 | 받는 피해 2% 더 감소
↳ 문구 — `3% 더 짧게'), BOOST('armor', 3, '방탄 증강 Ⅲ', 8, 0.02,` (js/meta/economy.js:38)
T1750 | 체력 증강 Ⅲ
↳ 문구 — `증강 Ⅲ', 8, 0.02, '받는 피해 2% 더 감소'), BOOST('hp', 3,` (js/meta/economy.js:38)
T1751 | 체력 +3% 더
↳ 문구 — `해 2% 더 감소'), BOOST('hp', 3, '체력 증강 Ⅲ', 10, 0.03,` (js/meta/economy.js:38)
T1752 | 보급 배낭
↳ 문구 — `[W('suppack',` (js/meta/economy.js:39)
T1753 | 지원 장비 · 등에 메고 다니며 아무 때나 쓰는 보급 2개 · 보급 상자를 집으면 1개씩 다시 참
↳ 문구 — `[W('suppack', '보급 배낭', 11, 'strat',` (js/meta/economy.js:39)
T1754 | 중기관총 거치포
↳ 문구 — `때나 쓰는 보급 2개 · 보급 상자를 집으면 1개씩 다시 참'), W('mgpost',` (js/meta/economy.js:39)
T1755 | 방어 · 방탄판 뒤에서 직접 쏘는 쌍열 중기관총 · 중장갑 관통 · 600발
↳ 문구 — `1개씩 다시 참'), W('mgpost', '중기관총 거치포', 12, 'strat',` (js/meta/economy.js:39)
T1756 | 지원 요청 숙련 Ⅲ
↳ 문구 — `중장갑 관통 · 600발'), CRED(6, 4, 600), BOOST('cd', 3,` (js/meta/economy.js:39)
T1757 | 스트라타젬 대기 시간 2% 더 짧게
↳ 문구 — ` 4, 600), BOOST('cd', 3, '지원 요청 숙련 Ⅲ', 12, 0.02,` (js/meta/economy.js:39)
T1758 | 기동 증강 Ⅲ
↳ 문구 — `, 0.02, '스트라타젬 대기 시간 2% 더 짧게'), BOOST('move', 3,` (js/meta/economy.js:39)
T1759 | 이동 속도 +1% 더
↳ 문구 — `2% 더 짧게'), BOOST('move', 3, '기동 증강 Ⅲ', 11, 0.01,` (js/meta/economy.js:39)
T1760 | Volume 1: 전장의 화신
↳ 이름 — `{ id: 'v1', name:` (js/meta/economy.js:42)
T1761 | 폭파 패스: 폭발 무기 · 집속탄 · 대전차 고폭탄 · 공중 전술핵 · 대인 지뢰 · 폭파 말뚝
↳ 설명 — `'VOLUME 1 · AVATAR OF WAR', grade: 'epic', desc:` (js/meta/economy.js:42)
T1762 | 폭발 지정사수소총
↳ 문구 — `[W('xdmr',` (js/meta/economy.js:44)
T1763 | 주무기 · 맞은 곳이 곧 좁게 터짐 · 탄 적음 · 재장전 느림
↳ 문구 — `[W('xdmr', '폭발 지정사수소총', 4, 'primary',` (js/meta/economy.js:44)
T1764 | 세열 수류탄
↳ 문구 — `주무기 · 맞은 곳이 곧 좁게 터짐 · 탄 적음 · 재장전 느림'), W('frag',` (js/meta/economy.js:44)
T1765 | 수류탄 · 넓게 터지지만 피해는 조금 아쉬움
↳ 문구 — `적음 · 재장전 느림'), W('frag', '세열 수류탄', 3, 'grenade',` (js/meta/economy.js:44)
T1766 | 수류탄 주머니 Ⅰ
↳ 문구 — `'수류탄 · 넓게 터지지만 피해는 조금 아쉬움'), BOOST('grenade', 1,` (js/meta/economy.js:44)
T1767 | 수류탄 +1개
↳ 문구 — `조금 아쉬움'), BOOST('grenade', 1, '수류탄 주머니 Ⅰ', 4, 1,` (js/meta/economy.js:44)
T1768 | 폭발 방호 Ⅰ
↳ 문구 — `'수류탄 주머니 Ⅰ', 4, 1, '수류탄 +1개'), BOOST('blast', 1,` (js/meta/economy.js:44)
T1769 | 받는 폭발 피해 5% 감소
↳ 문구 — `수류탄 +1개'), BOOST('blast', 1, '폭발 방호 Ⅰ', 4, 0.05,` (js/meta/economy.js:44)
T1770 | 점착 유탄 발사기
↳ 문구 — `[W('stickygl',` (js/meta/economy.js:45)
T1771 | 지원 무기 · 맞은 자리에 붙어 잠깐 뒤 폭발
↳ 문구 — `[W('stickygl', '점착 유탄 발사기', 6, 'strat',` (js/meta/economy.js:45)
T1772 | 쌍발 소이 권총
↳ 문구 — `rat', '지원 무기 · 맞은 자리에 붙어 잠깐 뒤 폭발'), W('dualinc',` (js/meta/economy.js:45)
T1773 | 보조무기 · 양손 번갈아 2발 · 작은 폭발 + 불붙임
↳ 문구 — `뒤 폭발'), W('dualinc', '쌍발 소이 권총', 5, 'secondary',` (js/meta/economy.js:45)
T1774 | 공중 대인 지뢰 투하
↳ 문구 — ` '보조무기 · 양손 번갈아 2발 · 작은 폭발 + 불붙임'), W('apmines',` (js/meta/economy.js:45)
T1775 | 공중 지원 · 지뢰를 넓게 뿌림 · 중장갑엔 약함 · 나도 밟으면 터짐
↳ 문구 — `+ 불붙임'), W('apmines', '공중 대인 지뢰 투하', 7, 'strat',` (js/meta/economy.js:45)
T1776 | 폭파 숙련 Ⅰ
↳ 문구 — ` 넓게 뿌림 · 중장갑엔 약함 · 나도 밟으면 터짐'), BOOST('boom', 1,` (js/meta/economy.js:45)
T1777 | 내 폭발 피해 +3%
↳ 문구 — `도 밟으면 터짐'), BOOST('boom', 1, '폭파 숙련 Ⅰ', 6, 0.03,` (js/meta/economy.js:45)
T1778 | 집속탄 로켓 발사기
↳ 문구 — `[W('crocket',` (js/meta/economy.js:46)
T1779 | 지원 무기 · 직격 큰 피해 + 옆으로 집속탄 · 근접 신관 · 정지 재장전 · 8발
↳ 문구 — `[W('crocket', '집속탄 로켓 발사기', 8, 'strat',` (js/meta/economy.js:46)
T1780 | 전술 폭파 권총
↳ 문구 — ` + 옆으로 집속탄 · 근접 신관 · 정지 재장전 · 8발'), W('bpistol',` (js/meta/economy.js:46)
T1781 | 보조무기 · 중장갑 관통 · 맞은 곳에 좁고 강한 폭발 · 3발
↳ 문구 — `· 8발'), W('bpistol', '전술 폭파 권총', 7, 'secondary',` (js/meta/economy.js:46)
T1782 | 점착 수류탄
↳ 문구 — `무기 · 중장갑 관통 · 맞은 곳에 좁고 강한 폭발 · 3발'), W('sticky',` (js/meta/economy.js:46)
T1783 | 수류탄 · 붙은 대상 하나에 괴멸적 피해 · 중장갑 관통 · 늦게 터짐
↳ 문구 — `한 폭발 · 3발'), W('sticky', '점착 수류탄', 7, 'grenade',` (js/meta/economy.js:46)
T1784 | 폭발 방호 Ⅱ
↳ 문구 — `하나에 괴멸적 피해 · 중장갑 관통 · 늦게 터짐'), BOOST('blast', 2,` (js/meta/economy.js:46)
T1785 | 받는 폭발 피해 5% 더 감소
↳ 문구 — `· 늦게 터짐'), BOOST('blast', 2, '폭발 방호 Ⅱ', 8, 0.05,` (js/meta/economy.js:46)
T1786 | 대전차 고폭탄 발사기
↳ 문구 — `[W('athe',` (js/meta/economy.js:47)
T1787 | 지원 무기 · 직격 엄청난 피해 + 뒤로 산탄 폭발 · 2발 · 쿨타임 짧음
↳ 문구 — `[W('athe', '대전차 고폭탄 발사기', 10, 'strat',` (js/meta/economy.js:47)
T1788 | 공중 전술핵
↳ 문구 — ` 직격 엄청난 피해 + 뒤로 산탄 폭발 · 2발 · 쿨타임 짧음'), W('nuke',` (js/meta/economy.js:47)
T1789 | 공중 지원 · 아주 넓은 범위 · 가운데는 기가 워커도 한 방 · 쿨타임 15분
↳ 문구 — ` 2발 · 쿨타임 짧음'), W('nuke', '공중 전술핵', 14, 'strat',` (js/meta/economy.js:47)
T1790 | 전술 폭파 말뚝
↳ 문구 — `넓은 범위 · 가운데는 기가 워커도 한 방 · 쿨타임 15분'), W('bstake',` (js/meta/economy.js:47)
T1791 | 근접 무기 · 적에게 꽂고 기폭 → 뒤로 큰 폭발 · 중장갑 관통 · 쿨타임이 아주 김
↳ 문구 — ` 쿨타임 15분'), W('bstake', '전술 폭파 말뚝', 10, 'melee',` (js/meta/economy.js:47)
T1792 | 수류탄 주머니 Ⅱ
↳ 문구 — `뒤로 큰 폭발 · 중장갑 관통 · 쿨타임이 아주 김'), BOOST('gmax', 2,` (js/meta/economy.js:47)
T1793 | 수류탄 보유 한도 +1개 (보급으로 채움)
↳ 문구 — `쿨타임이 아주 김'), BOOST('gmax', 2, '수류탄 주머니 Ⅱ', 9, 1,` (js/meta/economy.js:47)
T1794 | 폭파 숙련 Ⅱ
↳ 문구 — ` 한도 +1개 (보급으로 채움)', 'grenade'), BOOST('boom', 2,` (js/meta/economy.js:47)
T1795 | 내 폭발 피해 +3% 더
↳ 문구 — `grenade'), BOOST('boom', 2, '폭파 숙련 Ⅱ', 10, 0.03,` (js/meta/economy.js:47)
T1796 | Volume 2: 산업혁명
↳ 이름 — `{ id: 'v2', name:` (js/meta/economy.js:50)
T1797 | 탈것 패스: 하늘에서 떨어뜨리는 공수 차량 · 경량 전차 · 개선형 소총 · 기관권총 · 충격 수류탄
↳ 설명 — `2 · INDUSTRIAL REVOLUTION', grade: 'epic', desc:` (js/meta/economy.js:50)
T1798 | 경량 공수 차량
↳ 문구 — `[W('lav',` (js/meta/economy.js:52)
T1799 | 4인승 · 빠름 · 속도가 빠를수록 세게 들이받음 · 하이 워커까지는 치어 잡음
↳ 문구 — `[W('lav', '경량 공수 차량', 6, 'strat',` (js/meta/economy.js:52)
T1800 | 기관권총
↳ 문구 — `도가 빠를수록 세게 들이받음 · 하이 워커까지는 치어 잡음'), W('mpistol',` (js/meta/economy.js:52)
T1801 | 보조무기 · 연사 · 탄은 적지만 짧게 퍼붓는 화력 · 반동 아주 적음
↳ 문구 — `지는 치어 잡음'), W('mpistol', '기관권총', 4, 'secondary',` (js/meta/economy.js:52)
T1802 | 충격 수류탄
↳ 문구 — ` 연사 · 탄은 적지만 짧게 퍼붓는 화력 · 반동 아주 적음'), W('impact',` (js/meta/economy.js:52)
T1803 | 수류탄 · 처음 닿는 곳에서 바로 터짐
↳ 문구 — ` 반동 아주 적음'), W('impact', '충격 수류탄', 3, 'grenade',` (js/meta/economy.js:52)
T1804 | 차체 보강 Ⅰ
↳ 문구 — `nade', '수류탄 · 처음 닿는 곳에서 바로 터짐'), BOOST('veh', 1,` (js/meta/economy.js:52)
T1805 | 차량 체력 +6%
↳ 문구 — `곳에서 바로 터짐'), BOOST('veh', 1, '차체 보강 Ⅰ', 3, 0.06,` (js/meta/economy.js:52)
T1806 | 전술 공수 차량
↳ 문구 — `[W('tav',` (js/meta/economy.js:53)
T1807 | 3인승 + 뒤 중기관총(일반 장갑 관통 · 재장전 3번) · 나머지는 경량 차량과 같음
↳ 문구 — `[W('tav', '전술 공수 차량', 8, 'strat',` (js/meta/economy.js:53)
T1808 | 개선형 소총
↳ 문구 — ` 장갑 관통 · 재장전 3번) · 나머지는 경량 차량과 같음'), W('irifle',` (js/meta/economy.js:53)
T1809 | 주무기 · 옛 군용 소총을 개량 · 한 발 쏘고 빠른 재장전 · 한 발이 아주 셈 · 반동·퍼짐 거의 없음
↳ 문구 — `경량 차량과 같음'), W('irifle', '개선형 소총', 6, 'primary',` (js/meta/economy.js:53)
T1810 | 충돌 완충 Ⅰ
↳ 문구 — `전 · 한 발이 아주 셈 · 반동·퍼짐 거의 없음'), BOOST('crash', 1,` (js/meta/economy.js:53)
T1811 | 충돌로 탑승자가 받는 피해 12% 감소
↳ 문구 — `짐 거의 없음'), BOOST('crash', 1, '충돌 완충 Ⅰ', 4, 0.12,` (js/meta/economy.js:53)
T1812 | 차체 보강 Ⅱ
↳ 문구 — ` 0.12, '충돌로 탑승자가 받는 피해 12% 감소'), BOOST('veh', 2,` (js/meta/economy.js:53)
T1813 | 차량 체력 +6% 더
↳ 문구 — `피해 12% 감소'), BOOST('veh', 2, '차체 보강 Ⅱ', 5, 0.06,` (js/meta/economy.js:53)
T1814 | 경량 공수 전차
↳ 문구 — `[W('ltank',` (js/meta/economy.js:54)
T1815 | 2인(운전수 · 포수) · 일반 장갑 · 주포 + 동축 기관총 · 박아도 탑승자는 안 다침
↳ 문구 — `[W('ltank', '경량 공수 전차', 12, 'strat',` (js/meta/economy.js:54)
T1816 | 차량 정비 숙련
↳ 문구 — `· 주포 + 동축 기관총 · 박아도 탑승자는 안 다침'), BOOST('vcd', 1,` (js/meta/economy.js:54)
T1817 | 차량 스트라타젬 대기 시간 5% 짧게
↳ 문구 — `승자는 안 다침'), BOOST('vcd', 1, '차량 정비 숙련', 6, 0.05,` (js/meta/economy.js:54)
T1818 | 충돌 완충 Ⅱ
↳ 문구 — `0.05, '차량 스트라타젬 대기 시간 5% 짧게'), BOOST('crash', 2,` (js/meta/economy.js:54)
T1819 | 충돌 피해 10% 더 감소
↳ 문구 — `시간 5% 짧게'), BOOST('crash', 2, '충돌 완충 Ⅱ', 6, 0.1,` (js/meta/economy.js:54)
T1820 | 차체 보강 Ⅲ
↳ 문구 — `충 Ⅱ', 6, 0.1, '충돌 피해 10% 더 감소'), BOOST('veh', 3,` (js/meta/economy.js:54)
T1821 | 차량 체력 +5% 더
↳ 문구 — ` 10% 더 감소'), BOOST('veh', 3, '차체 보강 Ⅲ', 7, 0.05,` (js/meta/economy.js:54)
T1822 | Volume 3: 자유의 횃불
↳ 이름 — `{ id: 'v3', name:` (js/meta/economy.js:57)
T1823 | 화염 패스: 크리메이터와 연료통 배낭 · 소이탄 · 네이팜 · 오래 타는 백린탄
↳ 설명 — `ME 3 · TORCH OF LIBERTY', grade: 'legend', desc:` (js/meta/economy.js:57)
T1824 | 소이 돌격소총
↳ 문구 — `[W('brifle',` (js/meta/economy.js:59)
T1825 | 주무기 · 소이탄 · 맞힐수록 오래 탐 · 한 발은 약하고 탄창이 작음
↳ 문구 — `[W('brifle', '소이 돌격소총', 6, 'primary',` (js/meta/economy.js:59)
T1826 | 소형 네이팜
↳ 문구 — `이탄 · 맞힐수록 오래 탐 · 한 발은 약하고 탄창이 작음'), W('napgren',` (js/meta/economy.js:59)
T1827 | 수류탄 · 좁게 터지고 넓은 불바다를 깖
↳ 문구 — `고 탄창이 작음'), W('napgren', '소형 네이팜', 5, 'grenade',` (js/meta/economy.js:59)
T1828 | 화염 숙련 Ⅰ
↳ 문구 — `de', '수류탄 · 좁게 터지고 넓은 불바다를 깖'), BOOST('burn', 1,` (js/meta/economy.js:59)
T1829 | 내가 붙인 불과 백린의 피해 +5%
↳ 문구 — `은 불바다를 깖'), BOOST('burn', 1, '화염 숙련 Ⅰ', 4, 0.05,` (js/meta/economy.js:59)
T1830 | 잔불 Ⅰ
↳ 문구 — ` 0.05, '내가 붙인 불과 백린의 피해 +5%'), BOOST('burnt', 1,` (js/meta/economy.js:59)
T1831 | 불과 백린이 6% 더 오래 탐
↳ 문구 — `백린의 피해 +5%'), BOOST('burnt', 1, '잔불 Ⅰ', 4, 0.06,` (js/meta/economy.js:59)
T1832 | 공중 소이탄 폭격
↳ 문구 — `[W('incbomb',` (js/meta/economy.js:60)
T1833 | 공중 지원 · 아주 넓은 폭발 + 불붙임 · 불은 터진 직후 잠깐만
↳ 문구 — `[W('incbomb', '공중 소이탄 폭격', 10, 'strat',` (js/meta/economy.js:60)
T1834 | 백린탄 권총
↳ 문구 — `· 아주 넓은 폭발 + 불붙임 · 불은 터진 직후 잠깐만'), W('wppistol',` (js/meta/economy.js:60)
T1835 | 보조무기 · 일반 장갑 관통 · 아주 오래 타는 백린
↳ 문구 — `후 잠깐만'), W('wppistol', '백린탄 권총', 8, 'secondary',` (js/meta/economy.js:60)
T1836 | 백린 수류탄
↳ 문구 — `', '보조무기 · 일반 장갑 관통 · 아주 오래 타는 백린'), W('wpgren',` (js/meta/economy.js:60)
T1837 | 수류탄 · 넓은 범위의 적 모두에게 백린을 묻힘
↳ 문구 — ` 오래 타는 백린'), W('wpgren', '백린 수류탄', 7, 'grenade',` (js/meta/economy.js:60)
T1838 | 잔불 Ⅱ
↳ 문구 — `'수류탄 · 넓은 범위의 적 모두에게 백린을 묻힘'), BOOST('burnt', 2,` (js/meta/economy.js:60)
T1839 | 불과 백린이 6% 더 오래 탐
↳ 문구 — `두에게 백린을 묻힘'), BOOST('burnt', 2, '잔불 Ⅱ', 8, 0.06,` (js/meta/economy.js:60)
T1840 | 크리메이터
↳ 문구 — `[W('cremator',` (js/meta/economy.js:61)
T1841 | 지원 무기 + 연료통 배낭 · 중장갑 관통 · 재장전 없이 뿜는 굵은 불기둥 · 덩치 큰 적에게 2배
↳ 문구 — `[W('cremator', '크리메이터', 14, 'strat',` (js/meta/economy.js:61)
T1842 | 공중 백린탄 투하
↳ 문구 — ` · 재장전 없이 뿜는 굵은 불기둥 · 덩치 큰 적에게 2배'), W('wpdrop',` (js/meta/economy.js:61)
T1843 | 공중 지원 · 넓은 범위에 아주 오래 타는 백린
↳ 문구 — ` 적에게 2배'), W('wpdrop', '공중 백린탄 투하', 11, 'strat',` (js/meta/economy.js:61)
T1844 | 화염 숙련 Ⅱ
↳ 문구 — ` '공중 지원 · 넓은 범위에 아주 오래 타는 백린'), BOOST('burn', 2,` (js/meta/economy.js:61)
T1845 | 내가 붙인 불과 백린의 피해 +5% 더
↳ 문구 — `래 타는 백린'), BOOST('burn', 2, '화염 숙련 Ⅱ', 10, 0.05,` (js/meta/economy.js:61)
T1846 | 연료 압축
↳ 문구 — `0.05, '내가 붙인 불과 백린의 피해 +5% 더'), BOOST('fuel', 1,` (js/meta/economy.js:61)
T1847 | 연료통 배낭 용량 +8%
↳ 문구 — `의 피해 +5% 더'), BOOST('fuel', 1, '연료 압축', 9, 0.08,` (js/meta/economy.js:61)
T1848 | Volume 4: 화력 지원
↳ 이름 — `{ id: 'v4', name:` (js/meta/economy.js:64)
T1849 | 화력 패스: 맥시건과 탄약 배낭 · 중기관총 · 공중 개틀링 · 기관단총 · 마체테와 메이스
↳ 설명 — `VOLUME 4 · FIRE SUPPORT', grade: 'legend', desc:` (js/meta/economy.js:64)
T1850 | 기관단총
↳ 문구 — `[W('smg',` (js/meta/economy.js:66)
T1851 | 주무기 · 아주 빠른 연사 · 50발 탄창 7개 · 반동이 거셈
↳ 문구 — `[W('smg', '기관단총', 6, 'primary',` (js/meta/economy.js:66)
T1852 | 마체테
↳ 문구 — ` · 아주 빠른 연사 · 50발 탄창 7개 · 반동이 거셈'), W('machete',` (js/meta/economy.js:66)
T1853 | 근접 무기 · 대거보다 길고 셈 · 앞의 적 둘을 함께 벰
↳ 문구 — `창 7개 · 반동이 거셈'), W('machete', '마체테', 5, 'melee',` (js/meta/economy.js:66)
T1854 | 반동 제어 Ⅰ
↳ 문구 — `· 대거보다 길고 셈 · 앞의 적 둘을 함께 벰'), BOOST('recoil', 1,` (js/meta/economy.js:66)
T1855 | 모든 총의 반동 3% 감소
↳ 문구 — `을 함께 벰'), BOOST('recoil', 1, '반동 제어 Ⅰ', 4, 0.03,` (js/meta/economy.js:66)
T1856 | 빠른 손놀림
↳ 문구 — `Ⅰ', 4, 0.03, '모든 총의 반동 3% 감소'), BOOST('swap', 1,` (js/meta/economy.js:66)
T1857 | 무기를 바꿔 드는 시간 8% 짧게
↳ 문구 — ` 반동 3% 감소'), BOOST('swap', 1, '빠른 손놀림', 4, 0.08,` (js/meta/economy.js:66)
T1858 | 중기관총
↳ 문구 — `[W('hmg',` (js/meta/economy.js:67)
T1859 | 지원 무기 · 전술 차량에 달린 것과 같은 총 · 중장갑 관통 · 한 발이 아주 셈
↳ 문구 — `[W('hmg', '중기관총', 10, 'strat',` (js/meta/economy.js:67)
T1860 | 경량 자동 산탄총
↳ 문구 — `량에 달린 것과 같은 총 · 중장갑 관통 · 한 발이 아주 셈'), W('ashot',` (js/meta/economy.js:67)
T1861 | 보조무기 · 방아쇠를 당기고 있으면 연사 · 6발 탄창 10개 · 재장전 빠름
↳ 문구 — ` 아주 셈'), W('ashot', '경량 자동 산탄총', 8, 'secondary',` (js/meta/economy.js:67)
T1862 | 탄약 조끼 Ⅰ
↳ 문구 — ` 있으면 연사 · 6발 탄창 10개 · 재장전 빠름'), BOOST('mags', 1,` (js/meta/economy.js:67)
T1863 | 주무기 예비 탄창 +1개
↳ 문구 — `0개 · 재장전 빠름'), BOOST('mags', 1, '탄약 조끼 Ⅰ', 6, 1,` (js/meta/economy.js:67)
T1864 | 근접 숙련 Ⅰ
↳ 문구 — `조끼 Ⅰ', 6, 1, '주무기 예비 탄창 +1개'), BOOST('melee', 1,` (js/meta/economy.js:67)
T1865 | 근접 무기 피해 +6%
↳ 문구 — ` 탄창 +1개'), BOOST('melee', 1, '근접 숙련 Ⅰ', 5, 0.06,` (js/meta/economy.js:67)
T1866 | 공중 개틀링 집중 타격
↳ 문구 — `[W('gatling',` (js/meta/economy.js:68)
T1867 | 공중 지원 · 천천히 날며 좁은 줄을 오래 두들김 · 중장갑 관통
↳ 문구 — `[W('gatling', '공중 개틀링 집중 타격', 13, 'strat',` (js/meta/economy.js:68)
T1868 | 메이스
↳ 문구 — `중 지원 · 천천히 날며 좁은 줄을 오래 두들김 · 중장갑 관통'), W('mace',` (js/meta/economy.js:68)
T1869 | 근접 무기 · 일반 장갑 관통 · 가장 세고 가장 느림
↳ 문구 — ` 오래 두들김 · 중장갑 관통'), W('mace', '메이스', 9, 'melee',` (js/meta/economy.js:68)
T1870 | 중화기 단련
↳ 문구 — ` 무기 · 일반 장갑 관통 · 가장 세고 가장 느림'), BOOST('grip', 1,` (js/meta/economy.js:68)
T1871 | 무거운 지원 무기를 들었을 때 느려지는 정도 12% 감소
↳ 문구 — ` 세고 가장 느림'), BOOST('grip', 1, '중화기 단련', 8, 0.12,` (js/meta/economy.js:68)
T1872 | 반동 제어 Ⅱ
↳ 문구 — `원 무기를 들었을 때 느려지는 정도 12% 감소'), BOOST('recoil', 2,` (js/meta/economy.js:68)
T1873 | 모든 총의 반동 3% 더 감소
↳ 문구 — `12% 감소'), BOOST('recoil', 2, '반동 제어 Ⅱ', 8, 0.03,` (js/meta/economy.js:68)
T1874 | 맥시건
↳ 문구 — `[W('maxigun',` (js/meta/economy.js:69)
T1875 | 지원 무기 + 탄약 배낭 · 재장전 없이 쏟아붓는 화력 · 일반 장갑 관통 · 배낭이 없으면 못 쏨
↳ 문구 — `[W('maxigun', '맥시건', 18, 'strat',` (js/meta/economy.js:69)
T1876 | 급탄 배낭 확장
↳ 문구 — ` 화력 · 일반 장갑 관통 · 배낭이 없으면 못 쏨'), BOOST('ammo', 1,` (js/meta/economy.js:69)
T1877 | 탄약 배낭에 담기는 탄 +8%
↳ 문구 — `으면 못 쏨'), BOOST('ammo', 1, '급탄 배낭 확장', 11, 0.08,` (js/meta/economy.js:69)
T1878 | 공중 지원 연계
↳ 문구 — `11, 0.08, '탄약 배낭에 담기는 탄 +8%'), BOOST('aircd', 1,` (js/meta/economy.js:69)
T1879 | 공중 지원 스트라타젬 대기 시간 4% 짧게
↳ 문구 — `탄 +8%'), BOOST('aircd', 1, '공중 지원 연계', 10, 0.04,` (js/meta/economy.js:69)
T1880 | 탄약 조끼 Ⅱ
↳ 문구 — `4, '공중 지원 스트라타젬 대기 시간 4% 짧게'), BOOST('smags', 2,` (js/meta/economy.js:69)
T1881 | 보조무기 예비 탄창 +1개
↳ 문구 — `기 시간 4% 짧게'), BOOST('smags', 2, '탄약 조끼 Ⅱ', 9, 1,` (js/meta/economy.js:69)
T1882 | 워커 ${n}마리 처치
↳ 문구 — `{ k: 'walker', t: n =>` (js/meta/economy.js:86)
T1883 | 헌터 워커 ${n}마리 처치
↳ 문구 — `{ k: 'hunter', t: n =>` (js/meta/economy.js:87)
T1884 | 하이 워커 ${n}마리 처치
↳ 문구 — `{ k: 'high', t: n =>` (js/meta/economy.js:88)
T1885 | 브루저 워커 ${n}마리 처치
↳ 문구 — `{ k: 'bruiser', t: n =>` (js/meta/economy.js:89)
T1886 | 아머 워커 ${n}마리 처치
↳ 문구 — `{ k: 'armor', t: n =>` (js/meta/economy.js:90)
T1887 | 워리어 워커 ${n}마리 처치
↳ 문구 — `{ k: 'warrior', t: n =>` (js/meta/economy.js:91)
T1888 | 대시 워커 ${n}마리 처치
↳ 문구 — `{ k: 'dash', t: n =>` (js/meta/economy.js:92)
T1889 | 차저 워커 ${n}마리 처치
↳ 문구 — `{ k: 'charger', t: n =>` (js/meta/economy.js:93)
T1890 | 기가 워커 ${n}마리 처치
↳ 문구 — `{ k: 'giga', t: n =>` (js/meta/economy.js:94)
T1891 | 현장 진압 ${n}회 성공
↳ 문구 — `{ k: 'raid', t: n =>` (js/meta/economy.js:95)
T1892 | 아무 적 ${n}명 처치
↳ 문구 — `{ k: 'kills', t: n =>` (js/meta/economy.js:96)
T1893 | 헤드샷 ${n}회
↳ 문구 — `{ k: 'heads', t: n =>` (js/meta/economy.js:97)
T1894 | 작전 목표 ${n}개 완료
↳ 문구 — `{ k: 'obj', t: n =>` (js/meta/economy.js:98)
T1895 | 헬기 탈출 ${n}회 성공
↳ 문구 — `{ k: 'extract', t: n =>` (js/meta/economy.js:99)
T1896 | 세계 수호 ${n}판 출격
↳ 문구 — `{ k: 'ops', t: n =>` (js/meta/economy.js:100)
T1897 | 스트라타젬 ${n}번 호출
↳ 문구 — `{ k: 'strat', t: n =>` (js/meta/economy.js:101)
T1898 | 난이도 4 이상에서 탈출 ${n}회
↳ 문구 — `{ k: 'hard', t: n =>` (js/meta/economy.js:102)
T1899 | 스토어 › 스트라타젬 상점 · 코인 ${s.cost}
↳ 문구 — `s = SHOP.find(x => x.key === key); if (s) return` (js/meta/economy.js:148)
T1900 | ${P.name} ${t + 1}단계 · 토큰 ${it.cost}
↳ 문구 — `'strat' && x.type === 'strat'))); if (it) return` (js/meta/economy.js:149)
T1901 | 없는 강화
↳ 문구 — `if (!LINE[k]) return` (js/meta/economy.js:164)
T1902 | 이미 끝까지 강화함
↳ 문구 — `const cost = this.upNext(k); if (!cost) return` (js/meta/economy.js:165)
T1903 | 희귀 샘플이 ${miss}개 모자랍니다 · 난이도 8 이상 보스가 남김
↳ 문구 — `if (miss > 0) return c === 'rare' ?` (js/meta/economy.js:167)
T1904 | 샘플이 ${miss}개 모자랍니다 · 세계 수호에서 모아 탈출하면 남음
↳ 문구 — `e' ? '희귀 샘플이 ${miss}개 모자랍니다 · 난이도 8 이상 보스가 남김' :` (js/meta/economy.js:167)
T1905 | 패스가 없습니다
↳ 문구 — `assId); if (!P || !this.ownsPass(passId)) return` (js/meta/economy.js:200)
T1906 | 없는 보상
↳ 문구 — `> T.some(it => it.id === id)); if (t < 0) return` (js/meta/economy.js:201)
T1907 | 이미 가진 보상
↳ 문구 — `if (this.ownsItem(it)) return` (js/meta/economy.js:203)
T1908 | ${t}단계 보상을 ${NEED_PER_TIER}개 먼저 사야 열립니다
↳ 문구 — `if (!this.tierOpen(P, t)) return` (js/meta/economy.js:204)
T1909 | 미션 토큰이 ${it.cost - this.e.tokens}개 모자랍니다
↳ 문구 — `if (this.e.tokens < it.cost) return` (js/meta/economy.js:205)
T1910 | 없는 패스
↳ 문구 — ` = PASSES.find(p => p.id === id); if (!P) return` (js/meta/economy.js:209)
T1911 | 아직 준비 중인 패스입니다
↳ 문구 — `if (P.soon) return` (js/meta/economy.js:210)
T1912 | 이미 가진 패스
↳ 문구 — `if (this.ownsPass(id)) return` (js/meta/economy.js:211)
T1913 | 킬 크레딧이 ${P.price - this.e.credits}개 모자랍니다
↳ 문구 — `if (this.e.credits < P.price) return` (js/meta/economy.js:212)
T1914 | 상점에 없는 스트라타젬
↳ 문구 — ` = SHOP.find(x => x.key === key); if (!S) return` (js/meta/economy.js:216)
T1915 | 이미 가진 스트라타젬
↳ 문구 — `if (this.e.strat[key]) return` (js/meta/economy.js:217)
T1916 | 코인이 ${S.cost - this.e.coins}개 모자랍니다
↳ 문구 — `if (this.e.coins < S.cost) return` (js/meta/economy.js:218)

## js/meta/hangar.js
_기타 게임 문구_

T1917 | 수송기
↳ 이름 — `cargo: { name:` (js/meta/hangar.js:8)
T1918 | 지원 무기 · 보급 · 포탑 · 차량을 실어 나름
↳ 부제 — `cargo: { name: '수송기', en: 'TRANSPORT', sub:` (js/meta/hangar.js:8)
T1919 | 공격기
↳ 이름 — `jet: { name:` (js/meta/hangar.js:9)
T1920 | 공중 지원 스트라타젬을 맡음
↳ 부제 — `jet: { name: '공격기', en: 'ATTACK JET', sub:` (js/meta/hangar.js:9)
T1921 | 신속 투하
↳ 이름 — `{ k: 'pod', craft: 'cargo', name:` (js/meta/hangar.js:12)
T1922 | 투하 절차를 줄여 지원 무기 · 보급 · 포탑을 더 자주 부릅니다.
↳ 설명 — `{ k: 'pod', craft: 'cargo', name: '신속 투하', desc:` (js/meta/hangar.js:12)
T1923 | 지원 무기 · 보급 · 포탑 대기 시간
↳ 설명 — `: '투하 절차를 줄여 지원 무기 · 보급 · 포탑을 더 자주 부릅니다.', what:` (js/meta/hangar.js:12)
T1924 | 탄약 적재
↳ 이름 — `{ k: 'mag', craft: 'cargo', name:` (js/meta/hangar.js:13)
T1925 | 지원 무기가 예비 탄창을 더 갖고 도착하고, Ⅱ단계부터 보급 상자도 더 채워집니다.
↳ 설명 — `{ k: 'mag', craft: 'cargo', name: '탄약 적재', desc:` (js/meta/hangar.js:13)
T1926 | 지원 무기 예비 탄창
↳ 설명 — ` 예비 탄창을 더 갖고 도착하고, Ⅱ단계부터 보급 상자도 더 채워집니다.', what:` (js/meta/hangar.js:13)
T1927 | +40% · 수류탄 +1
↳ 설명 — ` 상자도 더 채워집니다.', what: '지원 무기 예비 탄창', t: ['+20%',` (js/meta/hangar.js:13)
T1928 | +60% · 주사기 +1
↳ 설명 — `hat: '지원 무기 예비 탄창', t: ['+20%', '+40% · 수류탄 +1',` (js/meta/hangar.js:13)
T1929 | +85% · 수류탄 +2
↳ 설명 — `', t: ['+20%', '+40% · 수류탄 +1', '+60% · 주사기 +1',` (js/meta/hangar.js:13)
T1930 | 포탑 정비
↳ 이름 — `{ k: 'sen', craft: 'cargo', name:` (js/meta/hangar.js:14)
T1931 | 포탑에 탄약을 더 싣고 배터리를 키워 오래 버팁니다.
↳ 설명 — `{ k: 'sen', craft: 'cargo', name: '포탑 정비', desc:` (js/meta/hangar.js:14)
T1932 | 포탑 탄약 · 작동 시간
↳ 설명 — `비', desc: '포탑에 탄약을 더 싣고 배터리를 키워 오래 버팁니다.', what:` (js/meta/hangar.js:14)
T1933 | 화물칸 확장
↳ 이름 — `{ k: 'veh', craft: 'cargo', name:` (js/meta/hangar.js:15)
T1934 | 차량을 미리 실어 두고 차체를 보강합니다.
↳ 설명 — ` k: 'veh', craft: 'cargo', name: '화물칸 확장', desc:` (js/meta/hangar.js:15)
T1935 | 차량 대기 시간 · 차체 내구도
↳ 설명 — `'화물칸 확장', desc: '차량을 미리 실어 두고 차체를 보강합니다.', what:` (js/meta/hangar.js:15)
T1936 | 신속 재무장
↳ 이름 — `{ k: 'air', craft: 'jet', name:` (js/meta/hangar.js:16)
T1937 | 정비반을 늘려 공격기가 더 빨리 다시 출격합니다.
↳ 설명 — `{ k: 'air', craft: 'jet', name: '신속 재무장', desc:` (js/meta/hangar.js:16)
T1938 | 공중 지원 대기 시간
↳ 설명 — `재무장', desc: '정비반을 늘려 공격기가 더 빨리 다시 출격합니다.', what:` (js/meta/hangar.js:16)
T1939 | 추가 무장
↳ 이름 — `{ k: 'bomb', craft: 'jet', name:` (js/meta/hangar.js:17)
T1940 | 날개 밑 장착대를 늘려 한 번에 더 많이 떨굽니다.
↳ 설명 — `{ k: 'bomb', craft: 'jet', name: '추가 무장', desc:` (js/meta/hangar.js:17)
T1941 | 한 번에 떨구는 양
↳ 설명 — `무장', desc: '날개 밑 장착대를 늘려 한 번에 더 많이 떨굽니다.', what:` (js/meta/hangar.js:17)
T1942 | 정밀 · 네이팜 +1
↳ 설명 — `대를 늘려 한 번에 더 많이 떨굽니다.', what: '한 번에 떨구는 양', t: [` (js/meta/hangar.js:17)
T1943 | 융단 +2 · 기관포 · 지뢰
↳ 설명 — `이 떨굽니다.', what: '한 번에 떨구는 양', t: ['정밀 · 네이팜 +1',` (js/meta/hangar.js:17)
T1944 | 정밀 · 네이팜 · 집속 +1
↳ 설명 — `에 떨구는 양', t: ['정밀 · 네이팜 +1', '융단 +2 · 기관포 · 지뢰',` (js/meta/hangar.js:17)
T1945 | 모든 폭탄 더 추가
↳ 설명 — `네이팜 +1', '융단 +2 · 기관포 · 지뢰', '정밀 · 네이팜 · 집속 +1',` (js/meta/hangar.js:17)
T1946 | 고폭 탄두
↳ 이름 — `{ k: 'boom', craft: 'jet', name:` (js/meta/hangar.js:19)
T1947 | 폭탄과 기관포탄의 작약을 키웁니다. 나와 동료가 받는 피해는 늘지 않습니다.
↳ 설명 — `{ k: 'boom', craft: 'jet', name: '고폭 탄두', desc:` (js/meta/hangar.js:19)
T1948 | 공중 지원 피해
↳ 설명 — `과 기관포탄의 작약을 키웁니다. 나와 동료가 받는 피해는 늘지 않습니다.', what:` (js/meta/hangar.js:19)
T1949 | 신속 진입
↳ 이름 — `{ k: 'fast', craft: 'jet', name:` (js/meta/hangar.js:20)
T1950 | 공격기를 작전 구역 가까이에 띄워 두어 부르면 더 빨리 도착합니다.
↳ 설명 — `{ k: 'fast', craft: 'jet', name: '신속 진입', desc:` (js/meta/hangar.js:20)
T1951 | 도착 시간
↳ 설명 — `: '공격기를 작전 구역 가까이에 띄워 두어 부르면 더 빨리 도착합니다.', what:` (js/meta/hangar.js:20)
T1952 | −0.4초
↳ 설명 — `가까이에 띄워 두어 부르면 더 빨리 도착합니다.', what: '도착 시간', t: [` (js/meta/hangar.js:20)
T1953 | −0.8초
↳ 설명 — `두어 부르면 더 빨리 도착합니다.', what: '도착 시간', t: ['−0.4초',` (js/meta/hangar.js:20)
T1954 | −1.2초
↳ 설명 — `빨리 도착합니다.', what: '도착 시간', t: ['−0.4초', '−0.8초',` (js/meta/hangar.js:20)
T1955 | −1.7초
↳ 설명 — `', what: '도착 시간', t: ['−0.4초', '−0.8초', '−1.2초',` (js/meta/hangar.js:20)

## js/meta/operations.js
_기타 게임 문구_

T1956 | 태평양 연안
↳ 문구 — `export const REGIONS = { west:` (js/meta/operations.js:10)
T1957 | 산악 지대
↳ 문구 — `export const REGIONS = { west: '태평양 연안', mount:` (js/meta/operations.js:10)
T1958 | 대평원
↳ 문구 — `GIONS = { west: '태평양 연안', mount: '산악 지대', plain:` (js/meta/operations.js:10)
T1959 | 오대호
↳ 문구 — `: '태평양 연안', mount: '산악 지대', plain: '대평원', lakes:` (js/meta/operations.js:10)
T1960 | 걸프 연안
↳ 문구 — `ount: '산악 지대', plain: '대평원', lakes: '오대호', gulf:` (js/meta/operations.js:10)
T1961 | 남동부
↳ 문구 — `lain: '대평원', lakes: '오대호', gulf: '걸프 연안', south:` (js/meta/operations.js:10)
T1962 | 북동부
↳ 문구 — `akes: '오대호', gulf: '걸프 연안', south: '남동부', north:` (js/meta/operations.js:10)
T1963 | 숲
↳ 문구 — `export const ENVS = { forest:` (js/meta/operations.js:11)
T1964 | 해안
↳ 문구 — `export const ENVS = { forest: '숲', coast:` (js/meta/operations.js:11)
T1965 | 설원
↳ 문구 — `t const ENVS = { forest: '숲', coast: '해안', snow:` (js/meta/operations.js:11)
T1966 | 산악
↳ 문구 — `= { forest: '숲', coast: '해안', snow: '설원', mount:` (js/meta/operations.js:11)
T1967 | 사막
↳ 문구 — `', coast: '해안', snow: '설원', mount: '산악', desert:` (js/meta/operations.js:11)
T1968 | 평원
↳ 문구 — `', snow: '설원', mount: '산악', desert: '사막', plain:` (js/meta/operations.js:11)
T1969 | 늪지
↳ 문구 — `, mount: '산악', desert: '사막', plain: '평원', swamp:` (js/meta/operations.js:11)
T1970 | 도심
↳ 문구 — `', desert: '사막', plain: '평원', swamp: '늪지', city:` (js/meta/operations.js:11)
T1971 | 붉은 새벽
↳ 문구 — `const NAMES = [` (js/meta/operations.js:14)
T1972 | 강철 장막
↳ 문구 — `const NAMES = ['붉은 새벽',` (js/meta/operations.js:14)
T1973 | 침묵의 종
↳ 문구 — `const NAMES = ['붉은 새벽', '강철 장막',` (js/meta/operations.js:14)
T1974 | 회색 늑대
↳ 문구 — `const NAMES = ['붉은 새벽', '강철 장막', '침묵의 종',` (js/meta/operations.js:14)
T1975 | 유리 폭풍
↳ 문구 — `nst NAMES = ['붉은 새벽', '강철 장막', '침묵의 종', '회색 늑대',` (js/meta/operations.js:14)
T1976 | 마지막 등불
↳ 문구 — ` = ['붉은 새벽', '강철 장막', '침묵의 종', '회색 늑대', '유리 폭풍',` (js/meta/operations.js:14)
T1977 | 북극성
↳ 문구 — `', '강철 장막', '침묵의 종', '회색 늑대', '유리 폭풍', '마지막 등불',` (js/meta/operations.js:14)
T1978 | 쇠비
↳ 문구 — `장막', '침묵의 종', '회색 늑대', '유리 폭풍', '마지막 등불', '북극성',` (js/meta/operations.js:14)
T1979 | 흑요석
↳ 문구 — `침묵의 종', '회색 늑대', '유리 폭풍', '마지막 등불', '북극성', '쇠비',` (js/meta/operations.js:14)
T1980 | 잿빛 강
↳ 문구 — ` '회색 늑대', '유리 폭풍', '마지막 등불', '북극성', '쇠비', '흑요석',` (js/meta/operations.js:14)
T1981 | 얼어붙은 닻
↳ 문구 — `, '유리 폭풍', '마지막 등불', '북극성', '쇠비', '흑요석', '잿빛 강',` (js/meta/operations.js:14)
T1982 | 검은 등대
↳ 문구 — ` '마지막 등불', '북극성', '쇠비', '흑요석', '잿빛 강', '얼어붙은 닻',` (js/meta/operations.js:14)
T1983 | 부서진 왕관
↳ 문구 — `, '북극성', '쇠비', '흑요석', '잿빛 강', '얼어붙은 닻', '검은 등대',` (js/meta/operations.js:14)
T1984 | 깊은 물
↳ 문구 — `쇠비', '흑요석', '잿빛 강', '얼어붙은 닻', '검은 등대', '부서진 왕관',` (js/meta/operations.js:14)
T1985 | 마른 번개
↳ 문구 — `석', '잿빛 강', '얼어붙은 닻', '검은 등대', '부서진 왕관', '깊은 물',` (js/meta/operations.js:14)
T1986 | 푸른 재
↳ 문구 — `', '얼어붙은 닻', '검은 등대', '부서진 왕관', '깊은 물', '마른 번개',` (js/meta/operations.js:14)
T1987 | 밤의 모루
↳ 문구 — ` 닻', '검은 등대', '부서진 왕관', '깊은 물', '마른 번개', '푸른 재',` (js/meta/operations.js:14)
T1988 | 하얀 못
↳ 문구 — `등대', '부서진 왕관', '깊은 물', '마른 번개', '푸른 재', '밤의 모루',` (js/meta/operations.js:14)
T1989 | 녹슨 심장
↳ 문구 — `진 왕관', '깊은 물', '마른 번개', '푸른 재', '밤의 모루', '하얀 못',` (js/meta/operations.js:14)
T1990 | 먼 북소리
↳ 문구 — `은 물', '마른 번개', '푸른 재', '밤의 모루', '하얀 못', '녹슨 심장',` (js/meta/operations.js:14)
T1991 | 작전 
↳ 문구 — `const name =` (js/meta/operations.js:24)

## js/meta/operators.js
_기타 게임 문구_

T1992 | 레이스
↳ 이름 — `id: 'base', code: 'WRAITH', name:` (js/meta/operators.js:12)
T1993 | 대위
↳ 이름 — `id: 'base', code: 'WRAITH', name: '레이스', rank:` (js/meta/operators.js:12)
T1994 | 경량
↳ 이름 — `H', name: '레이스', rank: '대위', rankEn: 'CPT', cls:` (js/meta/operators.js:12)
T1995 | 20대 후반 ~ 30대 초반 · 원칙주의자 팀장
↳ 문구 — `age:` (js/meta/operators.js:13)
T1996 | 탄탄한 체격 · 문신 없음 · 단정한 복장
↳ 문구 — `age: '20대 후반 ~ 30대 초반 · 원칙주의자 팀장', look:` (js/meta/operators.js:13)
T1997 | 은신 · 정찰 · 기동
↳ 역할 — `칙주의자 팀장', look: '탄탄한 체격 · 문신 없음 · 단정한 복장', role:` (js/meta/operators.js:13)
T1998 | 은밀 침투
↳ 문구 — `[` (js/meta/operators.js:16)
T1999 | 적의 감지 범위가 30% 줄어듦 — 경비병의 시야 · 발각 거리, 잠든 좀비 떼가 깨어나는 거리
↳ 문구 — `['은밀 침투',` (js/meta/operators.js:16)
T2000 | 전술 스캔
↳ 문구 — `[` (js/meta/operators.js:17)
T2001 | 12초마다 주변 40m 안의 적 위치를 3초 동안 벽 너머로 표시 · 전력 질주 뒤 사격 전환이 2배 빠름
↳ 문구 — `['전술 스캔',` (js/meta/operators.js:17)
T2002 | 경직 완화
↳ 문구 — `[` (js/meta/operators.js:18)
T2003 | 맞아도 이동 속도가 줄지 않고, 조준 흔들림이 절반
↳ 문구 — `['경직 완화',` (js/meta/operators.js:18)
T2004 | 군인 가문에서 자란 그는 어릴 적부터 감정을 겉으로 드러내지 않는 성격으로 통했습니다. 사고를 치지도, 그렇다고 또래들과 어울려 크게 웃지도 않는 조용한 학생이었고, 자연스럽게 아버지와 형의 뒤를 이어 사관학교에 진학해 정통파 장교의 길을 걸었습니다. 남들이 치열한 경쟁 속에서 동기애나 성취감을 찾을 때, 그는 그저 주어진 기준을 오차 없이 통과하는 데에만 집중했습니다. 현재는 대위로서 소규모 특수작전 팀을 이끄는 원칙주의자 팀장 위치에 있지만, 권위를 내세우거나 목소리를 높이는 법이 없습니다.
↳ 문구 — `` (js/meta/operators.js:22)
T2005 | 문신이 하나도 없고 늘 각 잡힌 복장을 고집하는 이유도 거창한 신념 때문은 아닙니다. 군복에 불필요한 흔적을 남기면 관리하기가 귀찮고, 나중에 제대하고 평범한 사회로 돌아갔을 때 굳이 전직 군인 티를 내며 살고 싶지 않기 때문입니다. 동기들 사이에서는 피도 눈물도 없는 기계 같다는 농담을 듣기도 하지만, 사실 휴가 때마다 본가 마당의 잔디를 깎거나 오래된 라디오를 손보며 아무 생각 없이 시간을 보내는 걸 가장 좋아합니다. 임무를 마친 뒤에도 영웅담을 떠벌리는 일 없이 샤워를 하고, 따뜻한 커피 한 잔을 마신 뒤 정해진 시간에 잠자리에 드는 것. 그게 젊은 장교로서 오랜 특수작전 생활을 무너지지 않고 버텨내는 방식입니다.
↳ 문구 — `` (js/meta/operators.js:23)
T2006 | 베어
↳ 이름 — `id: 'heavy', code: 'BEAR', name:` (js/meta/operators.js:27)
T2007 | 상사
↳ 이름 — `id: 'heavy', code: 'BEAR', name: '베어', rank:` (js/meta/operators.js:27)
T2008 | 일반
↳ 이름 — `AR', name: '베어', rank: '상사', rankEn: 'SFC', cls:` (js/meta/operators.js:27)
T2009 | 30대 중후반 ~ 40대 초반 · 최선임 베테랑
↳ 문구 — `age:` (js/meta/operators.js:28)
T2010 | 굵은 팔 근육 · 거친 턱수염 · 팔 · 목 일부 문신
↳ 문구 — `age: '30대 중후반 ~ 40대 초반 · 최선임 베테랑', look:` (js/meta/operators.js:28)
T2011 | 화기 제어 · 중거리 교전 · 균형
↳ 역할 — `', look: '굵은 팔 근육 · 거친 턱수염 · 팔 · 목 일부 문신', role:` (js/meta/operators.js:28)
T2012 | 강인한 체격
↳ 문구 — `[` (js/meta/operators.js:31)
T2013 | 조준 속도가 25% 빠르고 무기 흔들림이 적음 · 근접 공격 피해 +50%
↳ 문구 — `['강인한 체격',` (js/meta/operators.js:31)
T2014 | 안정된 사격 자세
↳ 문구 — `[` (js/meta/operators.js:32)
T2015 | 앉거나 엎드려 쏠 때 반동 30% 감소
↳ 문구 — `['안정된 사격 자세',` (js/meta/operators.js:32)
T2016 | 원래는 아버지가 운영하던 작은 자동차 정비소에서 일하며 용접과 기계 만지기를 배우던 평범한 청년이었습니다. 스무 살 무렵, 동네 친구들과 술기운에 일반 병사로 입대 원서를 넣었던 것이 인생의 방향을 완전히 틀어놓았습니다. 막상 군에 들어오자 타고난 완력과 침착함이 눈에 띄어 차출되듯 특수부대 문을 두드리게 되었고, 그 무렵 만난 군 동기와 연인으로 발전해 결혼까지 하며 아들 하나를 두었습니다. 정신을 차려보니 어느덧 10년이 넘는 세월을 해외 파병지와 분쟁 지역에서 보내며 상사 계급장을 단 베테랑 부사관이 되어 있었습니다. 계급상으로는 팀장인 레이스 대위보다 아래지만 현장 경험만큼은 가장 풍부해, 젊은 장교를 뒤에서 묵묵히 받쳐주는 실질적인 기둥 역할을 합니다.
↳ 문구 — `` (js/meta/operators.js:36)
T2017 | 거친 턱수염은 몇 년 전 파병 중에 아내를 먼저 떠나보낸 뒤로 한동안 면도를 손에 잡지 않다가 그대로 굳어진 것입니다. 지금은 그 시절을 꽤 털어내고 다시 일상으로 돌아왔지만, 굳이 예전으로 되돌리지는 않은 채 그때의 흔적처럼 조용히 남겨두고 있습니다. 팔과 목에 자리 잡은 몇 개의 문신 역시 멋을 내려던 게 아니라, 함께 작전을 나갔다가 먼저 세상을 떠난 동기들의 이름이나 부대 마크를 하나둘 새기다 보니 자연스럽게 늘어난 것입니다. 겉보기엔 거칠고 다가가기 힘든 베테랑이지만, 부대 안에서는 후배들의 고민을 묵묵히 들어주고 망가진 장비나 차량을 뚝딱 고쳐주는 맏형 같은 사람입니다. 은퇴 후에는 고향 근처에 차고 하나를 빌려 낡은 트럭을 복원하며, 훌쩍 자란 아들과 한 달에 한 번쯤은 바다로 낚시를 다니는 소박한 꿈을 품고 있습니다.
↳ 문구 — `` (js/meta/operators.js:37)
T2018 | 불워크
↳ 이름 — `id: 'colossal', code: 'BULWARK', name:` (js/meta/operators.js:41)
T2019 | 중사
↳ 이름 — ` 'colossal', code: 'BULWARK', name: '불워크', rank:` (js/meta/operators.js:41)
T2020 | 중량
↳ 이름 — `K', name: '불워크', rank: '중사', rankEn: 'SSG', cls:` (js/meta/operators.js:41)
T2021 | 30대 초반 · 대가족의 장남이자 가장
↳ 문구 — `age:` (js/meta/operators.js:42)
T2022 | 2m 넘는 압도적인 거구 · 얼굴을 뺀 온몸 문신
↳ 문구 — `age: '30대 초반 · 대가족의 장남이자 가장', look:` (js/meta/operators.js:42)
T2023 | 근접 저지력 · 폭발 / 충격 저항 · 고정 화력
↳ 역할 — ` 가장', look: '2m 넘는 압도적인 거구 · 얼굴을 뺀 온몸 문신', role:` (js/meta/operators.js:42)
T2024 | 강철의 벽
↳ 문구 — `[` (js/meta/operators.js:45)
T2025 | 맞아도 조준선이 튀지 않음 (경직 없음)
↳ 문구 — `['강철의 벽',` (js/meta/operators.js:45)
T2026 | 충격 · 폭발 내성
↳ 문구 — `[` (js/meta/operators.js:46)
T2027 | 폭발 피해 50% 감소 · 앉거나 엎드려 쏠 때 반동 30% 감소
↳ 문구 — `['충격 · 폭발 내성',` (js/meta/operators.js:46)
T2028 | 거구의 완력
↳ 문구 — `[` (js/meta/operators.js:47)
T2029 | 중화기를 들었을 때 느려지는 정도가 절반 · 근접 공격으로 밀쳐 내는 힘 2배
↳ 문구 — `['거구의 완력',` (js/meta/operators.js:47)
T2030 | 어린 시절부터 또래보다 머리 하나는 더 컸던 탓에, 그는 늘 원치 않는 시선 속에서 자랐습니다. 가난한 동네에서 덩치가 크다는 이유만으로 시비가 붙거나 나쁜 길로 끌어들이려는 손길이 끊이지 않았고, 집에서는 어머니가 홀로 그와 두 동생, 그리고 함께 살던 외조모까지 챙기며 밤늦게까지 일하고 돌아오셨습니다. 그가 처음 미식축구 장학생을 포기하고 곧바로 군에 자원한 것도 거창한 애국심보다는, 매달 따박따박 들어오는 월급과 학자금 지원으로 가족들을 안전한 동네로 이사시키기 위해서였습니다. 지금도 중사 계급에 머무르며 요란하게 진급이나 명예를 쫓기보다는, 꼬박꼬박 본가에 생활비를 보태며 묵묵히 자기 몫을 해내는 실무형 부사관입니다.
↳ 문구 — `` (js/meta/operators.js:51)
T2031 | 일찍 가정을 꾸려 슬하에 아들과 딸, 남매를 두고 있으며, 출가한 동생들까지 조카들을 데리고 모이면 명절마다 집안이 발 디딜 틈 없이 시끌벅적해지는 대가족의 든든한 장남이자 가장입니다. 안면을 제외한 온몸을 빽빽하게 덮은 문신은 그의 삶 그 자체입니다. 어머니와 아내, 남매의 생일부터 기도 문구, 자라온 거리의 이름, 그리고 지나온 작전의 기억까지 빼곡히 새겨 넣어 스스로를 단단하게 묶어두는 일종의 갑옷처럼 여깁니다. 다만 얼굴에만큼은 절대 바늘을 대지 않았는데, 오랜만에 화상 통화를 할 때 어머니와 아이들이 그의 원래 얼굴을 그대로 알아보길 바라서입니다. 2m가 넘는 압도적인 덩치 때문에 처음 보는 사람은 저절로 뒷걸음질을 치지만, 정작 본인은 목소리가 낮고 차분합니다. 휴식 시간에는 막사 구석에서 두꺼운 종이책을 읽거나, 대가족의 식사를 챙기던 버릇대로 커다란 냄비에 요리를 한가득 만들어 부대원들과 나누어 먹는 의외의 면모를 지니고 있습니다.
↳ 문구 — `` (js/meta/operators.js:52)
T2032 | 경량
↳ 문구 — `stims: op.cls ===` (js/meta/operators.js:92)

## js/meta/war.js
_기타 게임 문구_

T2033 | 소
↳ 문구 — `export const TIER_NAME = ['',` (js/meta/war.js:19)
T2034 | 중
↳ 문구 — `export const TIER_NAME = ['', '소',` (js/meta/war.js:19)
T2035 | 대
↳ 문구 — `export const TIER_NAME = ['', '소', '중',` (js/meta/war.js:19)

## js/modes/bossRun.js
_기타 게임 문구_

T2036 | 땅속에서 엄청나게 큰 반응이 올라온다. 기가 워커보다 크다! 미사일이든 대전차포든 센 걸 준비해.
↳ 무전 대사 — `gy(x, z), t: 0, th: 0, e: 0 }; this.say('quake',` (js/modes/bossRun.js:48)
T2037 | 땅이 울린다
↳ 무전 대사 — `! 미사일이든 대전차포든 센 걸 준비해.', 5); this.s.c.hud.toast(` (js/modes/bossRun.js:48)
T2038 | 시타델 워커다! 온몸이 뼈 장갑이라 총알이 안 통한다. 미사일이나 대전차포로 장갑부터 깨!
↳ 무전 대사 — `if (ev === 'risen') { this.say('risen',` (js/modes/bossRun.js:73)
T2039 | 장갑에 막힘 · 중장갑 관통 무기로 깨거나, 깨진 곳을 노리기
↳ 화면 알림 — `(this.bT || 0) > 9000) { this.bT = t; hud.toast(` (js/modes/bossRun.js:74)
T2040 | ${PARTS[k].name} 파괴${w ? ' · 약점 드러남' : ''}
↳ 화면 알림 — `st w = k === 'chest' || k === 'back'; hud.toast(` (js/modes/bossRun.js:75)
T2041 | 약점이 드러났다! 붉게 빛나는 데를 전부 쏟아부어!
↳ 무전 대사 — ` · 약점 드러남' : ''}', 1.8); if (w) this.say('weak',` (js/modes/bossRun.js:75)
T2042 | 장갑이 깨졌다! 드러난 자리는 아무 총이나 통한다. 거길 쏴!
↳ 무전 대사 — ` 붉게 빛나는 데를 전부 쏟아부어!', 4); else this.say('plate',` (js/modes/bossRun.js:75)
T2043 | 돌진한다! 건물 뒤도 안전하지 않다. 옆으로 피해!
↳ 무전 대사 — `else if (ev === 'charge') this.say('charge',` (js/modes/bossRun.js:76)
T2044 | 놈이 울부짖는다. 작은 것들이 몰려온다!
↳ 무전 대사 — `else if (ev === 'summon') { this.say('summon',` (js/modes/bossRun.js:77)
T2045 | 시타델이 쓰러졌다! 남긴 희귀 샘플을 챙겨. 정말 잘했다.
↳ 무전 대사 — `else if (ev === 'dead') { this.say('dead',` (js/modes/bossRun.js:78)
T2046 | 희귀 샘플 줍기 (+${R})
↳ 항목 이름 — `e', id: 'pv_smpB', pos: V(x, y + 0.6, z), label:` (js/modes/bossRun.js:89)

## js/modes/emplacement.js
_기타 게임 문구_

T2047 | 중기관총 거치포
↳ 이름 — `export const POST_VEH = { name:` (js/modes/emplacement.js:17)
T2048 | 거치포
↳ 짧은 이름 — `port const POST_VEH = { name: '중기관총 거치포', short:` (js/modes/emplacement.js:17)
T2049 | 거치포 탄약을 다 썼습니다
↳ 화면 알림 — `if (!P.emptyT) hud.toast(` (js/modes/emplacement.js:63)
T2050 | 동료가 먼저 잡았습니다
↳ 화면 알림 — `= me) return; this.exit(true); this.c.hud.toast(` (js/modes/emplacement.js:116)

## js/modes/playerVehicles.js
_기타 게임 문구_

T2051 | 경량 오토바이
↳ 이름 — `bike: { name:` (js/modes/playerVehicles.js:32)
T2052 | 오토바이
↳ 짧은 이름 — `bike: { name: '경량 오토바이', short:` (js/modes/playerVehicles.js:32)
T2053 | 경량 공수 차량
↳ 이름 — `lav: { name:` (js/modes/playerVehicles.js:34)
T2054 | 경량 차량
↳ 짧은 이름 — `lav: { name: '경량 공수 차량', short:` (js/modes/playerVehicles.js:34)
T2055 | 전술 공수 차량
↳ 이름 — `tav: { name:` (js/modes/playerVehicles.js:36)
T2056 | 전술 차량
↳ 짧은 이름 — `tav: { name: '전술 공수 차량', short:` (js/modes/playerVehicles.js:36)
T2057 | 경량 공수 전차
↳ 이름 — `ltank: { name:` (js/modes/playerVehicles.js:38)
T2058 | 경량 전차
↳ 짧은 이름 — `ltank: { name: '경량 공수 전차', short:` (js/modes/playerVehicles.js:38)
T2059 | 운전석
↳ 문구 — `const ROLE = { drive:` (js/modes/playerVehicles.js:42)
T2060 | 승객석
↳ 문구 — `const ROLE = { drive: '운전석', pass:` (js/modes/playerVehicles.js:42)
T2061 | 중기관총 사수
↳ 문구 — `const ROLE = { drive: '운전석', pass: '승객석', hmg:` (js/modes/playerVehicles.js:42)
T2062 | 포수석
↳ 문구 — `ive: '운전석', pass: '승객석', hmg: '중기관총 사수', gunner:` (js/modes/playerVehicles.js:42)
T2063 | 사수
↳ 문구 — `ass: '승객석', hmg: '중기관총 사수', gunner: '포수석', post:` (js/modes/playerVehicles.js:42)
T2064 | ${D.name} 공수 투하 — 낙하 지점 아래에 있지 마세요
↳ 화면 알림 — `hud.toast(` (js/modes/playerVehicles.js:78)
T2065 | 충돌 — 탑승자 피해 ${Math.round(amt * this.crashMul)}
↳ 화면 알림 — `this.c.hud.toast(` (js/modes/playerVehicles.js:319)
T2066 | ${v.D.name} 파괴!
↳ 화면 알림 — `e?.v === v) { this.exit(true); this.c.hud.toast(` (js/modes/playerVehicles.js:342)
T2067 | 놓기
↳ 문구 — `if (this.ride?.v.post) return` (js/modes/playerVehicles.js:361)
T2068 | 내리기 · T 좌석 바꾸기
↳ 문구 — `this.ride) return this.ride.v.seats.length > 1 ?` (js/modes/playerVehicles.js:362)
T2069 | 내리기 · T ${settings.bike3p ? '1인칭' : '3인칭'}
↳ 문구 — `'내리기 · T 좌석 바꾸기' : this.ride.v.kind === 'bike' ?` (js/modes/playerVehicles.js:362)
T2070 | 내리기
↳ 문구 — `? '내리기 · T ${settings.bike3p ? '1인칭' : '3인칭'}' :` (js/modes/playerVehicles.js:362)
T2071 | ${v.D.short} 잡기 · 남은 탄 ${v.post.ammo}
↳ 문구 — `return free < 0 ? null : v.post ?` (js/modes/playerVehicles.js:367)
T2072 | ${v.D.short} 타기 (${ROLE[v.D.seats[free].role]})
↳ 문구 — `post ? '${v.D.short} 잡기 · 남은 탄 ${v.post.ammo}' :` (js/modes/playerVehicles.js:367)
T2073 | ${v.D.name} · 탄 ${v.post.ammo}발 · 옆을 보면 받침대가 천천히 돎
↳ 화면 알림 — `audio.pickup?.(); hud.toast(v.post ?` (js/modes/playerVehicles.js:383)
T2074 | ${v.D.name} — ${ROLE[this.ride.role]}${this.ride.role !== 'drive' ? '' : document.body.classList.contains('touchUI') ? ' · 조이스틱으로 운전' : ' · W/S 가속·후진 · A/D 조향 · Space 제동'}${v.kind === 'bike' ? ' · T 시점' : ''}
↳ 화면 알림 — `.name} · 탄 ${v.post.ammo}발 · 옆을 보면 받침대가 천천히 돎' :` (js/modes/playerVehicles.js:383)
T2075 | ${ROLE[R0.role]}${R0.role === 'gunner' ? ' · 사격: 주포 / Q·1·2: 주포 ↔ 동축 기관총' : R0.role === 'hmg' ? ' · 사격 · R 재장전' : ''}
↳ 화면 알림 — `this.c.hud.toast(` (js/modes/playerVehicles.js:394)
T2076 | 3인칭 시점
↳ 화면 알림 — `this.c.hud.toast(settings.bike3p ?` (js/modes/playerVehicles.js:402)
T2077 | 1인칭 시점
↳ 화면 알림 — `this.c.hud.toast(settings.bike3p ? '3인칭 시점' :` (js/modes/playerVehicles.js:402)
T2078 | 너무 빠릅니다 — 속도를 줄이세요
↳ 화면 알림 — `if (!force && Math.abs(v.spd) > 6) { hud.toast(` (js/modes/playerVehicles.js:407)
T2079 | 중기관총 재장전…
↳ 화면 알림 — `0) { H.reloadT = WEAPONS.vhmg.reload; hud.toast(` (js/modes/playerVehicles.js:600)
T2080 | 중기관총 재장전…
↳ 화면 알림 — `H.reloadT = WEAPONS.vhmg.reloadEmpty; hud.toast(` (js/modes/playerVehicles.js:603)
T2081 | 중기관총 탄약 없음
↳ 화면 알림 — `else if (H.cd <= -0.5) { H.cd = 0.6; hud.toast(` (js/modes/playerVehicles.js:604)
T2082 | 동축 기관총
↳ 화면 알림 — `hit('Digit2') ? 1 : 1 - T.sel; hud.toast(T.sel ?` (js/modes/playerVehicles.js:622)
T2083 | 주포
↳ 화면 알림 — `') ? 1 : 1 - T.sel; hud.toast(T.sel ? '동축 기관총' :` (js/modes/playerVehicles.js:622)
T2084 | 주포 포탄 없음 — 동축 기관총(Q)
↳ 화면 알림 — ` (T.mainCd <= -0.5) { T.mainCd = 0.6; hud.toast(` (js/modes/playerVehicles.js:639)
T2085 | 탄 ${v.post.ammo} / ${v.post.max}
↳ 문구 — `if (v.post) { ammo =` (js/modes/playerVehicles.js:671)
T2086 | 사격 · 재장전 없음 · E 놓기
↳ 문구 — `mmo = '탄 ${v.post.ammo} / ${v.post.max}'; help =` (js/modes/playerVehicles.js:671)
T2087 | 재장전…
↳ 문구 — `'hmg') { const H = v.hmg; ammo = H.reloadT > 0 ?` (js/modes/playerVehicles.js:672)
T2088 | 중기관총 ${H.ammo} / 예비 ${H.mags}
↳ 문구 — `const H = v.hmg; ammo = H.reloadT > 0 ? '재장전…' :` (js/modes/playerVehicles.js:672)
T2089 | 사격 · R 재장전 · T 좌석 · E 내리기
↳ 문구 — `'재장전…' : '중기관총 ${H.ammo} / 예비 ${H.mags}'; help =` (js/modes/playerVehicles.js:672)
T2090 | ▶ 주포 ${T.main}발 · 기관총 ${T.coax}
↳ 문구 — `unner') { const T = v.tank; ammo = T.sel === 0 ?` (js/modes/playerVehicles.js:673)
T2091 | 주포 ${T.main}발 · ▶ 기관총 ${T.coaxReload > 0 ? '재장전…' : T.coax + ' / 예비 ' + T.coaxMags}
↳ 문구 — `.sel === 0 ? '▶ 주포 ${T.main}발 · 기관총 ${T.coax}' :` (js/modes/playerVehicles.js:673)
T2092 | 사격 · Q 주포↔기관총 · T 좌석 · E 내리기
↳ 문구 — `재장전…' : T.coax + ' / 예비 ' + T.coaxMags}'; help =` (js/modes/playerVehicles.js:673)
T2093 | W/S 가속·후진 · A/D 조향 · Space 제동${v.seats.length > 1 ? ' · T 좌석' : v.kind === 'bike' ? ' · T 시점' : ''} · E 내리기
↳ 문구 — `else if (r.role === 'drive') help =` (js/modes/playerVehicles.js:674)
T2094 | 자기 무기 사용 · T 좌석 · E 내리기
↳ 문구 — `else help =` (js/modes/playerVehicles.js:675)
T2095 | 튕겨 나감!
↳ 화면 알림 — `hud.toast(` (js/modes/playerVehicles.js:723)
T2096 | 땅에 떨어짐 — 피해 ${Math.round(dmg)}
↳ 화면 알림 — `rash'); player.lastCause = 'grenade'; hud.toast(` (js/modes/playerVehicles.js:732)

## js/modes/raid.js
_기타 게임 문구_

T2097 | 잠긴 문 · G(터치: 램)로 부수기
↳ 화면 알림 — `if (r === 'locked') hud.toast(` (js/modes/raid.js:116)
T2098 | 램으로 칠 문이 없습니다
↳ 화면 알림 — `else hud.toast(` (js/modes/raid.js:126)
T2099 | 문이 버팁니다 (${d.ramHits}번째)
↳ 화면 알림 — `if (r === 'hold') hud.toast(` (js/modes/raid.js:139)
T2100 | 잠금 부숨
↳ 화면 알림 — `else if (r === 'break') hud.toast(` (js/modes/raid.js:140)
T2101 | 소총탄이 방패를 뚫음!
↳ 화면 알림 — `d = true; this.saidThru = thru; hud.toast(thru ?` (js/modes/raid.js:151)
T2102 | 방패가 막음
↳ 화면 알림 — `idThru = thru; hud.toast(thru ? '소총탄이 방패를 뚫음!' :` (js/modes/raid.js:151)
T2103 | 수갑 채우는 중
↳ 문구 — `nst k = Math.round(this.prog * 100), n = { cuff:` (js/modes/raid.js:196)
T2104 | 푸는 중
↳ 문구 — `(this.prog * 100), n = { cuff: '수갑 채우는 중', free:` (js/modes/raid.js:196)
T2105 | 회수 중
↳ 문구 — `, n = { cuff: '수갑 채우는 중', free: '푸는 중', collect:` (js/modes/raid.js:196)
T2106 | 회수 중
↳ 문구 — ` '수갑 채우는 중', free: '푸는 중', collect: '회수 중', arm:` (js/modes/raid.js:196)
T2107 | 일으키는 중
↳ 문구 — `e: '푸는 중', collect: '회수 중', arm: '회수 중', revive:` (js/modes/raid.js:196)
T2108 | 외치기
↳ 문구 — `if (!d) return touch === 'btn' && this.people ?` (js/modes/raid.js:200)
T2109 | 문 닫기
↳ 문구 — `if (touch === 'btn') return open ?` (js/modes/raid.js:202)
T2110 | 잠김
↳ 문구 — `) return open ? '문 닫기' : d.locked && !d.broken ?` (js/modes/raid.js:202)
T2111 | 문 열기
↳ 문구 — `n open ? '문 닫기' : d.locked && !d.broken ? '잠김' :` (js/modes/raid.js:202)
T2112 | 문 닫기 · 램 버튼
↳ 문구 — `if (touch) return open ?` (js/modes/raid.js:203)
T2113 | 잠긴 문 · 램 버튼으로 부수기
↳ 문구 — `n open ? '문 닫기 · 램 버튼' : d.locked && !d.broken ?` (js/modes/raid.js:203)
T2114 | 문 열기 · 길게 누르면 살짝 · 램 버튼
↳ 문구 — ` : d.locked && !d.broken ? '잠긴 문 · 램 버튼으로 부수기' :` (js/modes/raid.js:203)
T2115 | 잠긴 문 · G 배터링 램
↳ 문구 — `if (d.locked && !d.broken && !open) return` (js/modes/raid.js:204)
T2116 | 문 닫기 · G 배터링 램
↳ 문구 — `return open ?` (js/modes/raid.js:205)
T2117 | 문 열기 · 길게 누르면 살짝 · G 배터링 램
↳ 문구 — `return open ? '문 닫기 · G 배터링 램' :` (js/modes/raid.js:205)

## js/modes/raidInjury.js
_기타 게임 문구_

T2118 | 머리
↳ 문구 — `head: { n:` (js/modes/raidInjury.js:10)
T2119 | 몸통
↳ 문구 — `torso: { n:` (js/modes/raidInjury.js:11)
T2120 | 왼팔
↳ 문구 — `armL: { n:` (js/modes/raidInjury.js:12)
T2121 | 오른팔
↳ 문구 — `armR: { n:` (js/modes/raidInjury.js:13)
T2122 | 왼다리
↳ 문구 — `legL: { n:` (js/modes/raidInjury.js:14)
T2123 | 오른다리
↳ 문구 — `legR: { n:` (js/modes/raidInjury.js:15)
T2124 | 경상
↳ 문구 — `export const LV_N = ['',` (js/modes/raidInjury.js:20)
T2125 | 중상
↳ 문구 — `export const LV_N = ['', '경상',` (js/modes/raidInjury.js:20)
T2126 | 심한 부상
↳ 문구 — `export const LV_N = ['', '경상', '중상',` (js/modes/raidInjury.js:20)
T2127 | 재장전 느려짐 · 반동 커짐
↳ 문구 — `const what = g === 'arm' ?` (js/modes/raidInjury.js:67)
T2128 | 느려짐 · 달리기 · 점프 못 함
↳ 문구 — `' ? '재장전 느려짐 · 반동 커짐' : g === 'leg' ? (lv >= 3 ?` (js/modes/raidInjury.js:67)
T2129 | 느려짐 · 점프 못 함
↳ 문구 — ` g === 'leg' ? (lv >= 3 ? '느려짐 · 달리기 · 점프 못 함' :` (js/modes/raidInjury.js:67)

## js/modes/raidPeople.js
_기타 게임 문구_

T2130 | 권총
↳ 문구 — `const HOLD_N = { pistol:` (js/modes/raidPeople.js:18)
T2131 | 칼
↳ 문구 — `const HOLD_N = { pistol: '권총', knife:` (js/modes/raidPeople.js:18)
T2132 | 무기 버려!
↳ 문구 — `const YELL_SUS = ['y4',` (js/modes/raidPeople.js:32)
T2133 | 손 들어!
↳ 문구 — `const YELLS = [['y5',` (js/modes/raidPeople.js:33)
T2134 | 엎드려! 손 들어!
↳ 문구 — `const YELLS = [['y5', '손 들어!'], ['y6',` (js/modes/raidPeople.js:33)
T2135 | 엎드려! 당장!
↳ 문구 — `= [['y5', '손 들어!'], ['y6', '엎드려! 손 들어!'], ['y1',` (js/modes/raidPeople.js:33)
T2136 | 로비
↳ 문구 — `.filter(r => !/복도|욕실/.test(r.name) && r.name !==` (js/modes/raidPeople.js:103)
T2137 |  계속 쏘면 실격 처리됩니다.
↳ 화면 알림 — `his.o.hud.toast(KID_MSG + (k.n === KID.max - 1 ?` (js/modes/raidPeople.js:169)
T2138 | 방탄조끼에 막힘 — 머리나 다리를 노리세요
↳ 문구 — `Vest) { this.saidVest = true; this.tell(info.by,` (js/modes/raidPeople.js:276)
T2139 | 불응 — 사격 허가
↳ 화면 알림 — `.refused = true; this.fight(P, 0.9); this.toast(` (js/modes/raidPeople.js:402)
T2140 | 불응 — 사격 허가
↳ 화면 알림 — `this.toast(` (js/modes/raidPeople.js:421)
T2141 | 계속 공격함 — 감점 취소
↳ 화면 알림 — `his.events.length < n) { this.evN++; this.toast(` (js/modes/raidPeople.js:443)
T2142 | 적 발포 — 교전 허가: 모든 용의자 사살 가능
↳ 화면 알림 — `is.fireOpen) { this.fireOpen = true; this.toast(` (js/modes/raidPeople.js:448)
T2143 | 민간인 따름
↳ 화면 알림 — ` = 0; d.noAim = true; d.pose = 'up'; this.toast(` (js/modes/raidPeople.js:459)
T2144 | 용의자 항복 — 수갑
↳ 화면 알림 — `d.pose = 'up'; this.toast(` (js/modes/raidPeople.js:466)
T2145 | 용의자 중상 — 수갑 필요
↳ 화면 알림 — `this.toast(` (js/modes/raidPeople.js:477)
T2146 | ${HOLD_N[P.hold.kind]}을 꺼냄!
↳ 화면 알림 — `arm.visible = true; this.aggress(P); this.toast(` (js/modes/raidPeople.js:507)
T2147 | 거짓 항복!
↳ 화면 알림 — `this.toast(` (js/modes/raidPeople.js:537)
T2148 |  (사망)
↳ 상호작용·항목 이름 — `ush({ t: this.time || 0, label: bad[0] + (dead ?` (js/modes/raidPeople.js:645)
T2149 | ${who ? who + ' · ' : ''}부당한 무력 사용 — ${name} (${pts})
↳ 화면 알림 — `foul(name, pts, who = '') { this.o.hud.toast(` (js/modes/raidPeople.js:650)
T2150 | 일으키기
↳ 문구 — `f (t.kind === 'revive') return touch === 'btn' ?` (js/modes/raidPeople.js:685)
T2151 | ${t.P.name} 일으키기 · ${touch ? '버튼' : 'F'} 길게
↳ 문구 — ` === 'revive') return touch === 'btn' ? '일으키기' :` (js/modes/raidPeople.js:685)
T2152 | 어린이
↳ 문구 — `const kid = t.P.kind === 'kid', who = kid ?` (js/modes/raidPeople.js:686)
T2153 | 용의자
↳ 문구 — ` 'kid', who = kid ? '어린이' : t.P.kind === 'sus' ?` (js/modes/raidPeople.js:686)
T2154 | 인질
↳ 문구 — `.P.kind === 'sus' ? '용의자' : t.P.kind === 'hos' ?` (js/modes/raidPeople.js:686)
T2155 | 민간인
↳ 문구 — ` === 'sus' ? '용의자' : t.P.kind === 'hos' ? '인질' :` (js/modes/raidPeople.js:686)
T2156 | 일으키기
↳ 문구 — `uch === 'btn') return kid && t.kind === 'free' ?` (js/modes/raidPeople.js:687)
T2157 | 수갑
↳ 문구 — `turn kid && t.kind === 'free' ? '일으키기' : { cuff:` (js/modes/raidPeople.js:687)
T2158 | 풀기
↳ 문구 — `t.kind === 'free' ? '일으키기' : { cuff: '수갑', free:` (js/modes/raidPeople.js:687)
T2159 | 보고
↳ 문구 — `ee' ? '일으키기' : { cuff: '수갑', free: '풀기', report:` (js/modes/raidPeople.js:687)
T2160 | 회수
↳ 문구 — `{ cuff: '수갑', free: '풀기', report: '보고', collect:` (js/modes/raidPeople.js:687)
T2161 | 회수
↳ 문구 — `', free: '풀기', report: '보고', collect: '회수', arm:` (js/modes/raidPeople.js:687)
T2162 | 버튼
↳ 문구 — `const k = touch ?` (js/modes/raidPeople.js:688)
T2163 | ${who} 수갑 채우기 · ${k} 길게 (남은 수갑 ${this.cuffs})
↳ 문구 — `return { cuff:` (js/modes/raidPeople.js:689)
T2164 | 어린이 일으켜 세우기 · ${k} 길게
↳ 문구 — `우기 · ${k} 길게 (남은 수갑 ${this.cuffs})', free: kid ?` (js/modes/raidPeople.js:689)
T2165 | 인질 풀어 주기 · ${k} 길게
↳ 문구 — `.cuffs})', free: kid ? '어린이 일으켜 세우기 · ${k} 길게' :` (js/modes/raidPeople.js:689)
T2166 | ${who} ${t.P.d.alive ? '' : '쓰러짐 '}보고 · ${k}
↳ 문구 — `켜 세우기 · ${k} 길게' : '인질 풀어 주기 · ${k} 길게', report:` (js/modes/raidPeople.js:689)
T2167 | 무기 회수 · ${k} 길게
↳ 문구 — `${t.P.d.alive ? '' : '쓰러짐 '}보고 · ${k}', collect:` (js/modes/raidPeople.js:689)
T2168 | 숨긴 무기 회수 · ${k} 길게
↳ 문구 — `짐 '}보고 · ${k}', collect: '무기 회수 · ${k} 길게', arm:` (js/modes/raidPeople.js:689)
T2169 | 수갑이 없습니다
↳ 화면 알림 — `= 'cuff' && this.cuffs <= 0) { this.o.hud.toast(` (js/modes/raidPeople.js:695)
T2170 | ${pre}${P.kind === 'sus' ? (P.incap ? '중상 용의자 체포' : '용의자 체포') : '민간인 안전 확보'}${x ? ` · 몸수색: ${HOLD_N[x]}` : ''} · 남은 수갑 ${this.cuffs}
↳ 화면 알림 — `hud.toast(` (js/modes/raidPeople.js:743)
T2171 | 어린이를 일으켜 세움
↳ 화면 알림 — `audio.click?.(0, 2200); } hud.toast(pre + (kid ?` (js/modes/raidPeople.js:744)
T2172 | 인질 확보
↳ 화면 알림 — ` 2200); } hud.toast(pre + (kid ? '어린이를 일으켜 세움' :` (js/modes/raidPeople.js:744)
T2173 | 숨긴 무기 회수
↳ 화면 알림 — `io.pickup?.(); hud.toast(pre + (kind === 'arm' ?` (js/modes/raidPeople.js:745)
T2174 | 무기 회수
↳ 화면 알림 — `; hud.toast(pre + (kind === 'arm' ? '숨긴 무기 회수' :` (js/modes/raidPeople.js:745)
T2175 | 용의자 사망
↳ 문구 — `up = P.d.alive, what = !up ? (P.kind === 'sus' ?` (js/modes/raidPeople.js:747)
T2176 | 인질 사망
↳ 문구 — `P.kind === 'sus' ? '용의자 사망' : P.kind === 'hos' ?` (js/modes/raidPeople.js:747)
T2177 | 민간인 사망
↳ 문구 — ` 'sus' ? '용의자 사망' : P.kind === 'hos' ? '인질 사망' :` (js/modes/raidPeople.js:747)
T2178 | 용의자 체포
↳ 문구 — `'hos' ? '인질 사망' : '민간인 사망') : P.kind === 'sus' ?` (js/modes/raidPeople.js:747)
T2179 | 인질 확보
↳ 문구 — `P.kind === 'sus' ? '용의자 체포' : P.kind === 'hos' ?` (js/modes/raidPeople.js:747)
T2180 | 어린이 구조
↳ 문구 — ` P.kind === 'hos' ? '인질 확보' : P.kind === 'kid' ?` (js/modes/raidPeople.js:747)
T2181 | 민간인 확보
↳ 문구 — ` 'hos' ? '인질 확보' : P.kind === 'kid' ? '어린이 구조' :` (js/modes/raidPeople.js:747)
T2182 | ${pre}본부, ${what} 보고
↳ 무전 대사 — `audio.radio?.(); hud.toast(` (js/modes/raidPeople.js:748)
T2183 | 건물 확보 · 남은 보고 ${L.rep} · 무기 ${L.wep}
↳ 화면 알림 — `learT || CLEAR_T; if (L.rep + L.wep) this.toast(` (js/modes/raidPeople.js:792)
T2184 | 건물 확보 · 등급 ${grade}
↳ 문구 — `this.done = true; this.o.hud.waveBanner?.(` (js/modes/raidPeople.js:849)

## js/modes/raidRules.js
_기타 게임 문구_

T2185 | 겁쟁이
↳ 문구 — `export const TRAIT_N = { coward:` (js/modes/raidRules.js:11)
T2186 | 보통
↳ 문구 — `export const TRAIT_N = { coward: '겁쟁이', normal:` (js/modes/raidRules.js:11)
T2187 | 광신
↳ 문구 — `RAIT_N = { coward: '겁쟁이', normal: '보통', fanatic:` (js/modes/raidRules.js:11)
T2188 | 민간인 사격
↳ 문구 — `if (q.kind !== 'sus') return [` (js/modes/raidRules.js:37)
T2189 | 수갑 찬 용의자 사격
↳ 문구 — `if (q.st === 'cuffed') return [` (js/modes/raidRules.js:38)
T2190 | 쓰러진 용의자 사격
↳ 문구 — `n q.calm < GRACE_T ? null : q.st === 'incap' ? [` (js/modes/raidRules.js:42)
T2191 | 항복한 용의자 사격
↳ 문구 — ` q.st === 'incap' ? ['쓰러진 용의자 사격', -12, -25] : [` (js/modes/raidRules.js:42)
T2192 | 비무장 용의자 사격
↳ 문구 — `if (!q.armed) return q.going ? null : [` (js/modes/raidRules.js:43)
T2193 | 경고 없이 사격
↳ 문구 — `if (!q.hot && !q.warned) return [` (js/modes/raidRules.js:44)
T2194 | 어린이를 쏘는 것은 금지됩니다.
↳ 문구 — ` KID = { gap: 0.45, win: 10, max: 3 }, KID_MSG =` (js/modes/raidRules.js:49)
T2195 | 용의자 체포 ${c.arrested}/${c.sus}
↳ 문구 — `const lines = [[` (js/modes/raidRules.js:55)
T2196 | 정당한 사살 ${c.killed - badK} · 중상 체포 ${c.incap}
↳ 문구 — `arrested}/${c.sus}', c.arrested * PTS.arrest], [` (js/modes/raidRules.js:55)
T2197 | 민간인 · 인질 확보 ${c.safe}/${c.civ}
↳ 문구 — `ed - badK) * PTS.down + c.incap * PTS.arrest], [` (js/modes/raidRules.js:55)
T2198 | 어린이 구조 ${c.kidSafe}/${c.kid}
↳ 문구 — `...(c.kid ? [[` (js/modes/raidRules.js:56)
T2199 | 보고 ${c.rep}/${c.all}
↳ 문구 — `[` (js/modes/raidRules.js:57)
T2200 | 무기 회수 ${c.wep}/${c.wepAll}
↳ 문구 — `['보고 ${c.rep}/${c.all}', c.rep * PTS.report], [` (js/modes/raidRules.js:57)
T2201 | 부당한 무력 사용이 있으면 S 없음
↳ 문구 — `const noS = c.events.length ?` (js/modes/raidRules.js:60)

## js/modes/resume.js
_기타 게임 문구_

T2202 | ${c.name}${c.time ? ` · ${Math.floor(c.time / 60)}분 ${String(Math.floor(c.time % 60)).padStart(2, '0')}초 진행` : ''} · ${m ? m + '분 전' : '방금'}
↳ 화면 문구 — `ument.getElementById('resumeWhat').textContent =` (js/modes/resume.js:27)

## js/modes/tutBasic.js
_기타 게임 문구_

T2203 | 교관 앤빌
↳ 문구 — `const PI = Math.PI, HP = PI / 2, WHO =` (js/modes/tutBasic.js:10)
T2204 | 목록 열기
↳ 문구 — `const calls = [{ t: kt(` (js/modes/tutBasic.js:28)
T2205 | 스트라타젬 목록 누르기
↳ 문구 — `const calls = [{ t: kt('목록 열기', 'Z',` (js/modes/tutBasic.js:28)
T2206 | 화살표 코드 입력
↳ 문구 — `= [{ t: kt('목록 열기', 'Z', '스트라타젬 목록 누르기') }, { t:` (js/modes/tutBasic.js:28)
T2207 | 신호기 던지기
↳ 문구 — ` '스트라타젬 목록 누르기') }, { t: '화살표 코드 입력' }, { t: kt(` (js/modes/tutBasic.js:28)
T2208 | 클릭
↳ 문구 — ` 누르기') }, { t: '화살표 코드 입력' }, { t: kt('신호기 던지기',` (js/modes/tutBasic.js:28)
T2209 | <kbd>Z</kbd>로 목록을 열고 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>나 방향키로 코드를 넣은 뒤 <kbd>클릭</kbd>
↳ 문구 — `const how = (k) => k.or(` (js/modes/tutBasic.js:29)
T2210 | 목록을 누르고 화살표로 코드를 넣은 뒤 <b class="tKey">사격</b>
↳ 문구 — `/kbd><kbd>D</kbd>나 방향키로 코드를 넣은 뒤 <kbd>클릭</kbd>',` (js/modes/tutBasic.js:29)
T2211 | 훈련소 입소
↳ 문구 — `S('gate',` (js/modes/tutBasic.js:35)
T2212 | 정문
↳ 문구 — `te.map((v, i) => i ? v + 3.2 : v), C.Y], atName:` (js/modes/tutBasic.js:35)
T2213 | 주위 둘러보기
↳ 문구 — `hl: 'joyBase', gear: [0], gates: 0, tasks: [{ t:` (js/modes/tutBasic.js:35)
T2214 | 정문까지 걷기
↳ 문구 — `r: [0], gates: 0, tasks: [{ t: '주위 둘러보기' }, { t:` (js/modes/tutBasic.js:35)
T2215 | <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>로 걷고 마우스로 둘러봅니다. 마우스가 없으면 <kbd>J</kbd> <kbd>;</kbd>로 시점을 돌립니다.
↳ 문구 — `text: (k) => k.or(` (js/modes/tutBasic.js:36)
T2216 | 왼손 엄지로 화면 왼쪽을 끌면 걷고, 오른쪽을 끌면 둘러봅니다.
↳ 문구 — ` 마우스가 없으면 <kbd>J</kbd> <kbd>;</kbd>로 시점을 돌립니다.',` (js/modes/tutBasic.js:36)
T2217 | 신병! 여기는 캠프 스톤 메사, 나는 네 교관 앤빌이다. 살아서 나갈 방법은 하나, 내 말대로 하는 것. 정문까지 걸어와라.
↳ 문구 — `ook = true; C.place(C.coach, PT.coach, PI); say(` (js/modes/tutBasic.js:37)
T2218 | 장애물 ① 낮은 틀
↳ 문구 — `S('low',` (js/modes/tutBasic.js:40)
T2219 | 앉아서 틀 밑으로 지나가기
↳ 문구 — `hl: 'tCrouch', gear: [0], gates: 1, tasks: [{ t:` (js/modes/tutBasic.js:40)
T2220 | ${k('C', '앉기')}를 한 번 누르면 앉습니다. 다시 누르면 일어섭니다. 앉으면 몸이 작아지고 발소리도 줄어듭니다.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:41)
T2221 | 차단봉 열어. 첫 관문은 낮은 틀이다. 머리를 아끼고 싶으면 앉아서 지나가라.
↳ 문구 — `enter: () => say(` (js/modes/tutBasic.js:42)
T2222 | 장애물 ② 높은 단
↳ 문구 — `S('climb',` (js/modes/tutBasic.js:43)
T2223 | 단 두 개 뛰어오르기
↳ 문구 — `, hl: 'tJump', gear: [0], gates: 1, tasks: [{ t:` (js/modes/tutBasic.js:43)
T2224 | 반대쪽으로 내려가기
↳ 문구 — `0], gates: 1, tasks: [{ t: '단 두 개 뛰어오르기' }, { t:` (js/modes/tutBasic.js:43)
T2225 | 앞으로 가면서 ${k('Space', '점프')}를 누르면 단 위로 올라섭니다. 두 번 이어서 뛰면 꼭대기입니다.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:44)
T2226 | 일어서! 이번에는 위로 간다. 두 단을 뛰어올라라.
↳ 문구 — `enter: () => say(` (js/modes/tutBasic.js:45)
T2227 | 장애물 ③ 방호벽
↳ 문구 — `S('hurdle',` (js/modes/tutBasic.js:46)
T2228 | 방호벽 뛰어넘기
↳ 문구 — `, hl: 'tJump', gear: [0], gates: 1, tasks: [{ t:` (js/modes/tutBasic.js:46)
T2229 | 낮은 방호벽은 달려가며 ${k('Space', '점프')}로 넘습니다. 전투에서는 같은 벽이 엄폐물이 됩니다.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:47)
T2230 | 다음, 방호벽 두 개. 돌아갈 생각 말고 넘어라.
↳ 문구 — `enter: () => say(` (js/modes/tutBasic.js:48)
T2231 | 전력 질주
↳ 문구 — `S('sprint',` (js/modes/tutBasic.js:49)
T2232 | 결승선
↳ 문구 — `spot(0, 35), at: [0, PT.sprint[1], C.Y], atName:` (js/modes/tutBasic.js:49)
T2233 | 달려서 결승선 넘기
↳ 문구 — ` hl: 'joyRun', gear: [0], gates: 1, tasks: [{ t:` (js/modes/tutBasic.js:49)
T2234 | <kbd>Shift</kbd>를 누른 채 앞으로 가면 달립니다.
↳ 문구 — `text: (k) => k.or(` (js/modes/tutBasic.js:50)
T2235 | 이동 조이스틱을 앞으로 끌어 <b>달리기 원</b> 위에 올리면 달리고, 내리면 걷습니다.
↳ 문구 — `) => k.or('<kbd>Shift</kbd>를 누른 채 앞으로 가면 달립니다.',` (js/modes/tutBasic.js:50)
T2236 |  달리면 왼쪽 파란 막대(스태미나)가 줄고, 쉬면 다시 찹니다.
↳ 문구 — `틱을 앞으로 끌어 <b>달리기 원</b> 위에 올리면 달리고, 내리면 걷습니다.') +` (js/modes/tutBasic.js:50)
T2237 | 뛰어! 결승선까지 전력 질주!
↳ 문구 — `enter: () => { st.run = 0; st.back = 0; say(` (js/modes/tutBasic.js:51)
T2238 | 결승선
↳ 문구 — `ck = 0; st.run = 0; T.at([0, PT.sprint[1], C.Y],` (js/modes/tutBasic.js:52)
T2239 | 출발선
↳ 문구 — `one(0); else { st.back = 1; T.at([0, 34.6, C.Y],` (js/modes/tutBasic.js:52)
T2240 | 산책하나? 출발선으로 돌아가서 다시 뛰어라.
↳ 문구 — `{ st.back = 1; T.at([0, 34.6, C.Y], '출발선'); say(` (js/modes/tutBasic.js:52)
T2241 | 포화 속 포복
↳ 문구 — `S('prone',` (js/modes/tutBasic.js:54)
T2242 | 출구
↳ 문구 — `T.lane.out[0] - 1, PT.lane.out[1], C.Y], atName:` (js/modes/tutBasic.js:54)
T2243 | 엎드려서 사격 구역에 들어가기
↳ 문구 — `'], gear: [0], gates: 2, hold: 1.2, tasks: [{ t:` (js/modes/tutBasic.js:54)
T2244 | 포복으로 끝까지 가기
↳ 문구 — `ld: 1.2, tasks: [{ t: '엎드려서 사격 구역에 들어가기' }, { t:` (js/modes/tutBasic.js:54)
T2245 | <b>실탄입니다.</b> 서거나 앉아 있으면 맞습니다. 달리다 ${k('Alt', '다이브')}로 몸을 날려 엎드리거나, ${k('C', '앉기')}를 빠르게 두 번 눌러 엎드리세요. 쓰러지면 출발선에서 다시 합니다.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:55)
T2246 | 저건 진짜 총알이다. 몸을 날려 엎드리고 끝까지 기어라. 엉덩이 들면 후회한다.
↳ 문구 — ` => { C.fails = 0; C.fire(true); st.pr = 0; say(` (js/modes/tutBasic.js:56)
T2247 | 쓰러졌습니다 · 출발선에서 다시
↳ 화면 알림 — `C.onFail = (n) => { hud.toast(` (js/modes/tutBasic.js:57)
T2248 | 의무병! …아니, 됐다. 살아 있군. 다시 엎드려!
↳ 화면 알림 — `ast('쓰러졌습니다 · 출발선에서 다시', 2.2); if (n === 1) say(` (js/modes/tutBasic.js:57)
T2249 | 탄은 무릎 높이가 아니라 허리 높이로 날아온다. 엎드리면 안 맞는다.
↳ 화면 알림 — ` 됐다. 살아 있군. 다시 엎드려!', 4); else if (n === 3) say(` (js/modes/tutBasic.js:57)
T2250 | 다섯 번째다. 의무실에서 네 이름을 단골로 적어 뒀다더군. 배를 땅에 붙여라!
↳ 화면 알림 — `로 날아온다. 엎드리면 안 맞는다.', 5); else if (n === 5) say(` (js/modes/tutBasic.js:57)
T2251 | 부상과 치료
↳ 문구 — `S('hurt',` (js/modes/tutBasic.js:60)
T2252 | 발판
↳ 문구 — ` HP), at: [...PT.hut.plate, C.Y + 0.08], atName:` (js/modes/tutBasic.js:60)
T2253 | 발판 위에 서기
↳ 문구 — `t', gear: [0], gates: 2, hold: 1.8, tasks: [{ t:` (js/modes/tutBasic.js:60)
T2254 | 보관함에서 주사기 챙기기
↳ 문구 — `s: 2, hold: 1.8, tasks: [{ t: '발판 위에 서기' }, { t:` (js/modes/tutBasic.js:60)
T2255 | 치료 주사기 쓰기
↳ 문구 — `: '발판 위에 서기' }, { t: '보관함에서 주사기 챙기기' }, { t: kt(` (js/modes/tutBasic.js:60)
T2256 | 다쳤습니다! 체력은 <b>저절로 차지 않습니다.</b> 벽의 보관함에서 주사기를 챙기고 ${k('X', '치료')}로 놓으세요. 방탄(파란 막대)이 남아 있으면 피해를 나눠 막습니다.
↳ 문구 — `text: (k, T) => T.is(0) ?` (js/modes/tutBasic.js:61)
T2257 | 줄무늬 발판에 서면 장치가 모의탄을 쏩니다. 다쳤을 때 할 일을 몸으로 익히는 훈련입니다.
↳ 문구 — ` '치료')}로 놓으세요. 방탄(파란 막대)이 남아 있으면 피해를 나눠 막습니다.' :` (js/modes/tutBasic.js:61)
T2258 | 살아서 기어 나왔군. 이제 총에 맞는 법을 배운다. 농담 아니다. 발판에 서라.
↳ 문구 — `ealthMax) player.health = player.healthMax; say(` (js/modes/tutBasic.js:62)
T2259 | 주사기
↳ 문구 — `.at([PT.hut.stim[0], PT.hut.stim[1] + 0.9, C.Y],` (js/modes/tutBasic.js:67)
T2260 | 그게 부상이다. 벽 보관함에서 주사기를 꺼내 스스로 놔라. 전장에서는 아무도 대신해 주지 않는다.
↳ 문구 — `tim[0], PT.hut.stim[1] + 0.9, C.Y], '주사기'); say(` (js/modes/tutBasic.js:67)
T2261 | 권총 지급
↳ 문구 — `S('pistol',` (js/modes/tutBasic.js:71)
T2262 | 권총
↳ 문구 — `table[0], PT.range.table[1] + 0.9, C.Y], atName:` (js/modes/tutBasic.js:71)
T2263 | 권총 집기
↳ 문구 — `: 'tInteract', gear: [0], gates: 3, tasks: [{ t:` (js/modes/tutBasic.js:71)
T2264 | 탄창 챙기기
↳ 문구 — `ear: [0], gates: 3, tasks: [{ t: '권총 집기' }, { t:` (js/modes/tutBasic.js:71)
T2265 | 장전하기
↳ 문구 — `asks: [{ t: '권총 집기' }, { t: '탄창 챙기기' }, { t: kt(` (js/modes/tutBasic.js:71)
T2266 | 재장전하기
↳ 문구 — `'권총 집기' }, { t: '탄창 챙기기' }, { t: kt('장전하기', 'R',` (js/modes/tutBasic.js:71)
T2267 | 탁자 앞에서 ${k('E', '집기')}로 물건을 집습니다. 총 옆의 그림은 탄창에 남은 탄, 숫자는 남은 탄창 수입니다. 탄창을 챙겼으면 ${k.or('<kbd>R</kbd>로', '<b class="tKey">재장전</b>으로')} 끼우세요.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:72)
T2268 | 탄창
↳ 문구 — `un') { T.done(0); C.offer('pistolAmmo'); T.at(A,` (js/modes/tutBasic.js:73)
T2269 | 붉은 뒷문으로 나가면 사격장이다. 이제 총을 준다. 권총부터. 잃어버리면 월급에서 깐다.
↳ 문구 — `k === 'ammo') { T.done(1); T.at(null); } }; say(` (js/modes/tutBasic.js:73)
T2270 | 표적 사격
↳ 문구 — `S('aim',` (js/modes/tutBasic.js:75)
T2271 | 표적 맞히기
↳ 문구 — `ire', 'tAds'], gear: [1], gates: 3, tasks: [{ t:` (js/modes/tutBasic.js:75)
T2272 | ${k('클릭', '사격')}으로 쏘고 ${k('우클릭', '조준')}으로 정조준합니다.${k.touch ? '' : ' 키보드만 쓰면 <kbd>K</kbd> 사격 · <kbd>L</kbd> 조준.'} 정조준하고 서서 쏘면 가장 정확하고, 걷거나 연달아 쏘면 탄이 퍼집니다.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:76)
T2273 | 표적 올려! 숨 고르고, 겨누고, 쏴라. 여섯 발 명중시킬 때까지 못 나간다.
↳ 문구 — `tandUp('pistol'); C.onHit = () => T.add(0); say(` (js/modes/tutBasic.js:77)
T2274 | 탄창을 더 받았습니다
↳ 화면 알림 — `s.reserve < 4) { C.giveAmmo(P[1], 3); hud.toast(` (js/modes/tutBasic.js:77)
T2275 | 살아 있는 표적
↳ 문구 — `S('walker',` (js/modes/tutBasic.js:78)
T2276 | 감염체 쓰러뜨리기
↳ 문구 — `'], gear: [1], gates: 3, hold: 1.6, tasks: [{ t:` (js/modes/tutBasic.js:78)
T2277 | 감염체는 머리가 약점입니다. 몸을 맞으면 버티며 다가오고, 가까워지면 할퀴니 물러서며 쏘세요.
↳ 문구 — `text: () =>` (js/modes/tutBasic.js:79)
T2278 | 종이는 물지 않지. 저 우리 안의 놈은 문다. 머리를 노려라. 문 연다!
↳ 문구 — ` { C.fill('one', ['walker']); st.rel = 2.6; say(` (js/modes/tutBasic.js:80)
T2279 | 수류탄과 둥지
↳ 문구 — `S('nade',` (js/modes/tutBasic.js:82)
T2280 | 수류탄
↳ 문구 — `e.nade[0], PT.range.nade[1] + 0.9, C.Y], atName:` (js/modes/tutBasic.js:82)
T2281 | 수류탄 챙기기
↳ 문구 — `t', gear: [1], gates: 3, hold: 2.4, tasks: [{ t:` (js/modes/tutBasic.js:82)
T2282 | 둥지 부수기
↳ 문구 — `es: 3, hold: 2.4, tasks: [{ t: '수류탄 챙기기' }, { t:` (js/modes/tutBasic.js:82)
T2283 | 둥지는 총으로 부술 수 없습니다. ${k('4', '무기')}로 수류탄을 들고 ${k('클릭', '사격')}을 누르고 있으면 날아갈 길이 보입니다. 놓으면 던집니다.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:83)
T2284 | 둥지
↳ 문구 — `[x, z] = PT.range.nest; T.at([x, z, C.gy(x, z)],` (js/modes/tutBasic.js:84)
T2285 | 저 구덩이에 있는 덩어리가 둥지다. 놈들은 거기서 기어 나온다. 총알은 아까우니 수류탄으로 날려라.
↳ 문구 — ` = (s) => { if (s === C.nest) T.done(1); }; say(` (js/modes/tutBasic.js:84)
T2286 | 수류탄 상자를 다시 채웠습니다
↳ 화면 알림 — `d && !C.nest.done) { C.offer('nade'); hud.toast(` (js/modes/tutBasic.js:85)
T2287 | 공중 지원 요청
↳ 문구 — `S('strike',` (js/modes/tutBasic.js:87)
T2288 | 관측대
↳ 문구 — `ck.x, PT.deck.z - 0.6, C.Y + PT.deck.y], atName:` (js/modes/tutBasic.js:87)
T2289 | 관측대에 오르기
↳ 문구 — ` gear: [1, 1], gates: 4, hold: 2.2, tasks: [{ t:` (js/modes/tutBasic.js:87)
T2290 | 감염체 무리 쓸어버리기
↳ 문구 — `: 2.2, tasks: [{ t: '관측대에 오르기' }, ...calls, { t:` (js/modes/tutBasic.js:87)
T2291 | <b>스트라타젬</b>은 하늘에서 부르는 지원입니다. ${how(k)}으로 신호기를 무리 쪽에 던지세요. 공중 정밀 타격 코드는 <b class="tCode">${code('strike')}</b>, 붉은 빛기둥 자리에 폭탄이 떨어집니다.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:88)
T2292 | 관측대로 올라가라. 저 아래 무리가 보이나? 권총으로 잡을 생각 마라. 하늘에 전투기가 떠 있다.
↳ 문구 — `Call('strike'); C.herdAt(PT.deck.field, 6); say(` (js/modes/tutBasic.js:89)
T2293 | 증원 요청
↳ 문구 — `S('reinf',` (js/modes/tutBasic.js:91)
T2294 | 증원 부르기
↳ 문구 — ` gear: [1, 1], gates: 4, hold: 2.4, tasks: [{ t:` (js/modes/tutBasic.js:91)
T2295 | 동료가 내려올 때까지 기다리기
↳ 문구 — `tes: 4, hold: 2.4, tasks: [{ t: '증원 부르기' }, { t:` (js/modes/tutBasic.js:91)
T2296 | 훈련병 데커가 쓰러졌습니다! 증원 코드 <b class="tCode">${code('reinf')}</b>를 넣고 던진 자리로 동료가 다시 내려옵니다. 남은 증원이 0이면 못 부릅니다.
↳ 문구 — `text: () =>` (js/modes/tutBasic.js:92)
T2297 | 데커, 복귀를 환영한다. 다음에는 파편 쪽으로 걸어가지 마라.
↳ 문구 — `); C.onLand = () => { T.done(0); T.done(1); say(` (js/modes/tutBasic.js:93)
T2298 | 쓰러진 동료
↳ 문구 — `4); }; const M = C.mate.M; T.at([M.x, M.z, M.y],` (js/modes/tutBasic.js:93)
T2299 | 이런, 데커가 쓰러졌다! 동료를 두고 가는 분대는 없다. 증원을 불러라.
↳ 문구 — ` C.mate.M; T.at([M.x, M.z, M.y], '쓰러진 동료'); say(` (js/modes/tutBasic.js:93)
T2300 | 소총 지급
↳ 문구 — `S('rifle',` (js/modes/tutBasic.js:96)
T2301 | 소총
↳ 문구 — `table[0] + 0.9, PT.rifle.table[1], C.Y], atName:` (js/modes/tutBasic.js:96)
T2302 | 소총 집기
↳ 문구 — `tInteract', gear: [1, 1], gates: 5, tasks: [{ t:` (js/modes/tutBasic.js:96)
T2303 | 탄창 챙기기
↳ 문구 — `: [1, 1], gates: 5, tasks: [{ t: '소총 집기' }, { t:` (js/modes/tutBasic.js:96)
T2304 | 장전하기
↳ 문구 — `asks: [{ t: '소총 집기' }, { t: '탄창 챙기기' }, { t: kt(` (js/modes/tutBasic.js:96)
T2305 | 재장전하기
↳ 문구 — `'소총 집기' }, { t: '탄창 챙기기' }, { t: kt('장전하기', 'R',` (js/modes/tutBasic.js:96)
T2306 | 재장전하면 <b>쓰던 탄창을 버리므로</b> 남은 탄도 사라집니다. 거의 비었을 때 갈아 끼우세요. ${k.or('<kbd>1</kbd> 소총 · <kbd>2</kbd> 권총 · <kbd>Q</kbd> 방금 쓰던 무기', '무기 버튼을 누르면 소총과 권총을 바꿉니다')}.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:97)
T2307 | 탄창
↳ 문구 — `gun') { T.done(0); C.offer('rifleAmmo'); T.at(A,` (js/modes/tutBasic.js:98)
T2308 | 권총은 졸업이다. 탁자 위의 소총을 들어라. 앞으로 네 가장 친한 친구다.
↳ 문구 — `k === 'ammo') { T.done(1); T.at(null); } }; say(` (js/modes/tutBasic.js:98)
T2309 | 반동 다스리기
↳ 문구 — `S('burst',` (js/modes/tutBasic.js:100)
T2310 | 표적 맞히기
↳ 문구 — `', 'tAds'], gear: [2, 1], gates: 5, tasks: [{ t:` (js/modes/tutBasic.js:100)
T2311 | 소총은 쏠수록 총구가 위로 튑니다. 정조준하고 서너 발씩 끊어 쏘거나, 시점을 아래로 살짝 끌어내리며 쏘세요. 앉거나 엎드리면 흔들림이 줄어듭니다.
↳ 문구 — `text: () =>` (js/modes/tutBasic.js:101)
T2312 | 표적 네 개, 거리는 제각각이다. 끊어 쏴라. 난사하는 놈은 탄창부터 떨어진다.
↳ 문구 — `standUp('rifle'); C.onHit = () => T.add(0); say(` (js/modes/tutBasic.js:102)
T2313 | 탄창을 더 받았습니다
↳ 화면 알림 — `.reserve < 10) { C.giveAmmo(P[0], 4); hud.toast(` (js/modes/tutBasic.js:102)
T2314 | 무리 상대하기
↳ 문구 — `S('pack',` (js/modes/tutBasic.js:103)
T2315 | 감염체 무리 쓰러뜨리기
↳ 문구 — ` gear: [2, 1], gates: 5, hold: 1.8, tasks: [{ t:` (js/modes/tutBasic.js:103)
T2316 | 둥지 부수기
↳ 문구 — `: 1.8, tasks: [{ t: '감염체 무리 쓰러뜨리기', n: 7 }, { t:` (js/modes/tutBasic.js:103)
T2317 | 두 우리에서 한꺼번에 나옵니다. 가까운 놈부터 쏘고, 탄창이 비면 ${k('2', '무기')}로 권총을 뽑는 쪽이 재장전보다 빠릅니다. 수류탄 상자는 오른쪽 탁자에 있습니다.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:104)
T2318 | 둥지
↳ 문구 — `T.at([...PT.rifle.nest, C.gy(...PT.rifle.nest)],` (js/modes/tutBasic.js:105)
T2319 | 수류탄
↳ 문구 — `[PT.rifle.nade[0] + 0.9, PT.rifle.nade[1], C.Y],` (js/modes/tutBasic.js:105)
T2320 | 이제 여럿이다. 가까운 놈부터 눕히고, 놈들이 나오는 둥지도 수류탄으로 없애라. 개방!
↳ 문구 — `e[0] + 0.9, PT.rifle.nade[1], C.Y], '수류탄'); say(` (js/modes/tutBasic.js:105)
T2321 | 지원 무기 투하
↳ 문구 — `S('mg',` (js/modes/tutBasic.js:109)
T2322 | 투하장
↳ 문구 — `6, PI), at: [PT.drop.x, PT.drop.z, C.Y], atName:` (js/modes/tutBasic.js:109)
T2323 | 기관총 꺼내기
↳ 문구 — ` gates: 6, hold: 1.8, tasks: [...calls, { t: kt(` (js/modes/tutBasic.js:109)
T2324 | 감염체 무리 쓸어버리기
↳ 문구 — `asks: [...calls, { t: kt('기관총 꺼내기', 'E') }, { t:` (js/modes/tutBasic.js:109)
T2325 | 센 무기도 하늘에서 받습니다. 기관총 코드는 <b class="tCode">${code('mg')}</b>. ${how(k)}으로 신호기를 던지면 푸른 빛기둥 자리에 포드가 떨어지니 비켜서세요. 기관총은 ${k.or('<kbd>3</kbd>번 칸에 들어갑니다', '무기 버튼으로 다시 고를 수 있습니다')}.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:110)
T2326 | 소총으로 부족할 때가 온다. 기관총을 불러라. 포드에 깔리면 서류가 복잡해지니 물러서 있어라.
↳ 문구 — `l('drop2', ['walker', 'hunter', 'walker']); say(` (js/modes/tutBasic.js:111)
T2327 | 좋다. 이제 써 봐라. 서쪽 우리 전부 개방!
↳ 문구 — `rel) { st.rel = 1; st.rt = 2.2; T.at(null); say(` (js/modes/tutBasic.js:112)
T2328 | 재보급
↳ 문구 — `S('supply',` (js/modes/tutBasic.js:114)
T2329 | 상자 챙기기
↳ 문구 — ` gates: 6, hold: 1.6, tasks: [...calls, { t: kt(` (js/modes/tutBasic.js:114)
T2330 | 탄약과 주사기가 모자라면 보급 <b class="tCode">${code('supply')}</b>을 부릅니다. 상자 네 개가 오고, 하나가 탄약 절반 · 수류탄 2 · 주사기 2 · 방탄 일부를 채웁니다. 분대원과 나눠 쓰세요.
↳ 문구 — `text: () =>` (js/modes/tutBasic.js:115)
T2331 | 다 쏟아부었군. 탄약은 저절로 생기지 않는다. 보급을 불러 채워라.
↳ 문구 — `armor *= 0.4; st.box = strike.supTaken | 0; say(` (js/modes/tutBasic.js:116)
T2332 | 최종 시험 ① 단말기
↳ 문구 — `S('term',` (js/modes/tutBasic.js:119)
T2333 | 단말기
↳ 문구 — `[0], PT.final.term[1] - 1.5, C.Y + 0.1], atName:` (js/modes/tutBasic.js:119)
T2334 | 단말기 켜기
↳ 문구 — `eract', gear: [2, 1], gates: 7, tasks: [{ t: kt(` (js/modes/tutBasic.js:119)
T2335 | 화살표 코드 세 줄 입력
↳ 문구 — `gates: 7, tasks: [{ t: kt('단말기 켜기', 'E') }, { t:` (js/modes/tutBasic.js:119)
T2336 | 마지막 시험은 실제 작전과 같습니다. 단말기 앞에서 ${k('E', '조작')}을 누르고, 화면에 뜨는 화살표를 ${k.or('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>나 방향키로', '화살표 버튼으로')} 그대로 넣으세요.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:120)
T2337 | 최종 시험이다. 지금부터는 손잡아 주지 않는다. 먼저 단말기를 살려 언덕 진지의 봉인을 풀어라.
↳ 문구 — `(s === C.term) { T.done(0); T.done(1); } }; say(` (js/modes/tutBasic.js:121)
T2338 | 최종 시험 ② 깃발
↳ 문구 — `S('flag',` (js/modes/tutBasic.js:123)
T2339 | 깃발
↳ 문구 — `l.flag[0], PT.final.flag[1] - 1.2, C.Y], atName:` (js/modes/tutBasic.js:123)
T2340 | 부대 깃발 꺼내기
↳ 문구 — `tInteract', gear: [2, 1], gates: 7, tasks: [{ t:` (js/modes/tutBasic.js:123)
T2341 | 깃발 올리는 중 ${Math.round(Math.min(1, Math.max(0, (C.raise.t - 0.8) / 3.4)) * 100)}%
↳ 문구 — `tasks: [{ t: '부대 깃발 꺼내기' }, { t: () => C.raise ?` (js/modes/tutBasic.js:123)
T2342 | 언덕에 깃발 세우기
↳ 문구 — `ath.max(0, (C.raise.t - 0.8) / 3.4)) * 100)}%' :` (js/modes/tutBasic.js:123)
T2343 | 깃발을 ${k('E', '집기')}로 꺼내 언덕 위 깃대 받침에 세우세요. 무거운 물건을 드는 동안에는 달리거나 몸을 날릴 수 없습니다. 다 올라갈 때까지 곁을 지키세요.
↳ 문구 — `text: (k) =>` (js/modes/tutBasic.js:124)
T2344 | 깃대
↳ 문구 — `.poleIt.enabled = true; T.at([x, z, C.gy(x, z)],` (js/modes/tutBasic.js:125)
T2345 | 좋아. 이제 상자에서 우리 부대 깃발을 꺼내 언덕에 세워라. 떨어뜨리면 팔굽혀펴기 이백 개다.
↳ 문구 — `z, C.gy(x, z)], '깃대'); } else T.done(1); }; say(` (js/modes/tutBasic.js:125)
T2346 | 최종 시험 ③ 진지 사수
↳ 문구 — `S('defend',` (js/modes/tutBasic.js:127)
T2347 | 몰려오는 감염체 모두 쓰러뜨리기
↳ 문구 — ` gear: [2, 1], gates: 7, hold: 2.4, tasks: [{ t:` (js/modes/tutBasic.js:127)
T2348 | 깃발을 본 감염체가 서쪽에서 세 번에 나눠 몰려옵니다. 지금까지 배운 것을 모두 쓰세요. 공중 지원 · 기관총 · 보급은 언제든 다시 부를 수 있습니다.
↳ 문구 — `text: () =>` (js/modes/tutBasic.js:128)
T2349 | 깃발이 올라갔다! 놈들도 봤을 거다. 진지를 지켜라. 한 놈도 언덕에 못 올라오게 해!
↳ 문구 — `er' : j % 4 === 3 ? 'hunter' : 'walker'))); say(` (js/modes/tutBasic.js:129)
T2350 | 일어나! 아직 안 끝났다. 거리를 벌리면서 쏴라.
↳ 문구 — `; C.giveAmmo(P[0], 4); C.giveAmmo(P[1], 3); say(` (js/modes/tutBasic.js:132)
T2351 | 탄창을 더 받았습니다
↳ 화면 알림 — `veAmmo(P[0], 3); C.giveAmmo(P[1], 3); hud.toast(` (js/modes/tutBasic.js:133)
T2352 | 두 번째 무리다! 탄창 확인해라!
↳ 문구 — `wv]); st.wv++; st.wt = 14; if (st.wv === 2) say(` (js/modes/tutBasic.js:135)
T2353 | 마지막이다. 큰 놈이 섞여 있을지 모른다. 끝까지 쏟아부어!
↳ 문구 — `('두 번째 무리다! 탄창 확인해라!', 3); if (st.wv === 3) say(` (js/modes/tutBasic.js:135)
T2354 | 수료식
↳ 문구 — `S('grad',` (js/modes/tutBasic.js:138)
T2355 | 수료식장
↳ 문구 — `7.4, 86, -HP), at: [...PT.grad.at, C.Y], atName:` (js/modes/tutBasic.js:138)
T2356 | 수료식장으로 가기
↳ 문구 — ` gear: [2, 1], gates: 8, hold: 3.6, tasks: [{ t:` (js/modes/tutBasic.js:138)
T2357 | 모든 훈련을 마쳤습니다. 동쪽 문으로 나가 단상 앞에 서세요.
↳ 문구 — `text: () =>` (js/modes/tutBasic.js:139)
T2358 | 사격 중지! …인정한다. 신병, 해냈군. 단상 앞으로 와라.
↳ 문구 — `6.4, z + 3.4], -HP); C.mate.M.look = false; say(` (js/modes/tutBasic.js:140)
T2359 | 오늘부로 너는 태스크 포스 09의 대원이다. 배운 것을 잊지 마라. 축하한다. 가서 놈들에게 보여 줘라.
↳ 문구 — `, 2.6) && !st.fin) { st.fin = 1; T.done(0); say(` (js/modes/tutBasic.js:141)

## js/modes/tutCourse.js
_기타 게임 문구_

T2360 | 집기
↳ 문구 — `item(x, y, z, label, use, act =` (js/modes/tutCourse.js:27)
T2361 | 치료 주사기 챙기기
↳ 문구 — `}; this.stimIt = this.item(x, Y + 1.3, z + 0.35,` (js/modes/tutCourse.js:62)
T2362 | 권총 집기
↳ 문구 — `0, () => { this.arm(1); this.onPick?.('gun'); },` (js/modes/tutCourse.js:74)
T2363 | 권총 탄창 챙기기
↳ 문구 — `mmo(SLOT_ORDER[1], 4); this.onPick?.('ammo'); },` (js/modes/tutCourse.js:75)
T2364 | 소총 집기
↳ 문구 — `P, () => { this.arm(2); this.onPick?.('gun'); },` (js/modes/tutCourse.js:77)
T2365 | 소총 탄창 챙기기
↳ 문구 — `mmo(SLOT_ORDER[1], 4); this.onPick?.('ammo'); },` (js/modes/tutCourse.js:78)
T2366 | 부대 깃발 꺼내기
↳ 문구 — `this.flagIt = this.item(fx, Y + 1.15, fz,` (js/modes/tutCourse.js:84)
T2367 | 깃발을 들었습니다 · 드는 동안 달리기와 다이빙을 못 함
↳ 화면 알림 — `= true; this.c.audio.pickup(); this.c.hud.toast(` (js/modes/tutCourse.js:84)
T2368 | 깃발 세우기
↳ 문구 — `this.poleIt = this.item(hx, hy + 0.9, hz,` (js/modes/tutCourse.js:88)
T2369 | 세우기
↳ 문구 — `}; this.c.audio.door?.('open', 0.6, 'metal'); },` (js/modes/tutCourse.js:88)
T2370 | 교관 앤빌
↳ 이름 — `is.coach = this.person(PT.coach, 2.6, 2, { name:` (js/modes/tutCourse.js:94)
T2371 | 교관
↳ 이름 — `s.person(PT.coach, 2.6, 2, { name: '교관 앤빌', tag:` (js/modes/tutCourse.js:94)
T2372 | 훈련병 데커
↳ 이름 — `s.mate = this.person(PT.deck.mate, 0, 1, { name:` (js/modes/tutCourse.js:94)
T2373 | 동료
↳ 이름 — `erson(PT.deck.mate, 0, 1, { name: '훈련병 데커', tag:` (js/modes/tutCourse.js:94)
T2374 | 수류탄 챙기기
↳ 문구 — `const it = this.item(x, y + 0.1, z,` (js/modes/tutCourse.js:113)
T2375 | 둥지
↳ 제목 — `t y = this.gy(x, z), s = S.makeSite({ id, title:` (js/modes/tutCourse.js:224)
T2376 | 훈련 단말기
↳ 제목 — `his.term = S.addTerminal({ id: 'tutTerm', title:` (js/modes/tutCourse.js:226)

## js/modes/tutRaid.js
_기타 게임 문구_

T2377 | 교관 세이블
↳ 문구 — `ctor3(x, y, z), PI = Math.PI, HP = PI / 2, WHO =` (js/modes/tutRaid.js:14)
T2378 | 앞 단계를 마치면 열 수 있습니다
↳ 문구 — ` i > this.gateI && !(i > 8 && this.gateI >= 9) ?` (js/modes/tutRaid.js:44)
T2379 | 소총 · 권총 · 섬광탄 챙기기
↳ 문구 — `this.gunIt = this.item(x, 1.0, z,` (js/modes/tutRaid.js:75)
T2380 | 집기
↳ 문구 — `unIt = this.item(x, 1.0, z, '소총 · 권총 · 섬광탄 챙기기',` (js/modes/tutRaid.js:75)
T2381 | 방탄조끼 · 헬멧 입기
↳ 문구 — `this.vestIt = this.item(x - 0.75, 1.2, z,` (js/modes/tutRaid.js:80)
T2382 | 입기
↳ 문구 — `It = this.item(x - 0.75, 1.2, z, '방탄조끼 · 헬멧 입기',` (js/modes/tutRaid.js:80)
T2383 | 방탄 장비 착용
↳ 화면 알림 — `rmor = this.c.player.armorMax; this.c.hud.toast(` (js/modes/tutRaid.js:152)
T2384 | 지금은 톡 누르지 말고, 누르고 있어 천천히 여세요
↳ 화면 알림 — `this.c.raid.doors.go(D, 0, 3); this.c.hud.toast(` (js/modes/tutRaid.js:158)
T2385 | <b class="tcBad">부당한 무력 사용</b> ${bad[0]} — 실제 작전이면 <b>${pts}점</b>${dead ? ` (다치기만 했으면 ${bad[1]}점)` : ''}
↳ 문구 — `this.note = { t: 6, s:` (js/modes/tutRaid.js:165)
T2386 | 최종 시험 시작
↳ 문구 — `eople.scripted = false; this.c.hud.waveBanner?.(` (js/modes/tutRaid.js:184)
T2387 | 시험 중 쓰러짐 — 처음부터 다시
↳ 화면 알림 — `f (this.run && !this.result) { this.c.hud.toast(` (js/modes/tutRaid.js:188)
T2388 | 다시 해 봅시다 — 먼저 외치기
↳ 화면 알림 — ` => 0); this.T.dirty = true; } this.c.hud.toast(` (js/modes/tutRaid.js:199)
T2389 | 장비실
↳ 제목 — `{ id: 'gear', title:` (js/modes/tutRaid.js:213)
T2390 | 작업대의 총과 섬광탄 챙기기
↳ 제목 — `{ id: 'gear', title: '장비실', tasks: [{ t: kt(` (js/modes/tutRaid.js:213)
T2391 | 방탄조끼와 헬멧 입기
↳ 제목 — `ks: [{ t: kt('작업대의 총과 섬광탄 챙기기', 'F') }, { t: kt(` (js/modes/tutRaid.js:213)
T2392 | 노란 표시를 따라가 물건을 보고 ${k('F', '집기')}를 누르세요. 현장 진압은 <b>소음기 소총 · 소음 권총 · 섬광탄</b>으로 나갑니다.
↳ 문구 — `text: (k) =>` (js/modes/tutRaid.js:214)
T2393 | 작업대
↳ 문구 — `{ C.bare(); T.at([PT.bench[0], PT.bench[1] + 1],` (js/modes/tutRaid.js:215)
T2394 | TF-09 진압 훈련장이다. 나는 교관 세이블. 여기서는 빨리 쏘는 놈보다 안 쏠 줄 아는 놈이 살아남는다. 장비부터 챙겨라.
↳ 문구 — `.at([PT.bench[0], PT.bench[1] + 1], '작업대'); say(` (js/modes/tutRaid.js:215)
T2395 | 방탄 장비
↳ 문구 — `; if (w && T.pt?.[0] !== w[0]) T.at(w, T.is(0) ?` (js/modes/tutRaid.js:216)
T2396 | 작업대
↳ 문구 — ` T.pt?.[0] !== w[0]) T.at(w, T.is(0) ? '방탄 장비' :` (js/modes/tutRaid.js:216)
T2397 | 조준 사격
↳ 제목 — `{ id: 'aim', title:` (js/modes/tutRaid.js:217)
T2398 | 2번 사로에 서기
↳ 제목 — `{ id: 'aim', title: '조준 사격', tasks: [{ t:` (js/modes/tutRaid.js:217)
T2399 | 조준해서 표적 맞히기
↳ 제목 — `title: '조준 사격', tasks: [{ t: '2번 사로에 서기' }, { t:` (js/modes/tutRaid.js:217)
T2400 | 2번 사로
↳ 제목 — `ll, spawn: S(6, 19), at: PT.range.stand, atName:` (js/modes/tutRaid.js:217)
T2401 | ${k('우클릭', '조준')}을 누르고 있으면 조준합니다. 그냥 쏘면 빠르지만 흩어지고, 조준하면 느리지만 정확합니다. <b>두세 발씩 끊어</b> 쏘세요. 표적은 8 · 14 · 20m에서 돌아섭니다.
↳ 문구 — `text: (k) =>` (js/modes/tutRaid.js:218)
T2402 | 셔터 열었다. 2번 사로. 표적은 돌아설 때만 적이다.
↳ 문구 — `nter: () => { C.open('range'); C.hideAll(); say(` (js/modes/tutRaid.js:219)
T2403 | 조준한 채로 쏘세요
↳ 화면 알림 — `], 1, () => { if (ads()) return true; hud.toast(` (js/modes/tutRaid.js:219)
T2404 | 권총 · 움직이는 표적
↳ 제목 — `{ id: 'move', title:` (js/modes/tutRaid.js:221)
T2405 | 권총으로 바꾸기
↳ 제목 — ` 'move', title: '권총 · 움직이는 표적', tasks: [{ t: kt(` (js/modes/tutRaid.js:221)
T2406 | 권총으로 바꾸기 (무기)
↳ 제목 — `'권총 · 움직이는 표적', tasks: [{ t: kt('권총으로 바꾸기', '2',` (js/modes/tutRaid.js:221)
T2407 | 권총으로 움직이는 표적 맞히기
↳ 제목 — ` t: kt('권총으로 바꾸기', '2', '권총으로 바꾸기 (무기)') }, { t:` (js/modes/tutRaid.js:221)
T2408 | 재장전
↳ 제목 — `)') }, { t: '권총으로 움직이는 표적 맞히기', n: 3 }, { t: kt(` (js/modes/tutRaid.js:221)
T2409 | 소총 탄이 떨어졌을 때는 재장전보다 ${k('2', '무기')}로 권총을 꺼내는 편이 빠릅니다. 재장전하면 <b>쓰던 탄창은 버립니다</b>.
↳ 문구 — `text: (k) =>` (js/modes/tutRaid.js:222)
T2410 | 권총으로 바꿔. 이번 표적은 가만히 안 있는다.
↳ 문구 — `() => { C.open('range', true); C.hideAll(); say(` (js/modes/tutRaid.js:223)
T2411 | 권총으로 바꿔서 쏘세요
↳ 화면 알림 — `apons.current === P0[1]) return true; hud.toast(` (js/modes/tutRaid.js:223)
T2412 | 엄폐 · 기울이기
↳ 제목 — `{ id: 'lean', title:` (js/modes/tutRaid.js:225)
T2413 | 왼쪽으로 기울여 쏘기
↳ 제목 — `id: 'lean', title: '엄폐 · 기울이기', tasks: [{ t: kt(` (js/modes/tutRaid.js:225)
T2414 | 왼쪽으로 기울여 쏘기 (◀)
↳ 제목 — `'엄폐 · 기울이기', tasks: [{ t: kt('왼쪽으로 기울여 쏘기', 'Q',` (js/modes/tutRaid.js:225)
T2415 | 오른쪽으로 기울여 쏘기
↳ 제목 — `쪽으로 기울여 쏘기', 'Q', '왼쪽으로 기울여 쏘기 (◀)') }, { t: kt(` (js/modes/tutRaid.js:225)
T2416 | 오른쪽으로 기울여 쏘기 (▶)
↳ 제목 — `쪽으로 기울여 쏘기 (◀)') }, { t: kt('오른쪽으로 기울여 쏘기', 'E',` (js/modes/tutRaid.js:225)
T2417 | 앉아서 낮은 구멍으로 쏘기
↳ 제목 — `으로 기울여 쏘기', 'E', '오른쪽으로 기울여 쏘기 (▶)') }, { t: kt(` (js/modes/tutRaid.js:225)
T2418 | 앉아서 낮은 구멍으로 쏘기
↳ 제목 — `로 기울여 쏘기 (▶)') }, { t: kt('앉아서 낮은 구멍으로 쏘기', 'C',` (js/modes/tutRaid.js:225)
T2419 | 벽 뒤 발 자리에 서서 ${k.or('<kbd>Q</kbd> <kbd>E</kbd>를 누르고 있으면', '<b class="tKey">◀</b> <b class="tKey">▶</b>를 누르고 있으면')} 몸을 기울입니다. 총과 얼굴만 내놓으니 맞을 곳이 줄어듭니다. 몸이 벽 밖으로 나오면 엄폐가 아닙니다.
↳ 문구 — `text: (k) =>` (js/modes/tutRaid.js:226)
T2420 | 모퉁이에서 몸을 다 내놓는 건 표적이 되겠다는 소리다. 기울여서 쏴.
↳ 문구 — `=> { C.open('bar'); C.hideAll(); st.k = -1; say(` (js/modes/tutRaid.js:227)
T2421 | 앉은 자세로 쏘세요
↳ 화면 알림 — ` player.crouched; if (!ok) { hud.toast(i === 2 ?` (js/modes/tutRaid.js:228)
T2422 | 벽 뒤에 서서 ${i ? '오른쪽' : '왼쪽'}으로 기울인 채 쏘세요
↳ 화면 알림 — `d; if (!ok) { hud.toast(i === 2 ? '앉은 자세로 쏘세요' :` (js/modes/tutRaid.js:228)
T2423 | 왼쪽 발 자리
↳ 문구 — `['L', 'R', 'C'][i]; C.show(w); T.at(PT.bar[w], [` (js/modes/tutRaid.js:229)
T2424 | 오른쪽 발 자리
↳ 문구 — ` 'C'][i]; C.show(w); T.at(PT.bar[w], ['왼쪽 발 자리',` (js/modes/tutRaid.js:229)
T2425 | 가운데 구멍
↳ 문구 — `show(w); T.at(PT.bar[w], ['왼쪽 발 자리', '오른쪽 발 자리',` (js/modes/tutRaid.js:229)
T2426 | 암실 · 표적 식별
↳ 제목 — `{ id: 'dark', title:` (js/modes/tutRaid.js:230)
T2427 | 손전등 켜기
↳ 제목 — `d: 'dark', title: '암실 · 표적 식별', tasks: [{ t: kt(` (js/modes/tutRaid.js:230)
T2428 | 총 든 표적만 맞히기
↳ 제목 — `· 표적 식별', tasks: [{ t: kt('손전등 켜기', 'T') }, { t:` (js/modes/tutRaid.js:230)
T2429 | 어두운 곳은 ${k('T', '손전등')}으로 비춥니다. 비추는 동안에는 상대도 이쪽을 봅니다. 쏘기 전에 <b>손에 든 것</b>을 확인하세요. 휴대폰을 든 표적은 민간인입니다.
↳ 문구 — `text: note((k) =>` (js/modes/tutRaid.js:231)
T2430 | 암실
↳ 문구 — `l(); C.wrong = 0; T.at(PT.shut.dark.slice(0, 2),` (js/modes/tutRaid.js:232)
T2431 | 불 꺼진 방이다. 손부터 봐. 총이면 쏘고, 전화기면 지나가라.
↳ 문구 — ` 'f2', 'n0', 'n1'].forEach(i => C.show(i)); say(` (js/modes/tutRaid.js:232)
T2432 | <b class="tcBad">민간인 표적을 쐈습니다</b> 실제 작전이면 큰 감점입니다. 빛을 비추고 손을 먼저 보세요.
↳ 문구 — `ong++; audio.detect?.(true); C.note = { t: 5, s:` (js/modes/tutRaid.js:233)
T2433 | 문 천천히 열기
↳ 제목 — `{ id: 'slow', title:` (js/modes/tutRaid.js:235)
T2434 | 누르고 있어 조금씩 열기
↳ 제목 — ` id: 'slow', title: '문 천천히 열기', tasks: [{ t: kt(` (js/modes/tutRaid.js:235)
T2435 | 안으로 들어가기
↳ 제목 — `', tasks: [{ t: kt('누르고 있어 조금씩 열기', 'F') }, { t:` (js/modes/tutRaid.js:235)
T2436 | 문 1
↳ 제목 — `r[0][0], dr[0][1] + 1.6), at: doorAt(0), atName:` (js/modes/tutRaid.js:235)
T2437 | 문을 보고 ${k('F', '문')}를 <b>누르고 있으면</b> 조금씩 열립니다. 소리가 거의 안 나고, 벌어진 틈으로 안을 먼저 살필 수 있습니다.
↳ 문구 — `text: (k) =>` (js/modes/tutRaid.js:236)
T2438 | 다음은 문이다. 현장 진압에서 사람이 가장 많이 죽는 자리다. 틈으로 먼저 봐라.
↳ 문구 — `enter: () => say(` (js/modes/tutRaid.js:237)
T2439 | 문 바로 열기
↳ 제목 — `{ id: 'fast', title:` (js/modes/tutRaid.js:238)
T2440 | 톡 눌러 활짝 열기
↳ 제목 — `{ id: 'fast', title: '문 바로 열기', tasks: [{ t: kt(` (js/modes/tutRaid.js:238)
T2441 | 다음 방으로
↳ 제목 — ` 열기', tasks: [{ t: kt('톡 눌러 활짝 열기', 'F') }, { t:` (js/modes/tutRaid.js:238)
T2442 | 문 2
↳ 제목 — `r[1][0], dr[1][1] + 1.6), at: doorAt(1), atName:` (js/modes/tutRaid.js:238)
T2443 | ${k('F', '문')}를 <b>톡</b> 누르면 문이 한 번에 활짝 열립니다. 빠르지만 소리가 나서 안에 있는 사람이 눈치챕니다. 다시 톡 누르면 닫힙니다.
↳ 문구 — `text: (k) =>` (js/modes/tutRaid.js:239)
T2444 | 잠긴 문 부수기
↳ 제목 — `{ id: 'ram', title:` (js/modes/tutRaid.js:241)
T2445 | 문이 잠겼는지 확인
↳ 제목 — `{ id: 'ram', title: '잠긴 문 부수기', tasks: [{ t: kt(` (js/modes/tutRaid.js:241)
T2446 | 배터링 램으로 부수기
↳ 제목 — `, tasks: [{ t: kt('문이 잠겼는지 확인', 'F') }, { t: kt(` (js/modes/tutRaid.js:241)
T2447 | 다음 방으로
↳ 제목 — `확인', 'F') }, { t: kt('배터링 램으로 부수기', 'G') }, { t:` (js/modes/tutRaid.js:241)
T2448 | 문 3
↳ 제목 — `r[2][0], dr[2][1] + 1.6), at: doorAt(2), atName:` (js/modes/tutRaid.js:241)
T2449 | 잠긴 문은 ${k('G', '램')} 배터링 램으로 부숩니다. 나무문은 한두 번, 철문은 몇 번 더 쳐야 합니다. 문이 터지면 안에 있던 용의자가 잠깐 기가 꺾이지만, 큰 소리에 모두 알아챕니다.
↳ 문구 — `text: (k) =>` (js/modes/tutRaid.js:242)
T2450 | 잠겼으면 열쇠 찾지 말고 부숴.
↳ 문구 — `enter: () => say(` (js/modes/tutRaid.js:243)
T2451 | 섬광탄 진입
↳ 제목 — `{ id: 'flash', title:` (js/modes/tutRaid.js:244)
T2452 | 문을 열고 안으로 섬광탄 던지기
↳ 제목 — `{ id: 'flash', title: '섬광탄 진입', tasks: [{ t:` (js/modes/tutRaid.js:244)
T2453 | 들어가서 외치기
↳ 제목 — `입', tasks: [{ t: '문을 열고 안으로 섬광탄 던지기' }, { t: kt(` (js/modes/tutRaid.js:244)
T2454 | 수갑 채우기 (길게)
↳ 제목 — `섬광탄 던지기' }, { t: kt('들어가서 외치기', 'F') }, { t: kt(` (js/modes/tutRaid.js:244)
T2455 | 섬광탄 방
↳ 제목 — `[0] + 1.6, dr[3][1], HP), at: doorAt(3), atName:` (js/modes/tutRaid.js:244)
T2456 | 안에 권총을 든 용의자가 있습니다. 문을 조금 열고 <b class="tKey">무기</b>로 섬광탄을 골라 <b class="tKey">사격</b>으로 던지세요. 섬광에 맞으면 잠깐 앞을 못 보고, 이때 외치면 거의 따릅니다. 던진 뒤에는 <b>눈을 돌리세요</b>.
↳ 문구 — `text: note((k) => k.touch ?` (js/modes/tutRaid.js:245)
T2457 | 안에 권총을 든 용의자가 있습니다. 문을 조금 열고 ${k('5')}로 섬광탄을 꺼내 ${k('클릭')}으로 던지세요. 섬광에 맞으면 잠깐 앞을 못 보고, 이때 외치면 거의 따릅니다. 던진 뒤에는 <b>눈을 돌리세요</b>.
↳ 문구 — ` 못 보고, 이때 외치면 거의 따릅니다. 던진 뒤에는 <b>눈을 돌리세요</b>.' :` (js/modes/tutRaid.js:245)
T2458 | 안에 한 명, 무장했다. 섬광탄 먼저. 던지고 고개 돌려.
↳ 문구 — `t = Math.max(2, weapons.state.flash.count); say(` (js/modes/tutRaid.js:246)
T2459 | 섬광탄 다시 받음
↳ 화면 알림 — `l = 0; weapons.state.flash.count = 2; hud.toast(` (js/modes/tutRaid.js:247)
T2460 | 민간인 확보
↳ 제목 — `{ id: 'civ', title:` (js/modes/tutRaid.js:248)
T2461 | 외치기
↳ 제목 — `{ id: 'civ', title: '민간인 확보', tasks: [{ t: kt(` (js/modes/tutRaid.js:248)
T2462 | 수갑 채우기 (길게)
↳ 제목 — `민간인 확보', tasks: [{ t: kt('외치기', 'F') }, { t: kt(` (js/modes/tutRaid.js:248)
T2463 | 본부에 보고
↳ 제목 — ` 'F') }, { t: kt('수갑 채우기 (길게)', 'F') }, { t: kt(` (js/modes/tutRaid.js:248)
T2464 | 상황 1
↳ 제목 — `r[4][1] - 1.6, PI), at: doorAt(4, -1.2), atName:` (js/modes/tutRaid.js:248)
T2465 | 노란 테두리 안이 <b>남은 용의자 · 민간인 수</b>입니다. 사람을 보고 ${k('F', '외치기')}로 외치면 손을 듭니다. 가까이 가서 <b>길게</b> 눌러 묶고, 한 번 더 눌러 보고하세요. 민간인도 묶어야 안전합니다.
↳ 문구 — `text: note((k) =>` (js/modes/tutRaid.js:249)
T2466 | 이번 방은 민간인이다. 쏘지 마라. 누구든 묶고, 누구든 보고한다.
↳ 문구 — `{ $id('raidLeft')?.classList.add('tutHl2'); say(` (js/modes/tutRaid.js:250)
T2467 | 용의자 체포
↳ 제목 — `{ id: 'sus', title:` (js/modes/tutRaid.js:251)
T2468 | 외치기
↳ 제목 — `{ id: 'sus', title: '용의자 체포', tasks: [{ t: kt(` (js/modes/tutRaid.js:251)
T2469 | 수갑 (길게)
↳ 제목 — `용의자 체포', tasks: [{ t: kt('외치기', 'F') }, { t: kt(` (js/modes/tutRaid.js:251)
T2470 | 보고
↳ 제목 — `치기', 'F') }, { t: kt('수갑 (길게)', 'F') }, { t: kt(` (js/modes/tutRaid.js:251)
T2471 | 무기 회수 (길게)
↳ 제목 — `수갑 (길게)', 'F') }, { t: kt('보고', 'F') }, { t: kt(` (js/modes/tutRaid.js:251)
T2472 | 상황 2
↳ 제목 — `r[5][1] - 1.6, PI), at: doorAt(5, -1.2), atName:` (js/modes/tutRaid.js:251)
T2473 | 사복 용의자는 민간인과 비슷해 보이니 <b>손과 허리</b>를 보세요. 먼저 ${k('F', '외치기')}로 경고합니다. 따르면 무기를 버리니 수갑을 채우고 보고한 뒤, 떨어진 무기도 회수하세요.
↳ 문구 — `text: note((k) =>` (js/modes/tutRaid.js:252)
T2474 | 불응하는 용의자
↳ 제목 — `{ id: 'sus2', title:` (js/modes/tutRaid.js:254)
T2475 | 외쳐서 경고
↳ 제목 — ` id: 'sus2', title: '불응하는 용의자', tasks: [{ t: kt(` (js/modes/tutRaid.js:254)
T2476 | 제압하기
↳ 제목 — `응하는 용의자', tasks: [{ t: kt('외쳐서 경고', 'F') }, { t:` (js/modes/tutRaid.js:254)
T2477 | 보고
↳ 제목 — ` t: kt('외쳐서 경고', 'F') }, { t: '제압하기' }, { t: kt(` (js/modes/tutRaid.js:254)
T2478 | 무기 회수 (길게)
↳ 제목 — `}, { t: '제압하기' }, { t: kt('보고', 'F') }, { t: kt(` (js/modes/tutRaid.js:254)
T2479 | 상황 3
↳ 제목 — `r[6][1] - 1.6, PI), at: doorAt(6, -1.2), atName:` (js/modes/tutRaid.js:254)
T2480 | 경고를 듣고도 총을 들면 <b>불응</b>입니다. 이때는 <b>사살해도 됩니다</b>. 경고한 뒤 맞서면 ${k('클릭', '사격')}로 제압하고, 쓰러진 용의자도 보고와 무기 회수를 하세요. 체포와 정당한 사살은 점수가 거의 같습니다.
↳ 문구 — `text: note((k) =>` (js/modes/tutRaid.js:255)
T2481 | 이번 놈은 말을 안 듣는다. 엄폐물 잡고, 경고 한 번. 총구가 올라오면 끝내라.
↳ 문구 — `enter: () => { weapons.refill(); say(` (js/modes/tutRaid.js:256)
T2482 | 브리핑실
↳ 제목 — `{ id: 'brief', title:` (js/modes/tutRaid.js:257)
T2483 | 상황판 앞으로 가기
↳ 제목 — `{ id: 'brief', title: '브리핑실', tasks: [{ t:` (js/modes/tutRaid.js:257)
T2484 | 상황판
↳ 제목 — `[0], dr[7][1] - 1.6, PI), at: [1.6, 24], atName:` (js/modes/tutRaid.js:257)
T2485 | 상황 훈련은 여기까지입니다. 최종 시험 전에 교전 규칙을 확인합니다.
↳ 문구 — `text: () =>` (js/modes/tutRaid.js:258)
T2486 | 잘했다. 브리핑실로 들어와라.
↳ 문구 — `지입니다. 최종 시험 전에 교전 규칙을 확인합니다.', enter: () => say(` (js/modes/tutRaid.js:258)
T2487 | 교전 규칙
↳ 제목 — `{ id: 'roe', title:` (js/modes/tutRaid.js:259)
T2488 | 알겠습니다
↳ 제목 — `{ id: 'roe', title: '교전 규칙', next:` (js/modes/tutRaid.js:259)
T2489 | 쏘면 안 되는 사람을 쏘면 점수가 깎입니다. 하나라도 있으면 S 등급은 없습니다. 단, <b>적이 한 번이라도 발포하면(빗나가도) 그 뒤로는 항복했거나 중상이어도 사살할 수 있습니다</b>. 아래는 적이 아직 쏘지 않았을 때입니다.<span class="tcRoe"><i>쏜 상대</i><i>다침</i><i>사망</i>${RULES.map(r => `<b>${r[0].replace(' 사격', '').replace('경고 없이', '경고하지 않은 용의자')}</b><u>${r[1]}</u><u>${r[2]}</u>`).join('')}</span>
↳ 문구 — `text: () =>` (js/modes/tutRaid.js:260)
T2490 | 부위 부상
↳ 제목 — `{ id: 'hurt', title:` (js/modes/tutRaid.js:261)
T2491 | 주사기로 치료
↳ 제목 — `{ id: 'hurt', title: '부위 부상', tasks: [{ t: kt(` (js/modes/tutRaid.js:261)
T2492 | 체력 막대 옆 사람 그림에서 붉은 곳이 다친 부위이고, 심할수록 진합니다. <b>팔</b>: 재장전이 느려지고 반동이 커집니다. <b>다리</b>: 느려지고 점프를 못 합니다. ${k('X', '치료')} 주사기 하나면 모두 낫습니다. 주사기는 혼자 ${RAID_STIMS}개, 멀티에서는 한 사람에 ${RAID_STIMS_MP}개입니다.
↳ 문구 — `text: (k) =>` (js/modes/tutRaid.js:262)
T2493 | 마지막 하나. 다친 몸이 어떤 느낌인지 알아 둬라. 주사기를 써.
↳ 문구 — `ply(); hud.damage(0.4, 14); audio.hurt?.(); say(` (js/modes/tutRaid.js:263)
T2494 | 최종 시험 · 킬하우스
↳ 제목 — `{ id: 'exam', title:` (js/modes/tutRaid.js:265)
T2495 | 서쪽 별관으로 들어가기 (A 또는 B 문)
↳ 제목 — ` id: 'exam', title: '최종 시험 · 킬하우스', tasks: [{ t:` (js/modes/tutRaid.js:265)
T2496 | 안의 사람 모두 확보하기
↳ 제목 — `, tasks: [{ t: '서쪽 별관으로 들어가기 (A 또는 B 문)' }, { t:` (js/modes/tutRaid.js:265)
T2497 | 남은 보고 · 무기 회수
↳ 제목 — `들어가기 (A 또는 B 문)' }, { t: '안의 사람 모두 확보하기' }, { t:` (js/modes/tutRaid.js:265)
T2498 | 누가 용의자인지, 외쳤을 때 따를지 알 수 없습니다. 배운 순서대로 하세요. <b>틈으로 보기 → 외치기 → 묶거나 제압하기 → 보고 → 무기 회수</b>. 들어가는 순간부터 시간을 재고, 실제 작전과 같은 규칙으로 채점합니다.
↳ 문구 — `text: () =>` (js/modes/tutRaid.js:266)
T2499 | 킬하우스 A 문
↳ 문구 — ` : [dr[8][0] + 1.2, dr[8][1]], pos().x < -14.6 ?` (js/modes/tutRaid.js:267)
T2500 | 별관으로
↳ 문구 — `+ 1.2, dr[8][1]], pos().x < -14.6 ? '킬하우스 A 문' :` (js/modes/tutRaid.js:267)
T2501 | 킬하우스다. 안에 몇 명인지는 말 안 해준다. 끝나면 점수로 이야기하자.
↳ 문구 — `]], pos().x < -14.6 ? '킬하우스 A 문' : '별관으로'); say(` (js/modes/tutRaid.js:267)
T2502 | 킬하우스 A 문
↳ 문구 — `.pt[0] > -14 && pos().x < -14.4) T.at(doorAt(9),` (js/modes/tutRaid.js:268)

## js/modes/tutorial.js
_기타 게임 문구_

T2503 | 여기로
↳ 문구 — `at(p, name =` (js/modes/tutorial.js:59)
T2504 | 건너뛰기
↳ 문구 — `(touch ? s.next : '${s.next} · Enter') : touch ?` (js/modes/tutorial.js:69)
T2505 | 건너뛰기 · N
↳ 문구 — `s.next : '${s.next} · Enter') : touch ? '건너뛰기' :` (js/modes/tutorial.js:69)

## js/net/coopRaid.js
_기타 게임 문구_

T2506 | 동료
↳ 문구 — `.net?.roster.find(r => r.slot === slot)?.name ||` (js/net/coopRaid.js:53)
T2507 | ${this.nameOf(slot)} 일으킴
↳ 화면 알림 — `is.send({ k: 'rv', w: slot }); this.o.hud.toast(` (js/net/coopRaid.js:313)
T2508 | ${n} 쓰러짐 — 다가가서 일으키세요
↳ 화면 알림 — `ameOf(m.from); this.o.hud.toast(m.s === 'down' ?` (js/net/coopRaid.js:378)
T2509 | ${n} 전투 불능
↳ 화면 알림 — `own' ? '${n} 쓰러짐 — 다가가서 일으키세요' : m.s === 'out' ?` (js/net/coopRaid.js:378)
T2510 | ${n} 일어남
↳ 화면 알림 — `짐 — 다가가서 일으키세요' : m.s === 'out' ? '${n} 전투 불능' :` (js/net/coopRaid.js:378)

## js/net/coopUI.js
_기타 게임 문구_

T2511 | 합동 정찰
↳ 문구 — `const MODES = { patrol:` (js/net/coopUI.js:13)
T2512 | 세계 수호
↳ 문구 — `const MODES = { patrol: '합동 정찰', pvez:` (js/net/coopUI.js:13)
T2513 | 현장 진압
↳ 문구 — ` MODES = { patrol: '합동 정찰', pvez: '세계 수호', raid:` (js/net/coopUI.js:13)
T2514 | \n  <div class="panel coopP">\n    <div class="coopHead"><b>같이 하기</b><span>최대 ${MAX_PLAYERS}명 협동</span><button class="coopX" data-x aria-label="닫기">✕</button></div>\n    <div class="coopPick">\n      <div class="coopModes" data-modes><button data-mode="pvez">세계 수호<i>격리구역 · 목표 · 증원 · 탈출</i></button><button data-mode="raid">현장 진압<i>실내 체포 · 인질 · 쓰러지면 일으키기</i></button><button data-mode="patrol">합동 정찰<i>적 없이 같이 돌아다니기</i></button></div>\n      <label class="coopName">내 이름 <input id="coopName" maxlength="16" autocomplete="off" spellcheck="false"></label>\n      <div class="coopRow">\n        <button class="btn primary" id="coopHost">방 만들기</button>\n        <div class="coopJoin"><input id="coopCode" maxlength="6" placeholder="방 코드 6자리" autocomplete="off" spellcheck="false" autocapitalize="characters"><button class="btn" id="coopJoinB">참가</button></div>\n      </div>\n      <p class="coopNote">방장이 작전을 고르고 방을 만들면 6자리 코드가 나옵니다. 세계 수호는 먼저 작전 지도에서 지역 · 난이도 · 임무를 고릅니다. 친구는 코드를 넣거나 초대 링크를 열면 됩니다 (작전 · 맵은 방장을 따라감).<br>세계 수호 · 현장 진압은 방장 기기가 적을 모두 계산합니다 — <b>방장은 PC 권장</b>.</p>\n    </div>\n    <div class="coopRoom" hidden>\n      <div class="coopModes room" data-modes><button data-mode="pvez">세계 수호</button><button data-mode="raid">현장 진압</button><button data-mode="patrol">합동 정찰</button></div>\n      <div class="coopOp" id="coopOp" hidden></div>\n      <div class="coopCodeBox"><span>방 코드</span><b id="coopCodeV"></b><button class="btn small" id="coopCopy">초대 링크 복사</button></div>\n      <ul class="coopList" id="coopList"></ul>\n      <div class="coopStatus" id="coopStatus"></div>\n      <div class="coopRow">\n        <button class="btn primary" id="coopGo">출격</button>\n        <button class="btn" id="coopLeave">방 나가기</button>\n      </div>\n    </div>\n    <div class="coopErr" id="coopErr" hidden></div>\n  </div>
↳ 화면 문구 — `root.innerHTML =` (js/net/coopUI.js:19)
T2515 | <i style="background:${SQUAD[s].css}"></i><u>${esc(tagOf(r.name, s))}</u><b>${esc(r.name)}</b><em>${esc(op.code)}</em><span>${s === 0 ? '방장' : ''}${mine ? (s === 0 ? ' · ' : '') + '나' : ''}</span><small>${s === 0 && net.role === 'host' ? '' : ping + 'ms'}</small>
↳ 화면 문구 — `li.innerHTML =` (js/net/coopUI.js:84)
T2516 | <i class="empty"></i><b class="dim">빈 자리</b>
↳ 화면 문구 — `} else li.innerHTML =` (js/net/coopUI.js:85)
T2517 | <div><b>${esc(R.name)}</b><span>${esc(R.size)} · 난이도 ${esc(R.level)}${R.co ? ' · 협동 권장' : ''}</span>${host && used && !net.playing ? '<em>한 판 끝난 건물 — 출격하면 새 배치</em>' : ''}</div>
↳ 화면 문구 — `O.innerHTML =` (js/net/coopUI.js:92)
T2518 | <div>${M ? `<b>${esc(M.place)}</b><span>${esc(M.op)} ${M.i + 1}/${M.n} · ${esc(M.name)} · 난이도 ${M.diff} ${esc(M.dname)}</span>${next ? '<em>성공한 임무</em>' : ''}` : '<b>임무를 고르세요</b>'}</div>${host && !net.playing ? '<button class="btn small" data-pick>작전 바꾸기</button>' : ''}
↳ 화면 문구 — `if (pvez) O.innerHTML =` (js/net/coopUI.js:94)
T2519 | 작전 중 · 합류
↳ 화면 문구 — `.playing; go.textContent = host ? (net.playing ?` (js/net/coopUI.js:95)
T2520 | 다음 임무 고르기
↳ 화면 문구 — `ent = host ? (net.playing ? '작전 중 · 합류' : next ?` (js/net/coopUI.js:95)
T2521 | 새 배치로 출격 준비
↳ 화면 문구 — ` '작전 중 · 합류' : next ? '다음 임무 고르기' : rd && used ?` (js/net/coopUI.js:95)
T2522 | 출격
↳ 화면 문구 — `ext ? '다음 임무 고르기' : rd && used ? '새 배치로 출격 준비' :` (js/net/coopUI.js:95)
T2523 | 작전 중 · 합류
↳ 화면 문구 — `음 임무 고르기' : rd && used ? '새 배치로 출격 준비' : '출격') :` (js/net/coopUI.js:95)
T2524 | 작전 진행 중
↳ 화면 문구 — `net.op?.mode) || 'patrol']} · ' + (net.playing ?` (js/net/coopUI.js:96)
T2525 | 동료를 기다리는 중 (${net.roster.length}/${MAX_PLAYERS}) — 준비되면 출격
↳ 화면 문구 — `atrol']} · ' + (net.playing ? '작전 진행 중' : host ?` (js/net/coopUI.js:96)
T2526 | 방장이 출격하기를 기다리는 중…
↳ 화면 문구 — `{net.roster.length}/${MAX_PLAYERS}) — 준비되면 출격' :` (js/net/coopUI.js:96)
T2527 | 방장과 연결이 끊겼습니다
↳ 문구 — `t.active) { if (inGame) { inGame = false; onEnd(` (js/net/coopUI.js:102)
T2528 | ${name} 님이 나갔습니다
↳ 화면 알림 — `net.on.leave = (slot, name) => toast?.(` (js/net/coopUI.js:103)
T2529 | 방장이 작전을 끝냈습니다
↳ 문구 — `> { draw(); if (inGame) { inGame = false; onEnd(` (js/net/coopUI.js:107)
T2530 | 분대와 함께 새 작전 지역으로 이동합니다…
↳ 화면 문구 — `de, op }); open(); $('coopStatus').textContent =` (js/net/coopUI.js:125)
T2531 | 방 코드 6자리를 넣어 주세요.
↳ 문구 — `= cleanCode(code); if (code.length !== 6) { err(` (js/net/coopUI.js:146)
T2532 | 방장을 기다리는 중…
↳ 화면 문구 — `$('coopStatus').textContent = waitMs ?` (js/net/coopUI.js:151)
T2533 | 방 찾는 중…
↳ 화면 문구 — `pStatus').textContent = waitMs ? '방장을 기다리는 중…' :` (js/net/coopUI.js:151)
T2534 | 복사됨 ✓
↳ 화면 문구 — `oard.writeText(url); $('coopCopy').textContent =` (js/net/coopUI.js:176)
T2535 | 초대 링크
↳ 상호작용·항목 이름 — `y').textContent = '복사됨 ✓'; } catch (e) { prompt(` (js/net/coopUI.js:176)
T2536 | 초대 링크 복사
↳ 화면 문구 — `setTimeout(() => { $('coopCopy').textContent =` (js/net/coopUI.js:177)

## js/net/net.js
_기타 게임 문구_

T2537 | 노랑
↳ 이름 — `export const SQUAD = [{ name:` (js/net/net.js:11)
T2538 | 하늘
↳ 이름 — `: '노랑', css: '#f2c230', hex: 0xf2c230 }, { name:` (js/net/net.js:11)
T2539 | 분홍
↳ 이름 — `: '하늘', css: '#56c8f5', hex: 0x56c8f5 }, { name:` (js/net/net.js:11)
T2540 | 초록
↳ 이름 — `: '분홍', css: '#f27ab8', hex: 0xf27ab8 }, { name:` (js/net/net.js:11)
T2541 | 연결 도구를 불러오지 못했습니다
↳ 오류 안내 — `; s.onerror = () => { libP = null; no(new Error(` (js/net/net.js:20)
T2542 | 이미 쓰이는 방 코드입니다. 다시 만들어 주세요.
↳ 문구 — `'unavailable-id':` (js/net/net.js:31)
T2543 | 그 코드의 방을 찾지 못했습니다 (코드 확인 · 방장이 방을 열어 두었는지).
↳ 문구 — `'peer-unavailable':` (js/net/net.js:32)
T2544 | 신호 교환 서버에 연결하지 못했습니다 (인터넷 · 학교/회사 방화벽).
↳ 문구 — `network:` (js/net/net.js:33)
T2545 | 신호 교환 서버 오류입니다. 잠시 뒤 다시 시도해 주세요.
↳ 문구 — `'server-error':` (js/net/net.js:34)
T2546 | 신호 교환 서버와 연결이 끊겼습니다.
↳ 문구 — `'socket-error':` (js/net/net.js:35)
T2547 | 이 브라우저는 WebRTC 를 지원하지 않습니다.
↳ 문구 — `'browser-incompatible':` (js/net/net.js:36)
T2548 | 방 여는 중…
↳ 문구 — `this.setStatus(` (js/net/net.js:73)
T2549 | 동료를 기다리는 중
↳ 문구 — `this.setStatus(` (js/net/net.js:80)
T2550 | 게임 버전이 다릅니다 (방장 v${this.me.ver} · 내 기기 v${m.ver}). 새로고침해 주세요.
↳ 실패 이유 — `!== this.me.ver) { P.ev.send({ t: 'reject', why:` (js/net/net.js:107)
T2551 | 대원
↳ 문구 — `P.name = String(m.name ||` (js/net/net.js:110)
T2552 | 방 찾는 중…
↳ 문구 — `this.setStatus(` (js/net/net.js:148)
T2553 | 방장 기기와 연결하지 못했습니다 (방이 닫혔거나, 학교 · 회사망이 직접 연결을 막음).
↳ 문구 — `const t = setTimeout(() => fail(` (js/net/net.js:154)
T2554 | 연결됨
↳ 문구 — `s.slot = m.slot; this.op = m.op; this.setStatus(` (js/net/net.js:163)
T2555 | 방이 꽉 찼습니다 (최대 4명).
↳ 문구 — `else if (m.t === 'full') fail(` (js/net/net.js:165)
T2556 | 방장과 연결이 끊겼습니다.
↳ 문구 — ` if (this.role === 'guest') { this.emit('error',` (js/net/net.js:173)

## js/ui/afterAction.js
_기타 게임 문구_

T2557 | 샘플
↳ 문구 — `const NAME = { ...CUR, samples:` (js/ui/afterAction.js:13)
T2558 | 희귀 샘플
↳ 문구 — `const NAME = { ...CUR, samples: '샘플', rare:` (js/ui/afterAction.js:13)
T2559 | 패스를 열 때 씀
↳ 문구 — `const USE = { credits:` (js/ui/afterAction.js:14)
T2560 | 스트라타젬 상점에서 씀
↳ 문구 — `const USE = { credits: '패스를 열 때 씀', coins:` (js/ui/afterAction.js:14)
T2561 | 패스 안의 보상을 살 때 씀
↳ 문구 — `its: '패스를 열 때 씀', coins: '스트라타젬 상점에서 씀', tokens:` (js/ui/afterAction.js:14)
T2562 | 격납고에서 기체를 강화할 때 씀
↳ 문구 — `라타젬 상점에서 씀', tokens: '패스 안의 보상을 살 때 씀', samples:` (js/ui/afterAction.js:14)
T2563 | 격납고 마지막 Ⅳ단계 강화에 씀
↳ 문구 — ` 보상을 살 때 씀', samples: '격납고에서 기체를 강화할 때 씀', rare:` (js/ui/afterAction.js:14)
T2564 | <div class="aaBox"><header><b></b><ol></ol><button type="button" class="aaSkip">건너뛰기</button></header><section></section><footer><button type="button" class="btn primary"></button></footer></div>
↳ 화면 문구 — `el.innerHTML =` (js/ui/afterAction.js:21)
T2565 | 다음
↳ 항목 이름 — ` this.i === this.pages.length - 1 ? this.label :` (js/ui/afterAction.js:51)
T2566 | <div class="aaXp"><div class="aaRank"><i class="rkIns"></i><b></b><span></span></div><div class="aaSum"><small>얻은 경험치</small><strong>0</strong></div>\n      <ul>${lines.map(l => `<li><span>${esc(l[0])}</span><em>${l[1] > 0 ? '+' : ''}${num(l[1])}</em></li>`).join('')}</ul><div class="aaBar"><i></i></div><p></p></div>
↳ 화면 문구 — `this.body.innerHTML =` (js/ui/afterAction.js:67)
T2567 | 레벨 ${L.lv}
↳ 화면 문구 — `nm.textContent = L.rank.name; } lv.textContent =` (js/ui/afterAction.js:71)
T2568 | <div class="aaUp"><small>${rank ? '진급' : '레벨업'}</small><div class="aaIns">${rank ? `<i class="rkIns old">${insignia(B.rank.idx)}</i><s></s>` : ''}<i class="rkIns">${insignia(A.rank.idx)}</i></div>\n      <strong><em>레벨</em><span>${B.lv}</span><s></s><b>${A.lv}</b></strong><h3>${rank ? `${B.rank.name}에서 ${A.rank.name}으로 진급`.replace(/([가-힣])으로 진급/, (m, c) => (((c.charCodeAt(0) - 0xac00) % 28) && ((c.charCodeAt(0) - 0xac00) % 28) !== 8 ? c + '으로 진급' : c + '로 진급')) : `레벨 ${A.lv} 달성`}</h3>\n      <p>${A.lv >= MAX_LV ? '최고 레벨에 올랐습니다' : `다음 레벨까지 ${num(need(A.lv) - A.into)} XP`}</p></div>
↳ 화면 문구 — `this.body.innerHTML =` (js/ui/afterAction.js:83)
T2569 | <h3 class="aaT">보상</h3><ul class="aaCur">${L.map(k => `<li class="${k}"><i>${ART[k]}</i><div><b>${NAME[k]}</b><small>${USE[k]}</small></div><strong>0</strong><span></span></li>`).join('')}</ul>
↳ 화면 문구 — `this.body.innerHTML =` (js/ui/afterAction.js:91)
T2570 | 보유 ${num(have[key] - n + n * e)}
↳ 화면 문구 — `+' + num(n * e); li[i].children[3].textContent =` (js/ui/afterAction.js:97)
T2571 | 방어 성공
↳ 문구 — `def = w.kind === 'def', m = w.mo, end = w.held ?` (js/ui/afterAction.js:104)
T2572 | 해방!
↳ 문구 — `f', m = w.mo, end = w.held ? '방어 성공' : w.freed ?` (js/ui/afterAction.js:104)
T2573 | <div class="aaWar">${w.kind === 'none' ? '' : `<small>${def ? '방어전' : '해방 전선'}</small><h3>${STATES[w.st].n}</h3><strong><b></b><em>+${pc(w.gain)}%</em></strong><span class="aaBar"><i></i><u></u></span><p class="aaEnd"></p>`}\n      ${m ? `<div class="aaOrd"><small>${w.moDone ? '주요 명령 완수' : '주요 명령'}</small><b>${orderText(m)}</b>${m.k === 'lib' ? '' : `<span>${num(m.n - m.up)} → ${num(m.n)} / ${num(m.g)}</span>`}</div>` : ''}${w.sent ? '' : '<p class="aaNote">게스트 기록은 전선에 바로 반영되지 않습니다. 7일 안에 계정을 만들면 반영됩니다.</p>'}</div>
↳ 화면 문구 — `this.body.innerHTML =` (js/ui/afterAction.js:105)
T2574 | <h3 class="aaT">매일 미션</h3><ul class="aaMis">${mis.map(({ m }) => 
↳ 화면 문구 — `this.body.innerHTML =` (js/ui/afterAction.js:116)

## js/ui/bossHud.js
_기타 게임 문구_

T2575 | <svg viewBox="0 0 64 88" aria-hidden="true">${['back', ...PART_IDS.filter(k => k !== 'back')].map(k => `<path data-k="${k}" d="${SHAPE[k]}"/>`).join('')}</svg><div><b>시타델 워커</b><span id="bbN"></span><i><u></u><s></s></i></div>
↳ 화면 문구 — `el.innerHTML =` (js/ui/bossHud.js:14)
T2576 | 남은 장갑 ${left}/${PART_IDS.length}
↳ 화면 문구 — `(x => x < 3).length; this.n.textContent = left ?` (js/ui/bossHud.js:26)
T2577 | 장갑 모두 파괴
↳ 화면 문구 — `nt = left ? '남은 장갑 ${left}/${PART_IDS.length}' :` (js/ui/bossHud.js:26)

## js/ui/codePad.js
_기타 게임 문구_

T2578 | <div class="cpKeys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, '<'].map(k => `<button type="button" data-k="${k}" class="${typeof k === 'number' ? '' : 'fn'}">${k === 'x' ? '취소' : k === '<' ? '지우기' : k}</button>`).join('')}</div></div>
↳ 문구 — `+` (js/ui/codePad.js:10)
T2579 | 확인되었습니다
↳ 화면 문구 — `st.add(ok ? 'ok' : 'no'); msg.textContent = ok ?` (js/ui/codePad.js:23)
T2580 | 코드가 맞지 않습니다
↳ 화면 문구 — `'ok' : 'no'); msg.textContent = ok ? '확인되었습니다' :` (js/ui/codePad.js:23)

## js/ui/economyUI.js
_기타 게임 문구_

T2581 | 주무기
↳ 문구 — `const TYPE = { primary:` (js/ui/economyUI.js:15)
T2582 | 보조무기
↳ 문구 — `const TYPE = { primary: '주무기', secondary:` (js/ui/economyUI.js:15)
T2583 | 수류탄
↳ 문구 — ` = { primary: '주무기', secondary: '보조무기', grenade:` (js/ui/economyUI.js:15)
T2584 | 근접 무기
↳ 문구 — `'주무기', secondary: '보조무기', grenade: '수류탄', melee:` (js/ui/economyUI.js:15)
T2585 | 지원 무기
↳ 문구 — `: '보조무기', grenade: '수류탄', melee: '근접 무기', strat:` (js/ui/economyUI.js:15)
T2586 | 능력치 증강
↳ 문구 — `e: '수류탄', melee: '근접 무기', strat: '지원 무기', boost:` (js/ui/economyUI.js:15)
T2587 | 킬 크레딧
↳ 문구 — `근접 무기', strat: '지원 무기', boost: '능력치 증강', credit:` (js/ui/economyUI.js:15)
T2588 | 기본 보급 · 보급 배낭 · 거치포
↳ 문구 — `base: { c: '#7fb4e6', tag:` (js/ui/economyUI.js:19)
T2589 | 폭발 무기 · 전술핵 · 지뢰
↳ 문구 — `v1: { c: '#ff7a45', tag:` (js/ui/economyUI.js:20)
T2590 | 공수 차량 · 전차
↳ 문구 — `v2: { c: '#4fc9c4', tag:` (js/ui/economyUI.js:21)
T2591 | 화염 · 백린탄 · 연료통 배낭
↳ 문구 — `v3: { c: '#ffb02e', tag:` (js/ui/economyUI.js:22)
T2592 | 맥시건 · 중기관총 · 근접 무기
↳ 문구 — `v4: { c: '#d7c26a', tag:` (js/ui/economyUI.js:23)
T2593 | 체력
↳ 문구 — `hp: [` (js/ui/economyUI.js:27)
T2594 | 받는 피해
↳ 문구 — `armor: [` (js/ui/economyUI.js:28)
T2595 | 재장전 시간
↳ 문구 — `reload: [` (js/ui/economyUI.js:29)
T2596 | 이동 속도
↳ 문구 — `move: [` (js/ui/economyUI.js:30)
T2597 | 스트라타젬 대기 시간
↳ 문구 — `cd: [` (js/ui/economyUI.js:31)
T2598 | 수류탄
↳ 문구 — `grenade: [` (js/ui/economyUI.js:32)
T2599 | 받는 폭발 피해
↳ 문구 — `blast: [` (js/ui/economyUI.js:33)
T2600 | 내 폭발 피해
↳ 문구 — `boom: [` (js/ui/economyUI.js:34)
T2601 | 차량 체력
↳ 문구 — `veh: [` (js/ui/economyUI.js:35)
T2602 | 탑승자 충돌 피해
↳ 문구 — `crash: [` (js/ui/economyUI.js:36)
T2603 | 내 화염 피해
↳ 문구 — `burn: [` (js/ui/economyUI.js:37)
T2604 | 불타는 시간
↳ 문구 — `burnt: [` (js/ui/economyUI.js:38)
T2605 | 연료통 용량
↳ 문구 — `fuel: [` (js/ui/economyUI.js:39)
T2606 | 총 반동
↳ 문구 — `recoil: [` (js/ui/economyUI.js:40)
T2607 | 근접 피해
↳ 문구 — `melee: [` (js/ui/economyUI.js:41)
T2608 | 예비 탄창
↳ 문구 — `mags: [` (js/ui/economyUI.js:42)
T2609 | 무기 바꾸는 시간
↳ 문구 — `swap: [` (js/ui/economyUI.js:43)
T2610 | 중화기 감속
↳ 문구 — `grip: [` (js/ui/economyUI.js:44)
T2611 | 탄약 배낭 용량
↳ 문구 — `ammo: [` (js/ui/economyUI.js:45)
T2612 | 공중 지원 대기 시간
↳ 문구 — `aircd: [` (js/ui/economyUI.js:46)
T2613 | 차량 대기 시간
↳ 문구 — `vcd: [` (js/ui/economyUI.js:47)
T2614 | 수류탄 보유 한도
↳ 문구 — `BST.gmax = [` (js/ui/economyUI.js:49)
T2615 | 보조무기 예비 탄창
↳ 문구 — `'수류탄 보유 한도', '+', BST.grenade[2]]; BST.smags = [` (js/ui/economyUI.js:49)
T2616 | 주무기 예비 탄창
↳ 문구 — ` ['보조무기 예비 탄창', '+', BST.mags[2]]; BST.mags[0] =` (js/ui/economyUI.js:49)
T2617 | +${v}개
↳ 문구 — `grenade', 'mags', 'gmax', 'smags'].includes(k) ?` (js/ui/economyUI.js:50)
T2618 | ${Math.floor(m / 60)}시간 ${m % 60}분
↳ 문구 — `s) => { const m = Math.floor(ms / 60000); return` (js/ui/economyUI.js:52)
T2619 | <div class="dyHead"><b>매일 미션</b><span>깨면 미션 토큰을 받습니다 · 초기화까지 ${hhmm(msToMidnight())}</span></div><div class="dmList">
↳ 문구 — `return` (js/ui/economyUI.js:77)
T2620 | <div class="dm${m.done ? ' done' : ''}"><b>${esc(missionText(m))}</b><small>${m.n} / ${m.goal}</small>${m.done ? `<em class="ok">${CHECK}완료</em>` : `<em><i>${ICON.tokens}</i>+${m.tok}</em>`}<span class="dmBar"><i style="width:${Math.round(m.n / m.goal * 100)}%"></i></span></div>
↳ 문구 — `+ D.list.map(m =>` (js/ui/economyUI.js:78)
T2621 | </div><p class="dyNote">${D.list.every(m => m.done) ? '오늘 미션을 모두 끝냈습니다. 자정에 새 미션이 나옵니다.' : `5개를 모두 깨면 새 미션 5개가 나옵니다 · 오늘 새로 받기 ${D.refills}/${DAILY_REFILLS}`}</p>
↳ 문구 — `+` (js/ui/economyUI.js:79)
T2622 | <em class="cvTag${own ? ' on' : ''}">${P.id === 'base' ? '기본 지급' : own ? '보유 중' : LOCK + '잠김'}</em>
↳ 문구 — `+` (js/ui/economyUI.js:87)
T2623 | <span class="cvBar"><u style="width:${g / n * 100}%"></u></span><span class="cvNum"><span>${P.tiers.length}단계</span><span>보상 <b>${g}</b> / ${n}</span></span>
↳ 문구 — `+ (own ?` (js/ui/economyUI.js:89)
T2624 | <span class="cvBuy${can ? ' can' : ''}">${price('credits', P.price, e.credits)}<span>${can ? '지금 열 수 있음' : `${(P.price - e.credits).toLocaleString()} 모자람`}</span></span>
↳ 문구 — `:` (js/ui/economyUI.js:90)
T2625 | <button class="cover shopDoor" data-shopdoor style="--pc:#f0c040"><img src="${IMG}cover_shop.webp" alt="" draggable="false"><i class="cvNo">STRATAGEM</i><em class="cvTag on">${n} / ${SHOP.length} 보유</em>
↳ 문구 — `return` (js/ui/economyUI.js:93)
T2626 | <span class="cvTxt"><b>스트라타젬 상점</b><small>${SHOP_CATS.map(c => CAT_NAME[c]).join(' · ')}</small><span class="cvBuy${can ? ' can' : ''}">${price('coins', e.coins, 0)}<span>${n === SHOP.length ? '모두 모았습니다' : can ? `지금 살 수 있는 것 ${can}개` : '들어가서 둘러보기'}</span></span></span></button>
↳ 문구 — `+` (js/ui/economyUI.js:94)
T2627 | </i>차저 15 · 기가 워커 70 · 샘플 25 · 임무 성공 → 패스 열기</p><p><i class="tokens">
↳ 문구 — `stEarn"><p><i class="credits">' + ICON.credits +` (js/ui/economyUI.js:95)
T2628 | </i>매일 미션 → 패스 안의 보상</p><p><i class="coins">
↳ 문구 — ` 패스 열기</p><p><i class="tokens">' + ICON.tokens +` (js/ui/economyUI.js:95)
T2629 | </i>판이 끝날 때 성과만큼 → 스트라타젬</p></div></div></div>
↳ 문구 — `패스 안의 보상</p><p><i class="coins">' + ICON.coins +` (js/ui/economyUI.js:95)
T2630 | <button class="tile shCard${has ? ' own' : ''}${can ? ' can' : ''}${k === spick ? ' sel' : ''}${k === got ? ' got' : ''}" data-sp="${k}">${duo(k)}<b>${esc(STRATAGEMS[k].name)}</b><small>대기 ${secs(STRATAGEMS[k].cd)}</small>${has ? `<em class="have">${CHECK}보유</em>` : price('coins', cost, e.coins)}</button>
↳ 문구 — `return` (js/ui/economyUI.js:105)
T2631 | <button class="shChip${has ? ' own' : ''}${k === spick ? ' sel' : ''}" data-sp="${k}" style="--c:${colorOf(k)}">${sgi(k)}<span><b>${esc(STRATAGEMS[k].name)}</b><small>${has ? '보유' : P ? `VOL ${P[0].en.match(/\d/)[0]} · ${P[1] + 1}단계` : ''}</small></span></button>
↳ 문구 — `t has = eco.ownsStrat(k), P = passHas(k); return` (js/ui/economyUI.js:106)
T2632 | <button class="dtBuy${can ? '' : ' no'}" data-shop="${spick}">${price('coins', x.cost, e.coins)}<span>${can ? '구매' : `코인 ${(x.cost - e.coins).toLocaleString()} 모자람`}</span></button>
↳ 문구 — `t[spick]) { const can = e.coins >= x.cost; act =` (js/ui/economyUI.js:108)
T2633 | <div class="dtHave">${CHECK}${START.strat.includes(spick) ? '기본 지급' : '보유 중'} · 출격 준비에서 고르기</div>
↳ 문구 — `else if (x || own) act =` (js/ui/economyUI.js:109)
T2634 | <small class="dtHint">${esc(ph[0].name)} ${ph[1] + 1}단계 보상입니다</small><button class="dtBuy ghost" data-goto="${ph[0].id}:${ph[1]}">패스에서 보기</button>
↳ 문구 — `else act = ph ?` (js/ui/economyUI.js:110)
T2635 | <div class="psWrap shWrap" style="--pc:${CAT_COLOR[cat]};--cv:url(${IMG}cover_shop.webp)"><div class="psHead"><button class="psBack" data-back aria-label="스토어로">${CHEV(-1)}</button><div class="psName"><i>코인</i><b>스트라타젬 상점</b><small>${SHOP.filter(q => e.strat[q.key]).length} / ${SHOP.length} 보유</small></div><div class="psTabs shTabs">
↳ 문구 — `return` (js/ui/economyUI.js:112)
T2636 | </div></div><div class="psPage${slide ? slide > 0 ? ' inR' : ' inL' : ''}"><div class="shGrid n${n}">${L.buy.map(card).join('')}</div>${L.etc.length ? `<div class="shEtc"><h5>기본 지급 · 패스 보상</h5><div class="shChips">${L.etc.map(chip).join('')}</div></div>` : ''}</div>
↳ 문구 — `+` (js/ui/economyUI.js:114)
T2637 | 받는 킬 크레딧
↳ 문구 — `if (it.type === 'credit') return specHtml([[` (js/ui/economyUI.js:120)
T2638 | 에픽 패스 값
↳ 문구 — `[['받는 킬 크레딧', '+' + it.v.toLocaleString(), 1], [` (js/ui/economyUI.js:120)
T2639 | 지금 합계
↳ 문구 — `[[BST[it.key][0], bVal(it.key, it.v), 1], [own ?` (js/ui/economyUI.js:123)
T2640 | 산 뒤 합계
↳ 문구 — `ey][0], bVal(it.key, it.v), 1], [own ? '지금 합계' :` (js/ui/economyUI.js:123)
T2641 | <div class="dtArt flat"><span class="bigTok">${ICON.tokens}</span></div><i class="dtType">미션 토큰</i><h3>${e.tokens.toLocaleString()}개 보유</h3><p>매일 미션을 깨면 받습니다. 모든 패스에서 보상을 살 때 같이 씁니다.</p>
↳ 문구 — `top =` (js/ui/economyUI.js:129)
T2642 | <button class="dtBuy ghost" data-pg="${firstPage(P)}">보상 보러 가기</button>
↳ 문구 — `act =` (js/ui/economyUI.js:130)
T2643 | <div class="dtHave">${CHECK}${it.type === 'credit' ? '받음' : '보유 중'}${it.type === 'boost' ? ' · 항상 적용' : it.type === 'credit' ? '' : ' · 출격 준비에서 고르기'}</div>
↳ 문구 — `if (has) act =` (js/ui/economyUI.js:135)
T2644 | <div class="dtLock">${LOCK}${page}단계 보상을 더 사면 열립니다</div>
↳ 문구 — `else if (!open) act =` (js/ui/economyUI.js:137)
T2645 | <button class="dtBuy${can ? '' : ' no'}" data-item="${it.id}">${price('tokens', it.cost, e.tokens)}<span>${can ? '구매' : `토큰 ${it.cost - e.tokens}개 모자람`}</span></button>
↳ 문구 — `else { const can = e.tokens >= it.cost; act =` (js/ui/economyUI.js:138)
T2646 | <small class="dtHint">패스를 열면 보상 ${n}개를 토큰으로 살 수 있습니다</small><button class="dtBuy${can ? '' : ' no'}" data-buypass="${P.id}">${price('credits', P.price, e.credits)}<span>${can ? '패스 열기' : `크레딧 ${(P.price - e.credits).toLocaleString()} 모자람`}</span></button>
↳ 문구 — `(!own) { const can = e.credits >= P.price; act =` (js/ui/economyUI.js:140)
T2647 | <button class="tile ${B ? 'bst' : C ? 'bst crd' : 'wpn'}${has ? ' own' : ''}${can ? ' can' : ''}${it.id === pick ? ' sel' : ''}${it.id === got ? ' got' : ''}" data-tile="${it.id}">${B ? bIcon(it.key) : C ? `<span class="bi cr">${ICON.credits}</span>` : art(it.key)}<i>${typeOf(it)}</i>${B ? `<strong>${bVal(it.key, it.v)}</strong>` : C ? `<strong>+${it.v}</strong>` : ''}<b>${C ? '즉시 지급' : esc(it.name)}</b>${has ? `<em class="have">${CHECK}${C ? '받음' : '보유'}</em>` : price('tokens', it.cost, own ? e.tokens : Infinity)}</button>
↳ 문구 — `return` (js/ui/economyUI.js:148)
T2648 | 미리 보기 · 패스를 열어야 살 수 있습니다
↳ 문구 — `const note = !own ?` (js/ui/economyUI.js:149)
T2649 | ${LOCK}${page}단계에서 ${NEED_PER_TIER}개를 사면 열립니다
↳ 문구 — `te = !own ? '미리 보기 · 패스를 열어야 살 수 있습니다' : !open ?` (js/ui/economyUI.js:149)
T2650 | 이 단계를 모두 모았습니다
↳ 문구 — `{NEED_PER_TIER}개를 사면 열립니다' : have === T.length ?` (js/ui/economyUI.js:149)
T2651 | 마지막 단계입니다
↳ 문구 — ` : have === T.length ? '이 단계를 모두 모았습니다' : last ?` (js/ui/economyUI.js:149)
T2652 | ${need}개 더 사면 ${page + 2}단계가 열립니다
↳ 문구 — `? '이 단계를 모두 모았습니다' : last ? '마지막 단계입니다' : need ?` (js/ui/economyUI.js:149)
T2653 | ${page + 2}단계가 열렸습니다
↳ 문구 — `' : need ? '${need}개 더 사면 ${page + 2}단계가 열립니다' :` (js/ui/economyUI.js:149)
T2654 | <div class="psPage${slide ? slide > 0 ? ' inR' : ' inL' : ''}${own && open ? '' : ' shut'}"><div class="tiles w${w} n${T.length}">${tiles}</div><div class="psFoot"><button data-pg="${page - 1}" ${page ? '' : 'disabled'} aria-label="앞 단계">${CHEV(-1)}</button><div>${last || !own || !open ? '' : `<span class="pips">${Array.from({ length: NEED_PER_TIER }, (_, i) => `<u class="${i < have ? 'on' : ''}"></u>`).join('')}</span>
↳ 문구 — `return` (js/ui/economyUI.js:150)
T2655 | 스토어로
↳ 상호작용·항목 이름 — `ad"><button class="psBack" data-back aria-label=` (js/ui/economyUI.js:154)
T2656 | ${STRATAGEMS[k].name} 구매 완료 · 출격 준비에서 고를 수 있습니다
↳ 문구 — `yStrat(k); if (!err) got = k; return buyMsg(err,` (js/ui/economyUI.js:171)
T2657 | ${passOf(view).name.split(': ')[1]} 패스를 열었습니다
↳ 문구 — `)) return buyMsg(eco.buyPass(b.dataset.buypass),` (js/ui/economyUI.js:180)
T2658 | ${item.name} 획득!
↳ 문구 — `iew, id); if (!err) got = id; return buyMsg(err,` (js/ui/economyUI.js:181)

## js/ui/gearInfo.js
_기타 게임 문구_

T2659 | ${Math.floor(n / 60)}분${n % 60 ? ` ${n % 60}초` : ''}
↳ 문구 — `export const secs = (n) => n >= 60 ?` (js/ui/gearInfo.js:14)
T2660 | ${n}초
↳ 문구 — `floor(n / 60)}분${n % 60 ? ' ${n % 60}초' : ''}' :` (js/ui/gearInfo.js:14)
T2661 | 주무기
↳ 문구 — `export const SLOT_NAME = { primary:` (js/ui/gearInfo.js:19)
T2662 | 보조무기
↳ 문구 — `t const SLOT_NAME = { primary: '주무기', secondary:` (js/ui/gearInfo.js:19)
T2663 | 수류탄
↳ 문구 — ` = { primary: '주무기', secondary: '보조무기', grenade:` (js/ui/gearInfo.js:19)
T2664 | 근접 무기
↳ 문구 — `'주무기', secondary: '보조무기', grenade: '수류탄', melee:` (js/ui/gearInfo.js:19)
T2665 | 어떤 상황에서도 제 몫을 하는 표준형 돌격소총입니다. 연사와 정확도가 고르고 탄창이 일곱 개라 오래 싸울 수 있지만, 한 발의 위력이 평범해 덩치 큰 적을 눕히는 데 시간이 걸립니다.
↳ 문구 — `rifle:` (js/ui/gearInfo.js:22)
T2666 | 한 번에 산탄 아홉 발을 쏟아 내는 펌프식 산탄총입니다. 코앞까지 온 적을 한 발에 쓰러뜨리지만, 멀어지면 위력이 크게 떨어지고 탄을 한 발씩 채워야 합니다.
↳ 문구 — `shotgun:` (js/ui/gearInfo.js:23)
T2667 | 4배율 조준경을 단 반자동 소총입니다. 먼 거리에서 정확하고 일반 장갑까지 뚫지만, 반동이 있어 한 발씩 끊어 쏴야 하고 몰려드는 무리에는 손이 바빠집니다.
↳ 문구 — `dmr:` (js/ui/gearInfo.js:24)
T2668 | 맞은 자리가 곧바로 좁게 터지는 폭발탄을 쓰는 소총입니다. 뭉쳐 있는 적을 함께 때릴 수 있지만, 탄창에 열 발뿐이고 재장전이 느립니다.
↳ 문구 — `xdmr:` (js/ui/gearInfo.js:25)
T2669 | 나무 총몸의 옛 군용 소총에 앞쪽 조준경 · 제퇴기 · 볼 받침을 달아 고친 총입니다. 위력이 아주 세고 반동과 퍼짐이 거의 없어 정확하지만, 쏠 때마다 한 발씩 다시 채워야 해서 빗나가면 빈틈이 생깁니다.
↳ 문구 — `irifle:` (js/ui/gearInfo.js:26)
T2670 | 맞은 적에게 불을 붙이는 소이탄을 쓰는 돌격소총입니다. 여러 발 맞힐수록 불이 오래 타서 무리를 훑어 쏘기 좋지만, 한 발의 위력이 일반 소총보다 약하고 탄창이 작습니다.
↳ 문구 — `brifle:` (js/ui/gearInfo.js:27)
T2671 | 분당 천 발이 넘게 퍼붓는 근접전용 기관단총입니다. 50발 탄창을 일곱 개나 들고 다녀 오래 밀어붙일 수 있고 가볍게 움직이지만, 반동이 거세서 길게 당기면 총구가 튀고 멀어질수록 위력이 떨어집니다.
↳ 문구 — `smg:` (js/ui/gearInfo.js:28)
T2672 | 소음기를 단 기본 권총입니다. 총소리를 들은 적이 적어 조용히 움직이기 좋고 머리를 맞히면 강하지만, 장갑에는 통하지 않습니다.
↳ 문구 — `pistol:` (js/ui/gearInfo.js:29)
T2673 | 맞은 곳에 좁고 강한 폭발을 일으키는 단발 권총입니다. 권총이면서 중장갑까지 뚫지만, 세 발마다 재장전해야 하고 반동이 큽니다.
↳ 문구 — `bpistol:` (js/ui/gearInfo.js:30)
T2674 | 양손에 한 자루씩 들고 번갈아 쏘는 소이 권총입니다. 작은 폭발과 함께 적에게 불을 붙이지만, 두 발마다 재장전해야 하고 멀리서는 잘 맞지 않습니다.
↳ 문구 — `dualinc:` (js/ui/gearInfo.js:31)
T2675 | 짧은 순간에 탄을 퍼붓는 연사 권총입니다. 반동이 아주 적고 재장전이 빨라 급할 때 든든하지만, 탄창이 금방 비고 한 발의 위력이 약합니다.
↳ 문구 — `mpistol:` (js/ui/gearInfo.js:32)
T2676 | 맞은 자리에 백린을 묻히는 특수 권총입니다. 한 발이면 아주 오랫동안 계속 타들어 가고 일반 장갑도 뚫지만, 백린은 겹쳐 붙지 않으니 여러 적에게 한 발씩 나눠 쏘는 편이 좋습니다.
↳ 문구 — `wppistol:` (js/ui/gearInfo.js:33)
T2677 | 방아쇠를 당기고 있으면 산탄을 연달아 쏟아 내는 짧은 산탄총입니다. 코앞에서는 웬만한 적이 버티지 못하고 재장전도 눈 깜짝할 새 끝나지만, 탄창에 여섯 발뿐이고 멀거나 장갑을 두른 적에게는 통하지 않습니다.
↳ 문구 — `ashot:` (js/ui/gearInfo.js:34)
T2678 | 던지고 3초 뒤에 터지는 기본 수류탄입니다. 위력과 범위가 고르고 일반 장갑까지 뚫지만, 터지기까지 시간이 있어 달리는 적은 놓칠 수 있습니다.
↳ 문구 — `grenade:` (js/ui/gearInfo.js:35)
T2679 | 파편을 아주 넓게 뿌리는 수류탄입니다. 흩어진 무리를 한꺼번에 맞히기 좋지만, 한 곳에 들어가는 피해는 기본 수류탄보다 약합니다.
↳ 문구 — `frag:` (js/ui/gearInfo.js:36)
T2680 | 처음 닿은 것에 달라붙는 수류탄입니다. 붙은 대상 하나에게 중장갑도 뚫는 엄청난 피해를 주지만, 터지는 범위가 거의 없고 늦게 터집니다.
↳ 문구 — `sticky:` (js/ui/gearInfo.js:37)
T2681 | 어디든 닿는 순간 바로 터지는 수류탄입니다. 달려오는 적에게 던지기 좋지만, 범위가 조금 좁고 가까이 던지면 자신도 다칩니다.
↳ 문구 — `impact:` (js/ui/gearInfo.js:38)
T2682 | 작게 터진 뒤 넓은 불바다를 깔아 놓는 수류탄입니다. 좁은 길목을 막고 몰려드는 무리를 태우기 좋지만, 폭발 자체의 범위는 좁습니다.
↳ 문구 — `napgren:` (js/ui/gearInfo.js:39)
T2683 | 터지면서 넓은 범위에 백린을 흩뿌리는 수류탄입니다. 불바다는 남지 않는 대신 휘말린 적 모두가 오랫동안 타들어 갑니다.
↳ 문구 — `wpgren:` (js/ui/gearInfo.js:40)
T2684 | 눈과 귀를 잠시 마비시키는 섬광탄입니다. 모든 대원이 항상 들고 가며, 피해는 없지만 몰린 상황에서 빠져나올 시간을 벌어 줍니다.
↳ 문구 — `flash:` (js/ui/gearInfo.js:41)
T2685 | 모든 대원에게 지급되는 전투용 칼입니다. 휘두르는 속도가 가장 빠르고, 소리 없이 뒤에서 찌르면 한 번에 쓰러뜨립니다.
↳ 문구 — `knife:` (js/ui/gearInfo.js:42)
T2686 | 길고 넓은 날로 크게 베는 칼입니다. 대거보다 멀리 닿고 훨씬 아프며 붙어 선 적 둘을 함께 베지만, 한 번 휘두르면 다음 동작까지 조금 더 걸립니다.
↳ 문구 — `machete:` (js/ui/gearInfo.js:43)
T2687 | 무거운 쇳덩이로 머리 위에서 내려찍는 둔기입니다. 근접 무기 가운데 가장 강하고 일반 장갑까지 부수며 맞은 적을 크게 휘청이게 하지만, 휘두르는 동작이 가장 느립니다.
↳ 문구 — `mace:` (js/ui/gearInfo.js:44)
T2688 | 깔때기 모양 작약을 적에게 꽂고 곧바로 기폭하는 근접 무기입니다. 꽂는 피해는 보잘것없지만, 뒤따르는 불줄기가 중장갑을 뚫고 뒤에 선 적들까지 휩씁니다. 대신 다시 쓸 때까지 아주 오래 걸립니다.
↳ 문구 — `bstake:` (js/ui/gearInfo.js:45)
T2689 | 쓰러진 동료를 하늘에서 다시 투입하는 신호기입니다. 멀티 작전에서 모든 대원에게 기본으로 지급되며 칸을 차지하지 않습니다. 혼자일 때는 부르지 않아도 스스로 다시 강하합니다.
↳ 문구 — `reinf:` (js/ui/gearInfo.js:46)
T2690 | 증원
↳ 문구 — `export const nameOf = (k) => k === 'reinf' ?` (js/ui/gearInfo.js:49)
T2691 | 공통 지급
↳ 문구 — `eName = (k) => k === 'reinf' || k === 'supply' ?` (js/ui/gearInfo.js:51)
T2692 | 주무기
↳ 문구 — `AME[STRATAGEMS[k].cat] : PRIMARIES.includes(k) ?` (js/ui/gearInfo.js:51)
T2693 | 보조무기
↳ 문구 — `.includes(k) ? '주무기' : SECONDARIES.includes(k) ?` (js/ui/gearInfo.js:51)
T2694 | 근접 무기
↳ 문구 — `RIES.includes(k) ? '보조무기' : MELEES.includes(k) ?` (js/ui/gearInfo.js:51)
T2695 | 투척
↳ 문구 — `des(k) ? '보조무기' : MELEES.includes(k) ? '근접 무기' :` (js/ui/gearInfo.js:51)
T2696 | 경량
↳ 문구 — `light: [` (js/ui/gearInfo.js:56)
T2697 | <b>경량 무기</b>재장전하면서 달리기 · 점프 · 다이빙을 할 수 있습니다.
↳ 문구 — `light: ['경량',` (js/ui/gearInfo.js:56)
T2698 | 중량
↳ 문구 — `heavy: [` (js/ui/gearInfo.js:57)
T2699 | <b>중량 무기</b>재장전하는 동안 달리기 · 점프 · 다이빙을 할 수 없습니다. 급하면 다른 무기로 바꿔 재장전을 끊으세요.
↳ 문구 — `heavy: ['중량',` (js/ui/gearInfo.js:57)
T2700 | 경량
↳ 문구 — `lightN: [` (js/ui/gearInfo.js:58)
T2701 | <b>경량 무기</b>재장전이 없는 무기입니다. 들고 있어도 달리기 · 점프 · 다이빙에 제한이 없습니다.
↳ 문구 — `lightN: ['경량',` (js/ui/gearInfo.js:58)
T2702 | 중량
↳ 문구 — `heavyN: [` (js/ui/gearInfo.js:59)
T2703 | <b>중량 무기</b>재장전이 없는 무기라 멈춰 설 일은 없지만, 들고 있으면 걸음이 느려집니다.
↳ 문구 — `heavyN: ['중량',` (js/ui/gearInfo.js:59)
T2704 | 중량
↳ 문구 — `post: [` (js/ui/gearInfo.js:60)
T2705 | <b>고정 무기</b>자리에 붙어서 쏘는 무기입니다. 잡고 있는 동안은 움직일 수 없고 재장전도 없습니다.
↳ 문구 — `post: ['중량',` (js/ui/gearInfo.js:60)
T2706 | 장갑 관통
↳ 문구 — `const penRow = (n) => [` (js/ui/gearInfo.js:72)
T2707 | ${W.damage} + 폭발 ${n0(B.damage)}
↳ 문구 — `if (B) return` (js/ui/gearInfo.js:80)
T2708 | 직격 ${n0(W.direct)} · 자탄 ${BLASTS[W.bomblets.type].damage} × ${W.bomblets.n}
↳ 문구 — `if (W.bomblets) return` (js/ui/gearInfo.js:81)
T2709 | 직격 ${n0(W.direct)} · 후폭풍 ${n0(W.cone.damage)}
↳ 문구 — `if (W.cone) return` (js/ui/gearInfo.js:82)
T2710 | 붙은 적 ${n0(W.direct)}
↳ 오류 안내 — `if (W.direct) return W.kind === 'throw' ?` (js/ui/gearInfo.js:83)
T2711 | 직격 ${n0(W.direct)} · 폭발 ${n0(W.damage)}
↳ 오류 안내 — `rn W.kind === 'throw' ? '붙은 적 ${n0(W.direct)}' :` (js/ui/gearInfo.js:83)
T2712 | 폭발 ${n0(W.damage)}
↳ 문구 — `if (W.radius && W.damage) return` (js/ui/gearInfo.js:84)
T2713 | 분당 공격 수
↳ 문구 — `ake) { const B = BLASTS[W.stake.boom]; return [[` (js/ui/gearInfo.js:90)
T2714 | ${Math.max(1, Math.round(60 / W.stake.cd))}회
↳ 문구 — `st B = BLASTS[W.stake.boom]; return [['분당 공격 수',` (js/ui/gearInfo.js:90)
T2715 | 한 번당 데미지
↳ 문구 — `{Math.max(1, Math.round(60 / W.stake.cd))}회'], [` (js/ui/gearInfo.js:90)
T2716 | 꽂기 ${W.damage} · 기폭 ${n0(B.direct)} · 뒤쪽 ${n0(B.cone.damage)}
↳ 문구 — `, Math.round(60 / W.stake.cd))}회'], ['한 번당 데미지',` (js/ui/gearInfo.js:90)
T2717 | 분당 공격 수
↳ 문구 — `if (W.kind === 'melee') return [[` (js/ui/gearInfo.js:91)
T2718 | ${Math.round(60 / W.rate)}회
↳ 문구 — `if (W.kind === 'melee') return [['분당 공격 수',` (js/ui/gearInfo.js:91)
T2719 | 한 번당 데미지
↳ 문구 — `n [['분당 공격 수', '${Math.round(60 / W.rate)}회'], [` (js/ui/gearInfo.js:91)
T2720 | 분당 투척 수
↳ 오류 안내 — `if (W.kind === 'throw') return [[` (js/ui/gearInfo.js:92)
T2721 | ${Math.round(60 / THROW_CYCLE)}개
↳ 오류 안내 — `if (W.kind === 'throw') return [['분당 투척 수',` (js/ui/gearInfo.js:92)
T2722 | 한 발당 데미지
↳ 오류 안내 — `분당 투척 수', '${Math.round(60 / THROW_CYCLE)}개'], [` (js/ui/gearInfo.js:92)
T2723 | 분당 발사 수
↳ 문구 — `return [[` (js/ui/gearInfo.js:93)
T2724 | 1발 후 버림
↳ 문구 — `eturn [['분당 발사 수', W.disposable && W.mag === 1 ?` (js/ui/gearInfo.js:93)
T2725 | ${n0(fireRate(W))}발
↳ 문구 — `발사 수', W.disposable && W.mag === 1 ? '1발 후 버림' :` (js/ui/gearInfo.js:93)
T2726 | 한 발당 데미지
↳ 문구 — `ag === 1 ? '1발 후 버림' : '${n0(fireRate(W))}발'], [` (js/ui/gearInfo.js:93)
T2727 | 분당 발사 수
↳ 문구 — `const W = Q.shell && WEAPONS[Q.shell]; return [[` (js/ui/gearInfo.js:98)
T2728 | ${n0(60 / Q.every)}발
↳ 문구 — `Q.shell && WEAPONS[Q.shell]; return [['분당 발사 수',` (js/ui/gearInfo.js:98)
T2729 | 한 발당 데미지
↳ 문구 — `; return [['분당 발사 수', '${n0(60 / Q.every)}발'], [` (js/ui/gearInfo.js:98)
T2730 | 한 발당 데미지
↳ 문구 — `if (B) return [[` (js/ui/gearInfo.js:101)
T2731 | 무장
↳ 문구 — `if (S.guns) return S.guns.flatMap(([n, g]) => [[` (js/ui/gearInfo.js:102)
T2732 | 호출 코드
↳ 문구 — `if (k === 'reinf') return [[` (js/ui/gearInfo.js:108)
T2733 | 대기 시간
↳ 문구 — `an class="arr">${arrows('UDRLU')}</span>', 1], [` (js/ui/gearInfo.js:108)
T2734 | 12초
↳ 문구 — `="arr">${arrows('UDRLU')}</span>', 1], ['대기 시간',` (js/ui/gearInfo.js:108)
T2735 | 호출 코드
↳ 문구 — `if (S) rows.push([` (js/ui/gearInfo.js:109)
T2736 | 대기 시간
↳ 문구 — `pan class="arr">${arrows(S.code)}</span>', 1], [` (js/ui/gearInfo.js:109)
T2737 | 쿨타임
↳ 문구 — `if (W.stake) { rows.push([` (js/ui/gearInfo.js:112)
T2738 | 사거리
↳ 문구 — `.stake) { rows.push(['쿨타임', secs(W.stake.cd)], [` (js/ui/gearInfo.js:112)
T2739 | 뒤쪽 폭발 거리
↳ 문구 — `임', secs(W.stake.cd)], ['사거리', '${W.reach}m'], [` (js/ui/gearInfo.js:112)
T2740 | 사거리
↳ 문구 — `if (W.kind === 'melee') { rows.push([` (js/ui/gearInfo.js:113)
T2741 | 함께 베는 적
↳ 문구 — `(['사거리', '${W.reach}m']); if (W.arc) rows.push([` (js/ui/gearInfo.js:113)
T2742 | ${W.arc}명
↳ 문구 — `${W.reach}m']); if (W.arc) rows.push(['함께 베는 적',` (js/ui/gearInfo.js:113)
T2743 | 기습
↳ 문구 — `rows.push(['함께 베는 적', '${W.arc}명']); rows.push([` (js/ui/gearInfo.js:113)
T2744 | 피해 3배
↳ 문구 — `push(['함께 베는 적', '${W.arc}명']); rows.push(['기습',` (js/ui/gearInfo.js:113)
T2745 | 개수
↳ 오류 안내 — `if (W.kind === 'throw') rows.push([` (js/ui/gearInfo.js:114)
T2746 | ${W.count}개
↳ 오류 안내 — `if (W.kind === 'throw') rows.push(['개수',` (js/ui/gearInfo.js:114)
T2747 | 탄약
↳ 문구 — `if (W.disposable) rows.push(...(W.mag === 1 ? [[` (js/ui/gearInfo.js:115)
T2748 | 일회용 2개
↳ 문구 — `.disposable) rows.push(...(W.mag === 1 ? [['탄약',` (js/ui/gearInfo.js:115)
T2749 | 탄약
↳ 문구 — `s.push(...(W.mag === 1 ? [['탄약', '일회용 2개']] : [[` (js/ui/gearInfo.js:115)
T2750 | ${W.mag}발
↳ 문구 — `h(...(W.mag === 1 ? [['탄약', '일회용 2개']] : [['탄약',` (js/ui/gearInfo.js:115)
T2751 | 재장전
↳ 문구 — `1 ? [['탄약', '일회용 2개']] : [['탄약', '${W.mag}발'], [` (js/ui/gearInfo.js:115)
T2752 | 없음
↳ 문구 — `'탄약', '일회용 2개']] : [['탄약', '${W.mag}발'], ['재장전',` (js/ui/gearInfo.js:115)
T2753 | 탄약 배낭
↳ 문구 — `else if (W.packOnly) rows.push([` (js/ui/gearInfo.js:116)
T2754 | ${PACKS[W.pack].max.toLocaleString()}발
↳ 문구 — `else if (W.packOnly) rows.push(['탄약 배낭',` (js/ui/gearInfo.js:116)
T2755 | 재장전
↳ 문구 — `낭', '${PACKS[W.pack].max.toLocaleString()}발'], [` (js/ui/gearInfo.js:116)
T2756 | 없음
↳ 문구 — `{PACKS[W.pack].max.toLocaleString()}발'], ['재장전',` (js/ui/gearInfo.js:116)
T2757 | 배낭 없으면
↳ 문구 — `pack].max.toLocaleString()}발'], ['재장전', '없음'], [` (js/ui/gearInfo.js:116)
T2758 | 못 쏨
↳ 문구 — `.toLocaleString()}발'], ['재장전', '없음'], ['배낭 없으면',` (js/ui/gearInfo.js:116)
T2759 | 총 안 연료
↳ 문구 — `else if (W.noReload) rows.push([` (js/ui/gearInfo.js:117)
T2760 | ${(W.mag * 60 / W.rpm).toFixed(1)}초
↳ 문구 — `else if (W.noReload) rows.push(['총 안 연료',` (js/ui/gearInfo.js:117)
T2761 | 연료통 배낭
↳ 문구 — `안 연료', '${(W.mag * 60 / W.rpm).toFixed(1)}초'], [` (js/ui/gearInfo.js:117)
T2762 | ${Math.round(PACKS[W.pack].max * 60 / W.rpm)}초
↳ 문구 — `{(W.mag * 60 / W.rpm).toFixed(1)}초'], ['연료통 배낭',` (js/ui/gearInfo.js:117)
T2763 | 탄창 용량
↳ 문구 — `else rows.push([` (js/ui/gearInfo.js:118)
T2764 | ${W.mag}발
↳ 문구 — `else rows.push(['탄창 용량',` (js/ui/gearInfo.js:118)
T2765 | 예비 탄
↳ 문구 — `용량', '${W.mag}발'], W.perShell || W.mag === 1 ? [` (js/ui/gearInfo.js:118)
T2766 | ${W.reserve}발
↳ 문구 — `{W.mag}발'], W.perShell || W.mag === 1 ? ['예비 탄',` (js/ui/gearInfo.js:118)
T2767 | 예비 탄창
↳ 문구 — `l || W.mag === 1 ? ['예비 탄', '${W.reserve}발'] : [` (js/ui/gearInfo.js:118)
T2768 | ${W.mags}개
↳ 문구 — `ag === 1 ? ['예비 탄', '${W.reserve}발'] : ['예비 탄창',` (js/ui/gearInfo.js:118)
T2769 | 유도
↳ 문구 — `if (W.proj?.guide) rows.push([` (js/ui/gearInfo.js:119)
T2770 | 레이저 · 자동 추적
↳ 문구 — `if (W.proj?.guide) rows.push(['유도',` (js/ui/gearInfo.js:119)
T2771 | 폭발 반경
↳ 문구 — `if (W.radius) rows.push([` (js/ui/gearInfo.js:120)
T2772 | 사거리
↳ 문구 — `${W.radius}m']); else if (W.flame) { rows.push([` (js/ui/gearInfo.js:120)
T2773 | 덩치 큰 적
↳ 문구 — `.flame.range}m']); if (W.flame.huge) rows.push([` (js/ui/gearInfo.js:120)
T2774 | 피해 ${W.flame.huge}배
↳ 문구 — `nge}m']); if (W.flame.huge) rows.push(['덩치 큰 적',` (js/ui/gearInfo.js:120)
T2775 | 기절
↳ 문구 — `if (W.stun) rows.push([` (js/ui/gearInfo.js:121)
T2776 | ${W.stun}초
↳ 문구 — `if (W.stun) rows.push(['기절',` (js/ui/gearInfo.js:121)
T2777 | 백린
↳ 문구 — `if (W.wp) rows.push([` (js/ui/gearInfo.js:122)
T2778 | ${W.wp}초${W.wpR ? ` · ${W.wpR}m` : ''}
↳ 문구 — `if (W.wp) rows.push(['백린',` (js/ui/gearInfo.js:122)
T2779 | 불붙임
↳ 문구 — `· ${W.wpR}m' : ''}']); if (W.ignite) rows.push([` (js/ui/gearInfo.js:122)
T2780 | 한 발 ${W.ignite.add}초 · 최대 ${W.ignite.max}초
↳ 문구 — `wpR}m' : ''}']); if (W.ignite) rows.push(['불붙임',` (js/ui/gearInfo.js:122)
T2781 | 불바다
↳ 문구 — `${W.ignite.max}초', 1]); if (W.floor) rows.push([` (js/ui/gearInfo.js:122)
T2782 | ${W.floor.life}초
↳ 문구 — `nite.max}초', 1]); if (W.floor) rows.push(['불바다',` (js/ui/gearInfo.js:122)
T2783 | 재장전
↳ 문구 — `sable && !W.perShell && !W.noReload) rows.push([` (js/ui/gearInfo.js:123)
T2784 | ${W.reload}초
↳ 문구 — `&& !W.perShell && !W.noReload) rows.push(['재장전',` (js/ui/gearInfo.js:123)

## js/ui/gearUI.js
_기타 게임 문구_

T2785 | 주무기
↳ 이름 — `{ k: 'primary', name:` (js/ui/gearUI.js:6)
T2786 | 보조무기
↳ 이름 — `{ k: 'secondary', name:` (js/ui/gearUI.js:7)
T2787 | 수류탄
↳ 이름 — `{ k: 'grenade', name:` (js/ui/gearUI.js:8)
T2788 | 근접
↳ 이름 — `{ k: 'melee', name:` (js/ui/gearUI.js:9)
T2789 | 공통
↳ 이름 — `{ k: 'common', name:` (js/ui/gearUI.js:11)
T2790 | <div class="psWrap gWrap" style="--pc:${T.c};--cv:none"><div class="psHead"><div class="psTabs gTabs">${TABS.map((t, i) => `<button class="${i === tab ? 'sel' : ''}" data-t="${i}" style="--pc:${t.c}"><b>${t.name}</b><small>${t.type === 'common' ? '항상 지급' : `${have(t)} / ${t.L.length}`}</small></button>`).join('')}</div></div>
↳ 화면 문구 — `box.innerHTML =` (js/ui/gearUI.js:22)
T2791 | <div class="dtAct">${own ? `<div class="dtHave">${CHECK}${T.type === 'common' ? '모든 대원 공통' : '보유 중 · 출격 준비에서 고르기'}</div>` : `<div class="dtLock two">${LOCK}<span>${esc(eco.where(T.type, pick))}</span></div>`}</div></aside></div>
↳ 문구 — `+` (js/ui/gearUI.js:25)

## js/ui/hangarUI.js
_기타 게임 문구_

T2792 | <button class="hgBuy${short ? ' short' : ''}${rare ? ' rare' : ''}" data-up="${L.k}" aria-label="${L.name} ${n + 1}단계 강화"><small>${ROM[n]}단계 강화</small>${SAM(cost, rare)}</button>
↳ 문구 — `+ (cost ?` (js/ui/hangarUI.js:33)
T2793 | <div class="hgMax">${CHECK}강화 완료</div>
↳ 상호작용·항목 이름 — `M[n]}단계 강화</small>${SAM(cost, rare)}</button>' :` (js/ui/hangarUI.js:33)
T2794 | <span class="cur"><i>${SAMPLE_ICON}</i>${eco.e.samples.toLocaleString()}<small>샘플</small></span><span class="cur rare"><i>${RARE_ICON}</i>${eco.e.rare.toLocaleString()}<small>희귀 샘플</small></span>
↳ 화면 문구 — `$('hgWallet').innerHTML =` (js/ui/hangarUI.js:38)
T2795 | <div class="hgHead"><b>${CRAFT[craft].name} 강화</b><span>${CRAFT[craft].sub}</span><em>${count(craft)} / ${total(craft)}</em></div>
↳ 화면 문구 — `$('hgList').innerHTML =` (js/ui/hangarUI.js:40)
T2796 | ${L.name} ${ROM[eco.upLevel(k) - 1]}단계 적용 · ${L.what} ${L.t[eco.upLevel(k) - 1]}
↳ 문구 — `err ? 0 : 1); render(); onChange?.(); say(err ||` (js/ui/hangarUI.js:68)

## js/ui/injuryHud.js
_기타 게임 문구_

T2797 | <svg viewBox="4 1 32 72" aria-label="부상 부위">${PARTS.map(k => `<path data-p="${k}" d="${D[k]}"/>`).join('')}</svg>
↳ 화면 문구 — `el.innerHTML =` (js/ui/injuryHud.js:16)
T2798 | 부상 없음
↳ 제목 — `{PART[k].n} ${LV_N[I.level(k)]}').join(' · ') ||` (js/ui/injuryHud.js:29)

## js/ui/kitUI.js
_기타 게임 문구_

T2799 | ${nameOf(k)}: 잠김 · ${eco.where(type, k)}
↳ 문구 — `tion locked(type, k) { audio?.hudBlip?.(0); say(` (js/ui/kitUI.js:40)
T2800 | <button class="psBack" data-back aria-label="${esc(cfg.back || '뒤로')}">${CHEV(-1)}<span>${esc(cfg.back || '뒤로')}</span></button><b>${esc(cfg.title || '출격 준비')}</b><span class="kSub">${cfg.sub || ''}</span>
↳ 화면 문구 — `const drawHead = () => { el('kHead').innerHTML =` (js/ui/kitUI.js:43)
T2801 | <h4>요원</h4>
↳ 화면 문구 — `el('kOps').innerHTML =` (js/ui/kitUI.js:46)
T2802 | <button class="kOp${p.id === now ? ' sel' : ''}" data-op="${p.id}"><img src="assets/ui/op_${p.id}.webp" alt="" draggable="false"><div><b>${p.name}</b><small>${p.cls} · ${esc(p.role.split(' · ').slice(0, 2).join(' · '))}</small><em>${bar('방어', p.stats.armor, 175)}${bar('속도', p.stats.speed - 380, 170)}${bar('회복', p.stats.stamina, 125)}</em></div></button>
↳ 화면 문구 — `).innerHTML = '<h4>요원</h4>' + OPERATORS.map(p =>` (js/ui/kitUI.js:46)
T2803 | <p class="kNoSg">사격장에서는 스트라타젬을 쓰지 않습니다</p>
↳ 문구 — `const sg = cfg.strat === false ?` (js/ui/kitUI.js:50)
T2804 | <div class="kSg">${[0, 1, 2, 3].map(i => i >= slotN() ? `<button class="kSgi off" disabled><u>통신<br>제한</u></button>` : `<button class="kSgi${slot === '#' + i ? ' sel' : ''}${L[i] ? '' : ' emp'}" data-slot="#${i}" aria-label="${L[i] ? esc(nameOf(L[i])) : '빈 칸'}">${L[i] ? sgi(L[i]) + `<b>${esc(nameOf(L[i]))}</b>` : '<u>+</u>'}</button>`).join('')}</div>
↳ 문구 — `? '<p class="kNoSg">사격장에서는 스트라타젬을 쓰지 않습니다</p>' :` (js/ui/kitUI.js:50)
T2805 | <div class="kCommon"><h5>공통 지급</h5>${['reinf', 'supply'].map(k => `<button data-look="${k}" class="${look === k ? 'sel' : ''}">${sgi(k)}<b>${nameOf(k)}</b></button>`).join('')}</div>
↳ 문구 — `+` (js/ui/kitUI.js:51)
T2806 | <h4>장비</h4>
↳ 화면 문구 — `el('kSlots').innerHTML =` (js/ui/kitUI.js:52)
T2807 | <h4>스트라타젬</h4>
↳ 화면 문구 — `ar">${gear}</div>' + (cfg.strat === false ? '' :` (js/ui/kitUI.js:52)
T2808 | <p class="${msg ? 'warn' : ''}">${esc(msg || note || cfg.note || '')}</p><button class="kGo${w ? ready ? ' rdy' : ' wait' : ''}" data-go>${w ? ready ? `${CHECK}준비 완료` : '준비 완료 누르기' : esc(cfg.go || '강하')}</button>
↳ 화면 문구 — `el('kFoot').innerHTML =` (js/ui/kitUI.js:65)

## js/ui/raidPlan.js
_기타 게임 문구_

T2809 | 가벼움
↳ 이름 — `light: { name:` (js/ui/raidPlan.js:15)
T2810 | 방탄 60% · 이동 +6%
↳ 설명 — `light: { name: '가벼움', desc:` (js/ui/raidPlan.js:15)
T2811 | 보통
↳ 이름 — `mid: { name:` (js/ui/raidPlan.js:16)
T2812 | 방탄 100%
↳ 설명 — `mid: { name: '보통', desc:` (js/ui/raidPlan.js:16)
T2813 | 무거움
↳ 이름 — `heavy: { name:` (js/ui/raidPlan.js:17)
T2814 | 방탄 150% · 이동 −10%
↳ 설명 — `heavy: { name: '무거움', desc:` (js/ui/raidPlan.js:17)
T2815 | 방패 없이
↳ 이름 — `off: { name:` (js/ui/raidPlan.js:21)
T2816 | 소음기 소총 + 소음 권총
↳ 설명 — `off: { name: '방패 없이', desc:` (js/ui/raidPlan.js:21)
T2817 | 진압 방패
↳ 이름 — `on: { name:` (js/ui/raidPlan.js:22)
T2818 | 소음 권총만 · 앞의 권총탄을 막음 · 느려짐
↳ 설명 — `on: { name: '진압 방패', desc:` (js/ui/raidPlan.js:22)
T2819 | 완벽한 진압
↳ 문구 — `const GRADE_NAME = { S:` (js/ui/raidPlan.js:24)
T2820 | 모범적인 작전
↳ 문구 — `const GRADE_NAME = { S: '완벽한 진압', A:` (js/ui/raidPlan.js:24)
T2821 | 무난한 작전
↳ 문구 — `nst GRADE_NAME = { S: '완벽한 진압', A: '모범적인 작전', B:` (js/ui/raidPlan.js:24)
T2822 | 아쉬운 작전
↳ 문구 — `E = { S: '완벽한 진압', A: '모범적인 작전', B: '무난한 작전', C:` (js/ui/raidPlan.js:24)
T2823 | 규정 위반이 많음
↳ 문구 — ` 진압', A: '모범적인 작전', B: '무난한 작전', C: '아쉬운 작전', D:` (js/ui/raidPlan.js:24)
T2824 | 작전 실패
↳ 문구 — `전', B: '무난한 작전', C: '아쉬운 작전', D: '규정 위반이 많음', F:` (js/ui/raidPlan.js:24)
T2825 | <div class="rpWrap">\n      <header class="rpHead"><div><div class="rpKick">TF-09 · 현장 진압 브리핑</div><h2 id="rpTitle"></h2><div class="rpSub">${this.R.info.name} · ${this.R.info.loc} · ${this.R.info.sub} · ${this.R.info.size}</div></div><div class="rpBest" id="rpBest"></div></header>\n      <div class="rpMaps" id="rpMaps">${RAID_MAPS.map((m, i) => `<button data-m="${m.id}"${m.id === this.R.id ? ' class="on"' : ''}><b>${i + 1} ${m.name}</b><small>${m.co ? '<i>협동 권장</i>' : m.level}</small></button>`).join('')}</div>\n      <div class="rpBody">\n        <div class="rpMap"><div class="rpTabs" id="rpTabs"></div><div class="rpCvBox"><canvas id="rpCv"></canvas></div>\n          <div class="rpLegend"><span><i class="lw"></i>나무 문</span><span><i class="lm"></i>철문</span><span><i class="lg"></i>유리문</span><span><i class="lk"></i>잠긴 문</span><span><i class="ld"></i>전등 꺼짐</span><span><i class="le"></i>진입구</span></div></div>\n        <div class="rpSide" id="rpSide"></div>\n      </div>\n      <div class="rpCrew" id="rpCrew" hidden></div>\n      <footer class="rpFoot"><button class="btn" id="rpLobby">로비로</button><span class="rpHint" id="rpHint"></span><button class="btn primary" id="rpGo">진입</button></footer>\n    </div>
↳ 화면 문구 — `el.innerHTML =` (js/ui/raidPlan.js:35)
T2826 | <button data-f="${i}">${t}<em hidden>인질?</em></button>
↳ 화면 문구 — `$('rpTabs').innerHTML = this.fl.map((t, i) =>` (js/ui/raidPlan.js:47)
T2827 | 방으로
↳ 화면 문구 — `.innerHTML = ''; $('rpLobby').textContent = mp ?` (js/ui/raidPlan.js:70)
T2828 | 로비로
↳ 화면 문구 — `ML = ''; $('rpLobby').textContent = mp ? '방으로' :` (js/ui/raidPlan.js:70)
T2829 | 작전 ${opName(info.seed)}
↳ 제목 — `$('rpTitle').textContent =` (js/ui/raidPlan.js:73)
T2830 | 최고 기록<b class="g${b.grade}">${b.grade}</b><span>${b.total}점 · ${fmtT(b.time)}</span>
↳ 화면 문구 — `const b = info.best; $('rpBest').innerHTML = b ?` (js/ui/raidPlan.js:74)
T2831 | <span>첫 진압</span>
↳ 화면 문구 — `/b><span>${b.total}점 · ${fmtT(b.time)}</span>' :` (js/ui/raidPlan.js:74)
T2832 | 진입구는 지도에서 눌러도 고를 수 있습니다
↳ 화면 문구 — `$('rpHint').textContent = info.touch ?` (js/ui/raidPlan.js:75)
T2833 | 진입구는 지도에서 눌러도 고를 수 있습니다 · Enter 진입
↳ 화면 문구 — `ntent = info.touch ? '진입구는 지도에서 눌러도 고를 수 있습니다' :` (js/ui/raidPlan.js:75)
T2834 | 분대가 이미 들어가 있습니다
↳ 화면 문구 — `if (mp) $('rpHint').textContent = mp.run ?` (js/ui/raidPlan.js:76)
T2835 | 진입을 누르면 모두 함께 들어갑니다
↳ 화면 문구 — `Content = mp.run ? '분대가 이미 들어가 있습니다' : mp.host ?` (js/ui/raidPlan.js:76)
T2836 | 방장이 진입을 누르면 함께 들어갑니다
↳ 화면 문구 — `이미 들어가 있습니다' : mp.host ? '진입을 누르면 모두 함께 들어갑니다' :` (js/ui/raidPlan.js:76)
T2837 | 고르는 중
↳ 문구 — `> this.R.entries.find(E => E.id === id)?.name ||` (js/ui/raidPlan.js:84)
T2838 | <div class="${m.r ? 'ok' : ''}${m.me ? ' me' : ''}"><i style="background:${SQUAD[m.slot % SQUAD.length].css}"></i><b>${esc(tagOf(m.name, m.slot))}</b><em>${esc(m.name)}</em><span>${m.e ? `${en(m.e)} · ${m.s === 'on' ? '방패' : '소총'} · 방탄 ${(ARMOR_KIT[m.a] || ARMOR_KIT.mid).name}` : '불러오는 중…'}</span><u>${m.slot === 0 ? '방장' : m.r ? '준비됨' : '준비 중'}</u></div>
↳ 화면 문구 — `$('rpCrew').innerHTML = L.map(m =>` (js/ui/raidPlan.js:85)
T2839 | 진입
↳ 화면 문구 — `s.info?.mp; if (!mp || mp.run) { b.textContent =` (js/ui/raidPlan.js:89)
T2840 | 진입 · 준비 ${G.filter(m => m.r).length}/${G.length}
↳ 화면 문구 — `b.textContent = mp.host ? (G.length ?` (js/ui/raidPlan.js:91)
T2841 | 진입
↳ 화면 문구 — `· 준비 ${G.filter(m => m.r).length}/${G.length}' :` (js/ui/raidPlan.js:91)
T2842 | 준비 취소
↳ 화면 문구 — `m => m.r).length}/${G.length}' : '진입') : me?.r ?` (js/ui/raidPlan.js:91)
T2843 | 준비
↳ 화면 문구 — `length}/${G.length}' : '진입') : me?.r ? '준비 취소' :` (js/ui/raidPlan.js:91)
T2844 | 용의자 절반 이상은 사복
↳ 문구 — `const plainT = pr >= 0.45 ?` (js/ui/raidPlan.js:105)
T2845 | 용의자 셋 중 한 명쯤은 사복
↳ 문구 — `nT = pr >= 0.45 ? '용의자 절반 이상은 사복' : pr >= 0.32 ?` (js/ui/raidPlan.js:105)
T2846 | 용의자 몇 명은 사복
↳ 문구 — `자 절반 이상은 사복' : pr >= 0.32 ? '용의자 셋 중 한 명쯤은 사복' :` (js/ui/raidPlan.js:105)
T2847 | 용의자 절반쯤은 권총(방패로 막힘), 나머지는 소총(방패를 뚫음)
↳ 문구 — `은 사복' : '용의자 몇 명은 사복', gunT = E0.pistol >= 0.5 ?` (js/ui/raidPlan.js:105)
T2848 | 용의자 열 명 중 넷쯤은 권총(방패로 막힘), 나머지는 소총(방패를 뚫음)
↳ 문구 — `(방패로 막힘), 나머지는 소총(방패를 뚫음)' : E0.pistol >= 0.36 ?` (js/ui/raidPlan.js:105)
T2849 | <b>대부분 소총</b> — 방패를 뚫음. 권총은 넷 중 한 명쯤
↳ 문구 — ` ? '용의자 열 명 중 넷쯤은 권총(방패로 막힘), 나머지는 소총(방패를 뚫음)' :` (js/ui/raidPlan.js:105)
T2850 | <button class="rpEnt${K.entry === E.id ? ' on' : ''}" data-k="entry" data-v="${E.id}"><b>${E.name}</b><em class="${lk ? 'lk' : 'op'}">${E.open ? '문 없음' : lk ? '잠김 · 램으로 부숨' : '잠기지 않음'}</em><small>${E.desc}</small></button>
↳ 문구 — `return` (js/ui/raidPlan.js:108)
T2851 | \n      <section><h4>상황</h4><p>${this.R.info.story} 인질은 ${I.hos}명입니다. 먼저 외치고, 따르지 않으면 제압하세요.</p>${this.R.info.co ? `<p class="rpCo"><b>협동 권장</b> 아주 넓고 용의자가 ${I.n.sus[0]}명이 넘습니다. ${this.info.mp ? '흩어지지 말고 둘씩 짝지어 층을 하나씩 비우세요.' : '혼자서도 들어갈 수 있지만 2~4명에게 맞춘 난이도입니다.'}</p>` : ''}</section>\n      <section><h4>목표</h4><ul class="rpObj">\n        <li><b>용의자 ${I.n.sus.join('~')}명</b>쯤 제압 <i>체포 ${PTS.arrest}점 · 정당한 사살 ${PTS.down}점</i></li>\n        <li><b>민간인 ${I.n.civ.join('~')}명</b>쯤 수갑으로 안전 확보</li>\n        ${I.kid ? `<li><b>어린이 ${I.n.kids.join('~')}명</b> 일으켜 세워 구조 <i>앉아 있는 어린이를 보고 길게 누른 뒤 보고 · 수갑은 채우지 않음</i></li>` : ''}\n        <li><b>인질 ${I.hos}명</b> 풀어 주기 <i>${this.fl[I.hosF]}으로 추정 · 죽으면 작전 실패</i></li>\n        <li>모든 사람 <b>보고</b> · 떨어진 <b>무기 회수</b> <i>하나에 5점 · 다 확보하면 ${this.R.cfg.clearT || CLEAR_T}초 여유</i></li></ul></section>\n      <section><h4>교전 규칙</h4><ul class="rpObj">\n        <li><b>처음 한 번 외치기</b> <i>따르면 수갑, 안 따르면 그때부터 사살해도 정당</i></li>\n        <li><b>적이 한 번이라도 발포하면</b> 모든 용의자 사살 가능 <i>빗나가도 · 항복했거나 중상이어도 · 수갑 찬 사람만 제외</i></li>\n        <li><b>쏴도 됨</b>: 경고에 불응 · 총을 집으러 감 · 숨긴 무기를 꺼냄</li>\n        <li><b>쏘면 감점</b>: 수갑 찬 용의자 · 민간인 <i>적이 아직 안 쐈다면 경고 전 · 항복 · 비무장 · 중상도</i></li>\n        ${I.kid ? '<li><b>어린이 사격 금지</b>: 다치지는 않지만 연달아 쏘면 <b>작전 실격</b></li>' : ''}\n        <li><b>S 등급</b>: 부당 사격이 없어야 함</li></ul></section>\n      <section><h4>위협 · 성향</h4><div class="rpBar"><span class="c" style="width:${tr.coward / tn * 100}%"></span><span class="n" style="width:${tr.normal / tn * 100}%"></span><span class="f" style="width:${tr.fanatic / tn * 100}%"></span></div>\n        <div class="rpBarL"><span class="c">겁쟁이 약 ${ps.c}%</span><span class="n">보통 약 ${ps.n}%</span><span class="f">광신 약 ${ps.f}%</span></div>\n        <p class="rpNote">겁쟁이는 대개 한 번에 따르고 광신은 거의 안 따름. 섬광탄 · 문 부수기 직후에 외치면 더 잘 따름. 광신은 거짓 항복이 잦고 권총이나 칼을 숨기기도 함 — 등을 보이지 말고 바로 수갑. 몇 명은 방을 옮겨 다니고, 소리를 들으면 확인하러 오거나 숨어서 문을 겨눕니다. 놓친 용의자는 다른 문으로 돌아오기도 합니다.</p></section>\n      <section><h4>정찰 정보</h4><ul class="rpIntel"><li>전등이 꺼진 방 ${I.dark}곳 (지도에 빗금) — 손전등 T</li><li>건물 안 문 일부는 잠겨 있음 — 배터링 램으로 부숨 (소리 큼)</li><li>수갑 ${I.cuffs}개 · 섬광탄 ${I.flash ?? 1}개</li><li><b>${plainT}</b> — 차림으로는 민간인과 구분이 안 됩니다. 무기와 손을 보세요 (권총을 숨긴 사람도 있음)</li><li>${gunT}</li><li>맞은 부위가 다칩니다: 팔 = 재장전 · 반동, 다리 = 이동 · 점프. 주사기로 나음</li><li>조끼를 입은 용의자는 몸통이 방탄 — 권총탄은 절반만 듦. 머리나 팔다리를 노릴 것</li><li>체력 ${RAID_HP} · 치료 주사기 ${this.info.stims}개 — 몇 발이면 쓰러짐</li></ul></section>\n      <section><h4>진입구</h4><div class="rpEnts">${ent}</div></section>\n      <section><h4>장비</h4>\n        <div class="rpRow"><span>무기</span>${Object.entries(SHIELD_KIT).map(([k, a]) => chip('shield', k, a.name, a.desc)).join('')}</div>\n        <div class="rpRow"><span>방탄</span>${Object.entries(ARMOR_KIT).map(([k, a]) => chip('armor', k, a.name, a.desc)).join('')}</div></section>
↳ 화면 문구 — `$('rpSide').innerHTML =` (js/ui/raidPlan.js:110)
T2852 | 주차장
↳ 문구 — ` c.textAlign = 'left'; c.fillText(C.yardLabel ||` (js/ui/raidPlan.js:156)
T2853 | 계단 ↓
↳ 문구 — `c.fillText(f === top ?` (js/ui/raidPlan.js:178)
T2854 | 계단 ↑
↳ 문구 — `c.fillText(f === top ? '계단 ↓' : f === 0 ?` (js/ui/raidPlan.js:178)
T2855 | 계단 ↑↓
↳ 문구 — `fillText(f === top ? '계단 ↓' : f === 0 ? '계단 ↑' :` (js/ui/raidPlan.js:178)
T2856 | 2층 →
↳ 문구 — `ter'; if (!M.raw || s > 9) c.fillText(M.up > 0 ?` (js/ui/raidPlan.js:185)
T2857 | ← 2층
↳ 문구 — `(!M.raw || s > 9) c.fillText(M.up > 0 ? '2층 →' :` (js/ui/raidPlan.js:185)
T2858 | 전등 꺼짐
↳ 문구 — `.fillStyle = 'rgba(240,180,41,.75)'; c.fillText(` (js/ui/raidPlan.js:219)
T2859 | ${r.name} 위 (트임)
↳ 문구 — `.fillStyle = 'rgba(170,190,205,.6)'; c.fillText(` (js/ui/raidPlan.js:221)
T2860 |  · 인질 추정 층
↳ 문구 — `Text(this.fl[f] + (this.info?.intel.hosF === f ?` (js/ui/raidPlan.js:247)
T2861 | 현장 진압 ${r.name} · 결과 보고
↳ 화면 문구 — `$('resKicker').textContent =` (js/ui/raidPlan.js:256)
T2862 | 건물 확보
↳ 제목 — `$('resTitle').textContent = r.ok ?` (js/ui/raidPlan.js:257)
T2863 | ${r.dq ? '실격' : '작전 실패'} — ${r.why}
↳ 제목 — `$('resTitle').textContent = r.ok ? '건물 확보' :` (js/ui/raidPlan.js:257)
T2864 | 작전 성공
↳ 화면 문구 — `tor('#result .dbStamp'); st.textContent = r.ok ?` (js/ui/raidPlan.js:258)
T2865 | 실격
↳ 화면 문구 — `tamp'); st.textContent = r.ok ? '작전 성공' : r.dq ?` (js/ui/raidPlan.js:258)
T2866 | 작전 실패
↳ 화면 문구 — ` st.textContent = r.ok ? '작전 성공' : r.dq ? '실격' :` (js/ui/raidPlan.js:258)
T2867 | <b>${r.dq ? '실격' : s.total + '점'}</b><span>${r.ok ? GRADE_NAME[s.grade] : r.dq ? '어린이를 쏘는 것은 금지됩니다' : '실패하면 점수와 관계없이 F'}</span>
↳ 화면 문구 — `$('resMedalName').innerHTML =` (js/ui/raidPlan.js:260)
T2868 | <li class="ok"><i></i><span>부당한 무력 사용 없음</span><em class="gold">0</em></li>
↳ 문구 — `><em class="bad">${e.pts}</em></li>').join('') :` (js/ui/raidPlan.js:261)
T2869 | <li class="sum"><i></i><span>임무 점수 ${s.base} (${s.earned}/${s.max}) · 감점 ${s.pen}${s.noS ? ' · ' + s.noS : ''}</span><em class="gold">${s.total}</em></li>
↳ 문구 — `+` (js/ui/raidPlan.js:263)
T2870 | 걸린 시간
↳ 문구 — `[` (js/ui/raidPlan.js:265)
T2871 | 최고 ${r.best.grade} · ${fmtT(r.best.time)}
↳ 문구 — `['걸린 시간', r.time, v => fmtT(v), r.best ?` (js/ui/raidPlan.js:265)
T2872 | 체포
↳ 문구 — `[` (js/ui/raidPlan.js:266)
T2873 | 용의자 ${r.susN}명 중
↳ 문구 — `['체포', r.arrested, v => Math.round(v),` (js/ui/raidPlan.js:266)
T2874 | 사살 · 제압
↳ 문구 — `[` (js/ui/raidPlan.js:267)
T2875 | 부당한 사살 ${r.killedBad}명
↳ 문구 — `d, v => Math.round(v), r.killed ? (r.killedBad ?` (js/ui/raidPlan.js:267)
T2876 | 모두 정당한 사살
↳ 문구 — `lled ? (r.killedBad ? '부당한 사살 ${r.killedBad}명' :` (js/ui/raidPlan.js:267)
T2877 | 중상 체포 ${r.incap}명
↳ 문구 — `한 사살 ${r.killedBad}명' : '모두 정당한 사살') : r.incap ?` (js/ui/raidPlan.js:267)
T2878 | 모두 살려서 확보
↳ 문구 — `: '모두 정당한 사살') : r.incap ? '중상 체포 ${r.incap}명' :` (js/ui/raidPlan.js:267)
T2879 | 민간인 · 인질 · 어린이
↳ 문구 — `[r.kidN ?` (js/ui/raidPlan.js:268)
T2880 | 민간인 · 인질
↳ 문구 — `[r.kidN ? '민간인 · 인질 · 어린이' :` (js/ui/raidPlan.js:268)
T2881 | 어린이 ${r.kidSafe}/${r.kidN}명 구조 · 
↳ 문구 — `fe, v => Math.round(v) + '/' + r.civN, (r.kidN ?` (js/ui/raidPlan.js:268)
T2882 | 모두 안전 확보
↳ 문구 — `}/${r.kidN}명 구조 · ' : '') + (r.safe === r.civN ?` (js/ui/raidPlan.js:268)
T2883 | 확보하지 못한 사람 있음
↳ 문구 — `구조 · ' : '') + (r.safe === r.civN ? '모두 안전 확보' :` (js/ui/raidPlan.js:268)
T2884 | 명중률
↳ 문구 — `[` (js/ui/raidPlan.js:269)
T2885 | ${r.hits ?? 0} / ${r.shots ?? 0}발
↳ 문구 — `['명중률', r.acc, v => Math.round(v) + '%',` (js/ui/raidPlan.js:269)
T2886 | 부당 사격
↳ 문구 — `[` (js/ui/raidPlan.js:270)
T2887 | 회
↳ 문구 — `['부당 사격', r.bad, v => Math.round(v) +` (js/ui/raidPlan.js:270)
T2888 | 교전 규칙 위반
↳ 문구 — `부당 사격', r.bad, v => Math.round(v) + '회', r.bad ?` (js/ui/raidPlan.js:270)
T2889 | 규칙 준수
↳ 문구 — `, v => Math.round(v) + '회', r.bad ? '교전 규칙 위반' :` (js/ui/raidPlan.js:270)
T2890 | 최고 기록 ${r.best.grade} · ${r.best.total}점 · ${fmtT(r.best.time)}
↳ 화면 문구 — `$('resBest').innerHTML = !r.ok ? (r.best ?` (js/ui/raidPlan.js:276)
T2891 | 건물을 확보해야 기록이 남습니다
↳ 화면 문구 — `de} · ${r.best.total}점 · ${fmtT(r.best.time)}' :` (js/ui/raidPlan.js:276)
T2892 | <span class="newRec">첫 확보</span> 이 기록이 최고 기록으로 저장됐습니다
↳ 문구 — `: !r.best ?` (js/ui/raidPlan.js:277)
T2893 | <span class="newRec">신기록</span> 이전 최고 ${r.best.grade} · ${r.best.total}점 · ${fmtT(r.best.time)}
↳ 문구 — `: r.isNew ?` (js/ui/raidPlan.js:278)
T2894 | 최고 기록 ${r.best.grade} · ${r.best.total}점 · ${fmtT(r.best.time)}
↳ 문구 — `de} · ${r.best.total}점 · ${fmtT(r.best.time)}' :` (js/ui/raidPlan.js:278)
T2895 | 로비로
↳ 화면 문구 — `t').hidden = true; $('btnResQuit').textContent =` (js/ui/raidPlan.js:279)
T2896 | 방으로
↳ 화면 문구 — `t = '로비로'; $('btnResRetry').textContent = r.mp ?` (js/ui/raidPlan.js:279)
T2897 | 새 배치로 다시
↳ 화면 문구 — `'; $('btnResRetry').textContent = r.mp ? '방으로' :` (js/ui/raidPlan.js:279)

## js/ui/usmap.js
_기타 게임 문구_

T2898 | 워싱턴
↳ 문구 — `export const STATES = {"WA":{"n":` (js/ui/usmap.js:4)
T2899 | 시애틀
↳ 문구 — `:[131.3,58.4],"b":[63.0,14.4,183.6,102.4],"t":[[` (js/ui/usmap.js:4)
T2900 | 스포캔
↳ 문구 — `[63.0,14.4,183.6,102.4],"t":[["시애틀",97.7,46.2],[` (js/ui/usmap.js:4)
T2901 | 야키마
↳ 문구 — `2.4],"t":[["시애틀",97.7,46.2],["스포캔",171.0,63.9],[` (js/ui/usmap.js:4)
T2902 | 오리건
↳ 문구 — `"OR":{"n":` (js/ui/usmap.js:5)
T2903 | 포틀랜드
↳ 문구 — `[113.0,137.9],"b":[31.1,68.9,175.7,190.7],"t":[[` (js/ui/usmap.js:5)
T2904 | 유진
↳ 문구 — `31.1,68.9,175.7,190.7],"t":[["포틀랜드",79.4,90.2],[` (js/ui/usmap.js:5)
T2905 | 벤드
↳ 문구 — `0.7],"t":[["포틀랜드",79.4,90.2],["유진",63.7,120.4],[` (js/ui/usmap.js:5)
T2906 | 캘리포니아
↳ 문구 — `"CA":{"n":` (js/ui/usmap.js:6)
T2907 | 로스앤젤레스
↳ 문구 — `[85.8,316.4],"b":[18.5,160.0,162.8,407.0],"t":[[` (js/ui/usmap.js:6)
T2908 | 샌프란시스코
↳ 문구 — `,160.0,162.8,407.0],"t":[["로스앤젤레스",86.9,363.2],[` (js/ui/usmap.js:6)
T2909 | 프레즈노
↳ 문구 — `":[["로스앤젤레스",86.9,363.2],["샌프란시스코",34.8,261.5],[` (js/ui/usmap.js:6)
T2910 | 알래스카
↳ 문구 — `"AK":{"n":` (js/ui/usmap.js:7)
T2911 | 앵커리지
↳ 문구 — `103.8,512.7],"b":[31.3,465.1,202.9,601.5],"t":[[` (js/ui/usmap.js:7)
T2912 | 페어뱅크스
↳ 문구 — `3,465.1,202.9,601.5],"t":[["앵커리지",112.3,544.3],[` (js/ui/usmap.js:7)
T2913 | 베설
↳ 문구 — `t":[["앵커리지",112.3,544.3],["페어뱅크스",117.8,514.9],[` (js/ui/usmap.js:7)
T2914 | 하와이
↳ 문구 — `"HI":{"n":` (js/ui/usmap.js:8)
T2915 | 호놀룰루
↳ 문구 — `17.0,586.8],"b":[216.3,528.1,332.1,603.1],"t":[[` (js/ui/usmap.js:8)
T2916 | 힐로
↳ 문구 — `3,528.1,332.1,603.1],"t":[["호놀룰루",266.9,549.1],[` (js/ui/usmap.js:8)
T2917 | 카훌루이
↳ 문구 — `],"t":[["호놀룰루",266.9,549.1],["힐로",326.2,585.1],[` (js/ui/usmap.js:8)
T2918 | 몬태나
↳ 문구 — `"MT":{"n":` (js/ui/usmap.js:9)
T2919 | 빌링스
↳ 문구 — `291.2,101.2],"b":[193.3,39.0,376.9,155.7],"t":[[` (js/ui/usmap.js:9)
T2920 | 미줄라
↳ 문구 — `3.3,39.0,376.9,155.7],"t":[["빌링스",300.6,130.4],[` (js/ui/usmap.js:9)
T2921 | 그레이트폴스
↳ 문구 — `7],"t":[["빌링스",300.6,130.4],["미줄라",219.3,92.3],[` (js/ui/usmap.js:9)
T2922 | 아이다호
↳ 문구 — `"ID":{"n":` (js/ui/usmap.js:10)
T2923 | 보이시
↳ 문구 — `191.7,163.3],"b":[148.9,35.9,256.0,209.6],"t":[[` (js/ui/usmap.js:10)
T2924 | 아이다호폴스
↳ 문구 — `8.9,35.9,256.0,209.6],"t":[["보이시",170.2,157.6],[` (js/ui/usmap.js:10)
T2925 | 루이스턴
↳ 문구 — `t":[["보이시",170.2,157.6],["아이다호폴스",236.6,173.4],[` (js/ui/usmap.js:10)
T2926 | 와이오밍
↳ 문구 — `"WY":{"n":` (js/ui/usmap.js:11)
T2927 | 샤이엔
↳ 문구 — `02.1,194.2],"b":[243.5,142.0,369.1,246.5],"t":[[` (js/ui/usmap.js:11)
T2928 | 캐스퍼
↳ 문구 — `.5,142.0,369.1,246.5],"t":[["샤이엔",348.7,242.2],[` (js/ui/usmap.js:11)
T2929 | 코디
↳ 문구 — `],"t":[["샤이엔",348.7,242.2],["캐스퍼",327.9,200.9],[` (js/ui/usmap.js:11)
T2930 | 네바다
↳ 문구 — `"NV":{"n":` (js/ui/usmap.js:12)
T2931 | 라스베이거스
↳ 문구 — `136.7,238.2],"b":[83.3,179.2,197.7,356.2],"t":[[` (js/ui/usmap.js:12)
T2932 | 리노
↳ 문구 — `179.2,197.7,356.2],"t":[["라스베이거스",153.0,328.1],[` (js/ui/usmap.js:12)
T2933 | 엘코
↳ 문구 — `,"t":[["라스베이거스",153.0,328.1],["리노",89.5,234.6],[` (js/ui/usmap.js:12)
T2934 | 유타
↳ 문구 — `"UT":{"n":` (js/ui/usmap.js:13)
T2935 | 솔트레이크시티
↳ 문구 — `26.6,277.2],"b":[176.0,201.1,277.1,328.0],"t":[[` (js/ui/usmap.js:13)
T2936 | 세인트조지
↳ 문구 — `01.1,277.1,328.0],"t":[["솔트레이크시티",228.5,235.3],[` (js/ui/usmap.js:13)
T2937 | 모아브
↳ 문구 — `[["솔트레이크시티",228.5,235.3],["세인트조지",184.7,312.6],[` (js/ui/usmap.js:13)
T2938 | 콜로라도
↳ 문구 — `"CO":{"n":` (js/ui/usmap.js:14)
T2939 | 덴버
↳ 문구 — `25.6,288.9],"b":[264.6,237.2,395.3,340.7],"t":[[` (js/ui/usmap.js:14)
T2940 | 푸에블로
↳ 문구 — `4.6,237.2,395.3,340.7],"t":[["덴버",342.9,273.9],[` (js/ui/usmap.js:14)
T2941 | 그랜드정션
↳ 문구 — `],"t":[["덴버",342.9,273.9],["푸에블로",346.3,308.5],[` (js/ui/usmap.js:14)
T2942 | 애리조나
↳ 문구 — `"AZ":{"n":` (js/ui/usmap.js:15)
T2943 | 피닉스
↳ 문구 — `07.5,389.6],"b":[142.3,313.3,264.6,456.3],"t":[[` (js/ui/usmap.js:15)
T2944 | 투손
↳ 문구 — `.3,313.3,264.6,456.3],"t":[["피닉스",197.3,399.7],[` (js/ui/usmap.js:15)
T2945 | 플래그스태프
↳ 문구 — `3],"t":[["피닉스",197.3,399.7],["투손",213.3,430.8],[` (js/ui/usmap.js:15)
T2946 | 뉴멕시코
↳ 문구 — `"NM":{"n":` (js/ui/usmap.js:16)
T2947 | 앨버커키
↳ 문구 — `09.6,393.2],"b":[246.8,328.0,372.5,458.4],"t":[[` (js/ui/usmap.js:16)
T2948 | 로즈웰
↳ 문구 — `8,328.0,372.5,458.4],"t":[["앨버커키",302.4,377.0],[` (js/ui/usmap.js:16)
T2949 | 라스크루시스
↳ 문구 — `,"t":[["앨버커키",302.4,377.0],["로즈웰",337.9,419.4],[` (js/ui/usmap.js:16)
T2950 | 노스다코타
↳ 문구 — `"ND":{"n":` (js/ui/usmap.js:17)
T2951 | 파고
↳ 문구 — `430.1,102.8],"b":[371.1,65.7,489.1,139.9],"t":[[` (js/ui/usmap.js:17)
T2952 | 비즈마크
↳ 문구 — `71.1,65.7,489.1,139.9],"t":[["파고",479.3,118.4],[` (js/ui/usmap.js:17)
T2953 | 윌리스턴
↳ 문구 — `],"t":[["파고",479.3,118.4],["비즈마크",423.5,118.2],[` (js/ui/usmap.js:17)
T2954 | 사우스다코타
↳ 문구 — `"SD":{"n":` (js/ui/usmap.js:18)
T2955 | 수폴스
↳ 문구 — `19.7,170.7],"b":[365.3,134.3,490.8,218.3],"t":[[` (js/ui/usmap.js:18)
T2956 | 래피드시티
↳ 문구 — `.3,134.3,490.8,218.3],"t":[["수폴스",483.3,194.3],[` (js/ui/usmap.js:18)
T2957 | 피어
↳ 문구 — `"t":[["수폴스",483.3,194.3],["래피드시티",380.7,177.6],[` (js/ui/usmap.js:18)
T2958 | 네브래스카
↳ 문구 — `"NE":{"n":` (js/ui/usmap.js:19)
T2959 | 오마하
↳ 문구 — `35.6,240.6],"b":[361.4,201.0,509.9,275.2],"t":[[` (js/ui/usmap.js:19)
T2960 | 노스플랫
↳ 문구 — `.4,201.0,509.9,275.2],"t":[["오마하",494.6,246.4],[` (js/ui/usmap.js:19)
T2961 | 스코츠블러프
↳ 문구 — `,"t":[["오마하",494.6,246.4],["노스플랫",417.2,247.6],[` (js/ui/usmap.js:19)
T2962 | 캔자스
↳ 문구 — `"KS":{"n":` (js/ui/usmap.js:20)
T2963 | 위치토
↳ 문구 — `56.2,307.9],"b":[389.7,271.9,522.8,343.8],"t":[[` (js/ui/usmap.js:20)
T2964 | 토피카
↳ 문구 — `.7,271.9,522.8,343.8],"t":[["위치토",474.4,328.0],[` (js/ui/usmap.js:20)
T2965 | 도지시티
↳ 문구 — `],"t":[["위치토",474.4,328.0],["토피카",503.4,297.0],[` (js/ui/usmap.js:20)
T2966 | 미네소타
↳ 문구 — `"MN":{"n":` (js/ui/usmap.js:21)
T2967 | 미니애폴리스
↳ 문구 — `522.8,115.4],"b":[479.5,62.2,597.6,195.2],"t":[[` (js/ui/usmap.js:21)
T2968 | 덜루스
↳ 문구 — `,62.2,597.6,195.2],"t":[["미니애폴리스",541.8,161.0],[` (js/ui/usmap.js:21)
T2969 | 버미지
↳ 문구 — `t":[["미니애폴리스",541.8,161.0],["덜루스",554.9,119.5],[` (js/ui/usmap.js:21)
T2970 | 아이오와
↳ 문구 — `"IA":{"n":` (js/ui/usmap.js:22)
T2971 | 디모인
↳ 문구 — `41.5,229.0],"b":[487.5,193.3,595.5,264.7],"t":[[` (js/ui/usmap.js:22)
T2972 | 시더래피즈
↳ 문구 — `.5,193.3,595.5,264.7],"t":[["디모인",538.1,238.4],[` (js/ui/usmap.js:22)
T2973 | 수시티
↳ 문구 — `"t":[["디모인",538.1,238.4],["시더래피즈",570.5,228.3],[` (js/ui/usmap.js:22)
T2974 | 미주리
↳ 문구 — `"MO":{"n":` (js/ui/usmap.js:23)
T2975 | 세인트루이스
↳ 문구 — `57.9,311.8],"b":[502.0,259.6,621.8,364.0],"t":[[` (js/ui/usmap.js:23)
T2976 | 캔자스시티
↳ 문구 — `259.6,621.8,364.0],"t":[["세인트루이스",595.4,303.8],[` (js/ui/usmap.js:23)
T2977 | 스프링필드
↳ 문구 — `:[["세인트루이스",595.4,303.8],["캔자스시티",525.1,295.6],[` (js/ui/usmap.js:23)
T2978 | 위스콘신
↳ 문구 — `"WI":{"n":` (js/ui/usmap.js:24)
T2979 | 밀워키
↳ 문구 — `94.6,161.6],"b":[547.5,114.6,641.8,215.4],"t":[[` (js/ui/usmap.js:24)
T2980 | 그린베이
↳ 문구 — `.5,114.6,641.8,215.4],"t":[["밀워키",629.0,200.3],[` (js/ui/usmap.js:24)
T2981 | 오클레어
↳ 문구 — `,"t":[["밀워키",629.0,200.3],["그린베이",626.2,166.9],[` (js/ui/usmap.js:24)
T2982 | 일리노이
↳ 문구 — `"IL":{"n":` (js/ui/usmap.js:25)
T2983 | 시카고
↳ 문구 — `11.0,267.7],"b":[575.1,212.4,646.8,340.1],"t":[[` (js/ui/usmap.js:25)
T2984 | 스프링필드
↳ 문구 — `.1,212.4,646.8,340.1],"t":[["시카고",635.4,227.0],[` (js/ui/usmap.js:25)
T2985 | 카본데일
↳ 문구 — `"t":[["시카고",635.4,227.0],["스프링필드",607.6,276.6],[` (js/ui/usmap.js:25)
T2986 | 인디애나
↳ 문구 — `"IN":{"n":` (js/ui/usmap.js:26)
T2987 | 인디애나폴리스
↳ 문구 — `67.7,272.1],"b":[638.0,223.9,693.7,320.2],"t":[[` (js/ui/usmap.js:26)
T2988 | 포트웨인
↳ 문구 — `23.9,693.7,320.2],"t":[["인디애나폴리스",667.7,271.7],[` (js/ui/usmap.js:26)
T2989 | 에번즈빌
↳ 문구 — `:[["인디애나폴리스",667.7,271.7],["포트웨인",681.8,240.0],[` (js/ui/usmap.js:26)
T2990 | 미시간
↳ 문구 — `"MI":{"n":` (js/ui/usmap.js:27)
T2991 | 디트로이트
↳ 문구 — `684.4,199.1],"b":[585.3,84.4,721.5,227.6],"t":[[` (js/ui/usmap.js:27)
T2992 | 그랜드래피즈
↳ 문구 — `3,84.4,721.5,227.6],"t":[["디트로이트",710.5,206.5],[` (js/ui/usmap.js:27)
T2993 | 마켓
↳ 문구 — `:[["디트로이트",710.5,206.5],["그랜드래피즈",668.2,198.3],[` (js/ui/usmap.js:27)
T2994 | 오하이오
↳ 문구 — `"OH":{"n":` (js/ui/usmap.js:28)
T2995 | 콜럼버스
↳ 문구 — `20.9,257.6],"b":[685.8,209.0,761.1,294.8],"t":[[` (js/ui/usmap.js:28)
T2996 | 클리블랜드
↳ 문구 — `8,209.0,761.1,294.8],"t":[["콜럼버스",721.4,260.9],[` (js/ui/usmap.js:28)
T2997 | 신시내티
↳ 문구 — `t":[["콜럼버스",721.4,260.9],["클리블랜드",738.6,225.1],[` (js/ui/usmap.js:28)
T2998 | 텍사스
↳ 문구 — `"TX":{"n":` (js/ui/usmap.js:29)
T2999 | 휴스턴
↳ 문구 — `53.8,482.4],"b":[294.3,350.7,546.1,597.6],"t":[[` (js/ui/usmap.js:29)
T3000 | 댈러스
↳ 문구 — `.3,350.7,546.1,597.6],"t":[["휴스턴",510.4,508.3],[` (js/ui/usmap.js:29)
T3001 | 엘패소
↳ 문구 — `],"t":[["휴스턴",510.4,508.3],["댈러스",482.9,440.5],[` (js/ui/usmap.js:29)
T3002 | 오클라호마
↳ 문구 — `"OK":{"n":` (js/ui/usmap.js:30)
T3003 | 오클라호마시티
↳ 문구 — `75.1,377.6],"b":[371.6,339.4,526.8,421.2],"t":[[` (js/ui/usmap.js:30)
T3004 | 털사
↳ 문구 — `39.4,526.8,421.2],"t":[["오클라호마시티",470.2,378.8],[` (js/ui/usmap.js:30)
T3005 | 로턴
↳ 문구 — `t":[["오클라호마시티",470.2,378.8],["털사",498.2,363.5],[` (js/ui/usmap.js:30)
T3006 | 아칸소
↳ 문구 — `"AR":{"n":` (js/ui/usmap.js:31)
T3007 | 리틀록
↳ 문구 — `62.3,387.9],"b":[523.0,352.2,613.7,434.7],"t":[[` (js/ui/usmap.js:31)
T3008 | 페이엣빌
↳ 문구 — `.0,352.2,613.7,434.7],"t":[["리틀록",566.6,394.2],[` (js/ui/usmap.js:31)
T3009 | 존즈버러
↳ 문구 — `,"t":[["리틀록",566.6,394.2],["페이엣빌",532.6,366.5],[` (js/ui/usmap.js:31)
T3010 | 루이지애나
↳ 문구 — `"LA":{"n":` (js/ui/usmap.js:32)
T3011 | 뉴올리언스
↳ 문구 — `62.1,457.2],"b":[535.0,433.1,636.6,523.6],"t":[[` (js/ui/usmap.js:32)
T3012 | 배턴루지
↳ 문구 — `,433.1,636.6,523.6],"t":[["뉴올리언스",613.8,500.7],[` (js/ui/usmap.js:32)
T3013 | 슈리브포트
↳ 문구 — `t":[["뉴올리언스",613.8,500.7],["배턴루지",591.9,491.2],[` (js/ui/usmap.js:32)
T3014 | 미시시피
↳ 문구 — `"MS":{"n":` (js/ui/usmap.js:33)
T3015 | 잭슨
↳ 문구 — `16.5,432.3],"b":[582.2,384.0,646.5,495.4],"t":[[` (js/ui/usmap.js:33)
T3016 | 걸프포트
↳ 문구 — `2.2,384.0,646.5,495.4],"t":[["잭슨",609.0,448.1],[` (js/ui/usmap.js:33)
T3017 | 투펄로
↳ 문구 — `],"t":[["잭슨",609.0,448.1],["걸프포트",632.8,488.7],[` (js/ui/usmap.js:33)
T3018 | 앨라배마
↳ 문구 — `"AL":{"n":` (js/ui/usmap.js:34)
T3019 | 버밍햄
↳ 문구 — `73.9,439.6],"b":[641.6,379.7,710.8,492.0],"t":[[` (js/ui/usmap.js:34)
T3020 | 모빌
↳ 문구 — `.6,379.7,710.8,492.0],"t":[["버밍햄",670.6,415.3],[` (js/ui/usmap.js:34)
T3021 | 헌츠빌
↳ 문구 — `0],"t":[["버밍햄",670.6,415.3],["모빌",652.5,480.3],[` (js/ui/usmap.js:34)
T3022 | 플로리다
↳ 문구 — `"FL":{"n":` (js/ui/usmap.js:35)
T3023 | 마이애미
↳ 문구 — `85.8,520.5],"b":[660.3,464.9,824.0,604.2],"t":[[` (js/ui/usmap.js:35)
T3024 | 올랜도
↳ 문구 — `3,464.9,824.0,604.2],"t":[["마이애미",819.4,572.2],[` (js/ui/usmap.js:35)
T3025 | 탤러해시
↳ 문구 — `,"t":[["마이애미",819.4,572.2],["올랜도",788.9,514.5],[` (js/ui/usmap.js:35)
T3026 | 조지아
↳ 문구 — `"GA":{"n":` (js/ui/usmap.js:36)
T3027 | 애틀랜타
↳ 문구 — `44.6,438.5],"b":[689.2,373.7,786.9,476.0],"t":[[` (js/ui/usmap.js:36)
T3028 | 서배너
↳ 문구 — `2,373.7,786.9,476.0],"t":[["애틀랜타",714.9,405.1],[` (js/ui/usmap.js:36)
T3029 | 올버니
↳ 문구 — `,"t":[["애틀랜타",714.9,405.1],["서배너",779.1,434.6],[` (js/ui/usmap.js:36)
T3030 | 사우스캐롤라이나
↳ 문구 — `"SC":{"n":` (js/ui/usmap.js:37)
T3031 | 컬럼비아
↳ 문구 — `86.3,395.0],"b":[731.6,364.7,822.8,434.6],"t":[[` (js/ui/usmap.js:37)
T3032 | 찰스턴
↳ 문구 — `6,364.7,822.8,434.6],"t":[["컬럼비아",776.3,390.7],[` (js/ui/usmap.js:37)
T3033 | 그린빌
↳ 문구 — `,"t":[["컬럼비아",776.3,390.7],["찰스턴",798.8,413.6],[` (js/ui/usmap.js:37)
T3034 | 노스캐롤라이나
↳ 문구 — `"NC":{"n":` (js/ui/usmap.js:38)
T3035 | 샬럿
↳ 문구 — `16.5,351.0],"b":[712.6,315.9,868.4,386.1],"t":[[` (js/ui/usmap.js:38)
T3036 | 롤리
↳ 문구 — `2.6,315.9,868.4,386.1],"t":[["샬럿",775.3,361.9],[` (js/ui/usmap.js:38)
T3037 | 애슈빌
↳ 문구 — `.1],"t":[["샬럿",775.3,361.9],["롤리",812.9,343.1],[` (js/ui/usmap.js:38)
T3038 | 테네시
↳ 문구 — `"TN":{"n":` (js/ui/usmap.js:39)
T3039 | 내슈빌
↳ 문구 — `79.4,361.8],"b":[602.8,333.4,756.0,386.7],"t":[[` (js/ui/usmap.js:39)
T3040 | 멤피스
↳ 문구 — `.8,333.4,756.0,386.7],"t":[["내슈빌",665.1,355.1],[` (js/ui/usmap.js:39)
T3041 | 녹스빌
↳ 문구 — `],"t":[["내슈빌",665.1,355.1],["멤피스",610.1,382.7],[` (js/ui/usmap.js:39)
T3042 | 켄터키
↳ 문구 — `"KY":{"n":` (js/ui/usmap.js:40)
T3043 | 루이빌
↳ 문구 — `03.7,315.0],"b":[616.9,283.2,747.1,351.3],"t":[[` (js/ui/usmap.js:40)
T3044 | 렉싱턴
↳ 문구 — `.9,283.2,747.1,351.3],"t":[["루이빌",679.7,307.8],[` (js/ui/usmap.js:40)
T3045 | 퍼두커
↳ 문구 — `],"t":[["루이빌",679.7,307.8],["렉싱턴",701.0,307.9],[` (js/ui/usmap.js:40)
T3046 | 버지니아
↳ 문구 — `"VA":{"n":` (js/ui/usmap.js:41)
T3047 | 리치먼드
↳ 문구 — `07.8,301.6],"b":[719.8,259.1,862.5,338.7],"t":[[` (js/ui/usmap.js:41)
T3048 | 노퍽
↳ 문구 — `8,259.1,862.5,338.7],"t":[["리치먼드",826.6,299.4],[` (js/ui/usmap.js:41)
T3049 | 로어노크
↳ 문구 — `],"t":[["리치먼드",826.6,299.4],["노퍽",847.1,311.4],[` (js/ui/usmap.js:41)
T3050 | 웨스트버지니아
↳ 문구 — `"WV":{"n":` (js/ui/usmap.js:42)
T3051 | 찰스턴
↳ 문구 — `62.8,287.7],"b":[733.2,239.2,813.9,320.1],"t":[[` (js/ui/usmap.js:42)
T3052 | 모건타운
↳ 문구 — `.2,239.2,813.9,320.1],"t":[["찰스턴",750.3,293.9],[` (js/ui/usmap.js:42)
T3053 | 베클리
↳ 문구 — `,"t":[["찰스턴",750.3,293.9],["모건타운",774.5,261.0],[` (js/ui/usmap.js:42)
T3054 | 메릴랜드
↳ 문구 — `"MD":{"n":` (js/ui/usmap.js:43)
T3055 | 볼티모어
↳ 문구 — `25.7,256.8],"b":[782.3,244.6,863.7,285.3],"t":[[` (js/ui/usmap.js:43)
T3056 | 프레더릭
↳ 문구 — `3,244.6,863.7,285.3],"t":[["볼티모어",832.6,256.4],[` (js/ui/usmap.js:43)
T3057 | 솔즈베리
↳ 문구 — `"t":[["볼티모어",832.6,256.4],["프레더릭",818.6,256.4],[` (js/ui/usmap.js:43)
T3058 | 델라웨어
↳ 문구 — `"DE":{"n":` (js/ui/usmap.js:44)
T3059 | 윌밍턴
↳ 문구 — `56.2,266.2],"b":[844.9,241.2,863.7,272.5],"t":[[` (js/ui/usmap.js:44)
T3060 | 도버
↳ 문구 — `.9,241.2,863.7,272.5],"t":[["윌밍턴",848.4,243.9],[` (js/ui/usmap.js:44)
T3061 | 조지타운
↳ 문구 — `5],"t":[["윌밍턴",848.4,243.9],["도버",852.1,256.2],[` (js/ui/usmap.js:44)
T3062 | 펜실베이니아
↳ 문구 — `"PA":{"n":` (js/ui/usmap.js:45)
T3063 | 필라델피아
↳ 문구 — `04.9,226.0],"b":[756.1,192.1,860.6,259.9],"t":[[` (js/ui/usmap.js:45)
T3064 | 피츠버그
↳ 문구 — `,192.1,860.6,259.9],"t":[["필라델피아",852.5,236.0],[` (js/ui/usmap.js:45)
T3065 | 스크랜턴
↳ 문구 — `t":[["필라델피아",852.5,236.0],["피츠버그",770.6,242.2],[` (js/ui/usmap.js:45)
T3066 | 뉴저지
↳ 문구 — `"NJ":{"n":` (js/ui/usmap.js:46)
T3067 | 뉴어크
↳ 문구 — `63.6,240.7],"b":[849.2,204.0,873.2,259.0],"t":[[` (js/ui/usmap.js:46)
T3068 | 트렌턴
↳ 문구 — `.2,204.0,873.2,259.0],"t":[["뉴어크",865.5,216.1],[` (js/ui/usmap.js:46)
T3069 | 애틀랜틱시티
↳ 문구 — `],"t":[["뉴어크",865.5,216.1],["트렌턴",860.7,229.4],[` (js/ui/usmap.js:46)
T3070 | 뉴욕
↳ 문구 — `"NY":{"n":` (js/ui/usmap.js:47)
T3071 | 뉴욕시
↳ 문구 — `44.3,165.2],"b":[767.5,117.8,903.1,219.3],"t":[[` (js/ui/usmap.js:47)
T3072 | 버펄로
↳ 문구 — `.5,117.8,903.1,219.3],"t":[["뉴욕시",869.9,212.5],[` (js/ui/usmap.js:47)
T3073 | 올버니
↳ 문구 — `],"t":[["뉴욕시",869.9,212.5],["버펄로",781.6,183.4],[` (js/ui/usmap.js:47)
T3074 | 코네티컷
↳ 문구 — `"CT":{"n":` (js/ui/usmap.js:48)
T3075 | 하트퍼드
↳ 문구 — `88.8,189.1],"b":[871.2,178.0,902.2,208.3],"t":[[` (js/ui/usmap.js:48)
T3076 | 뉴헤이븐
↳ 문구 — `2,178.0,902.2,208.3],"t":[["하트퍼드",885.7,187.2],[` (js/ui/usmap.js:48)
T3077 | 노리치
↳ 문구 — `"t":[["하트퍼드",885.7,187.2],["뉴헤이븐",884.0,197.3],[` (js/ui/usmap.js:48)
T3078 | 로드아일랜드
↳ 문구 — `"RI":{"n":` (js/ui/usmap.js:49)
T3079 | 프로비던스
↳ 문구 — `03.2,180.7],"b":[898.8,176.0,912.8,196.0],"t":[[` (js/ui/usmap.js:49)
T3080 | 뉴포트
↳ 문구 — `,176.0,912.8,196.0],"t":[["프로비던스",905.5,180.5],[` (js/ui/usmap.js:49)
T3081 | 웨스털리
↳ 문구 — `"t":[["프로비던스",905.5,180.5],["뉴포트",907.3,185.4],[` (js/ui/usmap.js:49)
T3082 | 매사추세츠
↳ 문구 — `"MA":{"n":` (js/ui/usmap.js:50)
T3083 | 보스턴
↳ 문구 — `97.0,170.1],"b":[871.0,154.8,933.0,189.2],"t":[[` (js/ui/usmap.js:50)
T3084 | 우스터
↳ 문구 — `.0,154.8,933.0,189.2],"t":[["보스턴",907.2,167.5],[` (js/ui/usmap.js:50)
T3085 | 스프링필드
↳ 문구 — `],"t":[["보스턴",907.2,167.5],["우스터",897.3,172.5],[` (js/ui/usmap.js:50)
T3086 | 버몬트
↳ 문구 — `"VT":{"n":` (js/ui/usmap.js:51)
T3087 | 벌링턴
↳ 문구 — `71.7,137.1],"b":[857.6,110.5,887.9,167.6],"t":[[` (js/ui/usmap.js:51)
T3088 | 몬트필리어
↳ 문구 — `.6,110.5,887.9,167.6],"t":[["벌링턴",864.3,129.1],[` (js/ui/usmap.js:51)
T3089 | 러틀랜드
↳ 문구 — `"t":[["벌링턴",864.3,129.1],["몬트필리어",873.6,131.4],[` (js/ui/usmap.js:51)
T3090 | 뉴햄프셔
↳ 문구 — `"NH":{"n":` (js/ui/usmap.js:52)
T3091 | 맨체스터
↳ 문구 — `93.4,150.2],"b":[880.6,102.4,910.2,164.8],"t":[[` (js/ui/usmap.js:52)
T3092 | 콩코드
↳ 문구 — `6,102.4,910.2,164.8],"t":[["맨체스터",898.5,154.9],[` (js/ui/usmap.js:52)
T3093 | 벌린
↳ 문구 — `,"t":[["맨체스터",898.5,154.9],["콩코드",893.9,146.4],[` (js/ui/usmap.js:52)
T3094 | 메인
↳ 문구 — `"ME":{"n":` (js/ui/usmap.js:53)
T3095 | 포틀랜드
↳ 문구 — `[921.8,91.0],"b":[890.9,45.8,957.1,150.1],"t":[[` (js/ui/usmap.js:53)
T3096 | 뱅고어
↳ 문구 — `.9,45.8,957.1,150.1],"t":[["포틀랜드",911.0,134.3],[` (js/ui/usmap.js:53)
T3097 | 카리부
↳ 문구 — `,"t":[["포틀랜드",911.0,134.3],["뱅고어",929.5,103.5],[` (js/ui/usmap.js:53)

## js/ui/warMap.js
_기타 게임 문구_

T3098 | <div class="lzFull"><header class="kHead"><button class="psBack" data-back aria-label="로비로">${CHEV(-1)}<span>로비</span></button><b>작전 지도</b><span class="kSub" id="wmSub"></span><div id="wmWallet"></div><button class="wmHelp" data-help hidden>안내</button></header>\n    <div class="wmMap"><svg viewBox="${FULL.join(' ')}" preserveAspectRatio="xMidYMid meet"><defs></defs><g class="wmS"></g><g class="wmN"></g><g class="wmL"></g><g class="wmC"></g></svg><button class="wmOut" data-out hidden>전체 지도</button><div class="wmHint">주를 눌러 작전 지역을 고르세요</div><div class="wmOrd" hidden></div><div class="wmFoot" hidden></div></div>\n    <aside class="wmSide"></aside></div>
↳ 화면 문구 — `root.innerHTML =` (js/ui/warMap.js:21)
T3099 | <text class="wmPc${L.atk ? ' atk' : ''}" data-p="${k}" x="${STATES[k].c[0]}" y="${STATES[k].c[1] + 14}">${L.atk ? '방어 ' : ''}${Math.floor(v)}%</text>
↳ 문구 — `sm') || L.atk)) t.insertAdjacentHTML('afterend',` (js/ui/warMap.js:57)
T3100 | <div><small>승전</small><b>전 지역 해방</b></div><p>새 전쟁까지 ${leftText(W.win + 3 * 864e5 - now)}</p>
↳ 화면 문구 — `ordEl.innerHTML = W.win ?` (js/ui/warMap.js:60)
T3101 | <div><small>주요 명령</small><b>${orderText(m)}</b><span>${orderNum(m, war)}</span></div><u><i style="width:${orderPct(m, war)}%"></i></u><p>${leftText(m.end - now)} 남음<em>${TOK}${m.r}</em></p>
↳ 문구 — `: m.k ?` (js/ui/warMap.js:61)
T3102 | <ul><li class="own">해방</li><li class="front">전선</li><li class="atk">방어전</li><li class="lock">보급선 없음</li></ul>${l ? `<p><b>속보</b>${newsText(l)}<small>${agoText(now - l.t)}</small></p>` : ''}
↳ 화면 문구 — `footEl.innerHTML =` (js/ui/warMap.js:64)
T3103 | <div class="wmWar atk"><p><b>방어도 ${pc(L.atk.pct)}%</b><span>${leftText(L.atk.left)} 남음</span></p><u><i style="width:${L.atk.pct}%"></i></u><u class="tm"><i style="width:${L.atk.time}%"></i></u><small>시간 안에 100%를 채우지 못하면 이 주를 잃습니다</small></div>
↳ 문구 — `if (L.atk) return` (js/ui/warMap.js:76)
T3104 | <div class="wmWar"><p><b>해방도 ${pc(L.pct)}%</b><span>${L.siege ? '포위됨 · 저항 멈춤' : `적 저항 -${L.res}%/시간`}</span></p><u><i style="width:${L.pct}%"></i></u><small>점령 규모 ${TIER_NAME[L.tier]} · 오늘 ${L.today > 0 ? '+' + pc(L.today) + '%' : '기여 없음'} · 성공한 임무 ${L.n}</small></div>
↳ 문구 — `return` (js/ui/warMap.js:77)
T3105 | <b>본거지</b><p>모든 보급이 시작되는 곳입니다. 적이 공격하지 못합니다.</p>
↳ 문구 — `const why = L.home ?` (js/ui/warMap.js:82)
T3106 | <b>해방됨</b><p>${L.since ? agoText(now - L.since) + ' 해방했습니다. ' : ''}지금은 싸울 적이 없습니다.</p>
↳ 문구 — `p>모든 보급이 시작되는 곳입니다. 적이 공격하지 못합니다.</p>' : L.own ?` (js/ui/warMap.js:82)
T3107 | <b>보급선 없음</b><p>이웃한 주를 먼저 해방해야 출격할 수 있습니다.<br>이웃: ${NEAR[st].map(k => STATES[k].n).join(' · ')}</p>
↳ 문구 — `since) + ' 해방했습니다. ' : ''}지금은 싸울 적이 없습니다.</p>' :` (js/ui/warMap.js:82)
T3108 | <div class="wmShut ${L.own ? 'own' : 'lock'}">${why}</div><div class="wmOp"><div class="wmOpH"><b>${F.length ? '싸울 수 있는 곳' : '모든 주를 해방했습니다. 다음 전쟁을 기다립니다.'}</b></div><div class="wmFronts">${F.map(x => `<button data-st2="${x.st}" class="${x.atk ? 'atk' : ''}"><b>${STATES[x.st].n}</b><em>${x.atk ? '방어 ' + pc(x.atk.pct) : pc(x.pct)}%</em><u><i style="width:${x.atk ? x.atk.pct : x.pct}%"></i></u></button>`).join('')}</div></div>
↳ 화면 문구 — `side.innerHTML = topBar(L) +` (js/ui/warMap.js:83)
T3109 | <div class="wmTop"><button data-step="-1" aria-label="앞 주">${CHEV(-1)}</button><div><b>${S.n}</b><small>${REGIONS[S.r]} · ${ENVS[S.e]} · 마친 작전 ${eco.opsDone(st)}</small></div><button data-step="1" aria-label="다음 주">${CHEV(1)}</button></div>
↳ 문구 — `t topBar = (L) => { const S = STATES[st]; return` (js/ui/warMap.js:85)
T3110 | 함께 할 임무를 고르면 그 지역에서 방이 열립니다
↳ 화면 문구 — `root.querySelector('#wmSub').textContent = mp ?` (js/ui/warMap.js:88)
T3111 | 세계 수호
↳ 화면 문구 — `xtContent = mp ? '함께 할 임무를 고르면 그 지역에서 방이 열립니다' :` (js/ui/warMap.js:88)
T3112 | <div class="wmDiff"><div class="wmNs">${DIFFS.slice(1).map(d => `<button class="${d.n === diff ? 'sel' : ''}" data-d="${d.n}" style="--h:${Math.round(128 - (d.n - 1) * 14)}">${d.n}</button>`).join('')}</div><p><b>${diff} ${D.name}</b><span>보상 ×${DIFF_MUL[diff]}</span><span>부가 목표 ${D.sites}</span><span>증원 ${D.lives}</span><span>${Math.round(D.time / 60)}분</span>${L ? `<span class="wmImp">${L.atk ? '방어' : '해방'} +${pc(gain)}%</span>` : ''}</p><div class="wmKinds">${Object.keys(KIND_NAME).map(x => `<i class="${D.kinds.has(x) ? 'on' : ''}">${KIND_NAME[x]}${x === 'giga' && D.gigaN > 1 ? ` ×${D.gigaN}` : ''}</i>`).join('')}</div></div>
↳ 문구 — `+` (js/ui/warMap.js:93)
T3113 | <div class="wmOp"><div class="wmOpH"><b>${O.name}</b><small>임무 ${k} / ${q.n} 완료</small></div>${O.mods.length ? `<div class="wmMods">${O.mods.map(m => `<span><b>${MODS[m].name}</b>${MODS[m].desc}</span>`).join('')}</div>` : ''}
↳ 문구 — `+` (js/ui/warMap.js:95)
T3114 | <div class="wmGo"><p><span>${TOK}${D.tok.slice(0, q.n).map((t, i) => `<b class="${i < k ? 'past' : i === k ? '' : 'next'}">+${t}</b>`).join('')}</span><small>${q.n > 1 ? '임무를 이어서 깰수록 많아짐<br>' : ''}작전 완료 코인 +${opBonus(diff)}</small></p><button data-go>${mp ? '이 임무로 방 만들기' : '강하 지점 고르기'}</button></div>
↳ 문구 — `+` (js/ui/warMap.js:97)

## js/ui/warNews.js
_기타 게임 문구_

T3115 | 워커
↳ 문구 — `TES[st]?.n || '', kind = (k) => k === 'walker' ?` (js/ui/warNews.js:9)
T3116 | ${KIND_NAME[k] || ''} 워커
↳ 문구 — `?.n || '', kind = (k) => k === 'walker' ? '워커' :` (js/ui/warNews.js:9)
T3117 | 곧 끝남
↳ 문구 — `if (ms <= 0) return` (js/ui/warNews.js:13)
T3118 | ${d}일 ${h}시간
↳ 문구 — `return d ?` (js/ui/warNews.js:15)
T3119 | ${h}시간 ${m}분
↳ 문구 — `return d ? '${d}일 ${h}시간' : h ?` (js/ui/warNews.js:15)
T3120 | ${Math.max(1, m)}분
↳ 문구 — `return d ? '${d}일 ${h}시간' : h ? '${h}시간 ${m}분' :` (js/ui/warNews.js:15)
T3121 | 방금
↳ 문구 — `export const agoText = (ms) => ms < 90e3 ?` (js/ui/warNews.js:17)
T3122 | ${Math.round(ms / 60e3)}분 전
↳ 문구 — `agoText = (ms) => ms < 90e3 ? '방금' : ms < HOUR ?` (js/ui/warNews.js:17)
T3123 | ${Math.floor(ms / HOUR)}시간 전
↳ 문구 — `OUR ? '${Math.round(ms / 60e3)}분 전' : ms < DAY ?` (js/ui/warNews.js:17)
T3124 | ${Math.floor(ms / DAY)}일 전
↳ 문구 — `전' : ms < DAY ? '${Math.floor(ms / HOUR)}시간 전' :` (js/ui/warNews.js:17)
T3125 | ${name(m.a)} 해방
↳ 문구 — `return m.k === 'lib' ?` (js/ui/warNews.js:20)
T3126 | ${kind(m.a)} ${num(m.g)}마리 처치
↳ 문구 — `=== 'lib' ? '${name(m.a)} 해방' : m.k === 'kill' ?` (js/ui/warNews.js:20)
T3127 | 난이도 ${m.a} 이상 임무 ${m.g}회 성공
↳ 문구 — `${kind(m.a)} ${num(m.g)}마리 처치' : m.k === 'mis' ?` (js/ui/warNews.js:20)
T3128 | ${REGIONS[m.a] || ''}에서 임무 ${m.g}회 성공
↳ 문구 — ` '난이도 ${m.a} 이상 임무 ${m.g}회 성공' : m.k === 'reg' ?` (js/ui/warNews.js:20)
T3129 | 샘플 ${num(m.g)}개 확보
↳ 문구 — `S[m.a] || ''}에서 임무 ${m.g}회 성공' : m.k === 'smp' ?` (js/ui/warNews.js:20)
T3130 | 다음 명령 대기
↳ 문구 — `g}회 성공' : m.k === 'smp' ? '샘플 ${num(m.g)}개 확보' :` (js/ui/warNews.js:20)
T3131 | ${name(m.a)}의 감염체 거점을 무너뜨리고 보급선을 연결합니다. 모든 대원의 해방도를 이곳에 모으세요.
↳ 문구 — `return m.k === 'lib' ?` (js/ui/warNews.js:23)
T3132 | ${kind(m.a)} 무리가 전선 곳곳에서 불어나고 있습니다. 어느 주에서 잡아도 모두 셈합니다.
↳ 문구 — `: m.k === 'kill' ?` (js/ui/warNews.js:24)
T3133 | 적 주력을 흔들려면 위험한 곳을 쳐야 합니다. 난이도 ${m.a} 이상이면 어느 주든 셈합니다.
↳ 문구 — `: m.k === 'mis' ?` (js/ui/warNews.js:25)
T3134 | ${REGIONS[m.a] || ''} 전선이 밀리고 있습니다. 이 권역의 주에서 임무를 성공시키세요.
↳ 문구 — `: m.k === 'reg' ?` (js/ui/warNews.js:26)
T3135 | 연구소가 새 시료를 기다립니다. 샘플은 줍고 탈출까지 성공해야 셈합니다.
↳ 문구 — `: m.k === 'smp' ?` (js/ui/warNews.js:27)
T3136 | 제${l.x || 1}차 해방 전쟁 개시
↳ 문구 — `war: (l) =>` (js/ui/warNews.js:32)
T3137 | ${name(l.st)} 해방 — 전선이 넓어졌습니다
↳ 문구 — `ar: (l) => '제${l.x || 1}차 해방 전쟁 개시', lib: (l) =>` (js/ui/warNews.js:32)
T3138 | ${name(l.st)} 함락 — 해방도 절반에서 다시 시작합니다
↳ 문구 — `=> '${name(l.st)} 해방 — 전선이 넓어졌습니다', lost: (l) =>` (js/ui/warNews.js:32)
T3139 | ${name(l.st)}에 감염체 대규모 접근 — 방어전 시작
↳ 문구 — `atk: (l) =>` (js/ui/warNews.js:33)
T3140 | ${name(l.st)} 방어 성공
↳ 문구 — `${name(l.st)}에 감염체 대규모 접근 — 방어전 시작', def: (l) =>` (js/ui/warNews.js:33)
T3141 | 주요 명령 완수
↳ 문구 — `', def: (l) => '${name(l.st)} 방어 성공', mok: () =>` (js/ui/warNews.js:33)
T3142 | 주요 명령 실패
↳ 문구 — `l.st)} 방어 성공', mok: () => '주요 명령 완수', mof: () =>` (js/ui/warNews.js:33)
T3143 | 전 지역 해방 — 전쟁에서 이겼습니다
↳ 문구 — `=> '주요 명령 완수', mof: () => '주요 명령 실패', win: () =>` (js/ui/warNews.js:33)
T3144 | <header><b>해방 전쟁</b><small>${war.state === 'offline' ? '오프라인' : `오늘 참전 ${Math.max(W.day.n, 0)}명`}</small></header><div class="wcAll"><b>${T.free}<small> / ${T.all} 해방</small></b><u><i style="width:${T.free / T.all * 100}%"></i></u></div>
↳ 문구 — `const h =` (js/ui/warNews.js:49)
T3145 | <div class="wcDef"><small>방어전</small><b>${name(A.st)}</b><em>${pc(A.atk.pct)}%</em><u><i style="width:${A.atk.pct}%"></i></u><p>${leftText(A.atk.left)} 안에 막아야 합니다</p></div>
↳ 문구 — `+ (A ?` (js/ui/warNews.js:50)
T3146 | <div class="wcOrd"><small>주요 명령</small><b>${orderText(m)}</b><u><i style="width:${orderPct(m, war)}%"></i></u><p><span>${orderNum(m, war)}</span><span>${leftText(m.end - now)} 남음</span>${TOK(m.r)}</p></div>
↳ 문구 — `+ (m.k && !W.win ?` (js/ui/warNews.js:51)
T3147 | 해방 전쟁
↳ 문구 — `show(first ?` (js/ui/warNews.js:75)
T3148 | 전황 보고
↳ 문구 — `show(first ? '해방 전쟁' :` (js/ui/warNews.js:75)
T3149 | 제${W.w}차 해방 전쟁 · ${T.free} / ${T.all} 해방
↳ 문구 — `show(first ? '해방 전쟁' : '전황 보고',` (js/ui/warNews.js:75)
T3150 | <p class="wbLead">미국 전역이 감염체에게 넘어갔습니다. 세계 수호 임무를 깨면 그 주의 해방도가 오르고, 모든 대원의 기록이 한 지도에 합쳐집니다.</p>
↳ 문구 — `(first ?` (js/ui/warNews.js:76)
T3151 | <div class="wbGot"><small>주요 명령 완수</small><b>${orderText(g)}</b><span>참여 보상 ${TOK('+' + g.r)}</span></div>
↳ 문구 — `+ got.map(g =>` (js/ui/warNews.js:77)
T3152 | <div class="wbOrd"><small>새 주요 명령</small><b>${orderText(m)}</b><p>${orderDesc(m)}</p><span>${leftText(m.end - now)} 남음 · 이루면 참여한 대원 모두에게 ${TOK(m.r)}</span></div>
↳ 문구 — `+ (fresh ?` (js/ui/warNews.js:79)
T3153 | 닫기
↳ 문구 — `[[` (js/ui/warNews.js:80)
T3154 | 작전 지도 열기
↳ 문구 — `[['닫기'], [` (js/ui/warNews.js:80)
T3155 | 함께 해방하기
↳ 문구 — `[` (js/ui/warNews.js:84)
T3156 | 세계 수호 임무를 성공하면 그 주의 <b>해방도</b>가 오릅니다. 모든 대원의 기록이 합쳐지고, 누구나 같은 지도를 봅니다. 난이도가 높을수록, 특히 작전의 마지막 임무까지 깰수록 많이 오릅니다.
↳ 문구 — `['함께 해방하기',` (js/ui/warNews.js:84)
T3157 | 전선과 보급선
↳ 문구 — `[` (js/ui/warNews.js:85)
T3158 | 해방한 주와 <b>맞닿은 주</b>에만 출격할 수 있습니다. 해방도 100%가 되면 그 주가 해방되고 전선이 이웃 주로 넓어집니다.
↳ 문구 — `['전선과 보급선',` (js/ui/warNews.js:85)
T3159 | 적 저항
↳ 문구 — `[` (js/ui/warNews.js:86)
T3160 | 점령된 주는 시간이 지나면 해방도가 조금씩 줄어듭니다. 이웃한 주를 모두 해방해 <b>포위</b>하면 저항이 멈춥니다.
↳ 문구 — `['적 저항',` (js/ui/warNews.js:86)
T3161 | 방어전
↳ 문구 — `[` (js/ui/warNews.js:87)
T3162 | 적은 해방한 주를 되찾으러 옵니다. <b>제한 시간</b> 안에 그 주의 임무를 깨서 방어도를 채우지 못하면 주를 잃고 해방도 절반에서 다시 시작합니다.
↳ 문구 — `['방어전',` (js/ui/warNews.js:87)
T3163 | 주요 명령
↳ 문구 — `[` (js/ui/warNews.js:88)
T3164 | 모두가 함께 채우는 목표입니다. 기간 안에 이루면, 그동안 임무를 한 번이라도 깬 대원 모두가 <b>미션 토큰</b>을 받습니다.
↳ 문구 — `['주요 명령',` (js/ui/warNews.js:88)
T3165 | 계정
↳ 문구 — `[` (js/ui/warNews.js:89)
T3166 | 로그인한 대원의 임무만 전선에 반영됩니다. 게스트로 깬 임무는 이 기기에 7일 동안 남아 있다가 계정을 만들면 반영됩니다.
↳ 문구 — `['계정',` (js/ui/warNews.js:89)
T3167 | 해방 전쟁 안내
↳ 문구 — `function help(then) { ls.set(K_HELP, 1); show(` (js/ui/warNews.js:91)
T3168 | 모든 대원이 함께 싸우는 하나의 전선
↳ 문구 — `help(then) { ls.set(K_HELP, 1); show('해방 전쟁 안내',` (js/ui/warNews.js:91)
T3169 | 알겠습니다
↳ 문구 — `b>${t}</b><p>${d}</p></li>').join('')}</ol>', [[` (js/ui/warNews.js:91)

## js/weapons/laserGuide.js
_기타 게임 문구_

T3170 | 유도 ${Math.round(-_e.z)}m
↳ 문구 — `const t =` (js/weapons/laserGuide.js:65)

## js/weapons/raidGear.js
_기타 게임 문구_

T3171 | 돌격소총 (소음기)
↳ 이름 — `const RIFLE_S = { ...WEAPONS.rifle, name:` (js/weapons/raidGear.js:11)
T3172 | 소음소총
↳ 짧은 이름 — `= { ...WEAPONS.rifle, name: '돌격소총 (소음기)', short:` (js/weapons/raidGear.js:11)

## js/world/raid/apt.js
_기타 게임 문구_

T3173 | 1층
↳ 문구 — `oors: [0, 3, 6], roof: 9, g: 0, bound: 46, fl: [` (js/world/raid/apt.js:9)
T3174 | 2층
↳ 문구 — ` [0, 3, 6], roof: 9, g: 0, bound: 46, fl: ['1층',` (js/world/raid/apt.js:9)
T3175 | 3층
↳ 문구 — `, 6], roof: 9, g: 0, bound: 46, fl: ['1층', '2층',` (js/world/raid/apt.js:9)
T3176 | 주차장
↳ 문구 — `airs: [S], inner: [[x0, x1, z0, z1]], yardLabel:` (js/world/raid/apt.js:9)
T3177 | ${f + 1}0${i + 1}호
↳ 문구 — ` x0, 'door', { mat: 'metal', style: 'plain', no:` (js/world/raid/apt.js:39)
T3178 | ${no}호 거실
↳ 문구 — `const r1 = room(` (js/world/raid/apt.js:55)
T3179 | ${no}호 안방
↳ 문구 — `, L1, zc, z1, { n: 2, power: 0.36 }), r2 = room(` (js/world/raid/apt.js:55)
T3180 | ${no}호 욕실
↳ 문구 — `Z, z1, { n: 1, dark: 0.45, power: 0.36 }); room(` (js/world/raid/apt.js:55)
T3181 | ${f + 1}층 복도
↳ 문구 — `room(` (js/world/raid/apt.js:58)
T3182 | 바깥 철계단 → 2층 복도 동쪽 끝. 세대 문 네 개가 한 줄로 보임
↳ 설명 — `onst fe = B.escape({ f: 1, zd: z0 + 1.025, desc:` (js/world/raid/apt.js:99)
T3183 | 현관
↳ 이름 — `{ id: 'front', name:` (js/world/raid/apt.js:101)
T3184 | 유리 양문 → 1층 복도 가운데. 계단실 문이 바로 앞
↳ 설명 — `, x: 0, z: z0 - 5, yaw: PI, dx: 0, dz: z0, desc:` (js/world/raid/apt.js:101)
T3185 | 비상문
↳ 이름 — `{ id: 'west', name:` (js/world/raid/apt.js:102)
T3186 | 철문 → 1층 복도 서쪽 끝. 복도 전체가 긴 사선
↳ 설명 — `, z: -4.2, yaw: -PI / 2, dx: x0, dz: -4.2, desc:` (js/world/raid/apt.js:102)
T3187 | 102호 베란다
↳ 이름 — `{ id: 'veranda', name:` (js/world/raid/apt.js:103)
T3188 | 유리문 → 102호 거실로 바로. 세대 하나를 먼저 확보
↳ 설명 — `: vx, z: z1 + 4.5, yaw: 0, dx: vx, dz: z1, desc:` (js/world/raid/apt.js:103)

## js/world/raid/club.js
_기타 게임 문구_

T3189 | 메인 홀
↳ 문구 — `[` (js/world/raid/club.js:17)
T3190 | 로비
↳ 문구 — `[` (js/world/raid/club.js:18)
T3191 | 물품보관소
↳ 문구 — `, -9, 9, 14, 22, { ...AM, n: 3, dark: 0.05 }], [` (js/world/raid/club.js:18)
T3192 | 매표소
↳ 문구 — `4, 22, { ...ST, fl: 'carpetR', w: 'velvet' }], [` (js/world/raid/club.js:18)
T3193 | 흡연실
↳ 문구 — `4, 22, { ...ST, w: 'velvet', fl: 'carpetR' }], [` (js/world/raid/club.js:18)
T3194 | 칵테일 바
↳ 문구 — `2, { ...AM, n: 2, rows: 1, win: { w: 2.2 } }], [` (js/world/raid/club.js:18)
T3195 | 의상실
↳ 문구 — `32, 14, 22, { ...AM, n: 2, win: { w: 2.2 } }], [` (js/world/raid/club.js:18)
T3196 | 바 라운지
↳ 문구 — `[` (js/world/raid/club.js:19)
T3197 | 주방
↳ 문구 — ` -5, 14, { ...AM, n: 3, rows: 2, dark: 0.1 }], [` (js/world/raid/club.js:19)
T3198 | 주류 창고
↳ 문구 — `-14, -5, { ...ST, w: 'wc', fl: 'wcF', n: 3 }], [` (js/world/raid/club.js:19)
T3199 | 테이블석
↳ 문구 — `[` (js/world/raid/club.js:20)
T3200 | 화장실 복도
↳ 문구 — `, 1, 14, 32, 4, 14, { ...PK, n: 3, rows: 2 }], [` (js/world/raid/club.js:20)
T3201 | 남자 화장실
↳ 문구 — `32, 0.6, 4, { ...CR, n: 4, color: 0x70b0ff }], [` (js/world/raid/club.js:20)
T3202 | 여자 화장실
↳ 문구 — `b0ff }], ['남자 화장실', 1, 14, 20.6, -7, 0.6, WC], [` (js/world/raid/club.js:20)
T3203 | 포커룸
↳ 문구 — `, WC], ['여자 화장실', 1, 20.6, 27.6, -7, 0.6, WC], [` (js/world/raid/club.js:20)
T3204 | 경비실
↳ 문구 — ` w: 'velvet', fl: 'carpetR', n: 2, rows: 1 }], [` (js/world/raid/club.js:20)
T3205 | 직원 복도
↳ 문구 — `[` (js/world/raid/club.js:21)
T3206 | 하역장
↳ 문구 — `복도', 1, -32, 32, -17.4, -14, { ...BK, n: 7 }], [` (js/world/raid/club.js:21)
T3207 | 맥주 저장고
↳ 문구 — `n: 7 }], ['하역장', 1, -32, -24, -24, -17.4, BK], [` (js/world/raid/club.js:21)
T3208 | 대기실
↳ 문구 — `고', 1, -24, -14, -24, -17.4, { ...BK, n: 2 }], [` (js/world/raid/club.js:21)
T3209 | 분장실
↳ 문구 — `14, -4, -24, -17.4, { ...ST, fl: 'carpetR' }], [` (js/world/raid/club.js:21)
T3210 | 장비실
↳ 문구 — `4, 5, -24, -17.4, { ...ST, color: 0xffe0c0 }], [` (js/world/raid/club.js:21)
T3211 | 직원 탈의실
↳ 문구 — `, 15, -24, -17.4, { ...BK, n: 2, dark: 0.6 }], [` (js/world/raid/club.js:21)
T3212 | 2층 서쪽 복도
↳ 문구 — `[` (js/world/raid/club.js:23)
T3213 | 2층 서쪽 홀
↳ 문구 — `.4, -14, -14, 14, { ...CR, g: 'ring', n: 5 }], [` (js/world/raid/club.js:23)
T3214 | 2층 동쪽 복도
↳ 문구 — ` -17.4, 10.6, 14, { ...CR, g: 'ring', n: 3 }], [` (js/world/raid/club.js:23)
T3215 | 2층 북쪽 복도
↳ 문구 — `4, 17.4, -14, 14, { ...CR, g: 'ring', n: 5 }], [` (js/world/raid/club.js:23)
T3216 | VIP 1호실
↳ 문구 — `[` (js/world/raid/club.js:24)
T3217 | VIP 2호실
↳ 문구 — `', 2, -32, -17.4, -14, -5.6, { ...VI, n: 3 }], [` (js/world/raid/club.js:24)
T3218 | VIP 3호실
↳ 문구 — `', 2, -32, -17.4, -5.6, 2.6, { ...PK, n: 3 }], [` (js/world/raid/club.js:24)
T3219 | VIP 4호실
↳ 문구 — `[` (js/world/raid/club.js:25)
T3220 | 2층 화장실 복도
↳ 문구 — `IP 4호실', 2, 17.4, 32, 4, 14, { ...PK, n: 3 }], [` (js/world/raid/club.js:25)
T3221 | VIP 5호실
↳ 문구 — `32, 0.6, 4, { ...CR, n: 3, color: 0x70b0ff }], [` (js/world/raid/club.js:25)
T3222 | 회계실
↳ 문구 — `f }], ['VIP 5호실', 2, 17.4, 27.6, -7, 0.6, VI], [` (js/world/raid/club.js:25)
T3223 | 사장실
↳ 문구 — `[` (js/world/raid/club.js:26)
T3224 | 조명 조정실
↳ 문구 — ` w: 2.4, sill: 0.7, head: 2.5, shut: 0.3 } }], [` (js/world/raid/club.js:26)
T3225 | 녹음실
↳ 문구 — `2, { ...ST, fl: 'carpetG', n: 2, dark: 0.6 }], [` (js/world/raid/club.js:26)
T3226 | VIP 휴게실
↳ 문구 — `, 20, 14, 22, { ...VI, fl: 'carpetG', n: 2 }], [` (js/world/raid/club.js:26)
T3227 | 문서실
↳ 문구 — `.PK, win: { w: 2.4, sill: 0.7, head: 2.5 } }], [` (js/world/raid/club.js:26)
T3228 | 직원 숙소
↳ 문구 — `[` (js/world/raid/club.js:27)
T3229 | 2층 창고
↳ 문구 — ` -20, -24, -17.4, { ...ST, win: { w: 1.4 } }], [` (js/world/raid/club.js:27)
T3230 | CCTV실
↳ 문구 — `, -8, -24, -17.4, { ...BK, n: 2, dark: 0.7 }], [` (js/world/raid/club.js:27)
T3231 | 접대실
↳ 문구 — `, -17.4, { ...ST, fl: 'carpetG', dark: 0.5 }], [` (js/world/raid/club.js:27)
T3232 | 세탁실
↳ 문구 — `, 14, -24, -17.4, { ...VI, win: { w: 1.4 } }], [` (js/world/raid/club.js:27)
T3233 | 지하 남쪽 복도
↳ 문구 — `[` (js/world/raid/club.js:29)
T3234 | 지하 중앙 복도
↳ 문구 — `쪽 복도', 0, -32, 32, 10.6, 14, { ...BS, n: 7 }], [` (js/world/raid/club.js:29)
T3235 | 지하 북쪽 복도
↳ 문구 — `중앙 복도', 0, -2, 2, -14, 10.6, { ...BS, n: 4 }], [` (js/world/raid/club.js:29)
T3236 | 지하 동쪽 복도
↳ 문구 — `복도', 0, -32, 32, -17.4, -14, { ...BS, n: 7 }], [` (js/world/raid/club.js:29)
T3237 | 제조실
↳ 문구 — `[` (js/world/raid/club.js:30)
T3238 | 건조실
↳ 문구 — `'wc', fl: 'wcF', n: 3, rows: 2, dark: 0.15 }], [` (js/world/raid/club.js:30)
T3239 | 포장실
↳ 문구 — `2, { ...BS, n: 3, rows: 2, color: 0xffd080 }], [` (js/world/raid/club.js:30)
T3240 | 원료 창고
↳ 문구 — `, 10.6, { ...BS, n: 3, rows: 2, dark: 0.15 }], [` (js/world/raid/club.js:30)
T3241 | 금고실
↳ 문구 — `[` (js/world/raid/club.js:31)
T3242 | 현금 계수실
↳ 문구 — `0, 2, 14, -14, 0.6, { ...BS, n: 2, rows: 2 }], [` (js/world/raid/club.js:31)
T3243 | 전기실
↳ 문구 — `tf', fl: 'lino', n: 3, rows: 2, dark: 0.15 }], [` (js/world/raid/club.js:31)
T3244 | 기계실
↳ 문구 — `'전기실', 0, 27.6, 32, -14, -7, { ...BS, n: 1 }], [` (js/world/raid/club.js:31)
T3245 | 감금실
↳ 문구 — `[` (js/world/raid/club.js:32)
T3246 | 무기고
↳ 문구 — `, -32, -20, -24, -17.4, { ...BS, dark: 0.7 }], [` (js/world/raid/club.js:32)
T3247 | 보일러실
↳ 문구 — `: 0.7 }], ['무기고', 0, -20, -8, -24, -17.4, BS], [` (js/world/raid/club.js:32)
T3248 | 펌프실
↳ 문구 — `8, 8, -24, -17.4, { ...BS, n: 3, dark: 0.6 }], [` (js/world/raid/club.js:32)
T3249 | 지하 창고
↳ 문구 — `27.6, -24, -17.4, { ...BS, n: 3, dark: 0.6 }], [` (js/world/raid/club.js:32)
T3250 | 지하 1층
↳ 문구 — ` [-3.4, 0, 3.4], g: 1, bound: 56, gate: 7, fl: [` (js/world/raid/club.js:58)
T3251 | 1층
↳ 문구 — `0, 3.4], g: 1, bound: 56, gate: 7, fl: ['지하 1층',` (js/world/raid/club.js:58)
T3252 | 2층
↳ 문구 — `], g: 1, bound: 56, gate: 7, fl: ['지하 1층', '1층',` (js/world/raid/club.js:58)
T3253 | 주차장
↳ 문구 — `, gate: 7, fl: ['지하 1층', '1층', '2층'], yardLabel:` (js/world/raid/club.js:58)
T3254 | 감금실
↳ 문구 — `host: (r) => [` (js/world/raid/club.js:67)
T3255 | 펌프실
↳ 문구 — `host: (r) => ['감금실',` (js/world/raid/club.js:67)
T3256 | 2층 창고
↳ 문구 — `host: (r) => ['감금실', '펌프실',` (js/world/raid/club.js:67)
T3257 | 세탁실
↳ 문구 — `host: (r) => ['감금실', '펌프실', '2층 창고',` (js/world/raid/club.js:67)
T3258 | 녹음실
↳ 문구 — `host: (r) => ['감금실', '펌프실', '2층 창고', '세탁실',` (js/world/raid/club.js:67)
T3259 | 메인 홀
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:73)
T3260 | 바 라운지
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:83)
T3261 | 칵테일 바
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:85)
T3262 | 로비
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:87)
T3263 | 물품보관소
↳ 문구 — `ter', -10.6, 18.6, PI / 2, { s: 1 }); along(get(` (js/world/raid/club.js:88)
T3264 | 매표소
↳ 문구 — `}); put(1, 'x:ochair', 11, 16.6, PI); along(get(` (js/world/raid/club.js:89)
T3265 | 의상실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:91)
T3266 | 포커룸
↳ 문구 — `1, 'store/chest', 14.6, -7.6, PI / 2); hang(get(` (js/world/raid/club.js:94)
T3267 | 경비실
↳ 문구 — `8.4, -8.2, PI); desk(1, 26, -8.2, PI); hang(get(` (js/world/raid/club.js:95)
T3268 | 남자 화장실
↳ 문구 — `toilet(get(` (js/world/raid/club.js:96)
T3269 | 여자 화장실
↳ 문구 — `toilet(get('남자 화장실'), 'N', true); toilet(get(` (js/world/raid/club.js:96)
T3270 | 주방
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:98)
T3271 | 주류 창고
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:99)
T3272 | 맥주 저장고
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:100)
T3273 | 분장실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:103)
T3274 | 장비실
↳ 문구 — `{ along(get(` (js/world/raid/club.js:104)
T3275 | 직원 탈의실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:105)
T3276 | VIP 1호실
↳ 문구 — `[[` (js/world/raid/club.js:107)
T3277 | VIP 2호실
↳ 문구 — `[['VIP 1호실', 0x3a1f5c, '#b070ff', 0], [` (js/world/raid/club.js:107)
T3278 | VIP 3호실
↳ 문구 — `0ff', 0], ['VIP 2호실', 0x5d1822, '#ff3b8d', 1], [` (js/world/raid/club.js:107)
T3279 | VIP 4호실
↳ 문구 — `b8d', 1], ['VIP 3호실', 0x1f3a5c, '#4f9aff', 2], [` (js/world/raid/club.js:107)
T3280 | VIP 5호실
↳ 문구 — `aff', 2], ['VIP 4호실', 0x5a1a3a, '#ff3b8d', 0], [` (js/world/raid/club.js:107)
T3281 | 접대실
↳ 문구 — `b8d', 0], ['VIP 5호실', 0x2a2350, '#b070ff', 1], [` (js/world/raid/club.js:107)
T3282 | VIP 휴게실
↳ 문구 — `#b070ff', 1], ['접대실', 0x3a1f3c, '#ff7ab0', 2], [` (js/world/raid/club.js:107)
T3283 | 회계실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:110)
T3284 | 사장실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:111)
T3285 | 조명 조정실
↳ 문구 — `ckT', -3.4, 15.4 + i * 0.64, PI / 2); along(get(` (js/world/raid/club.js:112)
T3286 | 문서실
↳ 문구 — `{ along(get(` (js/world/raid/club.js:114)
T3287 | 문서실
↳ 문구 — `, { a: 0.6, step: 0.56, off: 0.33 }); along(get(` (js/world/raid/club.js:114)
T3288 | 2층 창고
↳ 문구 — `]]) put(2, 'x:pallet', x, z, J(0.1)); along(get(` (js/world/raid/club.js:116)
T3289 | CCTV실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:117)
T3290 | 세탁실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:118)
T3291 | 제조실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:120)
T3292 | 건조실
↳ 문구 — `{ grid(get(` (js/world/raid/club.js:121)
T3293 | 포장실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:122)
T3294 | 금고실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:124)
T3295 | 현금 계수실
↳ 문구 — `{ const c = get(` (js/world/raid/club.js:125)
T3296 | 기계실
↳ 문구 — `, 6 + i * 6.6, 7.2, 0, { r: 1.2 }); } along(get(` (js/world/raid/club.js:126)
T3297 | 무기고
↳ 문구 — `t(0, 'club/lounge', -23, -21.4, 0.6); along(get(` (js/world/raid/club.js:127)
T3298 | VIP 1호실
↳ 문구 — `for (const [n, k] of [[` (js/world/raid/club.js:129)
T3299 | VIP 2호실
↳ 문구 — `for (const [n, k] of [['VIP 1호실', 1], [` (js/world/raid/club.js:129)
T3300 | VIP 3호실
↳ 문구 — `nst [n, k] of [['VIP 1호실', 1], ['VIP 2호실', 2], [` (js/world/raid/club.js:129)
T3301 | VIP 4호실
↳ 문구 — `'VIP 1호실', 1], ['VIP 2호실', 2], ['VIP 3호실', 3], [` (js/world/raid/club.js:129)
T3302 | 지하 남쪽 복도
↳ 문구 — `for (const f of [0, 1, 2]) for (const n of [[` (js/world/raid/club.js:133)
T3303 | 직원 복도
↳ 문구 — `st f of [0, 1, 2]) for (const n of [['지하 남쪽 복도',` (js/world/raid/club.js:133)
T3304 | 2층 북쪽 복도
↳ 문구 — `0, 1, 2]) for (const n of [['지하 남쪽 복도', '직원 복도',` (js/world/raid/club.js:133)
T3305 | 바깥 철계단 → 2층 동쪽 VIP 복도. 홀을 내려다보며 시작
↳ 설명 — `{ f: 2, side: 'E', x: 32, z: 2.3, dz: 2.9, desc:` (js/world/raid/club.js:144)
T3306 | 정문
↳ 이름 — `{ id: 'front', name:` (js/world/raid/club.js:146)
T3307 | 유리 양문 → 로비 → 메인 홀. 2층 난간에서 내려다보임
↳ 설명 — ` '정문', x: 0, z: 30, yaw: 0, dx: 0, dz: 22, desc:` (js/world/raid/club.js:146)
T3308 | 칵테일 바
↳ 이름 — `{ id: 'terrace', name:` (js/world/raid/club.js:147)
T3309 | 동쪽 철 양문 → 칵테일 바 · 테이블석
↳ 설명 — `x: 38, z: 18, yaw: PI / 2, dx: 32, dz: 18, desc:` (js/world/raid/club.js:147)
T3310 | 직원 출입구
↳ 이름 — `{ id: 'staff', name:` (js/world/raid/club.js:148)
T3311 | 철문 → 직원 복도 동쪽 끝. 북쪽 계단과 가까워 지하로 바로 감
↳ 설명 — ` z: -15.7, yaw: PI / 2, dx: 32, dz: -15.7, desc:` (js/world/raid/club.js:148)
T3312 | 하역장
↳ 이름 — `{ id: 'dock', name:` (js/world/raid/club.js:149)
T3313 | 높은 철 양문 → 하역장 · 저장고. 직원 복도 서쪽 끝
↳ 설명 — `x: -28, z: -30, yaw: PI, dx: -28, dz: -24, desc:` (js/world/raid/club.js:149)
T3314 | 주방 뒷문
↳ 이름 — `{ id: 'kitchen', name:` (js/world/raid/club.js:150)
T3315 | 철문 → 주방 → 바 라운지
↳ 설명 — ` z: -9.4, yaw: -PI / 2, dx: -32, dz: -9.4, desc:` (js/world/raid/club.js:150)

## js/world/raid/cold.js
_기타 게임 문구_

T3316 | 1층
↳ 문구 — `ors: [0, 3.4], roof: 6.8, g: 0, bound: 46, fl: [` (js/world/raid/cold.js:7)
T3317 | 2층
↳ 문구 — `[0, 3.4], roof: 6.8, g: 0, bound: 46, fl: ['1층',` (js/world/raid/cold.js:7)
T3318 | 하역 마당
↳ 문구 — `n: [[A, C, z0, c0], [C, 11, z0, c0]], yardLabel:` (js/world/raid/cold.js:7)
T3319 | 냉동실 A
↳ 문구 — `room(` (js/world/raid/cold.js:59)
T3320 | 냉동실 B
↳ 문구 — ` A, z0, c0, { ...ice, n: 3, dark: 0.55 }); room(` (js/world/raid/cold.js:59)
T3321 | 가공장
↳ 문구 — ` A, c1, z1, { ...ice, n: 3, dark: 0.55 }); room(` (js/world/raid/cold.js:59)
T3322 | 상하차장
↳ 문구 — ` C, z0, c0, { ...bay, n: 3, dark: 0.25 }); room(` (js/world/raid/cold.js:59)
T3323 | 냉동 복도
↳ 문구 — `room(` (js/world/raid/cold.js:60)
T3324 | 1층 사무 복도
↳ 문구 — `1, { n: 4, dark: 0.35, color: 0xcfe4ff }); room(` (js/world/raid/cold.js:60)
T3325 | 기계실
↳ 문구 — `, 0, C, x1, c0, c1, { n: 2, dark: 0.15 }); room(` (js/world/raid/cold.js:60)
T3326 | 배전실
↳ 문구 — ` 0, C, S.x0, z0, c0, { n: 2, dark: 0.5 }); room(` (js/world/raid/cold.js:60)
T3327 | 탈의실
↳ 문구 — `room(` (js/world/raid/cold.js:61)
T3328 | 휴게실
↳ 문구 — `room('탈의실', 0, C, 11, c1, z1, { n: 1 }); room(` (js/world/raid/cold.js:61)
T3329 | 관리실
↳ 문구 — `oom('휴게실', 0, 11, 15.5, c1, z1, { n: 1 }); room(` (js/world/raid/cold.js:61)
T3330 | 제어실
↳ 문구 — `room(` (js/world/raid/cold.js:62)
T3331 | 소장실
↳ 문구 — `', 1, C, 11, z0, c0, { n: 1, dark: 0.3 }); room(` (js/world/raid/cold.js:62)
T3332 | 금고실
↳ 문구 — `oom('소장실', 1, 11, S.x0, z0, c0, { n: 1 }); room(` (js/world/raid/cold.js:62)
T3333 | 사무실
↳ 문구 — `.x0, x1, z0, S.back, { n: 1, dark: 0.5 }); room(` (js/world/raid/cold.js:62)
T3334 | 숙소
↳ 문구 — `; room('사무실', 1, C, 13, c1, z1, { n: 2 }); room(` (js/world/raid/cold.js:62)
T3335 | 2층 복도
↳ 문구 — `, 1, 13, x1, c1, z1, { n: 2, dark: 0.5 }); room(` (js/world/raid/cold.js:62)
T3336 | 바깥 철계단 → 사무 2층 복도. 제어실 창으로 가공장을 내려다봄
↳ 설명 — `const fe = B.escape({ f: 1, zd: 0, desc:` (js/world/raid/cold.js:95)
T3337 | 상하차장
↳ 이름 — `{ id: 'dock', name:` (js/world/raid/cold.js:97)
T3338 | 높은 철 양문 → 상하차장. 엄폐물이 많지만 사방이 트임
↳ 설명 — `2, z: z1 + 6, yaw: 0, dx: A + 3.2, dz: z1, desc:` (js/world/raid/cold.js:97)
T3339 | 사무동 문
↳ 이름 — `{ id: 'office', name:` (js/world/raid/cold.js:98)
T3340 | 철문 → 1층 사무 복도. 들어가면 바로 오른쪽이 계단실
↳ 설명 — ` x1 + 5, z: 0, yaw: PI / 2, dx: x1, dz: 0, desc:` (js/world/raid/cold.js:98)
T3341 | 냉동 복도
↳ 이름 — `{ id: 'west', name:` (js/world/raid/cold.js:99)
T3342 | 철문 → 냉동실 사이 어두운 복도. 손전등 필수
↳ 설명 — `x0 - 5, z: 0, yaw: -PI / 2, dx: x0, dz: 0, desc:` (js/world/raid/cold.js:99)
T3343 | 기계실 뒷문
↳ 이름 — `{ id: 'machine', name:` (js/world/raid/cold.js:100)
T3344 | 철문 → 기계실. 잠겨 있을 때가 많음
↳ 설명 — `, z: z0 - 5, yaw: PI, dx: C + 4.9, dz: z0, desc:` (js/world/raid/cold.js:100)

## js/world/raid/desert.js
_기타 게임 문구_

T3345 | ${n} 북쪽 복도
↳ 문구 — `const ring = (f, n) => [[` (js/world/raid/desert.js:13)
T3346 | ${n} 남쪽 복도
↳ 문구 — `북쪽 복도', f, -28, 28, -11, -8, { ...RG, n: 6 }], [` (js/world/raid/desert.js:13)
T3347 | ${n} 서쪽 복도
↳ 문구 — ` 남쪽 복도', f, -28, 28, 10, 13, { ...RG, n: 6 }], [` (js/world/raid/desert.js:13)
T3348 | ${n} 동쪽 복도
↳ 문구 — ` 6 }], ['${n} 서쪽 복도', f, -12, -9, -8, 10, RG], [` (js/world/raid/desert.js:13)
T3349 | 1층
↳ 문구 — `...ring(1,` (js/world/raid/desert.js:16)
T3350 | 곡물 창고
↳ 문구 — `[` (js/world/raid/desert.js:17)
T3351 | 계단 밑 창고
↳ 문구 — `, { ...RM, w: 'old', fl: 'dirt', dark: 0.5 }], [` (js/world/raid/desert.js:17)
T3352 | 찻집
↳ 문구 — `, 21, 24, { ...RM, n: 1, win: 0, dark: 0.8 }], [` (js/world/raid/desert.js:17)
T3353 | 대문 통로
↳ 문구 — `..RM, n: 3, rows: 2, dark: 0.25, w: 'blue' }], [` (js/world/raid/desert.js:17)
T3354 | 잡화점
↳ 문구 — `4, { ...RM, win: 0, fl: 'terra', dark: 0.1 }], [` (js/world/raid/desert.js:17)
T3355 | 포목점
↳ 문구 — `1, 3, 15, 13, 24, { ...RM, n: 3, dark: 0.3 }], [` (js/world/raid/desert.js:17)
T3356 | 도자기 공방
↳ 문구 — `[` (js/world/raid/desert.js:18)
T3357 | 부엌
↳ 문구 — `-8, 1, { ...RM, w: 'old', n: 3, fl: 'dirt' }], [` (js/world/raid/desert.js:18)
T3358 | 손님방
↳ 문구 — ` -28, -12, 1, 10, { ...RM, n: 3, w: 'tile' }], [` (js/world/raid/desert.js:18)
T3359 | 사무실
↳ 문구 — `1, 12, 28, -8, 1, { ...RM, n: 3, w: 'blue' }], [` (js/world/raid/desert.js:18)
T3360 | 차고
↳ 문구 — `[` (js/world/raid/desert.js:19)
T3361 | 목공실
↳ 문구 — `-11, { ...RM, n: 3, fl: 'conc', w: 'brick' }], [` (js/world/raid/desert.js:19)
T3362 | 공동 세면장
↳ 문구 — ` -22, -11, { ...RM, fl: 'dirt', w: 'brick' }], [` (js/world/raid/desert.js:19)
T3363 | 빨래터
↳ 문구 — `5, -22, -11, { ...RM, w: 'tile', fl: 'wcF' }], [` (js/world/raid/desert.js:19)
T3364 | 뒤쪽 곳간
↳ 문구 — `6, -22, -11, { ...RM, w: 'tile', fl: 'wcF' }], [` (js/world/raid/desert.js:19)
T3365 | 계단 뒤 골방
↳ 문구 — `, -22, -11, { ...RM, fl: 'dirt', dark: 0.7 }], [` (js/world/raid/desert.js:19)
T3366 | 2층
↳ 문구 — `...ring(2,` (js/world/raid/desert.js:21)
T3367 | 숙소 1
↳ 문구 — `[` (js/world/raid/desert.js:22)
T3368 | 짐방
↳ 문구 — `['숙소 1', 2, -28, -20.4, 13, 24, RM], [` (js/world/raid/desert.js:22)
T3369 | 숙소 2
↳ 문구 — `, 21, 24, { ...RM, n: 1, win: 0, dark: 0.8 }], [` (js/world/raid/desert.js:22)
T3370 | 지휘소
↳ 문구 — `ark: 0.8 }], ['숙소 2', 2, -16, -6, 13, 24, RM], [` (js/world/raid/desert.js:22)
T3371 | 통신실
↳ 문구 — ` 13, 24, { ...RM, n: 3, rows: 2, dark: 0.1 }], [` (js/world/raid/desert.js:22)
T3372 | 회의방
↳ 문구 — `통신실', 2, 8, 17, 13, 24, { ...RM, dark: 0.2 }], [` (js/world/raid/desert.js:22)
T3373 | 큰 응접실
↳ 문구 — `[` (js/world/raid/desert.js:23)
T3374 | 가족방 1
↳ 문구 — `..RM, n: 3, rows: 3, w: 'green', dark: 0.3 }], [` (js/world/raid/desert.js:23)
T3375 | 가족방 2
↳ 문구 — `2, 12, 28, -8, 1, { ...RM, n: 3, w: 'blue' }], [` (js/world/raid/desert.js:23)
T3376 | 침실 1
↳ 문구 — `[` (js/world/raid/desert.js:24)
T3377 | 침실 2
↳ 문구 — `['침실 1', 2, -28, -17, -22, -11, RM], [` (js/world/raid/desert.js:24)
T3378 | 욕실
↳ 문구 — `, 2, -17, -6, -22, -11, { ...RM, w: 'blue' }], [` (js/world/raid/desert.js:24)
T3379 | 서재
↳ 문구 — `1, -22, -11, { ...RM, w: 'tile', fl: 'wcF' }], [` (js/world/raid/desert.js:24)
T3380 | 침실 3
↳ 문구 — `1, 16, -22, -11, { ...RM, n: 3, w: 'green' }], [` (js/world/raid/desert.js:24)
T3381 | 이불방
↳ 문구 — `reen' }], ['침실 3', 2, 20.4, 28, -22, -11, RM], [` (js/world/raid/desert.js:24)
T3382 | 3층
↳ 문구 — `...ring(3,` (js/world/raid/desert.js:26)
T3383 | 저격 자리
↳ 문구 — `[` (js/world/raid/desert.js:27)
T3384 | 숙소 3
↳ 문구 — ` 3, -28, -20.4, 13, 24, { ...RM, dark: 0.8 }], [` (js/world/raid/desert.js:27)
T3385 | 식당
↳ 문구 — `ark: 0.8 }], ['숙소 3', 3, -16, -4, 13, 24, RM], [` (js/world/raid/desert.js:27)
T3386 | 무기방
↳ 문구 — ` 3, -4, 12, 13, 24, { ...RM, n: 3, rows: 2 }], [` (js/world/raid/desert.js:27)
T3387 | 3층 골방
↳ 문구 — `, 12, 28, 13, 24, { ...RM, n: 3, dark: 0.3 }], [` (js/world/raid/desert.js:27)
T3388 | 훈련방
↳ 문구 — `[` (js/world/raid/desert.js:28)
T3389 | 숙소 4
↳ 문구 — `['훈련방', 3, -28, -12, -8, 1, { ...RM, n: 3 }], [` (js/world/raid/desert.js:28)
T3390 | 촬영방
↳ 문구 — `['숙소 4', 3, -28, -12, 1, 10, { ...RM, n: 3 }], [` (js/world/raid/desert.js:28)
T3391 | 숙소 5
↳ 문구 — `8, -8, 1, { ...RM, n: 3, win: 0, dark: 0.2 }], [` (js/world/raid/desert.js:28)
T3392 | 땅굴 북쪽 복도
↳ 문구 — `[` (js/world/raid/desert.js:30)
T3393 | 땅굴 남쪽 복도
↳ 문구 — `북쪽 복도', 0, -28, 28, -11, -8, { ...UG, n: 6 }], [` (js/world/raid/desert.js:30)
T3394 | 지하 저수조
↳ 문구 — ` 남쪽 복도', 0, -28, 28, 10, 13, { ...UG, n: 6 }], [` (js/world/raid/desert.js:30)
T3395 | 폭탄 제조실
↳ 문구 — `[` (js/world/raid/desert.js:31)
T3396 | 탄약고
↳ 문구 — `, n: 3, dark: 0.15, w: 'brick', fl: 'conc' }], [` (js/world/raid/desert.js:31)
T3397 | 감금실
↳ 문구 — ` 10, { ...UG, n: 3, w: 'brick', fl: 'conc' }], [` (js/world/raid/desert.js:31)
T3398 | 발전실
↳ 문구 — ` 0, 9, 28, -8, 1, { ...UG, n: 3, dark: 0.6 }], [` (js/world/raid/desert.js:31)
T3399 | 지하 땅굴
↳ 문구 — `4, 0, 3.4, 6.8], g: 1, bound: 58, gate: 6, fl: [` (js/world/raid/desert.js:56)
T3400 | 1층
↳ 문구 — `4, 6.8], g: 1, bound: 58, gate: 6, fl: ['지하 땅굴',` (js/world/raid/desert.js:56)
T3401 | 2층
↳ 문구 — `], g: 1, bound: 58, gate: 6, fl: ['지하 땅굴', '1층',` (js/world/raid/desert.js:56)
T3402 | 3층
↳ 문구 — `1, bound: 58, gate: 6, fl: ['지하 땅굴', '1층', '2층',` (js/world/raid/desert.js:56)
T3403 | 시장 거리
↳ 문구 — `: 6, fl: ['지하 땅굴', '1층', '2층', '3층'], yardLabel:` (js/world/raid/desert.js:56)
T3404 | 감금실
↳ 문구 — `host: (r) => [` (js/world/raid/desert.js:66)
T3405 | 촬영방
↳ 문구 — `host: (r) => ['감금실',` (js/world/raid/desert.js:66)
T3406 | 지하 저수조
↳ 문구 — `host: (r) => ['감금실', '촬영방',` (js/world/raid/desert.js:66)
T3407 | 이불방
↳ 문구 — `host: (r) => ['감금실', '촬영방', '지하 저수조',` (js/world/raid/desert.js:66)
T3408 | 찻집
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:76)
T3409 | 찻집
↳ 문구 — `e }); hang(c, 'N', 'x:sign', 0.8, 2.5, { args: [` (js/world/raid/desert.js:76)
T3410 | 잡화점
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:77)
T3411 | 포목점
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:78)
T3412 | 곡물 창고
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:79)
T3413 | 대문 통로
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:80)
T3414 | 도자기 공방
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:81)
T3415 | 부엌
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:82)
T3416 | 손님방
↳ 문구 — `majlis(` (js/world/raid/desert.js:84)
T3417 | 회의방
↳ 문구 — `majlis('손님방', 1, 0x2f4a5c, 1); majlis(` (js/world/raid/desert.js:84)
T3418 | 가족방 1
↳ 문구 — `4a5c, 1); majlis('회의방', 2, 0x7a2a24, 0); majlis(` (js/world/raid/desert.js:84)
T3419 | 사무실
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:85)
T3420 | 차고
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:86)
T3421 | 목공실
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:87)
T3422 | 공동 세면장
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:88)
T3423 | 빨래터
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:89)
T3424 | 뒤쪽 곳간
↳ 문구 — `{ grid(get(` (js/world/raid/desert.js:90)
T3425 | 숙소 1
↳ 문구 — `dorm(` (js/world/raid/desert.js:93)
T3426 | 숙소 2
↳ 문구 — `dorm('숙소 1', 2, 0); dorm(` (js/world/raid/desert.js:93)
T3427 | 숙소 3
↳ 문구 — `dorm('숙소 1', 2, 0); dorm('숙소 2', 2, 1); dorm(` (js/world/raid/desert.js:93)
T3428 | 숙소 4
↳ 문구 — `); dorm('숙소 2', 2, 1); dorm('숙소 3', 3, 2); dorm(` (js/world/raid/desert.js:93)
T3429 | 숙소 5
↳ 문구 — `); dorm('숙소 3', 3, 2); dorm('숙소 4', 3, 0); dorm(` (js/world/raid/desert.js:93)
T3430 | 침실 1
↳ 문구 — `bed(` (js/world/raid/desert.js:95)
T3431 | 침실 2
↳ 문구 — `bed('침실 1', 2, 0); bed(` (js/world/raid/desert.js:95)
T3432 | 침실 3
↳ 문구 — `bed('침실 1', 2, 0); bed('침실 2', 2, 1); bed(` (js/world/raid/desert.js:95)
T3433 | 지휘소
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:97)
T3434 | 통신실
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:98)
T3435 | 큰 응접실
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:99)
T3436 | 가족방 2
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:100)
T3437 | 욕실
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:101)
T3438 | 서재
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:102)
T3439 | 식당
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:106)
T3440 | 무기방
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:107)
T3441 | 훈련방
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:108)
T3442 | 촬영방
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:109)
T3443 | 폭탄 제조실
↳ 문구 — `{ const c = get(` (js/world/raid/desert.js:112)
T3444 | 탄약고
↳ 문구 — `{ grid(get(` (js/world/raid/desert.js:113)
T3445 | 발전실
↳ 문구 — `re/gen', x, 5.6, J(0.2), { s: 1.6 }); along(get(` (js/world/raid/desert.js:115)
T3446 | 바깥 계단
↳ 이름 — ` f: 2, side: 'E', x: 28, z: 11.5, dz: 2.9, name:` (js/world/raid/desert.js:138)
T3447 | 바깥 계단 → 2층 남쪽 회랑 끝. 안뜰을 내려다보며 시작
↳ 설명 — `', x: 28, z: 11.5, dz: 2.9, name: '바깥 계단', desc:` (js/world/raid/desert.js:138)
T3448 | 대문
↳ 이름 — `{ id: 'front', name:` (js/world/raid/desert.js:140)
T3449 | 높은 철 양문 → 통로 → 안뜰. 위층 회랑에서 모두 내려다봄
↳ 설명 — ` '대문', x: 0, z: 35, yaw: 0, dx: 0, dz: 24, desc:` (js/world/raid/desert.js:140)
T3450 | 잡화점
↳ 이름 — `{ id: 'shop', name:` (js/world/raid/desert.js:141)
T3451 | 가게 유리문 → 잡화점 → 1층 남쪽 회랑
↳ 설명 — `'잡화점', x: 9, z: 30, yaw: 0, dx: 9, dz: 24, desc:` (js/world/raid/desert.js:141)
T3452 | 서쪽 골목
↳ 이름 — `{ id: 'west', name:` (js/world/raid/desert.js:142)
T3453 | 철문 → 1층 남쪽 회랑 서쪽 끝. 계단이 바로 옆
↳ 설명 — ` z: 11.5, yaw: -PI / 2, dx: -28, dz: 11.5, desc:` (js/world/raid/desert.js:142)
T3454 | 동쪽 골목
↳ 이름 — `{ id: 'east', name:` (js/world/raid/desert.js:143)
T3455 | 철문 → 1층 북쪽 회랑 동쪽 끝. 뒤쪽 계단이 가까움
↳ 설명 — `4, z: -9.5, yaw: PI / 2, dx: 28, dz: -9.5, desc:` (js/world/raid/desert.js:143)
T3456 | 차고
↳ 이름 — `{ id: 'garage', name:` (js/world/raid/desert.js:144)
T3457 | 높은 철 양문 → 차고 → 목공실
↳ 설명 — `x: -21, z: -28, yaw: PI, dx: -21, dz: -22, desc:` (js/world/raid/desert.js:144)

## js/world/raid/motel.js
_기타 게임 문구_

T3458 | 1층
↳ 문구 — ` floors: [0, 3], roof: 6, g: 0, bound: 46, fl: [` (js/world/raid/motel.js:6)
T3459 | 2층
↳ 문구 — `rs: [0, 3], roof: 6, g: 0, bound: 46, fl: ['1층',` (js/world/raid/motel.js:6)
T3460 | 주차장
↳ 문구 — `1, z0, z1]], dry: [[x0, x1, z0, zw]], yardLabel:` (js/world/raid/motel.js:6)
T3461 | ${f + 1}0${f ? i + 1 : i}호
↳ 문구 — `0; s.push(k ? [a + 2.65, a + 3.55, 'door', { no:` (js/world/raid/motel.js:32)
T3462 | ${f + 1}0${f ? i + 1 : i}호
↳ 문구 — `ock: 0.3 }] : [a + 0.45, a + 1.35, 'door', { no:` (js/world/raid/motel.js:32)
T3463 | 세탁실
↳ 문구 — `([a + 1.5, a + 2.45, 'door', { mat: 'metal', no:` (js/world/raid/motel.js:33)
T3464 | 린넨실
↳ 문구 — `([a + 1.5, a + 2.45, 'door', { mat: 'metal', no:` (js/world/raid/motel.js:34)
T3465 | ${no}호
↳ 문구 — `const no = '${f + 1}0${f ? i + 1 : i}'; room(` (js/world/raid/motel.js:48)
T3466 | ${no}호 욕실
↳ 문구 — ` k ? [c1, b, z0, BZ] : [a, c0, z0, BZ] }); room(` (js/world/raid/motel.js:48)
T3467 | 세탁실
↳ 문구 — `room(` (js/world/raid/motel.js:52)
T3468 | 로비
↳ 문구 — `x + W, z0, z1, { n: 1, color: 0xe8f0ff }); room(` (js/world/raid/motel.js:52)
T3469 | 사무실
↳ 문구 — ` ox, ox + W, z0, z1, { n: 1, dark: 0.1 }); room(` (js/world/raid/motel.js:52)
T3470 | 린넨실
↳ 문구 — `ox + W, x1, z0, z1, { n: 1, dark: 0.25 }); room(` (js/world/raid/motel.js:52)
T3471 | 1층 바깥 복도
↳ 문구 — `room(` (js/world/raid/motel.js:53)
T3472 | 2층 바깥 복도
↳ 문구 — `도', 0, x0, x1, z1, zw, { n: 0, dark: 0 }); room(` (js/world/raid/motel.js:53)
T3473 | 사무실
↳ 이름 — `{ id: 'office', name:` (js/world/raid/motel.js:88)
T3474 | 유리 양문 → 로비. 1층 객실 문이 모두 바깥 복도에 늘어서 있음
↳ 설명 — `, z: zw + 4, yaw: 0, dx: ox + 2.8, dz: z1, desc:` (js/world/raid/motel.js:88)
T3475 | 서쪽 계단
↳ 이름 — `{ id: 'west', name:` (js/world/raid/motel.js:89)
T3476 | 바깥 계단 → 2층 201호 앞. 지붕 아래 복도를 한 줄로 전진
↳ 설명 — `PI / 2, dx: x0, dz: zw - 0.95, open: true, desc:` (js/world/raid/motel.js:89)
T3477 | 동쪽 계단
↳ 이름 — `{ id: 'east', name:` (js/world/raid/motel.js:90)
T3478 | 바깥 계단 → 2층 린넨실 앞. 사무실 바로 위
↳ 설명 — `PI / 2, dx: x1, dz: zw - 0.95, open: true, desc:` (js/world/raid/motel.js:90)
T3479 | 세탁실 뒷문
↳ 이름 — `{ id: 'back', name:` (js/world/raid/motel.js:91)
T3480 | 철문 → 1층 세탁실. 복도 서쪽 끝으로 조용히 나옴
↳ 설명 — `2, z: z0 - 4, yaw: PI, dx: ax + 2, dz: z0, desc:` (js/world/raid/motel.js:91)

## js/world/raid/office.js
_기타 게임 문구_

T3481 | 지하 1층
↳ 문구 — `-3.4, 0, 3.4], roof: 6.8, g: 1, bound: 46, fl: [` (js/world/raid/office.js:9)
T3482 | 1층
↳ 문구 — ` 3.4], roof: 6.8, g: 1, bound: 46, fl: ['지하 1층',` (js/world/raid/office.js:9)
T3483 | 2층
↳ 문구 — ` roof: 6.8, g: 1, bound: 46, fl: ['지하 1층', '1층',` (js/world/raid/office.js:9)
T3484 | 주차장
↳ 문구 — `airs: [S], inner: [[x0, x1, z0, z1]], yardLabel:` (js/world/raid/office.js:9)
T3485 | 유치실
↳ 문구 — `R0(` (js/world/raid/office.js:72)
T3486 | 무기고
↳ 문구 — `R0('유치실', x0, -4, 4, z1, 2, 0.15); R0(` (js/world/raid/office.js:72)
T3487 | 보일러실
↳ 문구 — `, 2, 0.15); R0('무기고', -4, 4, 4, z1, 1, 0.3); R0(` (js/world/raid/office.js:72)
T3488 | 창고 A
↳ 문구 — `, 1, 0.3); R0('보일러실', 4, x1, 4, z1, 2, 0.6); R0(` (js/world/raid/office.js:72)
T3489 | 발전기실
↳ 문구 — `, 0.6); R0('창고 A', x0, -4, z0, 1.6, 2, 0.5); R0(` (js/world/raid/office.js:72)
T3490 | 창고 B
↳ 문구 — `R0(` (js/world/raid/office.js:73)
T3491 | 지하 복도
↳ 문구 — `R0('창고 B', S.x1, x1, z0, 1.6, 2, 0.5); R0(` (js/world/raid/office.js:73)
T3492 | 지하 창고
↳ 문구 — `, 0.5); R0('지하 복도', x0, x1, 1.6, 4, 3, 0.4); R0(` (js/world/raid/office.js:73)
T3493 | 사무실 A
↳ 문구 — `R1(` (js/world/raid/office.js:75)
T3494 | 로비
↳ 문구 — `R1('사무실 A', x0, -5, 4, z1, 2); R1(` (js/world/raid/office.js:75)
T3495 | 휴게실
↳ 문구 — `, 4, z1, 2); R1('로비', -5, 5, 4, z1, 2, 0.1); R1(` (js/world/raid/office.js:75)
T3496 | 탈의실
↳ 문구 — ` 4, z1, 2, 0.1); R1('휴게실', 5, 11, 4, z1, 1); R1(` (js/world/raid/office.js:75)
T3497 | 서류고
↳ 문구 — ` 11, 4, z1, 1); R1('탈의실', 11, x1, 4, z1, 1); R1(` (js/world/raid/office.js:75)
T3498 | 개방 사무실
↳ 문구 — `1, 4, z1, 1); R1('서류고', x0, -8, z0, 1.6, 2); R1(` (js/world/raid/office.js:75)
T3499 | 창고
↳ 문구 — `R1(` (js/world/raid/office.js:76)
T3500 | 1층 복도
↳ 문구 — `R1('창고', S.x1, x1, z0, 1.6, 2, 0.3); R1(` (js/world/raid/office.js:76)
T3501 | 관리실
↳ 문구 — ` 0.3); R1('1층 복도', x0, x1, 1.6, 4, 4, 0.15); R1(` (js/world/raid/office.js:76)
T3502 | 회의실
↳ 문구 — `R2(` (js/world/raid/office.js:77)
T3503 | 경리실
↳ 문구 — `R2('회의실', x0, -6, 4, z1, 2); R2(` (js/world/raid/office.js:77)
T3504 | 사무실 2A
↳ 문구 — `, -6, 4, z1, 2); R2('경리실', -6, 4, 4, z1, 2); R2(` (js/world/raid/office.js:77)
T3505 | 사무실 2B
↳ 문구 — `4, 4, z1, 2); R2('사무실 2A', 4, 10, 4, z1, 1); R2(` (js/world/raid/office.js:77)
T3506 | 서버실
↳ 문구 — `, 4, z1, 1); R2('사무실 2B', 10, x1, 4, z1, 1); R2(` (js/world/raid/office.js:77)
T3507 | 비서실
↳ 문구 — ` z1, 1); R2('서버실', x0, -8, z0, 1.6, 1, 0.2); R2(` (js/world/raid/office.js:77)
T3508 | 대표실
↳ 문구 — `R2(` (js/world/raid/office.js:78)
T3509 | 숙소
↳ 문구 — `R2('대표실', -2, S.x0, z0, 1.6, 2); R2(` (js/world/raid/office.js:78)
T3510 | 2층 복도
↳ 문구 — `.6, 2); R2('숙소', S.x1, x1, z0, 1.6, 2, 0.5); R2(` (js/world/raid/office.js:78)
T3511 | 금고실
↳ 문구 — `, 0.5); R2('2층 복도', x0, x1, 1.6, 4, 4, 0.2); R2(` (js/world/raid/office.js:78)
T3512 | 바깥 철계단 → 2층 복도 동쪽 끝. 위에서 아래로 훑음
↳ 설명 — `const fe = B.escape({ f: 2, zd: 3.1, desc:` (js/world/raid/office.js:126)
T3513 | 정문
↳ 이름 — `{ id: 'front', name:` (js/world/raid/office.js:128)
T3514 | 유리 양문 → 로비. 넓고 밝지만 안에서도 훤히 보임
↳ 설명 — `', x: 0, z: z1 + 4, yaw: 0, dx: 0, dz: z1, desc:` (js/world/raid/office.js:128)
T3515 | 옆문
↳ 이름 — `{ id: 'side', name:` (js/world/raid/office.js:129)
T3516 | 철문 하나 → 1층 복도 동쪽 끝. 조용히 들어가기 좋음
↳ 설명 — `+ 4, z: 3.1, yaw: PI / 2, dx: x1, dz: 3.1, desc:` (js/world/raid/office.js:129)
T3517 | 하역장
↳ 이름 — `{ id: 'dock', name:` (js/world/raid/office.js:130)
T3518 | 높은 철 양문 → 1층 창고. 계단실과 가까움
↳ 설명 — `2.2, z: z0 - 6, yaw: PI, dx: 12.2, dz: z0, desc:` (js/world/raid/office.js:130)

## js/world/raid/plan.js
_기타 게임 문구_

T3519 | 계단
↳ 이름 — `S => { const r = sRect(S); return { st: S, name:` (js/world/raid/plan.js:26)
T3520 | 비상계단
↳ 문구 — `side, x, z, d = 1, dz = 2.7, id = 'fire', name =` (js/world/raid/plan.js:125)

## js/world/raid/plaza.js
_기타 게임 문구_

T3521 | 1층 복도
↳ 문구 — `[` (js/world/raid/plaza.js:16)
T3522 | 1층 로비
↳ 문구 — `[` (js/world/raid/plaza.js:17)
T3523 | 마트
↳ 문구 — `[` (js/world/raid/plaza.js:18)
T3524 | 카페
↳ 문구 — ` -13, 1.6, 16, { ...SH, dark: 0.1, win: SF }], [` (js/world/raid/plaza.js:18)
T3525 | 약국
↳ 문구 — `ick', fl: 'wood', color: 0xffd8a0, win: SF }], [` (js/world/raid/plaza.js:18)
T3526 | 통신 매장
↳ 문구 — `약국', 1, 4, 11.4, 1.6, 16, { ...SH, win: SF }], [` (js/world/raid/plaza.js:18)
T3527 | 경비실
↳ 문구 — `9.6, 1.6, 16, { ...SH, w: 'panel', win: SF }], [` (js/world/raid/plaza.js:18)
T3528 | 쓰레기 분리장
↳ 문구 — `[` (js/world/raid/plaza.js:19)
T3529 | 샌드위치 가게
↳ 문구 — `', 1, -24, -19.6, -16, -9.6, { ...UT, n: 1 }], [` (js/world/raid/plaza.js:19)
T3530 | 옷가게
↳ 문구 — `-19.6, -10.4, -16, -1.6, { ...SH, w: 'yel' }], [` (js/world/raid/plaza.js:19)
T3531 | 1층 남자 화장실
↳ 문구 — `, -10.4, 0, -16, -1.6, { ...SH, fl: 'wood' }], [` (js/world/raid/plaza.js:19)
T3532 | 1층 여자 화장실
↳ 문구 — `od' }], ['1층 남자 화장실', 1, 0, 5, -16, -1.6, WC], [` (js/world/raid/plaza.js:19)
T3533 | 관리 사무실
↳ 문구 — `, WC], ['1층 여자 화장실', 1, 5, 10, -16, -1.6, WC], [` (js/world/raid/plaza.js:19)
T3534 | 우편 · 택배실
↳ 문구 — ` 1, 10, 17, -16, -1.6, { ...OF, fl: 'lino' }], [` (js/world/raid/plaza.js:19)
T3535 | 2층 복도
↳ 문구 — `[` (js/world/raid/plaza.js:21)
T3536 | 치과 진료실
↳ 문구 — `[` (js/world/raid/plaza.js:22)
T3537 | 치과 대기실
↳ 문구 — ` 2, -24, -13, 1.6, 16, { ...SH, fl: 'lino' }], [` (js/world/raid/plaza.js:22)
T3538 | 긴급 진료소 대기실
↳ 문구 — `, 2, -13, -4, 1.6, 16, { ...SH, fl: 'wood' }], [` (js/world/raid/plaza.js:22)
T3539 | 진료실
↳ 문구 — `2, 1.6, 16, { ...SH, fl: 'lino', w: 'mint' }], [` (js/world/raid/plaza.js:22)
T3540 | 처치실
↳ 문구 — `6, { ...SH, fl: 'lino', w: 'mint', rows: 1 }], [` (js/world/raid/plaza.js:22)
T3541 | 의사 사무실
↳ 문구 — `6, { ...SH, fl: 'lino', w: 'mint', rows: 1 }], [` (js/world/raid/plaza.js:22)
T3542 | 2층 창고
↳ 문구 — `[` (js/world/raid/plaza.js:23)
T3543 | 바비큐 식당
↳ 문구 — `', 2, -24, -19.6, -16, -9.6, { ...UT, n: 1 }], [` (js/world/raid/plaza.js:23)
T3544 | 바비큐 식당 주방
↳ 문구 — `{ ...SH, w: 'brick', n: 3, color: 0xffd098 }], [` (js/world/raid/plaza.js:23)
T3545 | 2층 남자 화장실
↳ 문구 — `-1.6, { ...SH, w: 'wc', fl: 'wcF', rows: 1 }], [` (js/world/raid/plaza.js:23)
T3546 | 2층 여자 화장실
↳ 문구 — `}], ['2층 남자 화장실', 2, 1.6, 6.2, -16, -1.6, WC], [` (js/world/raid/plaza.js:23)
T3547 | 미용실
↳ 문구 — `], ['2층 여자 화장실', 2, 6.2, 10.8, -16, -1.6, WC], [` (js/world/raid/plaza.js:23)
T3548 | 3층 복도
↳ 문구 — `[` (js/world/raid/plaza.js:25)
T3549 | 큰 강의실
↳ 문구 — `[` (js/world/raid/plaza.js:26)
T3550 | 직업 학교 상담실
↳ 문구 — ` -11.6, 1.6, 16, { ...OF, fl: 'lino', n: 3 }], [` (js/world/raid/plaza.js:26)
T3551 | 작은 강의실
↳ 문구 — ` }], ['직업 학교 상담실', 3, -11.6, -4, 1.6, 16, OF], [` (js/world/raid/plaza.js:26)
T3552 | 자습실
↳ 문구 — `실', 3, -4, 5, 1.6, 16, { ...OF, fl: 'lino' }], [` (js/world/raid/plaza.js:26)
T3553 | 강사실
↳ 문구 — `['자습실', 3, 5, 19.6, 1.6, 16, { ...OF, n: 3 }], [` (js/world/raid/plaza.js:26)
T3554 | 게임 라운지 창고
↳ 문구 — `[` (js/world/raid/plaza.js:27)
T3555 | 게임 라운지
↳ 문구 — `', 3, -24, -19.6, -16, -9.6, { ...UT, n: 1 }], [` (js/world/raid/plaza.js:27)
T3556 | 게임 라운지 매점
↳ 문구 — ` n: 4, color: 0x8fb0ff, win: 0, power: 0.6 }], [` (js/world/raid/plaza.js:27)
T3557 | 3층 남자 화장실
↳ 문구 — ` 8, -16, -1.6, { ...SH, w: 'dark', rows: 1 }], [` (js/world/raid/plaza.js:27)
T3558 | 3층 여자 화장실
↳ 문구 — ` }], ['3층 남자 화장실', 3, 8, 12.4, -16, -1.6, WC], [` (js/world/raid/plaza.js:27)
T3559 | 직업 학교 창고
↳ 문구 — `, ['3층 여자 화장실', 3, 12.4, 16.8, -16, -1.6, WC], [` (js/world/raid/plaza.js:27)
T3560 | 4층 복도
↳ 문구 — `[` (js/world/raid/plaza.js:29)
T3561 | 헬스장
↳ 문구 — `[` (js/world/raid/plaza.js:30)
T3562 | 헬스장 탈의실
↳ 문구 — `...SH, fl: 'rub', w: 'dark', n: 4, win: SF }], [` (js/world/raid/plaza.js:30)
T3563 | 보험 회사
↳ 문구 — `, w: 'wc', fl: 'wcF', rows: 1, win: WC.win }], [` (js/world/raid/plaza.js:30)
T3564 | 대표실
↳ 문구 — `보험 회사', 4, 2, 19.6, 1.6, 16, { ...OF, n: 4 }], [` (js/world/raid/plaza.js:30)
T3565 | 서버실
↳ 문구 — `[` (js/world/raid/plaza.js:31)
T3566 | 법률 사무소
↳ 문구 — `4, -19.6, -16, -9.6, { ...UT, n: 1, w: 'w' }], [` (js/world/raid/plaza.js:31)
T3567 | 자료실
↳ 문구 — ` -19.6, -8, -16, -1.6, { ...OF, w: 'panel' }], [` (js/world/raid/plaza.js:31)
T3568 | 4층 남자 화장실
↳ 문구 — `'panel' }], ['자료실', 4, -8, -1, -16, -1.6, OF], [` (js/world/raid/plaza.js:31)
T3569 | 4층 여자 화장실
↳ 문구 — `OF], ['4층 남자 화장실', 4, -1, 3.4, -16, -1.6, WC], [` (js/world/raid/plaza.js:31)
T3570 | 직원 휴게실
↳ 문구 — `C], ['4층 여자 화장실', 4, 3.4, 7.8, -16, -1.6, WC], [` (js/world/raid/plaza.js:31)
T3571 | 빈 사무실
↳ 문구 — `2, -16, -1.6, { ...OF, fl: 'lino', rows: 1 }], [` (js/world/raid/plaza.js:31)
T3572 | 주차장 서쪽
↳ 문구 — `[` (js/world/raid/plaza.js:33)
T3573 | 주차장 동쪽
↳ 문구 — `24, -2, -1.6, 16, { ...UG, g: 'park', n: 3 }], [` (js/world/raid/plaza.js:33)
T3574 | 주차장 끝
↳ 문구 — `, 19.6, -1.6, 16, { ...UG, g: 'park', n: 3 }], [` (js/world/raid/plaza.js:33)
T3575 | 청소 도구실
↳ 문구 — `.6, 1.6, { ...UG, g: 'park', n: 1, rows: 1 }], [` (js/world/raid/plaza.js:33)
T3576 | 배수 펌프실
↳ 문구 — `[` (js/world/raid/plaza.js:34)
T3577 | 기계실
↳ 문구 — `', 0, -24, -19.6, -16, -9.6, { ...UT, n: 1 }], [` (js/world/raid/plaza.js:34)
T3578 | 전기실
↳ 문구 — `, -19.6, -8, -16, -1.6, { ...UG, dark: 0.6 }], [` (js/world/raid/plaza.js:34)
T3579 | 소방 제어실
↳ 문구 — `rk: 0.6 }], ['전기실', 0, -8, -1, -16, -1.6, UT], [` (js/world/raid/plaza.js:34)
T3580 | 지하 창고
↳ 문구 — ` 6, -16, -1.6, { ...UT, w: 'w', fl: 'lino' }], [` (js/world/raid/plaza.js:34)
T3581 | 물탱크실
↳ 문구 — `', 0, 6, 16, -16, -1.6, { ...UG, dark: 0.7 }], [` (js/world/raid/plaza.js:34)
T3582 | 지하 1층
↳ 문구 — `3.4, 6.8, 10.2], g: 1, bound: 54, gate: 7, fl: [` (js/world/raid/plaza.js:59)
T3583 | 1층
↳ 문구 — `, 10.2], g: 1, bound: 54, gate: 7, fl: ['지하 1층',` (js/world/raid/plaza.js:59)
T3584 | 2층
↳ 문구 — `], g: 1, bound: 54, gate: 7, fl: ['지하 1층', '1층',` (js/world/raid/plaza.js:59)
T3585 | 3층
↳ 문구 — `1, bound: 54, gate: 7, fl: ['지하 1층', '1층', '2층',` (js/world/raid/plaza.js:59)
T3586 | 4층
↳ 문구 — `nd: 54, gate: 7, fl: ['지하 1층', '1층', '2층', '3층',` (js/world/raid/plaza.js:59)
T3587 | 플라자 앞길
↳ 문구 — `l: ['지하 1층', '1층', '2층', '3층', '4층'], yardLabel:` (js/world/raid/plaza.js:59)
T3588 | 지하 창고
↳ 문구 — `host: (r) => [` (js/world/raid/plaza.js:68)
T3589 | 직업 학교 창고
↳ 문구 — `host: (r) => ['지하 창고',` (js/world/raid/plaza.js:68)
T3590 | 자료실
↳ 문구 — `host: (r) => ['지하 창고', '직업 학교 창고',` (js/world/raid/plaza.js:68)
T3591 | 직원 휴게실
↳ 문구 — `host: (r) => ['지하 창고', '직업 학교 창고', '자료실',` (js/world/raid/plaza.js:68)
T3592 | 처치실
↳ 문구 — `t: (r) => ['지하 창고', '직업 학교 창고', '자료실', '직원 휴게실',` (js/world/raid/plaza.js:68)
T3593 | 바비큐 식당 주방
↳ 문구 — `=> ['지하 창고', '직업 학교 창고', '자료실', '직원 휴게실', '처치실',` (js/world/raid/plaza.js:68)
T3594 | 청소 도구실
↳ 문구 — `'직업 학교 창고', '자료실', '직원 휴게실', '처치실', '바비큐 식당 주방',` (js/world/raid/plaza.js:68)
T3595 | 마트
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:74)
T3596 | 카페
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:75)
T3597 | 약국
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:76)
T3598 | 통신 매장
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:77)
T3599 | 경비실
↳ 문구 — `.4, 11.2, 0); desk(1, 22.6, 15.2, PI); hang(get(` (js/world/raid/plaza.js:78)
T3600 | 1층 로비
↳ 문구 — `0, { args: [6.5, 0xb8aa96], r: 0.5 }); hang(get(` (js/world/raid/plaza.js:79)
T3601 | 샌드위치 가게
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:80)
T3602 | 옷가게
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:81)
T3603 | ${f}층 남자 화장실
↳ 문구 — `for (const f of [1, 2, 3, 4]) { toilet(get(` (js/world/raid/plaza.js:82)
T3604 | ${f}층 여자 화장실
↳ 문구 — `(get('${f}층 남자 화장실', f), 'N', true); toilet(get(` (js/world/raid/plaza.js:82)
T3605 | 남자
↳ 문구 — `자 화장실', f), 'N', false); for (const [n, e] of [[` (js/world/raid/plaza.js:82)
T3606 | 여자
↳ 문구 — `N', false); for (const [n, e] of [['남자', 'W'], [` (js/world/raid/plaza.js:82)
T3607 | ${f}층 ${n} 화장실
↳ 문구 — ` of [['남자', 'W'], ['여자', 'E']]) { const c = get(` (js/world/raid/plaza.js:82)
T3608 | 관리 사무실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:83)
T3609 | 우편 · 택배실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:84)
T3610 | 치과 진료실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:87)
T3611 | 치과 대기실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:88)
T3612 | 긴급 진료소 대기실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:89)
T3613 | 바비큐 식당
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:92)
T3614 | 바비큐 식당 주방
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:93)
T3615 | 미용실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:94)
T3616 | 2층 창고
↳ 문구 — `{ along(get(` (js/world/raid/plaza.js:95)
T3617 | 큰 강의실
↳ 문구 — `lect(` (js/world/raid/plaza.js:98)
T3618 | 작은 강의실
↳ 문구 — `lect('큰 강의실', -21.4, -14.2, 3, 5); lect(` (js/world/raid/plaza.js:98)
T3619 | 직업 학교 상담실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:99)
T3620 | 자습실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:100)
T3621 | 강사실
↳ 문구 — `3, 22, 11.2, 0); desk(3, 22, 15, PI); along(get(` (js/world/raid/plaza.js:101)
T3622 | 게임 라운지
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:102)
T3623 | 게임 라운지 매점
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:103)
T3624 | 직업 학교 창고
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:104)
T3625 | 헬스장
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:107)
T3626 | 헬스장 탈의실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:108)
T3627 | 보험 회사
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:109)
T3628 | 대표실
↳ 문구 — `, 'store/chest', 23.5, 10.4, -PI / 2); hang(get(` (js/world/raid/plaza.js:110)
T3629 | 법률 사무소
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:111)
T3630 | 자료실
↳ 문구 — `gs: [Math.abs(x + z) | 0], r: 0.8 }); along(get(` (js/world/raid/plaza.js:112)
T3631 | 직원 휴게실
↳ 문구 — `{ const c = get(` (js/world/raid/plaza.js:113)
T3632 | 기계실
↳ 문구 — `iler' : 'x:comp', x, z, 0, { r: 1 }); along(get(` (js/world/raid/plaza.js:120)
T3633 | 소방 제어실
↳ 문구 — `.4, -12.6, 0); desk(0, 3.6, -12.6, 0); hang(get(` (js/world/raid/plaza.js:121)
T3634 | 소방 제어실
↳ 문구 — `:tvT', 0.4, 0.8, { args: ['cctv'] }); along(get(` (js/world/raid/plaza.js:121)
T3635 | 지하 창고
↳ 문구 — `{ grid(get(` (js/world/raid/plaza.js:122)
T3636 | 청소 도구실
↳ 문구 — `-4.6, 0); put(0, 'x:tank', -22, -13); along(get(` (js/world/raid/plaza.js:122)
T3637 | ${f}층 복도
↳ 문구 — `for (const f of [1, 2, 3, 4]) { const c = get(` (js/world/raid/plaza.js:124)
T3638 | 바깥 철계단 → 2층 복도 동쪽 끝. 동쪽 계단과 긴급 진료소가 가까움
↳ 설명 — `e({ f: 2, side: 'E', x: 24, z: 0, dz: 2.9, desc:` (js/world/raid/plaza.js:136)
T3639 | 정문
↳ 이름 — `{ id: 'front', name:` (js/world/raid/plaza.js:138)
T3640 | 유리 양문 → 두 층 높이 로비. 2층 난간에서 내려다보임
↳ 설명 — ` '정문', x: 0, z: 25, yaw: 0, dx: 0, dz: 16, desc:` (js/world/raid/plaza.js:138)
T3641 | 마트
↳ 이름 — `{ id: 'store', name:` (js/world/raid/plaza.js:139)
T3642 | 가게 유리문 → 마트 → 1층 복도 서쪽
↳ 설명 — `: -18.4, z: 23, yaw: 0, dx: -18.4, dz: 16, desc:` (js/world/raid/plaza.js:139)
T3643 | 서쪽 옆문
↳ 이름 — `{ id: 'west', name:` (js/world/raid/plaza.js:140)
T3644 | 철문 → 1층 복도 서쪽 끝. 서쪽 계단이 바로 앞이라 지하로 가기 좋음
↳ 설명 — `: -30, z: 0, yaw: -PI / 2, dx: -24, dz: 0, desc:` (js/world/raid/plaza.js:140)
T3645 | 경비실 뒷문
↳ 이름 — `{ id: 'guard', name:` (js/world/raid/plaza.js:141)
T3646 | 철문 → 경비실 → 통신 매장
↳ 설명 — `0, z: 12.8, yaw: PI / 2, dx: 24, dz: 12.8, desc:` (js/world/raid/plaza.js:141)
T3647 | 하역문
↳ 이름 — `{ id: 'dock', name:` (js/world/raid/plaza.js:142)
T3648 | 북쪽 철 양문 → 우편 · 택배실 → 1층 복도 동쪽
↳ 설명 — ` 20.6, z: -22, yaw: PI, dx: 20.6, dz: -16, desc:` (js/world/raid/plaza.js:142)

## js/world/raid/school.js
_기타 게임 문구_

T3649 | 교실 101
↳ 문구 — `[` (js/world/raid/school.js:16)
T3650 | 교실 102
↳ 문구 — `['교실 101', 0, -46, -36, 16.6, 26, CL], [` (js/world/raid/school.js:16)
T3651 | 교실 103
↳ 문구 — `6, CL], ['교실 102', 0, -36, -26, 16.6, 26, CL], [` (js/world/raid/school.js:16)
T3652 | 중앙 현관
↳ 문구 — `[` (js/world/raid/school.js:17)
T3653 | 학교 사무실
↳ 문구 — `[` (js/world/raid/school.js:18)
T3654 | 교장실
↳ 문구 — `, 6, 16.6, 26, { fl: 'lino', n: 2, rows: 2 }], [` (js/world/raid/school.js:18)
T3655 | 보건실
↳ 문구 — ` 12, 16.6, 26, { fl: 'wood', w: 'w2', n: 2 }], [` (js/world/raid/school.js:18)
T3656 | 과학실
↳ 문구 — `[` (js/world/raid/school.js:20)
T3657 | 교실 104
↳ 문구 — ` -37.4, 4, 13, { ...CL, fl: 'lino', win: 0 }], [` (js/world/raid/school.js:20)
T3658 | 남자 화장실
↳ 문구 — ` 0 }], ['교실 104', 0, -33.4, -23.8, 4, 13, CL], [` (js/world/raid/school.js:20)
T3659 | 여자 화장실
↳ 문구 — `, CL], ['남자 화장실', 0, -23.8, -19.1, 4, 13, WC], [` (js/world/raid/school.js:20)
T3660 | 방송실
↳ 문구 — `[` (js/world/raid/school.js:21)
T3661 | 상담실
↳ 문구 — ` -4.6, 4, 13, { fl: 'carpet', n: 2, win: 0 }], [` (js/world/raid/school.js:21)
T3662 | 인쇄실
↳ 문구 — ` 13, { fl: 'carpet', w: 'w2', n: 2, win: 0 }], [` (js/world/raid/school.js:21)
T3663 | 1층 서쪽 복도
↳ 문구 — `[` (js/world/raid/school.js:23)
T3664 | 1층 중앙 복도
↳ 문구 — ` 복도', 0, -46, -16, 13, 16.6, { ...CO, n: 5 }], [` (js/world/raid/school.js:23)
T3665 | 1층 동쪽 복도
↳ 문구 — `, 16.6, { ...CO, g: 'lob', n: 2, dark: 0.1 }], [` (js/world/raid/school.js:23)
T3666 | 서관 1층 복도
↳ 문구 — `[` (js/world/raid/school.js:24)
T3667 | 카페테리아 복도
↳ 문구 — ` 0, -37.4, -33.4, -18.6, 13, { ...CO, n: 6 }], [` (js/world/raid/school.js:24)
T3668 | 기술실
↳ 문구 — `[` (js/world/raid/school.js:26)
T3669 | 미술실
↳ 문구 — `46, -37.4, -26.4, -16, { ...CL, fl: 'conc' }], [` (js/world/raid/school.js:26)
T3670 | 연극 교실
↳ 문구 — `conc' }], ['미술실', 0, -46, -37.4, -16, -5, CL], [` (js/world/raid/school.js:26)
T3671 | 교실 105
↳ 문구 — `[` (js/world/raid/school.js:27)
T3672 | 교실 106
↳ 문구 — ` -26.4, -16.2, { ...CL, win: { side: 'E' } }], [` (js/world/raid/school.js:27)
T3673 | 토론 교실
↳ 문구 — `], ['교실 106', 0, -33.4, -24, -16.2, -6.2, CL], [` (js/world/raid/school.js:27)
T3674 | 카페테리아
↳ 문구 — `[` (js/world/raid/school.js:29)
T3675 | 조리실
↳ 문구 — `o: DG, n: 5, rows: 3, dark: 0.3, dist: 6.5 }], [` (js/world/raid/school.js:29)
T3676 | 식자재 창고
↳ 문구 — `, -14, { w: 'wc', fl: 'wcF', n: 3, rows: 2 }], [` (js/world/raid/school.js:29)
T3677 | 체육관
↳ 문구 — `[` (js/world/raid/school.js:30)
T3678 | 무대 뒤
↳ 문구 — `[` (js/world/raid/school.js:31)
T3679 | 탈의실
↳ 문구 — `-4, { fl: 'wood', w: 'concW', n: 2, win: 0 }], [` (js/world/raid/school.js:31)
T3680 | 체육 창고
↳ 문구 — `12, -4, { w: 'wc', fl: 'wcF', n: 2, win: 0 }], [` (js/world/raid/school.js:31)
T3681 | 교실 201
↳ 문구 — `[` (js/world/raid/school.js:33)
T3682 | 교실 202
↳ 문구 — `['교실 201', 1, -46, -36, 16.6, 26, CL], [` (js/world/raid/school.js:33)
T3683 | 교실 203
↳ 문구 — `6, CL], ['교실 202', 1, -36, -26, 16.6, 26, CL], [` (js/world/raid/school.js:33)
T3684 | 교사 업무실
↳ 문구 — `6, CL], ['교실 203', 1, -26, -16, 16.6, 26, CL], [` (js/world/raid/school.js:33)
T3685 | 컴퓨터실
↳ 문구 — `6, { fl: 'lino', n: 3, rows: 2, dark: 0.25 }], [` (js/world/raid/school.js:33)
T3686 | 학생회실
↳ 문구 — `1, -1, 10, 16.6, 26, { ...CL, fl: 'carpet' }], [` (js/world/raid/school.js:33)
T3687 | 생물실
↳ 문구 — `[` (js/world/raid/school.js:34)
T3688 | 교실 204
↳ 문구 — ` -37.4, 4, 13, { ...CL, fl: 'lino', win: 0 }], [` (js/world/raid/school.js:34)
T3689 | 남자 화장실
↳ 문구 — ` 0 }], ['교실 204', 1, -33.4, -23.8, 4, 13, CL], [` (js/world/raid/school.js:34)
T3690 | 여자 화장실
↳ 문구 — `, CL], ['남자 화장실', 1, -23.8, -19.1, 4, 13, WC], [` (js/world/raid/school.js:34)
T3691 | 교사 휴게실
↳ 문구 — `[` (js/world/raid/school.js:35)
T3692 | 음악실
↳ 문구 — ` 13, { fl: 'carpet', w: 'w2', n: 2, win: 0 }], [` (js/world/raid/school.js:35)
T3693 | 2층 서쪽 복도
↳ 문구 — `[` (js/world/raid/school.js:36)
T3694 | 2층 동쪽 복도
↳ 문구 — ` 복도', 1, -46, -16, 13, 16.6, { ...CO, n: 5 }], [` (js/world/raid/school.js:36)
T3695 | 서관 2층 복도
↳ 문구 — `쪽 복도', 1, -16, 18, 13, 16.6, { ...CO, n: 6 }], [` (js/world/raid/school.js:36)
T3696 | 도서관 복도
↳ 문구 — ` 1, -37.4, -33.4, -18.6, 13, { ...CO, n: 6 }], [` (js/world/raid/school.js:36)
T3697 | 교실 205
↳ 문구 — `[` (js/world/raid/school.js:38)
T3698 | 교실 206
↳ 문구 — `4, -26.4, -16, { ...CL, win: { side: 'W' } }], [` (js/world/raid/school.js:38)
T3699 | 스페인어 교실
↳ 문구 — ` } }], ['교실 206', 1, -46, -37.4, -16, -5, CL], [` (js/world/raid/school.js:38)
T3700 | 교실 207
↳ 문구 — `5, CL], ['스페인어 교실', 1, -46, -37.4, -5, 4, CL], [` (js/world/raid/school.js:38)
T3701 | 교실 208
↳ 문구 — ` -26.4, -16.2, { ...CL, win: { side: 'E' } }], [` (js/world/raid/school.js:38)
T3702 | 자료실
↳ 문구 — `], ['교실 208', 1, -33.4, -24, -16.2, -6.2, CL], [` (js/world/raid/school.js:38)
T3703 | 도서관
↳ 문구 — `[` (js/world/raid/school.js:40)
T3704 | 서고
↳ 문구 — `'w2', n: 5, rows: 3, dark: 0.35, dist: 6.5 }], [` (js/world/raid/school.js:40)
T3705 | 시청각실
↳ 문구 — `8, -22, -14, { fl: 'conc', n: 3, dark: 0.6 }], [` (js/world/raid/school.js:40)
T3706 | 1층
↳ 문구 — `loors: [0, 3.4], g: 0, bound: 70, gate: 7, fl: [` (js/world/raid/school.js:65)
T3707 | 2층
↳ 문구 — `: [0, 3.4], g: 0, bound: 70, gate: 7, fl: ['1층',` (js/world/raid/school.js:65)
T3708 | 운동장
↳ 문구 — `bound: 70, gate: 7, fl: ['1층', '2층'], yardLabel:` (js/world/raid/school.js:65)
T3709 | 시청각실
↳ 문구 — `host: (r) => [` (js/world/raid/school.js:74)
T3710 | 방송실
↳ 문구 — `host: (r) => ['시청각실',` (js/world/raid/school.js:74)
T3711 | 무대 뒤
↳ 문구 — `host: (r) => ['시청각실', '방송실',` (js/world/raid/school.js:74)
T3712 | 자료실
↳ 문구 — `host: (r) => ['시청각실', '방송실', '무대 뒤',` (js/world/raid/school.js:74)
T3713 | 서고
↳ 문구 — `host: (r) => ['시청각실', '방송실', '무대 뒤', '자료실',` (js/world/raid/school.js:74)
T3714 | 교실 101
↳ 문구 — `klass(` (js/world/raid/school.js:87)
T3715 | 교실 102
↳ 문구 — `klass('교실 101', 0, 'E', 0); klass(` (js/world/raid/school.js:87)
T3716 | 교실 103
↳ 문구 — `, 0, 'E', 0); klass('교실 102', 0, 'E', 1); klass(` (js/world/raid/school.js:87)
T3717 | 교실 104
↳ 문구 — `, 0, 'E', 1); klass('교실 103', 0, 'W', 2); klass(` (js/world/raid/school.js:87)
T3718 | 연극 교실
↳ 문구 — `, 0, 'W', 2); klass('교실 104', 0, 'E', 1); klass(` (js/world/raid/school.js:87)
T3719 | 교실 105
↳ 문구 — `', 0, 'E', 1); klass('연극 교실', 0, 'N', 2); klass(` (js/world/raid/school.js:87)
T3720 | 교실 106
↳ 문구 — `, 0, 'N', 2); klass('교실 105', 0, 'N', 0); klass(` (js/world/raid/school.js:87)
T3721 | 토론 교실
↳ 문구 — `, 0, 'N', 0); klass('교실 106', 0, 'S', 1); klass(` (js/world/raid/school.js:87)
T3722 | 교실 201
↳ 문구 — `klass(` (js/world/raid/school.js:88)
T3723 | 교실 202
↳ 문구 — `klass('교실 201', 1, 'E', 1); klass(` (js/world/raid/school.js:88)
T3724 | 교실 203
↳ 문구 — `, 1, 'E', 1); klass('교실 202', 1, 'W', 2); klass(` (js/world/raid/school.js:88)
T3725 | 교실 204
↳ 문구 — `, 1, 'W', 2); klass('교실 203', 1, 'E', 0); klass(` (js/world/raid/school.js:88)
T3726 | 교실 205
↳ 문구 — `, 1, 'E', 0); klass('교실 204', 1, 'E', 2); klass(` (js/world/raid/school.js:88)
T3727 | 교실 206
↳ 문구 — `, 1, 'E', 2); klass('교실 205', 1, 'N', 1); klass(` (js/world/raid/school.js:88)
T3728 | 스페인어 교실
↳ 문구 — `, 1, 'N', 1); klass('교실 206', 1, 'S', 0); klass(` (js/world/raid/school.js:88)
T3729 | 교실 207
↳ 문구 — ` 1, 'S', 0); klass('스페인어 교실', 1, 'N', 0); klass(` (js/world/raid/school.js:88)
T3730 | 교실 208
↳ 문구 — `, 1, 'N', 0); klass('교실 207', 1, 'N', 2); klass(` (js/world/raid/school.js:88)
T3731 | 과학실
↳ 문구 — `for (const [n, f] of [[` (js/world/raid/school.js:90)
T3732 | 생물실
↳ 문구 — `for (const [n, f] of [['과학실', 0], [` (js/world/raid/school.js:90)
T3733 | 미술실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:91)
T3734 | 기술실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:92)
T3735 | 중앙 현관
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:94)
T3736 | 학교 사무실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:96)
T3737 | 교장실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:97)
T3738 | 보건실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:98)
T3739 | 방송실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:100)
T3740 | 인쇄실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:102)
T3741 | 남자 화장실
↳ 문구 — `for (const f of [0, 1]) { toilet(get(` (js/world/raid/school.js:104)
T3742 | 여자 화장실
↳ 문구 — `toilet(get('남자 화장실', f), 'N', true); toilet(get(` (js/world/raid/school.js:104)
T3743 | 2층 서쪽 복도
↳ 문구 — `const w = get(f ?` (js/world/raid/school.js:108)
T3744 | 1층 서쪽 복도
↳ 문구 — `const w = get(f ? '2층 서쪽 복도' :` (js/world/raid/school.js:108)
T3745 | 서관 2층 복도
↳ 문구 — `et(f ? '2층 서쪽 복도' : '1층 서쪽 복도', f), wc = get(f ?` (js/world/raid/school.js:108)
T3746 | 서관 1층 복도
↳ 문구 — ` 복도' : '1층 서쪽 복도', f), wc = get(f ? '서관 2층 복도' :` (js/world/raid/school.js:108)
T3747 | 2층 동쪽 복도
↳ 문구 — `get(f ? '서관 2층 복도' : '서관 1층 복도', f), e = get(f ?` (js/world/raid/school.js:108)
T3748 | 1층 동쪽 복도
↳ 문구 — `층 복도' : '서관 1층 복도', f), e = get(f ? '2층 동쪽 복도' :` (js/world/raid/school.js:108)
T3749 | 카페테리아
↳ 문구 — `grid(get(` (js/world/raid/school.js:114)
T3750 | 카페테리아
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:115)
T3751 | 조리실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:116)
T3752 | 식자재 창고
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:117)
T3753 | 체육관
↳ 문구 — `9, PI, { wall: true, c: false }); const g = get(` (js/world/raid/school.js:120)
T3754 | 무대 뒤
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:123)
T3755 | 탈의실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:124)
T3756 | 체육 창고
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:125)
T3757 | 교사 업무실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:127)
T3758 | 컴퓨터실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:128)
T3759 | 학생회실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:129)
T3760 | 교사 휴게실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:130)
T3761 | 음악실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:131)
T3762 | 자료실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:132)
T3763 | 도서관
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:134)
T3764 | 서고
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:136)
T3765 | 시청각실
↳ 문구 — `{ const c = get(` (js/world/raid/school.js:137)
T3766 | 바깥 철계단 → 2층 복도 서쪽 끝. 서관 위층부터 훑음
↳ 설명 — `W', x: -46, z: 14.8, dz: -2.9, id: 'fire', desc:` (js/world/raid/school.js:151)
T3767 | 중앙 현관
↳ 이름 — `{ id: 'front', name:` (js/world/raid/school.js:153)
T3768 | 유리 양문 → 현관 홀. 본관 복도 양쪽에서 동시에 보임
↳ 설명 — `', x: -10, z: 33, yaw: 0, dx: -10, dz: 26, desc:` (js/world/raid/school.js:153)
T3769 | 서쪽 옆문
↳ 이름 — `{ id: 'west', name:` (js/world/raid/school.js:154)
T3770 | 철 양문 → 1층 서쪽 복도 끝. 교실이 양쪽으로 이어짐
↳ 설명 — ` z: 17.4, yaw: -PI / 2, dx: -46, dz: 14.8, desc:` (js/world/raid/school.js:154)
T3771 | 체육관
↳ 이름 — `{ id: 'gym', name:` (js/world/raid/school.js:155)
T3772 | 높은 철 양문 → 체육관. 넓고 가릴 것이 적음
↳ 설명 — `', x: 32, z: 31.6, yaw: 0, dx: 32, dz: 26, desc:` (js/world/raid/school.js:155)
T3773 | 카페테리아 반입구
↳ 이름 — `{ id: 'dock', name:` (js/world/raid/school.js:156)
T3774 | 높은 철 양문 → 식자재 창고 · 조리실. 뒤쪽에서 들어감
↳ 설명 — `, x: 13, z: -27, yaw: PI, dx: 13, dz: -22, desc:` (js/world/raid/school.js:156)
T3775 | 안뜰
↳ 이름 — `{ id: 'court', name:` (js/world/raid/school.js:157)
T3776 | 안뜰의 철 양문 → 카페테리아. 서관 창에서 내려다보임
↳ 설명 — ` -13, z: -5, yaw: -PI / 2, dx: -8, dz: -5, desc:` (js/world/raid/school.js:157)

## js/world/raid/train.js
_기타 게임 문구_

T3777 | 거실
↳ 문구 — `spots: [[` (js/world/raid/train.js:17)
T3778 | 거실
↳ 문구 — `spots: [['거실', -28.6, 20.4], [` (js/world/raid/train.js:17)
T3779 | 거실
↳ 문구 — `ts: [['거실', -28.6, 20.4], ['거실', -28.4, 26.6], [` (js/world/raid/train.js:17)
T3780 | 주방
↳ 문구 — `.4], ['거실', -28.4, 26.6], ['거실', -22.2, 20.6], [` (js/world/raid/train.js:17)
T3781 | 주방
↳ 문구 — `.6], ['거실', -22.2, 20.6], ['주방', -38.4, 20.6], [` (js/world/raid/train.js:17)
T3782 | 주방
↳ 문구 — `20.6], ['주방', -38.4, 20.6], ['주방', -34, 26.4], [` (js/world/raid/train.js:17)
T3783 | 통로
↳ 문구 — `, 20.6], ['주방', -34, 26.4], ['주방', -31.4, 21], [` (js/world/raid/train.js:17)
T3784 | 통로
↳ 문구 — `26.4], ['주방', -31.4, 21], ['통로', -38.8, 17.5], [` (js/world/raid/train.js:17)
T3785 | 침실
↳ 문구 — `21], ['통로', -38.8, 17.5], ['통로', -29.6, 17.6], [` (js/world/raid/train.js:17)
T3786 | 침실
↳ 문구 — `7.5], ['통로', -29.6, 17.6], ['침실', -38.8, 9.4], [` (js/world/raid/train.js:17)
T3787 | 사무실
↳ 문구 — `17.6], ['침실', -38.8, 9.4], ['침실', -33.2, 9.6], [` (js/world/raid/train.js:17)
T3788 | 사무실
↳ 문구 — `9.4], ['침실', -33.2, 9.6], ['사무실', -30.8, 9.4], [` (js/world/raid/train.js:17)
T3789 | 창고
↳ 문구 — `.6], ['사무실', -30.8, 9.4], ['사무실', -27.2, 9.6], [` (js/world/raid/train.js:17)
T3790 | 창고
↳ 문구 — `9.4], ['사무실', -27.2, 9.6], ['창고', -24.8, 9.4], [` (js/world/raid/train.js:17)
T3791 | 1층
↳ 문구 — `H, floors: [0], roof: FH, g: 0, bound: 46, fl: [` (js/world/raid/train.js:21)
T3792 | 훈련장
↳ 문구 — ` [[X0, X1, ZE, Z1], [X0, 4, Z0, ZE]], yardLabel:` (js/world/raid/train.js:21)
T3793 | 장비실
↳ 문구 — `R(` (js/world/raid/train.js:47)
T3794 | 사격장
↳ 문구 — `R('장비실', 4, X1, 20, Z1, { n: 3 }); R(` (js/world/raid/train.js:47)
T3795 | 엄폐 훈련실
↳ 문구 — ` X1, ZE, 20, { n: 5, power: 1.1, dist: 11 }); R(` (js/world/raid/train.js:47)
T3796 | 암실
↳ 문구 — `: 11 }); R('엄폐 훈련실', -4, 4, 8, 20, { n: 2 }); R(` (js/world/raid/train.js:47)
T3797 | 문 훈련 1
↳ 문구 — `R(` (js/world/raid/train.js:48)
T3798 | 문 훈련 2
↳ 문구 — `'문 훈련 1', -4, 4, P[1][1], P[0][1], { n: 1 }); R(` (js/world/raid/train.js:48)
T3799 | 문 훈련 3
↳ 문구 — `'문 훈련 2', -4, 4, P[2][1], P[1][1], { n: 1 }); R(` (js/world/raid/train.js:48)
T3800 | 섬광탄 방
↳ 문구 — `); R('문 훈련 3', -4, 4, Z0, P[2][1], { n: 1 }); R(` (js/world/raid/train.js:48)
T3801 | 상황 훈련 1
↳ 문구 — `R(` (js/world/raid/train.js:49)
T3802 | 상황 훈련 2
↳ 문구 — `황 훈련 1', X0, -4, P[4][1], P[5][1], { n: 2 }); R(` (js/world/raid/train.js:49)
T3803 | 상황 훈련 3
↳ 문구 — `황 훈련 2', X0, -4, P[5][1], P[6][1], { n: 2 }); R(` (js/world/raid/train.js:49)
T3804 | 브리핑실
↳ 문구 — ` R('상황 훈련 3', X0, -4, P[6][1], 20, { n: 2 }); R(` (js/world/raid/train.js:49)
T3805 | 거실
↳ 문구 — `0, q1, s0, s1, { n: 0, dark: 0, lit: true }); r(` (js/world/raid/train.js:110)
T3806 | 주방
↳ 문구 — `rk: 0, lit: true }); r('거실', -30, x1, a, z1); r(` (js/world/raid/train.js:110)
T3807 | 통로
↳ 문구 — `실', -30, x1, a, z1); r('주방', x0, -30, a, z1); r(` (js/world/raid/train.js:110)
T3808 | 침실
↳ 문구 — `'주방', x0, -30, a, z1); r('통로', x0, x1, b, a); r(` (js/world/raid/train.js:110)
T3809 | 사무실
↳ 문구 — `'통로', x0, x1, b, a); r('침실', x0, -32, z0, b); r(` (js/world/raid/train.js:110)
T3810 | 창고
↳ 문구 — `, x0, -32, z0, b); r('사무실', -32, -26, z0, b); r(` (js/world/raid/train.js:110)
T3811 | 장비실
↳ 이름 — `eturn { marks: [], entries: [{ id: 'door', name:` (js/world/raid/train.js:126)

## js/world/raidMap.js
_기타 게임 문구_

T3812 | 비상계단
↳ 문구 — `({ f, zd, dz = 2.7, w = 1.4, id = 'fire', name =` (js/world/raidMap.js:253)

## js/world/raidMaps.js
_기타 게임 문구_

T3813 | 항만 물류 사무동
↳ 이름 — `{ id: 'office', name:` (js/world/raidMaps.js:3)
T3814 | 메릴랜드주 그레이헤이븐
↳ 이름 — `{ id: 'office', name: '항만 물류 사무동', loc:` (js/world/raidMaps.js:3)
T3815 | BLACK TIDE 회계 거점
↳ 부제 — `e', name: '항만 물류 사무동', loc: '메릴랜드주 그레이헤이븐', sub:` (js/world/raidMaps.js:3)
T3816 | 지하 1층 ~ 지상 2층
↳ 이름 — `: '메릴랜드주 그레이헤이븐', sub: 'BLACK TIDE 회계 거점', size:` (js/world/raidMaps.js:3)
T3817 | 사무실 · 서버실 · 지하 유치실
↳ 이름 — `'BLACK TIDE 회계 거점', size: '지하 1층 ~ 지상 2층', feel:` (js/world/raidMaps.js:3)
T3818 | 보통
↳ 이름 — ` 1층 ~ 지상 2층', feel: '사무실 · 서버실 · 지하 유치실', level:` (js/world/raidMaps.js:3)
T3819 | 무장조직 BLACK TIDE 가 이 사무동을 돈세탁 장부 거점으로 씁니다. 안에 직원과 인질이 섞여 있습니다.
↳ 문구 — `story:` (js/world/raidMaps.js:4)
T3820 | 해안가 낡은 아파트
↳ 이름 — `{ id: 'apt', name:` (js/world/raidMaps.js:5)
T3821 | 메릴랜드주 그레이헤이븐
↳ 이름 — `{ id: 'apt', name: '해안가 낡은 아파트', loc:` (js/world/raidMaps.js:5)
T3822 | BLACK TIDE 은신처
↳ 부제 — `', name: '해안가 낡은 아파트', loc: '메릴랜드주 그레이헤이븐', sub:` (js/world/raidMaps.js:5)
T3823 | 지상 3층 · 12세대
↳ 이름 — `oc: '메릴랜드주 그레이헤이븐', sub: 'BLACK TIDE 은신처', size:` (js/world/raidMaps.js:5)
T3824 | 긴 복도 · 세대마다 방 여러 개 · 모퉁이 많음
↳ 이름 — `b: 'BLACK TIDE 은신처', size: '지상 3층 · 12세대', feel:` (js/world/raidMaps.js:5)
T3825 | 어려움
↳ 이름 — `세대', feel: '긴 복도 · 세대마다 방 여러 개 · 모퉁이 많음', level:` (js/world/raidMaps.js:5)
T3826 | 철거를 앞둔 낡은 임대 아파트에 BLACK TIDE 조직원들이 숨어 지냅니다. 아직 떠나지 못한 주민들이 같은 층에 삽니다.
↳ 문구 — `story:` (js/world/raidMaps.js:6)
T3827 | 부두 옆 모텔
↳ 이름 — `{ id: 'motel', name:` (js/world/raidMaps.js:7)
T3828 | 메릴랜드주 그레이헤이븐
↳ 이름 — `{ id: 'motel', name: '부두 옆 모텔', loc:` (js/world/raidMaps.js:7)
T3829 | BLACK TIDE 거래 장소
↳ 부제 — `tel', name: '부두 옆 모텔', loc: '메릴랜드주 그레이헤이븐', sub:` (js/world/raidMaps.js:7)
T3830 | 지상 2층 · 바깥 복도
↳ 이름 — `: '메릴랜드주 그레이헤이븐', sub: 'BLACK TIDE 거래 장소', size:` (js/world/raidMaps.js:7)
T3831 | 문마다 바깥으로 열림 · 진입구 많음
↳ 이름 — `'BLACK TIDE 거래 장소', size: '지상 2층 · 바깥 복도', feel:` (js/world/raidMaps.js:7)
T3832 | 쉬움
↳ 이름 — `층 · 바깥 복도', feel: '문마다 바깥으로 열림 · 진입구 많음', level:` (js/world/raidMaps.js:7)
T3833 | BLACK TIDE 가 모텔을 통째로 빌려 물건을 넘기고 있습니다. 직원과 손님 몇 명이 방에 갇혀 있습니다.
↳ 문구 — `story:` (js/world/raidMaps.js:8)
T3834 | 폐쇄 냉동 창고
↳ 이름 — `{ id: 'cold', name:` (js/world/raidMaps.js:9)
T3835 | 메릴랜드주 그레이헤이븐
↳ 이름 — `{ id: 'cold', name: '폐쇄 냉동 창고', loc:` (js/world/raidMaps.js:9)
T3836 | BLACK TIDE 밀수 창고
↳ 부제 — `ld', name: '폐쇄 냉동 창고', loc: '메릴랜드주 그레이헤이븐', sub:` (js/world/raidMaps.js:9)
T3837 | 냉동실 2 · 가공장 · 사무 2층
↳ 이름 — `: '메릴랜드주 그레이헤이븐', sub: 'BLACK TIDE 밀수 창고', size:` (js/world/raidMaps.js:9)
T3838 | 넓고 어두움 · 긴 사선 · 안개
↳ 이름 — ` TIDE 밀수 창고', size: '냉동실 2 · 가공장 · 사무 2층', feel:` (js/world/raidMaps.js:9)
T3839 | 어려움
↳ 이름 — `가공장 · 사무 2층', feel: '넓고 어두움 · 긴 사선 · 안개', level:` (js/world/raidMaps.js:9)
T3840 | 문 닫은 냉동 창고에서 BLACK TIDE 가 밀수품을 다시 포장합니다. 붙잡힌 인부들이 안에서 일하고 있습니다.
↳ 문구 — `story:` (js/world/raidMaps.js:10)
T3841 | 애시그로브 중학교
↳ 이름 — `{ id: 'school', co: 1, name:` (js/world/raidMaps.js:12)
T3842 | 오하이오주 애시그로브
↳ 이름 — `{ id: 'school', co: 1, name: '애시그로브 중학교', loc:` (js/world/raidMaps.js:12)
T3843 | 무장 테러 단체 점거
↳ 부제 — `: 1, name: '애시그로브 중학교', loc: '오하이오주 애시그로브', sub:` (js/world/raidMaps.js:12)
T3844 | 지상 2층 · 방 50여 개 · 체육관
↳ 이름 — `', loc: '오하이오주 애시그로브', sub: '무장 테러 단체 점거', size:` (js/world/raidMaps.js:12)
T3845 | 긴 복도 두 줄 · 교실 앞뒤로 문 · 두 층 높이 체육관
↳ 이름 — ` 테러 단체 점거', size: '지상 2층 · 방 50여 개 · 체육관', feel:` (js/world/raidMaps.js:12)
T3846 | 매우 어려움
↳ 이름 — `feel: '긴 복도 두 줄 · 교실 앞뒤로 문 · 두 층 높이 체육관', level:` (js/world/raidMaps.js:12)
T3847 | 소총으로 무장한 테러 단체가 학교를 점거했습니다. 대부분 대피했지만, 교직원과 어린이 몇 명이 빠져나오지 못하고 교실에 숨어 있습니다.
↳ 문구 — `story:` (js/world/raidMaps.js:13)
T3848 | 클럽 루미나
↳ 이름 — `{ id: 'club', co: 1, name:` (js/world/raidMaps.js:14)
T3849 | 플로리다주 산벨로
↳ 이름 — `{ id: 'club', co: 1, name: '클럽 루미나', loc:` (js/world/raidMaps.js:14)
T3850 | 마약 조직 점거
↳ 부제 — `', co: 1, name: '클럽 루미나', loc: '플로리다주 산벨로', sub:` (js/world/raidMaps.js:14)
T3851 | 지하 1층 ~ 지상 2층 · 방 60여 개
↳ 이름 — `럽 루미나', loc: '플로리다주 산벨로', sub: '마약 조직 점거', size:` (js/world/raidMaps.js:14)
T3852 | 2층 난간에서 내려다보는 메인 홀 · 색 조명 · 지하 제조실
↳ 이름 — `약 조직 점거', size: '지하 1층 ~ 지상 2층 · 방 60여 개', feel:` (js/world/raidMaps.js:14)
T3853 | 매우 어려움
↳ 이름 — `el: '2층 난간에서 내려다보는 메인 홀 · 색 조명 · 지하 제조실', level:` (js/world/raidMaps.js:14)
T3854 | 마약 조직이 클럽을 통째로 차지하고 지하에서 약을 만들어 포장합니다. 직원 몇 명이 빠져나오지 못했습니다.
↳ 문구 — `story:` (js/world/raidMaps.js:15)
T3855 | 카디라 안뜰 건물
↳ 이름 — `{ id: 'desert', co: 1, name:` (js/world/raidMaps.js:16)
T3856 | 중동 · 카디라
↳ 이름 — `{ id: 'desert', co: 1, name: '카디라 안뜰 건물', loc:` (js/world/raidMaps.js:16)
T3857 | 무장 집단 ‘모래칼 여단’ 점거
↳ 부제 — ` co: 1, name: '카디라 안뜰 건물', loc: '중동 · 카디라', sub:` (js/world/raidMaps.js:16)
T3858 | 지하 땅굴 ~ 지상 3층 · 방 60여 개
↳ 이름 — `loc: '중동 · 카디라', sub: '무장 집단 ‘모래칼 여단’ 점거', size:` (js/world/raidMaps.js:16)
T3859 | 트인 안뜰을 둘러싼 회랑 · 층마다 마주 보는 난간 · 땅굴
↳ 이름 — ` 여단’ 점거', size: '지하 땅굴 ~ 지상 3층 · 방 60여 개', feel:` (js/world/raidMaps.js:16)
T3860 | 매우 어려움
↳ 이름 — `eel: '트인 안뜰을 둘러싼 회랑 · 층마다 마주 보는 난간 · 땅굴', level:` (js/world/raidMaps.js:16)
T3861 | 사막 마을 카디라의 옛 여관을 무장 집단 ‘모래칼 여단’이 차지했습니다. 이곳에 살던 주민 몇 명이 안에 붙잡혀 있습니다.
↳ 문구 — `story:` (js/world/raidMaps.js:17)
T3862 | 브래닉 플라자
↳ 이름 — `{ id: 'plaza', co: 1, name:` (js/world/raidMaps.js:18)
T3863 | 일리노이주 브래닉
↳ 이름 — `{ id: 'plaza', co: 1, name: '브래닉 플라자', loc:` (js/world/raidMaps.js:18)
T3864 | 도주하던 무장 강도단이 점거
↳ 부제 — `, co: 1, name: '브래닉 플라자', loc: '일리노이주 브래닉', sub:` (js/world/raidMaps.js:18)
T3865 | 지하 1층 ~ 지상 4층 · 방 60여 개
↳ 이름 — ` loc: '일리노이주 브래닉', sub: '도주하던 무장 강도단이 점거', size:` (js/world/raidMaps.js:18)
T3866 | 층마다 긴 복도 하나 · 트인 로비 · 사복 용의자가 가장 많음
↳ 이름 — `강도단이 점거', size: '지하 1층 ~ 지상 4층 · 방 60여 개', feel:` (js/world/raidMaps.js:18)
T3867 | 매우 어려움
↳ 이름 — `l: '층마다 긴 복도 하나 · 트인 로비 · 사복 용의자가 가장 많음', level:` (js/world/raidMaps.js:18)
T3868 | 달아나던 무장 강도단이 영업 중이던 플라자 건물로 숨어들었습니다. 옷차림만으로는 손님과 구별되지 않습니다.
↳ 문구 — `story:` (js/world/raidMaps.js:19)
T3869 | 진압 훈련장
↳ 이름 — `const TRAIN = { id: 'train', name:` (js/world/raidMaps.js:22)
T3870 | 미국
↳ 이름 — `onst TRAIN = { id: 'train', name: '진압 훈련장', loc:` (js/world/raidMaps.js:22)
T3871 | TF-09 훈련 건물
↳ 부제 — `= { id: 'train', name: '진압 훈련장', loc: '미국', sub:` (js/world/raidMaps.js:22)
T3872 | 본관 + 킬하우스
↳ 이름 — `: '진압 훈련장', loc: '미국', sub: 'TF-09 훈련 건물', size:` (js/world/raidMaps.js:22)

## js/world/zone/biomes.js
_기타 게임 문구_

T3873 | 숲
↳ 문구 — `ko:` (js/world/zone/biomes.js:7)
T3874 | 해안
↳ 문구 — `ko:` (js/world/zone/biomes.js:17)
T3875 | 설원
↳ 문구 — `ko:` (js/world/zone/biomes.js:34)
T3876 | 산악
↳ 문구 — `ko:` (js/world/zone/biomes.js:45)
T3877 | 사막
↳ 문구 — `ko:` (js/world/zone/biomes.js:59)
T3878 | 평원
↳ 문구 — `ko:` (js/world/zone/biomes.js:73)
T3879 | 늪지
↳ 문구 — `ko:` (js/world/zone/biomes.js:84)
T3880 | 도심
↳ 문구 — `ko:` (js/world/zone/biomes.js:95)

## js/world/zone/front.js
_기타 게임 문구_

T3881 | 폭약 설치
↳ 항목 이름 — `, bz0) + 1.1, bz0 + 0.7), enabled: false, label:` (js/world/zone/front.js:161)

## js/world/zone/terrain.js
_기타 게임 문구_

T3882 | 그림을 받지 못함: 
↳ 오류 안내 — `() => res(im); im.onerror = () => rej(new Error(` (js/world/zone/terrain.js:13)
