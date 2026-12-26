# CITY FRONT 게임 문구 목록

게임에 나오는 한글 문장 737개. 형식: `번호 | 문장` (그 아래 줄 `↳` 는 어디에 쓰이는지).

## 고칠 때 규칙 (Gemini 에게 같이 보내 주세요)
- **번호(T0001 …)와 `|` 는 그대로 두고, `|` 뒤 문장만 고칩니다.** `↳` 줄은 지워도 됩니다.
- `${...}` 는 게임이 숫자·이름을 끼워 넣는 자리입니다. **글자 하나도 바꾸지 말고** 위치만 옮길 수 있습니다.
- `<b>`, `<br>`, `\n` 같은 표시는 그대로 둡니다. 키 이름(WASD, Tab, Z, Esc 등)과 영어 호출부호(ACTUAL, WRAITH 등)도 그대로 둡니다.
- 한 문장을 지나치게 길게 늘리지 마세요 (화면 칸이 좁은 곳이 많습니다). 고칠 필요 없는 줄은 그대로 두면 됩니다.
- 다 고친 뒤 전체 목록을 같은 형식으로 돌려주면, `python3 tools/texts.py apply 파일` 로 게임에 한 번에 넣습니다.


## index.html
_화면 틀 (로비 메뉴·버튼·설명·창 제목·조작법 등 HTML 에 직접 적힌 문구)_

T0001 | Shift 숨 참기
↳ HTML div#scopeOv > div#breath > span (index.html:29)
T0002 | 사격장 · 베타
↳ HTML div#hud > div#topLeft > div#modeLabel (index.html:34)
T0003 | 처치 0 · 헤드샷 0 · 명중률 0%
↳ HTML div#hud > div#topLeft > div#score (index.html:35)
T0004 | 서기
↳ HTML div#vitals > div#vrow st > span#stText (index.html:44)
T0005 | 은신
↳ HTML div#hud > div#stealth > span#stealthText (index.html:47)
T0006 | 돌격소총
↳ HTML div#hud > div#weaponBox > div#weaponName (index.html:50)
T0007 | R 재장전
↳ HTML body > div#hud > div#reloadHint (index.html:59)
T0008 | 야간투시
↳ HTML body > div#hud > div#nvTag (index.html:60)
T0009 | 탄약 보급
↳ HTML div#hud > div#prompt > span (index.html:61)
T0010 | 목표
↳ HTML div#hud > div#objective > span#lbl (index.html:66)
T0011 | 일시정지
↳ HTML <button> aria-label 속성 (index.html:69)
T0012 | 전체 지도
↳ HTML <button> aria-label 속성 (index.html:70)
T0013 | 전체화면
↳ HTML <button> aria-label 속성 (index.html:71)
T0014 | 화면을 클릭하면 조작이 시작됩니다
↳ HTML html > body > div#clickHint (index.html:74)
T0015 | 임무 1 · 검은 밀물
↳ HTML div#intro > div#introCard > span (index.html:80)
T0016 | 클릭 · 탭 · 아무 키 — 건너뛰기
↳ HTML body > div#intro > div#skip (index.html:81)
T0017 | 사격
↳ HTML body > div#touch > button#tFire (index.html:89)
T0018 | 조준
↳ HTML body > div#touch > button#tAds (index.html:90)
T0019 | 점프
↳ HTML body > div#touch > button#tJump (index.html:91)
T0020 | 앉기
↳ HTML body > div#touch > button#tCrouch (index.html:92)
T0021 | 재장전
↳ HTML body > div#touch > button#tReload (index.html:93)
T0022 | 무기
↳ HTML body > div#touch > button#tWeapon (index.html:94)
T0023 | 보급
↳ HTML body > div#touch > button#tInteract (index.html:95)
T0024 | 대거
↳ HTML body > div#touch > button#tMelee (index.html:96)
T0025 | 야투
↳ HTML body > div#touch > button#tNV (index.html:97)
T0026 | 불러오는 중…
↳ HTML body > div#loading > div#loadText (index.html:104)
T0027 | 주소창·탭 줄 없이 화면 전체로:
↳ HTML div#title > div#a2hs > b (index.html:108)
T0028 | 위쪽
↳ HTML body > div#title > div#a2hs (index.html:108)
T0029 | 공유 버튼
↳ HTML div#title > div#a2hs > b (index.html:108)
T0030 | (네모 위 화살표) →
↳ HTML body > div#title > div#a2hs (index.html:108)
T0031 | 홈 화면에 추가
↳ HTML div#title > div#a2hs > b (index.html:108)
T0032 | → 홈 화면의 CITY FRONT 아이콘으로 실행
↳ HTML body > div#title > div#a2hs (index.html:108)
T0033 | 닫기
↳ HTML <button> aria-label 속성 (index.html:108)
T0034 | TASK FORCE 09 // 베타
↳ HTML header#clHead > div#btLogo > span#clVer (index.html:111)
T0035 | 캠페인
↳ HTML nav#clMenu > button#clM > span (index.html:116)
T0036 | 준비 중
↳ HTML nav#clMenu > button#clM > span (index.html:117)
T0037 | 교전 · 사격장 · 웨이브
↳ HTML nav#clMenu > button#clM > span (index.html:118)
T0038 | 장비
↳ HTML nav#clMenu > button#clM > span (index.html:119)
T0039 | 대원
↳ HTML nav#clMenu > button#clM > span (index.html:120)
T0040 | 계정
↳ HTML nav#clMenu > button#btnAcct > span#acctLabel (index.html:121)
T0041 | 설정
↳ HTML nav#clMenu > button#clM > span (index.html:122)
T0042 | 조작법
↳ HTML nav#clMenu > button#clM > span (index.html:123)
T0043 | 전체화면
↳ HTML nav#clMenu > button#btnFull > span#fsLabel (index.html:124)
T0044 | CAMPAIGN · 캠페인
↳ HTML section#pCamp > div#clPromo > div#clKicker (index.html:130)
T0045 | 북해의 산업 항구 포트 발틱. 무장 용병 조직 카론 PMC가 항구를 점거했다. 태스크포스 09의 단독 침투 요원 WRAITH가 되어 고무보트로 상륙한다.
↳ HTML section#pCamp > div#clPromo > p (index.html:132)
T0046 | 프롤로그 · 35초 상륙 인트로 → 제1 관제탑 접근
↳ HTML div#clPromo > ul > li (index.html:133)
T0047 | 임무 1 · 검은 밀물 (항만운영사무소)
↳ HTML div#clPromo > ul > li (index.html:133)
T0048 | 임무 2 · 유령 화물선
↳ HTML div#clPromo > ul > li (index.html:133)
T0049 | 캠페인 맵 불러오기
↳ HTML section#pCamp > div#clPromo > button#btnCampaign (index.html:134)
T0050 | OPERATIONS · 단독 훈련 · 교전 · 강습 작전
↳ HTML div#clBody > section#pOps > div#clKicker (index.html:138)
T0051 | 강습 작전 난이도
↳ HTML section#pOps > div#diffBox > b (index.html:139)
T0052 | 정찰
↳ HTML div#diffBox > div#diffRow > button (index.html:139)
T0053 | 교전
↳ HTML div#diffBox > div#diffRow > button (index.html:139)
T0054 | 강습
↳ HTML div#diffBox > div#diffRow > button (index.html:139)
T0055 | 섬멸
↳ HTML div#diffBox > div#diffRow > button (index.html:139)
T0056 | 지옥
↳ HTML div#diffBox > div#diffRow > button (index.html:139)
T0057 | 교전
↳ HTML div#opsGrid > button#btnCombat > b (index.html:141)
T0058 | 적이 순찰하다 발견하면 엄폐하고 반격 · 난이도는 설정에서
↳ HTML div#opsGrid > button#btnCombat > span (index.html:141)
T0059 | 사격장
↳ HTML div#opsGrid > button#btnPlay > b (index.html:142)
T0060 | 가만히 있는 표적으로 사격·조작 연습
↳ HTML div#opsGrid > button#btnPlay > span (index.html:142)
T0061 | 웨이브 서바이벌
↳ HTML div#opsGrid > button#btnWave > b (index.html:143)
T0062 | 점점 많아지고 강해지는 적을 버텨내기 · 웨이브 사이 보급
↳ HTML div#opsGrid > button#btnWave > span (index.html:143)
T0063 | 강습 작전 ① 병사
↳ HTML div#opsGrid > button#btnPve > b (index.html:144)
T0064 | 캠페인 맵 · 수송기에서 낙하산 강하 · 무장 병력 · 난이도별 목표 2~5개 · 스트라타젬(Z · 방향 코드)으로 지원 무기·공중 지원(전투기 폭격)·포탑 · 헬기로 탈출
↳ HTML div#opsGrid > button#btnPve > span (index.html:144)
T0065 | 강습 작전 ② 좀비
↳ HTML div#opsGrid > button#btnPvez > b (index.html:145)
T0066 | 새 맵
↳ HTML div#opsGrid > button#btnPvez > span (index.html:145)
T0067 | 격리구역 7지구
↳ HTML button#btnPvez > span > b (index.html:145)
T0068 | — 판마다 섹터가 새로 뽑히는 넓은 폐허 들판, 멀리 떠도는 수백 마리 무리. 감염원 둥지 · 재밍 장치 · 무전 중계기 파괴 후 강변 탈출. 워커 · 헌터 · 브루저 · 차저 · 기가 워커 (가끔 색이 다른 변종)
↳ HTML div#opsGrid > button#btnPvez > span (index.html:145)
T0069 | 교전 · 사격장 · 웨이브는 기본 항구 맵에서 진행합니다 (스트라타젬 Z 사용 가능).
↳ HTML section#pOps > div#opsOther > p (index.html:147)
T0070 | 기본 맵 불러오기
↳ HTML section#pOps > div#opsOther > button#clOther (index.html:147)
T0071 | LOADOUT · 주무기 선택 (1번)
↳ HTML div#clBody > section#pGear > div#clKicker (index.html:151)
T0072 | 돌격소총
↳ HTML div#gearGrid > button#gearCard > b (index.html:153)
T0073 | 5.56mm · 30발 · 연사
↳ HTML div#gearGrid > button#gearCard > span (index.html:153)
T0074 | 근·중거리 만능
↳ HTML div#gearGrid > button#gearCard > em (index.html:153)
T0075 | 펌프 산탄총
↳ HTML div#gearGrid > button#gearCard > b (index.html:154)
T0076 | 12게이지 · 7발 · 한 발씩 장전
↳ HTML div#gearGrid > button#gearCard > span (index.html:154)
T0077 | 근거리 일격 · 펌프 장전
↳ HTML div#gearGrid > button#gearCard > em (index.html:154)
T0078 | 지정사수소총
↳ HTML div#gearGrid > button#gearCard > b (index.html:155)
T0079 | 7.62mm · 20발 · 반자동 · 4배율
↳ HTML div#gearGrid > button#gearCard > span (index.html:155)
T0080 | 중·원거리 · 몸통 2발
↳ HTML div#gearGrid > button#gearCard > em (index.html:155)
T0081 | 항상 휴대
↳ HTML section#pGear > div#gearFixed > b (index.html:157)
T0082 | 2 소음 권총 · 4 수류탄 · 5 섬광탄 · 6 대거 ·
↳ HTML div#clBody > section#pGear > div#gearFixed (index.html:157)
T0083 | 3 지원 무기
↳ HTML section#pGear > div#gearFixed > b (index.html:157)
T0084 | 는 스트라타젬으로만 (저격소총 · 유탄 · 기관총 · 미니건 · 화염방사기 · 로켓)
↳ HTML div#clBody > section#pGear > div#gearFixed (index.html:157)
T0085 | STRATAGEMS · 강습 작전에서 쓸 4개
↳ HTML div#clBody > section#pGear > div#clKicker sgKick (index.html:158)
T0086 | 쓰는 법
↳ HTML section#pGear > div#gearFixed sgHelp > b (index.html:160)
T0087 | Z 로 단말기 → WASD·방향키로 코드 입력 → 사격(K)으로 조준한 자리에 호출 · 터치는 목록 탭 → 화살표 버튼 · 보급 투하는 항상 있음
↳ HTML div#clBody > section#pGear > div#gearFixed sgHelp (index.html:160)
T0088 | 단독 침투 요원 · 현재 출격
↳ HTML div#oprGrid > div#oprCard on > span (index.html:165)
T0089 | 대원 02
↳ HTML div#oprGrid > div#oprCard > b (index.html:166)
T0090 | 3D 모델 준비 중
↳ HTML div#oprGrid > div#oprCard > span (index.html:166)
T0091 | 대원 03
↳ HTML div#oprGrid > div#oprCard > b (index.html:167)
T0092 | 3D 모델 준비 중
↳ HTML div#oprGrid > div#oprCard > span (index.html:167)
T0093 | 대원 04
↳ HTML div#oprGrid > div#oprCard > b (index.html:168)
T0094 | 3D 모델 준비 중
↳ HTML div#oprGrid > div#oprCard > span (index.html:168)
T0095 | 탭하여 시작
↳ HTML button#clStart > b > span#tOnly (index.html:172)
T0096 | 일시정지
↳ HTML div#pause > div#panel > h2 (index.html:178)
T0097 | 계속하기
↳ HTML div#panel > div#col gap > button#btnResume (index.html:180)
T0098 | 설정
↳ HTML div#panel > div#col gap > button#btn (index.html:181)
T0099 | 조작법
↳ HTML div#panel > div#col gap > button#btn (index.html:182)
T0100 | 전체화면
↳ HTML div#panel > div#col gap > button#btnFullP (index.html:183)
T0101 | 타이틀로
↳ HTML div#panel > div#col gap > button#btnQuit (index.html:184)
T0102 | 전체화면
↳ HTML div#fsHelp > div#panel > h2 (index.html:191)
T0103 | 이 브라우저는 웹페이지 전체화면을 지원하지 않아요.
↳ HTML div#fsHelp > div#panel > p#fsText (index.html:192)
T0104 | 아이패드:
↳ HTML br > br > b (index.html:193)
T0105 | Safari 또는 Chrome의
↳ HTML p#fsText > br > br (index.html:193)
T0106 | 공유 버튼
↳ HTML br > br > b (index.html:193)
T0107 | (네모 위 화살표) →
↳ HTML p#fsText > br > br (index.html:193)
T0108 | 홈 화면에 추가
↳ HTML br > br > b (index.html:193)
T0109 | 를 누르고, 홈 화면에 생긴
↳ HTML p#fsText > br > br (index.html:193)
T0110 | 아이콘으로 실행하면 주소창 없이 화면 전체로 열려요.
↳ HTML p#fsText > br > br (index.html:194)
T0111 | (아이패드판 페이지에서 추가하면 아이패드판으로 열려요)
↳ HTML br > br > br (index.html:194)
T0112 | 닫기
↳ HTML div#panel > div#col gap > button#btn primary (index.html:196)
T0113 | 설정
↳ HTML div#panel wide > div#phead > h2 (index.html:202)
T0114 | 닫기
↳ HTML div#panel wide > div#phead > button#btn (index.html:202)
T0115 | 기본값으로
↳ HTML div#panel wide > div#row gap end > button#btnReset (index.html:204)
T0116 | 완료
↳ HTML div#panel wide > div#row gap end > button#btn primary (index.html:204)
T0117 | 조작법
↳ HTML div#panel wide > div#phead > h2 (index.html:210)
T0118 | 닫기
↳ HTML div#panel wide > div#phead > button#btn (index.html:210)
T0119 | 키보드 (왼손)
↳ HTML div#scrollBody helpGrid > section > h3 (index.html:212)
T0120 | 이동
↳ HTML table > tr > td (index.html:213)
T0121 | 점프
↳ HTML table > tr > td (index.html:214)
T0122 | 달리기
↳ HTML table > tr > td (index.html:215)
T0123 | 앉기 / 일어서기 · 빠르게 두 번: 엎드려 포복
↳ HTML table > tr > td (index.html:216)
T0124 | 주무기 · 소음 권총 · 지원 무기 · 수류탄 · 섬광탄 · 대거
↳ HTML table > tr > td (index.html:217)
T0125 | 스트라타젬 단말기 (강습 작전 · 교전 · 웨이브) — WASD·방향키로 코드 입력 → 사격(K)으로 조준한 자리에 호출
↳ HTML table > tr > td (index.html:218)
T0126 | 대거로 빠르게 찌르기 (뒤에서 / 눈치 못 챈 적은 한 번에)
↳ HTML table > tr > td (index.html:219)
T0127 | 직전 무기
↳ HTML table > tr > td (index.html:220)
T0128 | 재장전
↳ HTML table > tr > td (index.html:221)
T0129 | 상호작용 (탄약 보급 · 지원 무기 줍기)
↳ HTML table > tr > td (index.html:222)
T0130 | 야간 투시경 켜기 / 끄기
↳ HTML table > tr > td (index.html:223)
T0131 | 일시정지
↳ HTML table > tr > td (index.html:224)
T0132 | 키보드 (오른손)
↳ HTML div#scrollBody helpGrid > section > h3 (index.html:226)
T0133 | 왼쪽으로 회전
↳ HTML table > tr > td (index.html:227)
T0134 | 사격 · 투척 (누르고 있으면 연사 / 쿠킹)
↳ HTML table > tr > td (index.html:228)
T0135 | 정조준 (누르는 동안)
↳ HTML table > tr > td (index.html:229)
T0136 | 오른쪽으로 회전
↳ HTML table > tr > td (index.html:230)
T0137 | 위아래 조준은 앞에 있는 표적 높이로 자동 보정됩니다. 정조준을 0.6초 유지하면 머리를 노립니다. 수류탄 각도도 자동입니다.
↳ HTML div#scrollBody helpGrid > section > p#note (index.html:232)
T0138 | 마우스 (PC)
↳ HTML div#scrollBody helpGrid > section > h3 (index.html:233)
T0139 | 이동
↳ HTML table > tr > td (index.html:234)
T0140 | 시점
↳ HTML table > tr > td (index.html:234)
T0141 | 왼쪽 클릭
↳ HTML table > tr > td (index.html:235)
T0142 | 사격
↳ HTML table > tr > td (index.html:235)
T0143 | 오른쪽 클릭
↳ HTML table > tr > td (index.html:236)
T0144 | 정조준
↳ HTML table > tr > td (index.html:236)
T0145 | 마우스로 조준하면 자동 보정이 꺼집니다.
↳ HTML div#scrollBody helpGrid > section > p#note (index.html:237)
T0146 | 터치
↳ HTML div#scrollBody helpGrid > section > h3 (index.html:238)
T0147 | 왼쪽 아래
↳ HTML table > tr > td (index.html:239)
T0148 | 이동 조이스틱 (앞쪽 달리기 원 위까지 끌어 올리면 달리기, 내리면 걷기)
↳ HTML table > tr > td (index.html:239)
T0149 | 오른쪽 드래그
↳ HTML table > tr > td (index.html:240)
T0150 | 시점 (위아래 드래그 시 자동 보정 1.5초 멈춤)
↳ HTML table > tr > td (index.html:240)
T0151 | 사격 버튼
↳ HTML table > tr > td (index.html:241)
T0152 | 누른 채로 끌면 시점도 함께 회전
↳ HTML table > tr > td (index.html:241)
T0153 | 조준 버튼
↳ HTML table > tr > td (index.html:242)
T0154 | 한 번 탭하면 정조준 유지, 다시 탭하면 해제 (달리기·무기 교체 시 자동 해제)
↳ HTML table > tr > td (index.html:242)
T0155 | 수류탄 + 위아래 드래그
↳ HTML table > tr > td (index.html:243)
T0156 | 던지는 거리 직접 조절
↳ HTML table > tr > td (index.html:243)
T0157 | 야투 버튼 (오른쪽 위)
↳ HTML table > tr > td (index.html:244)
T0158 | 야간 투시경 켜기 / 끄기
↳ HTML table > tr > td (index.html:244)
T0159 | 앉기 버튼
↳ HTML table > tr > td (index.html:245)
T0160 | 한 번: 앉기 / 일어서기 · 빠르게 두 번: 엎드리기
↳ HTML table > tr > td (index.html:245)
T0161 | 대거 버튼
↳ HTML table > tr > td (index.html:246)
T0162 | 대거로 찌르기 (뒤에서 찌르면 한 번에)
↳ HTML table > tr > td (index.html:246)
T0163 | 터치 버튼 표시 방식은 설정 → 조작 모드에서 고릅니다.
↳ HTML div#scrollBody helpGrid > section > p#note (index.html:247)
T0164 | 전술 지도
↳ HTML div#bigMap > div#bmHead > b (index.html:255)
T0165 | 드래그·방향키: 이동 · 휠: 확대 · Tab: 닫기
↳ HTML div#bigMap > div#bmHead > span#bmHint (index.html:255)
T0166 | 목표
↳ HTML div#bigMap > div#bmLegend > span (index.html:256)
T0167 | 탈출
↳ HTML div#bigMap > div#bmLegend > span (index.html:256)
T0168 | 적 출현 지역
↳ HTML div#bigMap > div#bmLegend > span (index.html:256)
T0169 | 나
↳ HTML div#bigMap > div#bmLegend > span (index.html:256)
T0170 | 확대
↳ HTML <button> aria-label 속성 (index.html:257)
T0171 | 축소
↳ HTML <button> aria-label 속성 (index.html:257)
T0172 | 내 위치
↳ HTML <button> aria-label 속성 (index.html:257)
T0173 | 닫기
↳ HTML div#bigMap > div#bmBtns > button#bmX (index.html:257)
T0174 | TASK FORCE 09 · 대원 등록
↳ HTML div#acHead > div > small (index.html:263)
T0175 | 로그인
↳ HTML div#acHead > div > h2#acTitle (index.html:263)
T0176 | 닫기
↳ HTML <button> aria-label 속성 (index.html:263)
T0177 | 로그인
↳ HTML form#acForm > div#acTabs > button#sel (index.html:265)
T0178 | 새 계정 만들기
↳ HTML form#acForm > div#acTabs > button (index.html:265)
T0179 | 이메일
↳ HTML div#panel acctBox > form#acForm > label (index.html:266)
T0180 | 비밀번호
↳ HTML div#panel acctBox > form#acForm > label (index.html:267)
T0181 | 6자 이상
↳ HTML <input> placeholder 속성 (index.html:267)
T0182 | 비밀번호 확인
↳ HTML div#panel acctBox > form#acForm > label#acPw2L (index.html:268)
T0183 | 로그인
↳ HTML div#panel acctBox > form#acForm > button#acGo (index.html:270)
T0184 | 게스트로 계속
↳ HTML form#acForm > div#acLinks > button#acGuest (index.html:271)
T0185 | 비밀번호 재설정
↳ HTML form#acForm > div#acLinks > button#acReset (index.html:271)
T0186 | 로그아웃
↳ HTML div#acMe > div#col gap > button#acOut (index.html:276)
T0187 | 닫기
↳ HTML div#acMe > div#col gap > button#acClose (index.html:276)
T0188 | 사망
↳ HTML div#dead > div#panel > h2#deadTitle (index.html:284)
T0189 | 자기 수류탄에 당했습니다.
↳ HTML div#dead > div#panel > p#deadText (index.html:284)
T0190 | 잠시 후 다시 시작합니다…
↳ HTML div#dead > div#panel > p#deadNote (index.html:284)
T0191 | 다시 하기
↳ HTML div#panel > div#deadBtns > button#btnRetry (index.html:285)
T0192 | 타이틀로
↳ HTML div#panel > div#deadBtns > button#btnDeadQuit (index.html:285)
T0193 | 결과 보고
↳ HTML div#dbHead > div > div#resKicker (index.html:291)
T0194 | 임무 완료
↳ HTML div#dbHead > div > h2#resTitle (index.html:291)
T0195 | 작전 성공
↳ HTML div#debrief > div#dbHead > div#dbStamp (index.html:292)
T0196 | 작전 목록
↳ HTML div#debrief > div#dbFoot > button#btnResQuit (index.html:298)
T0197 | 다음 작전 · 준비 중
↳ HTML div#debrief > div#dbFoot > button#btn (index.html:298)
T0198 | 다시 하기
↳ HTML div#debrief > div#dbFoot > button#btnResRetry (index.html:298)
T0199 | 가로로 돌려주세요
↳ HTML div#rotate > div#panel > h2 (index.html:303)
T0200 | 이 게임은 가로 화면에서 플레이합니다.
↳ HTML div#rotate > div#panel > p (index.html:303)

## js/main.js
_게임 진행 (로딩 문구, 결과·전사 창, 모드 이름, 로비 표시 등)_

T0201 | 물리 엔진 준비 중…
↳ 로딩 문구 — `await loadStep(0.1,` (js/main.js:73)
T0202 | 그래픽 준비 중…
↳ 로딩 문구 — `await loadStep(0.35,` (js/main.js:75)
T0203 | 텍스처 만드는 중…
↳ 로딩 문구 — `await loadStep(0.5,` (js/main.js:92)
T0204 | 도시 짓는 중…
↳ 로딩 문구 — `await loadStep(0.7,` (js/main.js:96)
T0205 | 병력 배치 중…
↳ 로딩 문구 — `await loadStep(0.85,` (js/main.js:125)
T0206 | v${VERSION} 베타${PHONE ? ' · 휴대폰판' : LITE ? ' · 아이패드판' : ''}
↳ 화면 문구 — `$('version').textContent =` (js/main.js:215)
T0207 | 사격장 · 베타
↳ 문구 — `const MODE_LABEL = { range:` (js/main.js:266)
T0208 | 교전 · 베타
↳ 문구 — `const MODE_LABEL = { range: '사격장 · 베타', combat:` (js/main.js:266)
T0209 | 웨이브 서바이벌 · 베타
↳ 문구 — ` = { range: '사격장 · 베타', combat: '교전 · 베타', wave:` (js/main.js:266)
T0210 | 강습 작전 1 · 병사 · 베타
↳ 문구 — `, combat: '교전 · 베타', wave: '웨이브 서바이벌 · 베타', pve:` (js/main.js:266)
T0211 | 강습 작전 2 · 좀비 · 베타
↳ 문구 — `'웨이브 서바이벌 · 베타', pve: '강습 작전 1 · 병사 · 베타', pvez:` (js/main.js:266)
T0212 | 적 처치
↳ 문구 — `hud.killLabel =` (js/main.js:272)
T0213 | C 두 번: 엎드려 포복 · F: 대거 (뒤에서 찌르면 한 번에)
↳ 화면 알림 — `eout(() => { if (state === 'playing') hud.toast(` (js/main.js:276)
T0214 | 다음 작전
↳ 제목 — `, load: loadCampaign, upcoming: [{ no: 3, title:` (js/main.js:281)
T0215 | 임무 실패
↳ 제목 — `$('deadTitle').textContent =` (js/main.js:330)
T0216 | ${why} 마지막 체크포인트에서 다시 시작할 수 있습니다.
↳ 화면 문구 — `$('deadText').textContent =` (js/main.js:331)
T0217 | 체크포인트에서 다시
↳ 화면 문구 — `ns').hidden = false; $('btnRetry').textContent =` (js/main.js:332)
T0218 | 작전 성공
↳ 제목 — `$('deadTitle').textContent = res.ok ?` (js/main.js:405)
T0219 | 작전 실패
↳ 제목 — `$('deadTitle').textContent = res.ok ? '작전 성공' :` (js/main.js:405)
T0220 | ${res.ok ? '탈출 완료.' : res.why} 목표 ${res.done}/${res.total} · 난이도 ${res.diff} · 처치 ${res.kills} (헤드샷 ${res.heads}) · 명중률 ${res.acc}% · 증원 사용 ${res.used} · ${m}분 ${String(sec).padStart(2, '0')}초
↳ 화면 문구 — `$('deadText').textContent =` (js/main.js:406)
T0221 | 다시 출격
↳ 화면 문구 — `ns').hidden = false; $('btnRetry').textContent =` (js/main.js:407)
T0222 | 감염체 처치
↳ 문구 — `'zombie'; hud.killLabel = variant === 'zombie' ?` (js/main.js:442)
T0223 | 적 처치
↳ 문구 — `ud.killLabel = variant === 'zombie' ? '감염체 처치' :` (js/main.js:442)
T0224 | 작전 지역으로 이동 중…
↳ 로딩 문구 — `bar(0.05,` (js/main.js:452)
T0225 | 감염체 정보 받는 중…
↳ 로딩 문구 — `if (variant === 'zombie') { bar(0.15,` (js/main.js:453)
T0226 | 수송기 준비 중… 
↳ 로딩 문구 — `e.root, scene, true]], (k) => bar(0.3 + k * 0.4,` (js/main.js:454)
T0227 | 부대 배치 중…
↳ 로딩 문구 — `bar(0.75,` (js/main.js:455)
T0228 | 강하 준비 중…
↳ 로딩 문구 — ` i = 0; i < 12; i++) { bar(0.75 + i / 12 * 0.25,` (js/main.js:458)
T0229 | 완료
↳ 로딩 문구 — `bar(1,` (js/main.js:459)
T0230 | 표적 처치
↳ 문구 — `hud.killLabel = mode === 'range' ?` (js/main.js:475)
T0231 | 적 처치
↳ 문구 — `hud.killLabel = mode === 'range' ? '표적 처치' :` (js/main.js:475)
T0232 | 점수 ${waves.score} · 처치 ${stats.kills} · 헤드샷 ${stats.heads}
↳ 문구 — `hud.scoreFn = mode === 'wave' ? () =>` (js/main.js:476)
T0233 | 전체화면 끄기
↳ 화면 문구 — `ectorAll('.fsLabel')) b.textContent = isFull() ?` (js/main.js:533)
T0234 | 전체화면
↳ 화면 문구 — `sLabel')) b.textContent = isFull() ? '전체화면 끄기' :` (js/main.js:533)
T0235 | 웨이브 ${w.wave} · ${w.score}점
↳ 문구 — `if (w) parts.push(` (js/main.js:571)
T0236 | 처치 ${b.kills} · 명중률 ${b.acc}%
↳ 문구 — `if (b) parts.push(` (js/main.js:572)
T0237 | 이 기기 최고 기록: ${parts.join(' / ')}
↳ 화면 문구 — `$('bestLine').textContent = parts.length ?` (js/main.js:573)
T0238 | 게스트 · 로그인
↳ 화면 문구 — `extContent = account.user ? account.user.email :` (js/main.js:577)
T0239 | <div class="pfTop"><i class="rkIns">${insignia(L.rank.idx)}</i><div><b>${account.callsign}</b><span>${L.rank.name} · ${L.rank.abbr} · TASK FORCE 09</span></div></div>\n      <div class="pfLv"><b>Lv ${L.lv}</b><span>${lvLine(L).replace(/^Lv \d+ · /, '')}</span></div>\n      <div class="pfBar"><span style="width:${Math.round(L.frac * 100)}%"></span></div>\n      <dl><dt>캠페인</dt><dd>${done} / ${MISSIONS.length} 작전 완료</dd><dt>교전 최고</dt><dd>${b ? `처치 ${b.kills} · 명중률 ${b.acc}%` : '—'}</dd><dt>웨이브 최고</dt><dd>${w ? `${w.wave} 웨이브 · ${w.score}점` : '—'}</dd></dl>
↳ 화면 문구 — `$('clProfile').innerHTML =` (js/main.js:578)
T0240 | TASK FORCE 09 // v${VERSION} 베타${PHONE ? ' · 휴대폰판' : LITE ? ' · 아이패드판' : ''}
↳ 화면 문구 — `$('clVer').textContent =` (js/main.js:594)
T0241 | ${d}단계 ${DIFFS[d].name} — ${DIFFS[d].desc}
↳ 화면 문구 — `+b.dataset.d === d); $('diffDesc').textContent =` (js/main.js:597)
T0242 | 교전
↳ 문구 — `'range', 'wave', 'pve', 'pvez'], OPN = { combat:` (js/main.js:601)
T0243 | 사격장
↳ 문구 — `e', 'pve', 'pvez'], OPN = { combat: '교전', range:` (js/main.js:601)
T0244 | 웨이브 서바이벌
↳ 문구 — `vez'], OPN = { combat: '교전', range: '사격장', wave:` (js/main.js:601)
T0245 | 강습 작전 ① 병사
↳ 문구 — `mbat: '교전', range: '사격장', wave: '웨이브 서바이벌', pve:` (js/main.js:601)
T0246 | 강습 작전 ② 좀비
↳ 문구 — `사격장', wave: '웨이브 서바이벌', pve: '강습 작전 ① 병사', pvez:` (js/main.js:601)
T0247 | SELECTED MODE: ${OPN[opSel]}${(opSel === 'pve' ? !CAMP : opSel === 'pvez' ? !ZONE : CAMPUI || ZONE) ? ' — 맵을 불러옵니다' : ''}
↳ 화면 문구 — `$('clCur').textContent = id === 'ops' ?` (js/main.js:612)
T0248 | OPERATION BLACK TIDE — 캠페인 맵을 불러옵니다
↳ 문구 — `'0')} — ${m.title}${m.en ? ' · ' + m.en : ''}' :` (js/main.js:613)
T0249 | TASK FORCE 09 · 대원 정보
↳ 문구 — `r' ? 'PRIMARY: ${WEAPONS[SLOT_ORDER[0]].name}' :` (js/main.js:613)
T0250 | <button class="sgCard${stratLoadout.list.includes(id) ? ' sel' : ''}" data-sg="${id}" style="--c:#${S.color.toString(16).padStart(6, '0')}"><i class="ic">${iconOf(id)}</i><b>${S.name}</b><span>${arrows(S.code)}</span><small>${CAT_NAME[S.cat]} · 대기 ${S.cd}초</small></button>
↳ 화면 문구 — `BLE.map(id => { const S = STRATAGEMS[id]; return` (js/main.js:620)
T0251 | 손가락으로 끌기: 이동 · 두 손가락: 확대
↳ 화면 문구 — `; $('bmHint').textContent = uiMode === 'touch' ?` (js/main.js:713)
T0252 | 우클릭 드래그·방향키: 이동 · 휠: 확대 · Tab/M: 닫기
↳ 화면 문구 — `iMode === 'touch' ? '손가락으로 끌기: 이동 · 두 손가락: 확대' :` (js/main.js:713)
T0253 | 시험용 지원 무기: ${WEAPONS[SUPPORT[i]].name} (3번) · 다시 E: 다음 무기
↳ 화면 알림 — `h) { weapons.giveSupport(SUPPORT[i]); hud.toast(` (js/main.js:760)
T0254 | 지원 무기 반납 · 탄약 보급 완료
↳ 화면 알림 — `else { weapons.clearSupport(); hud.toast(` (js/main.js:761)
T0255 | 탄약 · 수류탄 · 방탄 보급 완료
↳ 화면 알림 — `; player.armor = 100; audio.pickup(); hud.toast(` (js/main.js:763)
T0256 | 제압
↳ 문구 — `if (it || tdTarget) { const t = tdTarget ?` (js/main.js:830)
T0257 | 보급
↳ 문구 — `const t = tdTarget ? '제압' : it.type === 'ammo' ?` (js/main.js:830)
T0258 | 조작
↳ 문구 — ` = tdTarget ? '제압' : it.type === 'ammo' ? '보급' :` (js/main.js:830)
T0259 | 앉기
↳ 문구 — `{ const t = [` (js/main.js:832)
T0260 | 앉음
↳ 문구 — `{ const t = ['앉기',` (js/main.js:832)
T0261 | 엎드림
↳ 문구 — `{ const t = ['앉기', '앉음',` (js/main.js:832)
T0262 | 맨손 제압
↳ 상호작용·항목 이름 — `dt, { player, weapons, stats, prompt: tdTarget ?` (js/main.js:869)
T0263 | 탄약 보급
↳ 상호작용·항목 이름 — `, prompt: tdTarget ? '맨손 제압' : it ? (it.label ||` (js/main.js:869)
T0264 | 전사
↳ 제목 — `$('deadTitle').textContent =` (js/main.js:874)
T0265 | 남은 증원 ${strike.lives}
↳ 화면 문구 — `$('deadText').textContent =` (js/main.js:875)
T0266 | 잠시 후 수송기에서 낙하산으로 다시 투입합니다…
↳ 화면 문구 — `$('deadNote').textContent =` (js/main.js:876)
T0267 | 잠시 후 다시 시작합니다…
↳ 화면 문구 — `$('deadNote').textContent =` (js/main.js:881)
T0268 | 적에게 당했습니다.
↳ 문구 — `const cause = player.lastCause === 'enemy' ?` (js/main.js:882)
T0269 | 자기 수류탄에 당했습니다.
↳ 문구 — ` = player.lastCause === 'enemy' ? '적에게 당했습니다.' :` (js/main.js:882)
T0270 | 전사
↳ 제목 — `$('deadTitle').textContent = btns ?` (js/main.js:884)
T0271 | 사망
↳ 제목 — `$('deadTitle').textContent = btns ? '전사' :` (js/main.js:884)
T0272 | 웨이브 ${waves.wave}에서 전사 · 점수 ${waves.score} · 처치 ${stats.kills}
↳ 화면 문구 — `$('deadText').textContent = wave ?` (js/main.js:885)
T0273 | ${cause} 마지막 체크포인트에서 다시 시작할 수 있습니다.
↳ 화면 문구 — ` 점수 ${waves.score} · 처치 ${stats.kills}' : camp ?` (js/main.js:885)
T0274 | 체크포인트에서 다시
↳ 화면 문구 — `$('btnRetry').textContent = camp ?` (js/main.js:887)
T0275 | 다시 하기
↳ 화면 문구 — `('btnRetry').textContent = camp ? '체크포인트에서 다시' :` (js/main.js:887)
T0276 | 화면 오류로 빛 번짐 효과를 껐습니다
↳ 화면 알림 — `pose(); post.mode = null; resize(); hud.toast?.(` (js/main.js:992)
T0277 | 프레임 유지를 위해 빛 번짐 효과를 껐습니다
↳ 화면 알림 — `hud.toast?.(autoTier === 1 ?` (js/main.js:1008)
T0278 | 프레임 유지를 위해 그림자를 껐습니다
↳ 화면 알림 — `?.(autoTier === 1 ? '프레임 유지를 위해 빛 번짐 효과를 껐습니다' :` (js/main.js:1008)
T0279 | 텍스처·소리 받는 중…
↳ 로딩 문구 — `await loadStep(0.9,` (js/main.js:1026)
T0280 | 그래픽 준비 중… 
↳ 화면 문구 — ` * 0.1) * 100 + '%'; $('loadText').textContent =` (js/main.js:1031)
T0281 | 완료
↳ 로딩 문구 — `await loadStep(1,` (js/main.js:1037)
T0282 | 불러오기 실패: 
↳ 화면 문구 — `$('loadText').textContent =` (js/main.js:1092)
T0283 |  (Safari 16.4 이상 / 최신 크롬이 필요합니다)
↳ 화면 문구 — `nt = '불러오기 실패: ' + (err && err.message || err) +` (js/main.js:1092)

## js/ui/menu.js
_설정 화면 (항목 이름·설명)_

T0284 | 게임
↳ 문구 — `{ group:` (js/ui/menu.js:5)
T0285 | 적 난이도 (교전 · 웨이브)
↳ 항목 이름 — `{ k: 'difficulty', label:` (js/ui/menu.js:6)
T0286 | 쉬움
↳ 상호작용·항목 이름 — ` (교전 · 웨이브)', type: 'select', options: [['easy',` (js/ui/menu.js:6)
T0287 | 보통
↳ 상호작용·항목 이름 — `: 'select', options: [['easy', '쉬움'], ['normal',` (js/ui/menu.js:6)
T0288 | 어려움
↳ 상호작용·항목 이름 — `ons: [['easy', '쉬움'], ['normal', '보통'], ['hard',` (js/ui/menu.js:6)
T0289 | 적의 명중률, 반응 속도, 사격 빈도, 시야 거리가 달라집니다.
↳ 설명 — `note:` (js/ui/menu.js:7)
T0290 | 조작
↳ 문구 — `{ group:` (js/ui/menu.js:9)
T0291 | 조작 모드
↳ 항목 이름 — `{ k: 'controlMode', label:` (js/ui/menu.js:10)
T0292 | 자동 (입력에 따라)
↳ 상호작용·항목 이름 — `bel: '조작 모드', type: 'select', options: [['auto',` (js/ui/menu.js:10)
T0293 | 키보드 전용
↳ 상호작용·항목 이름 — ` options: [['auto', '자동 (입력에 따라)'], ['keyboard',` (js/ui/menu.js:10)
T0294 | 키보드 + 터치 보조
↳ 상호작용·항목 이름 — `동 (입력에 따라)'], ['keyboard', '키보드 전용'], ['hybrid',` (js/ui/menu.js:10)
T0295 | 터치 전용
↳ 상호작용·항목 이름 — ` '키보드 전용'], ['hybrid', '키보드 + 터치 보조'], ['touch',` (js/ui/menu.js:10)
T0296 | 자동: 키보드만 쓰면 버튼 숨김, 터치하면 버튼 표시, 둘 다 쓰면 사격·조준 버튼만 표시
↳ 설명 — `note:` (js/ui/menu.js:11)
T0297 | 키보드 회전 속도 (J / ;)
↳ 항목 이름 — `{ k: 'keyTurnSpeed', label:` (js/ui/menu.js:12)
T0298 | 터치 시점 감도
↳ 항목 이름 — `{ k: 'touchSens', label:` (js/ui/menu.js:13)
T0299 | 마우스 감도
↳ 항목 이름 — `{ k: 'mouseSens', label:` (js/ui/menu.js:14)
T0300 | 조준 보정
↳ 문구 — `{ group:` (js/ui/menu.js:16)
T0301 | 자동 상하 조준
↳ 항목 이름 — `{ k: 'autoPitch', label:` (js/ui/menu.js:17)
T0302 | 정면의 표적 높이로 시점을 자동으로 맞춥니다. 마우스로 조준하면 꺼집니다.
↳ 설명 — `Pitch', label: '자동 상하 조준', type: 'toggle', note:` (js/ui/menu.js:17)
T0303 | 조준 자석 강도
↳ 항목 이름 — `{ k: 'aimAssist', label:` (js/ui/menu.js:18)
T0304 | 자동 사격
↳ 항목 이름 — `{ k: 'autoFire', label:` (js/ui/menu.js:19)
T0305 | 조준점에 표적이 들어오면 자동으로 쏩니다.
↳ 설명 — `autoFire', label: '자동 사격', type: 'toggle', note:` (js/ui/menu.js:19)
T0306 | 반동 강화
↳ 항목 이름 — `{ k: 'strongRecoil', label:` (js/ui/menu.js:20)
T0307 | 소총과 권총의 반동이 커집니다. 끄면 기본 반동입니다.
↳ 설명 — `ngRecoil', label: '반동 강화', type: 'toggle', note:` (js/ui/menu.js:20)
T0308 | 터치 화면
↳ 문구 — `{ group:` (js/ui/menu.js:22)
T0309 | 이동 조이스틱
↳ 항목 이름 — `{ k: 'joystick', label:` (js/ui/menu.js:23)
T0310 | 누른 곳에 나타남
↳ 상호작용·항목 이름 — `이동 조이스틱', type: 'select', options: [['floating',` (js/ui/menu.js:23)
T0311 | 고정 위치
↳ 상호작용·항목 이름 — `, options: [['floating', '누른 곳에 나타남'], ['fixed',` (js/ui/menu.js:23)
T0312 | 버튼 크기
↳ 항목 이름 — `{ k: 'buttonScale', label:` (js/ui/menu.js:24)
T0313 | 버튼 투명도
↳ 항목 이름 — `{ k: 'buttonOpacity', label:` (js/ui/menu.js:25)
T0314 | 화면
↳ 문구 — `{ group:` (js/ui/menu.js:27)
T0315 | 그래픽 품질
↳ 항목 이름 — `{ k: 'quality', label:` (js/ui/menu.js:28)
T0316 | 낮음 (그림자 끔)
↳ 상호작용·항목 이름 — `bel: '그래픽 품질', type: 'select', options: [['low',` (js/ui/menu.js:28)
T0317 | 중간
↳ 상호작용·항목 이름 — `ct', options: [['low', '낮음 (그림자 끔)'], ['medium',` (js/ui/menu.js:28)
T0318 | 높음
↳ 상호작용·항목 이름 — `'low', '낮음 (그림자 끔)'], ['medium', '중간'], ['high',` (js/ui/menu.js:28)
T0319 | 부드러운 가장자리(안티에일리어싱)는 새로고침 후 적용됩니다. 아이패드가 버벅이거나 튕기면 낮음으로 바꾸세요.
↳ 설명 — `자 끔)'], ['medium', '중간'], ['high', '높음']], note:` (js/ui/menu.js:28)
T0320 | 자동 전체화면
↳ 항목 이름 — `{ k: 'autoFull', label:` (js/ui/menu.js:29)
T0321 | 게임을 시작할 때 전체화면으로 바꿉니다. 아이패드 크롬처럼 지원하지 않는 브라우저는 홈 화면에 추가해 실행하세요.
↳ 설명 — `toFull', label: '자동 전체화면', type: 'toggle', note:` (js/ui/menu.js:29)
T0322 | 시야각
↳ 항목 이름 — `{ k: 'fov', label:` (js/ui/menu.js:30)
T0323 | 조준점 모양
↳ 항목 이름 — `{ k: 'crosshair', label:` (js/ui/menu.js:31)
T0324 | 십자
↳ 상호작용·항목 이름 — `label: '조준점 모양', type: 'select', options: [['0',` (js/ui/menu.js:31)
T0325 | 십자 + 점
↳ 상호작용·항목 이름 — `양', type: 'select', options: [['0', '십자'], ['1',` (js/ui/menu.js:31)
T0326 | 원 + 점
↳ 상호작용·항목 이름 — `', options: [['0', '십자'], ['1', '십자 + 점'], ['2',` (js/ui/menu.js:31)
T0327 | T자
↳ 상호작용·항목 이름 — `', '십자'], ['1', '십자 + 점'], ['2', '원 + 점'], ['3',` (js/ui/menu.js:31)
T0328 | X자
↳ 상호작용·항목 이름 — `', '십자 + 점'], ['2', '원 + 점'], ['3', 'T자'], ['4',` (js/ui/menu.js:31)
T0329 | FPS 표시
↳ 항목 이름 — `{ k: 'showFps', label:` (js/ui/menu.js:32)
T0330 | 소리
↳ 문구 — `{ group:` (js/ui/menu.js:34)
T0331 | 음량
↳ 항목 이름 — `{ group: '소리', items: [{ k: 'volume', label:` (js/ui/menu.js:34)

## js/ui/hud.js
_전투 화면 표시 (안내·알림·킬 표시 등)_

T0332 | 서기
↳ 문구 — `[` (js/ui/hud.js:28)
T0333 | 앉기
↳ 문구 — `[` (js/ui/hud.js:29)
T0334 | 엎드림
↳ 문구 — `[` (js/ui/hud.js:30)
T0335 | 표적 처치
↳ 문구 — `this.killLabel =` (js/ui/hud.js:39)
T0336 | <i class="ic">${ICON[weapon] || ''}</i><i class="ic sk">${ICON.skull}</i>${this.killLabel}${head ? ' <b>헤드샷</b>' : ''}
↳ 화면 문구 — `d.innerHTML =` (js/ui/hud.js:68)
T0337 | 재장전 중…
↳ 화면 문구 — `den = !v; e.reloadHint.textContent = v === 'r' ?` (js/ui/hud.js:119)
T0338 | 탄약 없음 · 보급 상자를 찾으세요
↳ 화면 문구 — `textContent = v === 'r' ? '재장전 중…' : v === 'e' ?` (js/ui/hud.js:119)
T0339 | R 재장전
↳ 화면 문구 — `? '재장전 중…' : v === 'e' ? '탄약 없음 · 보급 상자를 찾으세요' :` (js/ui/hud.js:119)
T0340 | 처치 ${stats.kills} · 헤드샷 ${stats.heads} · 명중률 ${acc}%
↳ 문구 — `const sc = this.scoreFn ? this.scoreFn(acc) :` (js/ui/hud.js:137)
T0341 | 발각
↳ 문구 — `const txt = { seen:` (js/ui/hud.js:200)
T0342 | 수색 중
↳ 문구 — `const txt = { seen: '발각', search:` (js/ui/hud.js:200)
T0343 | 의심
↳ 문구 — `const txt = { seen: '발각', search: '수색 중', sus:` (js/ui/hud.js:200)
T0344 | 은신
↳ 문구 — `{ seen: '발각', search: '수색 중', sus: '의심', hidden:` (js/ui/hud.js:200)

## js/ui/campaignUI.js
_캠페인 로비·작전 결과 화면_

T0345 | 금
↳ 문구 — `export const MEDAL_NAME = { gold:` (js/ui/campaignUI.js:5)
T0346 | 은
↳ 문구 — `export const MEDAL_NAME = { gold: '금', silver:` (js/ui/campaignUI.js:5)
T0347 | 동
↳ 문구 — `t MEDAL_NAME = { gold: '금', silver: '은', bronze:` (js/ui/campaignUI.js:5)
T0348 | 시내
↳ 문구 — `labels: [[` (js/ui/campaignUI.js:51)
T0349 | 정문
↳ 문구 — `labels: [['시내', -50, 87], [` (js/ui/campaignUI.js:51)
T0350 | 컨테이너 야적장
↳ 문구 — `labels: [['시내', -50, 87], ['정문', 24, 46], [` (js/ui/campaignUI.js:51)
T0351 | 항만운영사무소
↳ 문구 — ` -50, 87], ['정문', 24, 46], ['컨테이너 야적장', 0, 0], [` (js/ui/campaignUI.js:51)
T0352 | 서부 화물창고
↳ 문구 — `46], ['컨테이너 야적장', 0, 0], ['항만운영사무소', -81, 45], [` (js/ui/campaignUI.js:51)
T0353 | 저장 탱크
↳ 문구 — `, ['항만운영사무소', -81, 45], ['서부 화물창고', -129, 48], [` (js/ui/campaignUI.js:51)
T0354 | 제4부두 창고
↳ 문구 — `5], ['서부 화물창고', -129, 48], ['저장 탱크', 125, 10], [` (js/ui/campaignUI.js:51)
T0355 | 바다
↳ 문구 — ` 48], ['저장 탱크', 125, 10], ['제4부두 창고', 76, 46], [` (js/ui/campaignUI.js:51)
T0356 | 화물선 SEA WRAITH
↳ 문구 — `labels: [[` (js/ui/campaignUI.js:53)
T0357 | 선교
↳ 문구 — `labels: [['화물선 SEA WRAITH', 0, -60], [` (js/ui/campaignUI.js:53)
T0358 | 2번 화물칸
↳ 문구 — `물선 SEA WRAITH', 0, -60], ['선교', -38.7, -59.8], [` (js/ui/campaignUI.js:53)
T0359 | 부두
↳ 문구 — `, ['선교', -38.7, -59.8], ['2번 화물칸', -4, -48.2], [` (js/ui/campaignUI.js:53)
T0360 | 현문 계단
↳ 문구 — `-59.8], ['2번 화물칸', -4, -48.2], ['부두', 0, -12], [` (js/ui/campaignUI.js:53)
T0361 | 출발
↳ 문구 — `e = '#9fd0ff'; c.textAlign = 'left'; c.fillText(` (js/ui/campaignUI.js:99)
T0362 | 탈
↳ 문구 — `erif'; c.textAlign = 'center'; c.fillText(last ?` (js/ui/campaignUI.js:108)
T0363 | <span class="chip live">진행 중 · ${sv.cp + 1}단계</span>
↳ 문구 — `const status = sv.cp != null ?` (js/ui/campaignUI.js:128)
T0364 | <span class="chip">최고 ${fmtTime(sv.best.time)}</span>
↳ 문구 — ` live">진행 중 · ${sv.cp + 1}단계</span>' : sv.best ?` (js/ui/campaignUI.js:128)
T0365 | <span class="chip new">새 작전</span>
↳ 문구 — `ass="chip">최고 ${fmtTime(sv.best.time)}</span>' :` (js/ui/campaignUI.js:128)
T0366 | <span class="clNo">${String(u.no).padStart(2, '0')}</span><span class="clTxt"><b>${esc(u.title)}</b><small>준비 중</small></span><span class="clLock"><svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2 0h6V7a3 3 0 0 0-6 0z" fill="currentColor"/></svg></span>
↳ 화면 문구 — `b.innerHTML =` (js/ui/campaignUI.js:136)
T0367 | <div class="clScroll">\n      <div class="clKicker">작전 ${String(m.no).padStart(2, '0')} · 브리핑</div>\n      <h2 class="clTitle">${esc(m.title)}</h2>\n      <div class="clMeta"><span>${icon(I.pin)}${esc(m.place || '')}</span><span>${icon(I.clock)}${esc(m.time || '')}</span><span>${icon(I.rain)}${esc(m.weather || '')}</span></div>\n      <div class="clMapWrap"><canvas id="clMap"></canvas><div class="clMapTag">작전 지도</div></div>\n      <p class="clText">${esc(m.brief)}</p>\n      <div class="clCols">\n        <ol class="clObj">${plan.map((o, i) => `<li class="${i === plan.length - 1 ? 'exfil' : ''}">${esc(o.label)}</li>`).join('')}</ol>\n        <dl class="clInfo">\n          <dt>적 병력</dt><dd>${esc(m.force || '')}</dd>\n          <dt>장비</dt><dd>${esc(m.loadout || '')}</dd>\n          <dt>최고 기록</dt><dd>${sv.best ? `<span class="miniMed ${sv.best.medal}"></span>${MEDAL_NAME[sv.best.medal]} 훈장 · ${fmtTime(sv.best.time)} · 명중률 ${sv.best.acc}%` : '없음'}</dd>\n        </dl>\n      </div></div>\n      <div class="clActs">\n        ${sv.cp != null ? `<button class="btn" id="clCont">이어하기 · ${sv.cp + 1}단계 체크포인트</button>` : ''}\n        <button class="btn primary big" id="clGo">${sv.cp != null ? '처음부터 시작' : '작전 시작'}</button>\n      </div>
↳ 화면 문구 — `box.innerHTML =` (js/ui/campaignUI.js:146)
T0368 | 작전 ${String(def.no).padStart(2, '0')} · 결과 보고
↳ 화면 문구 — `$('resKicker').textContent =` (js/ui/campaignUI.js:174)
T0369 | <b>${MEDAL_NAME[MED]} 훈장</b><span>${{ gold: '완벽한 작전 수행', silver: '임무 완수', bronze: '고전 끝의 임무 완수' }[MED]}</span>
↳ 화면 문구 — `$('resMedalName').innerHTML =` (js/ui/campaignUI.js:177)
T0370 | 재시도 없이 완료
↳ 문구 — `[res.retries === 0,` (js/ui/campaignUI.js:179)
T0371 | 명중률 35% 이상 (${res.acc}%)
↳ 문구 — `[res.acc >= 35,` (js/ui/campaignUI.js:180)
T0372 | 재시도 2회 이하 (${res.retries}회)
↳ 문구 — `[res.retries <= 2,` (js/ui/campaignUI.js:181)
T0373 | 걸린 시간
↳ 문구 — `[` (js/ui/campaignUI.js:185)
T0374 | 최고 ${fmtTime(prevBest.time)}
↳ 문구 — ` v => fmtTime(v), prevBest && res !== prevBest ?` (js/ui/campaignUI.js:185)
T0375 | 처치
↳ 문구 — `[` (js/ui/campaignUI.js:186)
T0376 | 헤드샷
↳ 문구 — `[` (js/ui/campaignUI.js:187)
T0377 | 처치의 ${Math.round(res.heads / res.kills * 100)}%
↳ 문구 — `헤드샷', res.heads, v => Math.round(v), res.kills ?` (js/ui/campaignUI.js:187)
T0378 | 명중률
↳ 문구 — `[` (js/ui/campaignUI.js:188)
T0379 | ${res.hits ?? 0} / ${res.shots ?? 0}발
↳ 문구 — `['명중률', res.acc, v => Math.round(v) + '%',` (js/ui/campaignUI.js:188)
T0380 | 재시도
↳ 문구 — `[` (js/ui/campaignUI.js:189)
T0381 | 회
↳ 문구 — `['재시도', res.retries, v => Math.round(v) +` (js/ui/campaignUI.js:189)
T0382 | 체크포인트에서 다시
↳ 문구 — `retries, v => Math.round(v) + '회', res.retries ?` (js/ui/campaignUI.js:189)
T0383 | 한 번도 쓰러지지 않음
↳ 문구 — `ath.round(v) + '회', res.retries ? '체크포인트에서 다시' :` (js/ui/campaignUI.js:189)
T0384 | <span class="newRec">첫 완료</span> 이 기록이 최고 기록으로 저장됐습니다
↳ 화면 문구 — `$('resBest').innerHTML = !prevBest ?` (js/ui/campaignUI.js:200)
T0385 | <span class="newRec">신기록</span> 이전 최고 ${MEDAL_NAME[prevBest.medal]} 훈장 · ${fmtTime(prevBest.time)}
↳ 문구 — `: isNew ?` (js/ui/campaignUI.js:201)
T0386 | 최고 기록 ${MEDAL_NAME[prevBest.medal]} 훈장 · ${fmtTime(prevBest.time)} · 명중률 ${prevBest.acc}%
↳ 문구 — `:` (js/ui/campaignUI.js:202)

## js/ui/accountUI.js
_계정 창·경험치 팝업_

T0387 | Lv ${L.lv} · 최고 레벨
↳ 문구 — `export const lvLine = (L) => L.lv >= MAX_LV ?` (js/ui/accountUI.js:21)
T0388 | <div class="xpTop"><i class="rkIns">${insignia(A.rank.idx)}</i><div><b>${A.rank.name}</b><div style="color:var(--hud-dim);font-size:12px">${lvLine(A)}</div></div><div class="xpGain">+${gained.toLocaleString()} XP</div></div>\n    ${lines?.length ? `<ul>${lines.map(l => `<li>${esc(l[0])}<i>${l[1] > 0 ? '+' : ''}${l[1].toLocaleString()}</i></li>`).join('')}</ul>` : ''}\n    <div class="xpBar"><span style="width:${up ? 0 : Math.round(B.frac * 100)}%"></span></div>\n    ${up ? `<div class="xpUp">${rankUp ? `진급! ${A.rank.name}` : 'LEVEL UP'} · Lv ${A.lv}</div>` : ''}
↳ 화면 문구 — `el.innerHTML =` (js/ui/accountUI.js:28)
T0389 | 새 계정 만들기
↳ 제목 — `$('acTitle').textContent = m === 'up' ?` (js/ui/accountUI.js:44)
T0390 | 로그인
↳ 제목 — `cTitle').textContent = m === 'up' ? '새 계정 만들기' :` (js/ui/accountUI.js:44)
T0391 | 계정 만들기
↳ 화면 문구 — `$('acGo').textContent = m === 'up' ?` (js/ui/accountUI.js:45)
T0392 | 로그인
↳ 화면 문구 — `$('acGo').textContent = m === 'up' ? '계정 만들기' :` (js/ui/accountUI.js:45)
T0393 | 계정은 서버에 저장되어 다른 기기에서도 같은 이메일·비밀번호로 로그인할 수 있습니다. 한 번 로그인한 기기에서는 다시 묻지 않습니다.
↳ 문구 — `?` (js/ui/accountUI.js:51)
T0394 | 로그인 서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침하세요.
↳ 문구 — `: acc.cloud ?` (js/ui/accountUI.js:52)
T0395 | 지금은 계정이 이 기기에만 저장됩니다 (서버 연결 준비 중). 비밀번호는 암호화(해시)해서 보관하며, 한 번 로그인하면 이 기기에서는 다시 묻지 않습니다.
↳ 문구 — `:` (js/ui/accountUI.js:53)
T0396 | 내 계정
↳ 제목 — `$('acTitle').textContent =` (js/ui/accountUI.js:59)
T0397 | <i class="rkIns">${insignia(L.rank.idx)}</i><div><b>${esc(L.rank.name)} ${esc(acc.callsign)}</b><span>${esc(acc.user.email)}</span><span>${lvLine(L)}</span><span>출격 ${p.plays | 0}회 · 처치 ${(p.kills | 0).toLocaleString()} · 작전 성공 ${p.wins | 0}${acc.user.cloud ? ' · 서버 저장' : ' · 이 기기 저장'}</span></div>
↳ 화면 문구 — `$('acCard').innerHTML =` (js/ui/accountUI.js:60)
T0398 | 비밀번호 확인이 다릅니다.
↳ 문구 — `mode === 'up' && pw !== $('acPw2').value) { msg(` (js/ui/accountUI.js:74)
T0399 | 계정을 만드는 중…
↳ 문구 — `; $('acGo').disabled = true; msg(mode === 'up' ?` (js/ui/accountUI.js:75)
T0400 | 로그인 중…
↳ 문구 — `abled = true; msg(mode === 'up' ? '계정을 만드는 중…' :` (js/ui/accountUI.js:75)
T0401 | 비밀번호 재설정 메일을 보냈습니다.
↳ 문구 — `wait acc.resetPassword($('acEmail').value); msg(` (js/ui/accountUI.js:85)

## js/ui/bigMap.js
_전체 지도 (Tab)_

T0402 | 탈출 지점
↳ 문구 — `t = '600 12px system-ui, sans-serif'; label(on ?` (js/ui/bigMap.js:108)
T0403 | 탈출 지점 (목표 완료 후)
↳ 문구 — `2px system-ui, sans-serif'; label(on ? '탈출 지점' :` (js/ui/bigMap.js:108)

## js/meta/account.js
_계정 오류·안내 문구_

T0404 | 이 브라우저는 안전한 비밀번호 저장을 지원하지 않습니다 (https 로 접속하세요).
↳ 오류 안내 — `if (!crypto?.subtle) throw new Error(` (js/meta/account.js:23)
T0405 | 이미 가입된 이메일입니다. 로그인하세요.
↳ 문구 — `'auth/email-already-in-use':` (js/meta/account.js:29)
T0406 | 이메일 형식이 올바르지 않습니다.
↳ 문구 — `'auth/invalid-email':` (js/meta/account.js:30)
T0407 | 비밀번호는 6자 이상이어야 합니다.
↳ 문구 — `'auth/weak-password':` (js/meta/account.js:31)
T0408 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 문구 — `'auth/wrong-password':` (js/meta/account.js:32)
T0409 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 문구 — `'auth/user-not-found':` (js/meta/account.js:33)
T0410 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 문구 — `'auth/invalid-credential':` (js/meta/account.js:34)
T0411 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 문구 — `'auth/invalid-login-credentials':` (js/meta/account.js:35)
T0412 | 시도가 너무 많습니다. 잠시 후 다시 해 보세요.
↳ 문구 — `'auth/too-many-requests':` (js/meta/account.js:36)
T0413 | 인터넷 연결을 확인하세요.
↳ 문구 — `'auth/network-request-failed':` (js/meta/account.js:37)
T0414 | 로그인 서버 오류: 
↳ 문구 — `const fbMsg = (e) => FB_ERR[e?.code] || (` (js/meta/account.js:39)
T0415 | 이메일 형식이 올바르지 않습니다.
↳ 오류 안내 — `if (!EMAIL_RE.test(email)) throw new Error(` (js/meta/account.js:80)
T0416 | 비밀번호는 6자 이상이어야 합니다.
↳ 오류 안내 — `if (String(pw).length < 6) throw new Error(` (js/meta/account.js:81)
T0417 | 이 기기에 이미 있는 계정입니다. 로그인하세요.
↳ 오류 안내 — `if (users[email]) throw new Error(` (js/meta/account.js:88)
T0418 | 이메일 형식이 올바르지 않습니다.
↳ 오류 안내 — `if (!EMAIL_RE.test(email)) throw new Error(` (js/meta/account.js:97)
T0419 | 로그인 서버에 연결할 수 없습니다. 인터넷 연결을 확인하세요.
↳ 오류 안내 — `if (!u) throw new Error(this.cloud ?` (js/meta/account.js:103)
T0420 | 이 기기에 없는 계정입니다. (아직 서버 연결 전이라 계정은 만든 기기에서만 쓸 수 있습니다)
↳ 오류 안내 — `s.cloud ? '로그인 서버에 연결할 수 없습니다. 인터넷 연결을 확인하세요.' :` (js/meta/account.js:103)
T0421 | 이메일 또는 비밀번호가 틀렸습니다.
↳ 오류 안내 — `64(u.salt), u.iter) !== u.hash) throw new Error(` (js/meta/account.js:104)
T0422 | 비밀번호 재설정 메일은 서버 계정에서만 됩니다. 이 기기 계정은 새로 만들어야 합니다.
↳ 오류 안내 — `if (!this.fb) throw new Error(` (js/meta/account.js:110)

## js/meta/progress.js
_계급 이름·경험치 내역_

T0423 | 훈련병
↳ 문구 — `[1,` (js/meta/progress.js:6)
T0424 | 이등병
↳ 문구 — `[1, '훈련병', 'RCT'], [3,` (js/meta/progress.js:6)
T0425 | 일등병
↳ 문구 — `[1, '훈련병', 'RCT'], [3, '이등병', 'PVT'], [6,` (js/meta/progress.js:6)
T0426 | 상등병
↳ 문구 — `CT'], [3, '이등병', 'PVT'], [6, '일등병', 'PFC'], [10,` (js/meta/progress.js:6)
T0427 | 병장
↳ 문구 — `T'], [6, '일등병', 'PFC'], [10, '상등병', 'CPL'], [14,` (js/meta/progress.js:6)
T0428 | 하사
↳ 문구 — `[18,` (js/meta/progress.js:7)
T0429 | 중사
↳ 문구 — `[18, '하사', 'SSG'], [22,` (js/meta/progress.js:7)
T0430 | 상사
↳ 문구 — `[18, '하사', 'SSG'], [22, '중사', 'SFC'], [26,` (js/meta/progress.js:7)
T0431 | 원사
↳ 문구 — `SG'], [22, '중사', 'SFC'], [26, '상사', 'MSG'], [30,` (js/meta/progress.js:7)
T0432 | 준위
↳ 문구 — `FC'], [26, '상사', 'MSG'], [30, '원사', 'SGM'], [34,` (js/meta/progress.js:7)
T0433 | 소위
↳ 문구 — `[38,` (js/meta/progress.js:8)
T0434 | 중위
↳ 문구 — `[38, '소위', '2LT'], [42,` (js/meta/progress.js:8)
T0435 | 대위
↳ 문구 — `[38, '소위', '2LT'], [42, '중위', '1LT'], [46,` (js/meta/progress.js:8)
T0436 | 소령
↳ 문구 — `LT'], [42, '중위', '1LT'], [46, '대위', 'CPT'], [51,` (js/meta/progress.js:8)
T0437 | 중령
↳ 문구 — `LT'], [46, '대위', 'CPT'], [51, '소령', 'MAJ'], [56,` (js/meta/progress.js:8)
T0438 | 대령
↳ 문구 — `[61,` (js/meta/progress.js:9)
T0439 | 준장
↳ 문구 — `[61, '대령', 'COL'], [66,` (js/meta/progress.js:9)
T0440 | 소장
↳ 문구 — `[61, '대령', 'COL'], [66, '준장', 'BG'], [70,` (js/meta/progress.js:9)
T0441 | 중장
↳ 문구 — `'COL'], [66, '준장', 'BG'], [70, '소장', 'MG'], [74,` (js/meta/progress.js:9)
T0442 | 대장
↳ 문구 — `'BG'], [70, '소장', 'MG'], [74, '중장', 'LTG'], [78,` (js/meta/progress.js:9)
T0443 | 작전 참가
↳ 문구 — `lines.push([` (js/meta/progress.js:31)
T0444 | 처치
↳ 문구 — `lines.push(['작전 참가', 150], [` (js/meta/progress.js:31)
T0445 | 헤드샷
↳ 문구 — `lines.push(['작전 참가', 150], ['처치', k * 12], [` (js/meta/progress.js:31)
T0446 | 목표 달성
↳ 문구 — `'작전 참가', 150], ['처치', k * 12], ['헤드샷', h * 6], [` (js/meta/progress.js:31)
T0447 | 탈출 성공
↳ 문구 — `if (r.ok) lines.push([` (js/meta/progress.js:32)
T0448 | 난이도 ${r.diff} 배율 ×${mul}
↳ 문구 — `if (mul !== 1) lines.push([` (js/meta/progress.js:34)
T0449 | 웨이브 참가
↳ 문구 — `lines.push([` (js/meta/progress.js:36)
T0450 | 처치
↳ 문구 — `lines.push(['웨이브 참가', 100], [` (js/meta/progress.js:36)
T0451 | 헤드샷
↳ 문구 — `lines.push(['웨이브 참가', 100], ['처치', k * 10], [` (js/meta/progress.js:36)
T0452 | 도달 웨이브
↳ 문구 — `웨이브 참가', 100], ['처치', k * 10], ['헤드샷', h * 5], [` (js/meta/progress.js:36)
T0453 | 작전 완료
↳ 문구 — `lines.push([` (js/meta/progress.js:38)
T0454 | 처치
↳ 문구 — `lines.push(['작전 완료', 800], [` (js/meta/progress.js:38)
T0455 | 헤드샷
↳ 문구 — `lines.push(['작전 완료', 800], ['처치', k * 10], [` (js/meta/progress.js:38)
T0456 | 처치
↳ 문구 — `lines.push([` (js/meta/progress.js:40)
T0457 | 헤드샷
↳ 문구 — `lines.push(['처치', k * 10], [` (js/meta/progress.js:40)
T0458 | 표적 처치
↳ 문구 — `lines.push([` (js/meta/progress.js:42)

## js/campaign/missions.js
_캠페인 작전 정의 (작전 이름·브리핑·목표·무전 대사)_

T0459 | 블랙 타이드 · 프롤로그
↳ 제목 — `id: 'bt', no: 0, map: 'campaign', title:` (js/campaign/missions.js:11)
T0460 | 포트 발틱 상륙 · 제1 관제탑 접근
↳ 부제 — `블랙 타이드 · 프롤로그', en: 'OPERATION BLACK TIDE', sub:` (js/campaign/missions.js:11)
T0461 | 포트 발틱 · 북해
↳ 작전 장소 — `place:` (js/campaign/missions.js:12)
T0462 | 02:40 상륙
↳ 시각 — `place: '포트 발틱 · 북해', time:` (js/campaign/missions.js:12)
T0463 | 비 · 짙은 해무
↳ 날씨 — `place: '포트 발틱 · 북해', time: '02:40 상륙', weather:` (js/campaign/missions.js:12)
T0464 | 카론 PMC 경계병 약 10명
↳ 적 전력 — `force:` (js/campaign/missions.js:13)
T0465 | 소음기 돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1
↳ 장비 — `force: '카론 PMC 경계병 약 10명', loadout:` (js/campaign/missions.js:13)
T0466 | 무장 용병 조직 카론 PMC가 북해의 산업 항구 포트 발틱을 점거했다. 놈들의 재밍 때문에 위성 시야가 막혀 있다. 태스크포스 09의 WRAITH는 고무보트로 서쪽 외곽 부두에 상륙해, 보초를 피해 컨테이너 사이로 제1 관제탑까지 접근한다. (작전 시작 시 35초 인트로 — Space / Esc 길게 눌러 건너뛰기)
↳ 브리핑 — `brief:` (js/campaign/missions.js:14)
T0467 | 제1 관제탑 침투
↳ 목표 표시 — `obj:` (js/campaign/missions.js:36)
T0468 | 보초 둘이 정면에 붙어 있다. 소음기를 써. 시체는 컨테이너 그늘에 남겨.
↳ 무전 대사 (말하는 사람 OVERLORD) — `{ after: 9, radio: [['OVERLORD',` (js/campaign/missions.js:39)
T0469 | 서쪽 구역 이상 없음. 다음 교대는 0300.
↳ 무전 대사 (말하는 사람 CHARON ACTUAL) — `each: [-100, -12, 14], radio: [['CHARON ACTUAL',` (js/campaign/missions.js:40)
T0470 | 관제탑 도착 확인. 다음 지시를 기다려라, 레이스.
↳ 무전 대사 (말하는 사람 OVERLORD) — `done: [['OVERLORD',` (js/campaign/missions.js:42)
T0471 | 검은 밀물
↳ 제목 — `id: 'm1', no: 1, map: 'campaign', title:` (js/campaign/missions.js:47)
T0472 | 항만운영사무소 서버의 화물 기록 확보
↳ 부제 — `1', no: 1, map: 'campaign', title: '검은 밀물', sub:` (js/campaign/missions.js:47)
T0473 | 제3부두 · 항만운영사무소
↳ 작전 장소 — `place:` (js/campaign/missions.js:48)
T0474 | 02:40 작전 개시
↳ 시각 — `place: '제3부두 · 항만운영사무소', time:` (js/campaign/missions.js:48)
T0475 | 비 · 짙은 안개
↳ 날씨 — ` '제3부두 · 항만운영사무소', time: '02:40 작전 개시', weather:` (js/campaign/missions.js:48)
T0476 | BLACK TIDE 무장대원 약 30명 (증원 포함)
↳ 적 전력 — `force:` (js/campaign/missions.js:49)
T0477 | 돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1
↳ 장비 — `force: 'BLACK TIDE 무장대원 약 30명 (증원 포함)', loadout:` (js/campaign/missions.js:49)
T0478 | 불법 무장조직 BLACK TIDE가 밤사이 제3부두를 장악하고 밀수 화물을 빼돌리고 있다. 시가지의 검문소와 항만 정문을 지나 서쪽 끝 항만운영사무소 서버에서 화물 기록을 확보한 뒤, 서쪽 안벽의 보트로 빠져나온다. 들키지 않고 다가가면 훨씬 수월하다.
↳ 브리핑 — `brief:` (js/campaign/missions.js:50)
T0479 | RED HAWK, 여기는 LIGHTHOUSE. BLACK TIDE가 제3부두를 통째로 장악했다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:100)
T0480 | 정규군이 아니다. 밀수와 무기 거래로 먹고사는 불법 무장조직이다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:101)
T0481 | 항만운영사무소 서버에 놈들 화물 기록이 있다. 그걸 가져와야 한다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:102)
T0482 | 대로를 따라 남쪽으로. 교차로에 검문소가 있다. 소음 권총과 대거로 조용히 처리해도 된다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:103)
T0483 | 교차로 검문소 제압
↳ 목표 표시 — `obj:` (js/campaign/missions.js:106)
T0484 | 검문소 정리 확인. 정문은 대로 끝이다. 초소에 경비가 붙어 있다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:108)
T0485 | 정문 경비 제거
↳ 목표 표시 — `obj:` (js/campaign/missions.js:113)
T0486 | 정문 확보. 사무소는 서쪽 끝, 주차장 뒤 건물이다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:119)
T0487 | 야적장에 순찰조가 돈다. 조용히 지나가든 정리하든 네 판단이다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:120)
T0488 | 항만운영사무소로 이동
↳ 목표 표시 — `obj:` (js/campaign/missions.js:123)
T0489 | 건물 안에 놈들이 있다. 방 하나씩 확실히 정리해.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:127)
T0490 | 사무소 제압
↳ 목표 표시 — `obj:` (js/campaign/missions.js:129)
T0491 | 서버실은 북서쪽 구석이다. 단말에 연결해.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:134)
T0492 | 서버실 단말에서 자료 내려받기
↳ 목표 표시 — `obj:` (js/campaign/missions.js:136)
T0493 | 연결됐다. 다 받으려면 1분쯤 걸린다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:141)
T0494 | BLACK TIDE 증원이 몰려온다. 버텨, RED HAWK!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:142)
T0495 | 자료를 받는 동안 사무소 사수
↳ 목표 표시 — `obj:` (js/campaign/missions.js:144)
T0496 | 다운로드
↳ 항목 이름 — `until: { hold: { time: 55, label:` (js/campaign/missions.js:145)
T0497 | 자료 확보 확인. 잘했다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:146)
T0498 | 서쪽 안벽 끝에 보트가 기다린다. 컨테이너 사이로 빠져나가.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:150)
T0499 | 탈출 지점으로 이동 (서쪽 안벽 보트)
↳ 목표 표시 — `obj:` (js/campaign/missions.js:151)
T0500 | 매복이다! 컨테이너 사이를 조심해.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `, 16], spawn: ['ambush'], radio: [['LIGHTHOUSE',` (js/campaign/missions.js:153)
T0501 | 탑승 확인. 수고했다, RED HAWK.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:154)
T0502 | 유령 화물선
↳ 제목 — `id: 'm2', no: 2, map: 'ship', title:` (js/campaign/missions.js:161)
T0503 | 밀수선 SEA WRAITH 장악 · 무기 화물 확인
↳ 부제 — ` 'm2', no: 2, map: 'ship', title: '유령 화물선', sub:` (js/campaign/missions.js:161)
T0504 | 제3부두 남쪽 안벽 · 화물선 SEA WRAITH
↳ 작전 장소 — `place:` (js/campaign/missions.js:162)
T0505 | 04:10 작전 개시
↳ 시각 — `place: '제3부두 남쪽 안벽 · 화물선 SEA WRAITH', time:` (js/campaign/missions.js:162)
T0506 | 비 · 바다 안개
↳ 날씨 — `· 화물선 SEA WRAITH', time: '04:10 작전 개시', weather:` (js/campaign/missions.js:162)
T0507 | BLACK TIDE 무장대원 약 25명 (증원 포함)
↳ 적 전력 — `force:` (js/campaign/missions.js:163)
T0508 | 돌격소총 · 소음 권총 · 대거 · 수류탄 2 · 섬광탄 1
↳ 장비 — `force: 'BLACK TIDE 무장대원 약 25명 (증원 포함)', loadout:` (js/campaign/missions.js:163)
T0509 | 사무소에서 빼낸 화물 기록이 한 척의 배를 가리킨다. 안벽에 붙은 화물선 SEA WRAITH가 오늘 새벽 무기를 싣고 출항한다. 부두 경비를 지우고 현문 계단으로 올라가 갑판을 제압한 뒤, 선교에서 항해 기록을 받고 2번 화물칸의 화물을 확인해 폭약을 설치한다. 폭약이 자리 잡을 때까지 화물칸을 지키고 배에서 내려 부두 동쪽 차량으로 빠져나온다.
↳ 브리핑 — `brief:` (js/campaign/missions.js:164)
T0510 | RED HAWK, 사무소 자료가 맞았다. 무기는 안벽의 화물선 SEA WRAITH에 실렸다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:216)
T0511 | 날이 밝기 전에 출항한다. 그 전에 배를 잡아야 한다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:217)
T0512 | 현문 계단은 안벽 서쪽이다. 계단 아래와 부두에 경비가 있다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `['LIGHTHOUSE',` (js/campaign/missions.js:218)
T0513 | 부두 경비 제거
↳ 목표 표시 — `obj:` (js/campaign/missions.js:221)
T0514 | 부두 정리 확인. 계단으로 올라가.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:223)
T0515 | 현문 계단으로 승선
↳ 목표 표시 — `obj:` (js/campaign/missions.js:228)
T0516 | 갑판에 올랐다. 컨테이너와 해치 턱을 엄폐물로 써. 선교에서 내려다보고 있을 수 있다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:233)
T0517 | 갑판 제압
↳ 목표 표시 — `obj:` (js/campaign/missions.js:234)
T0518 | 선교는 선미 거주구 꼭대기다. 바깥 계단으로 올라가 항해 기록을 받아.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:239)
T0519 | 선교에서 항해 기록 내려받기
↳ 목표 표시 — `obj:` (js/campaign/missions.js:241)
T0520 | 기록 수신. 목적지가 찍혀 있다… 좋아.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:243)
T0521 | 화물은 2번 화물칸. 열린 해치의 북쪽 끝에 내려가는 계단이 있다.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `radio: [['LIGHTHOUSE',` (js/campaign/missions.js:247)
T0522 | 2번 화물칸으로 내려가기
↳ 목표 표시 — `obj:` (js/campaign/missions.js:249)
T0523 | 화물칸 제압
↳ 목표 표시 — `obj:` (js/campaign/missions.js:253)
T0524 | 밀수 화물 확인
↳ 목표 표시 — `obj:` (js/campaign/missions.js:259)
T0525 | 군용 소총이다. 상자 수백 개.
↳ 무전 대사 (말하는 사람 RED HAWK) — `done: [['RED HAWK',` (js/campaign/missions.js:261)
T0526 | 확인했다. 폭약을 설치해. 놈들이 수밀문으로 몰려온다!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `'RED HAWK', '군용 소총이다. 상자 수백 개.'], ['LIGHTHOUSE',` (js/campaign/missions.js:261)
T0527 | 폭약이 자리 잡을 때까지 화물칸 사수
↳ 목표 표시 — `obj:` (js/campaign/missions.js:264)
T0528 | 폭약 설치
↳ 항목 이름 — `until: { hold: { time: 40, label:` (js/campaign/missions.js:265)
T0529 | 폭약 준비 완료. 배에서 내려, 지금!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:266)
T0530 | 하선 후 부두 동쪽 차량으로 탈출
↳ 목표 표시 — `obj:` (js/campaign/missions.js:270)
T0531 | 갑판에 증원! 현문 계단까지 뚫고 나가!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `.4], spawn: ['exitDeck'], radio: [['LIGHTHOUSE',` (js/campaign/missions.js:273)
T0532 | 부두에도 놈들이다. 차까지 달려!
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `-1, 3], spawn: ['quay2'], radio: [['LIGHTHOUSE',` (js/campaign/missions.js:274)
T0533 | 탑승 확인. 3, 2, 1…
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `done: [['LIGHTHOUSE',` (js/campaign/missions.js:276)
T0534 | SEA WRAITH는 오늘 아무 데도 못 간다. 수고했다, RED HAWK.
↳ 무전 대사 (말하는 사람 LIGHTHOUSE) — `'LIGHTHOUSE', '탑승 확인. 3, 2, 1…'], ['LIGHTHOUSE',` (js/campaign/missions.js:276)

## js/campaign/mission.js
_캠페인 진행 문구_

T0535 | 체크포인트 · 탄약 보급
↳ 화면 알림 — `this.c.hud.toast(` (js/campaign/mission.js:84)
T0536 | 제한 시간 초과
↳ 타이머 표시 — `el, s.timer.sec, () => this.fail(s.timer.fail ||` (js/campaign/mission.js:94)
T0537 | 남은 적 ${left}
↳ 화면 중앙 큰 배너 — `this.c.hud.waveBanner(left ?` (js/campaign/mission.js:226)
T0538 | ${u.hold.label || '진행'} ${pct}%
↳ 화면 중앙 큰 배너 — `this.c.hud.waveBanner(` (js/campaign/mission.js:235)

## js/campaign/comms.js
_무전·목표 표시_

T0539 | 적 무전 감청
↳ 화면 문구 — `this.tag.textContent = r.hostile ?` (js/campaign/comms.js:57)
T0540 | 보안 채널
↳ 화면 문구 — `this.tag.textContent = r.hostile ? '적 무전 감청' :` (js/campaign/comms.js:57)
T0541 | <span class="lbl">작전 목표</span><div class="objLine"><span id="objText"></span><span id="objDist"></span></div><div class="objOld"></div>
↳ 화면 문구 — `o.innerHTML =` (js/campaign/comms.js:141)

## js/campaign/intro.js
_인트로 영상 자막_

T0542 | 레이스, 이곳은 오버로드. 포트 발틱 외곽 접안 확인했다. 전파 방해 때문에 위성 시야가 제한적이다.
↳ 문구 — `[12, OV,` (js/campaign/intro.js:33)
T0543 | 제1 관제탑에 침투해 재밍 장치를 무력화해라. 교전은 최소화한다.
↳ 문구 — `[27, OV,` (js/campaign/intro.js:34)
T0544 | <div class="lb top"></div><div class="lb bot"></div><div class="cCap"><small></small><span></span></div><div class="cSkip"><i></i><span>Space / Esc 길게 — 건너뛰기</span></div><div class="cFade"></div>
↳ 화면 문구 — `this.dom.innerHTML =` (js/campaign/intro.js:50)
T0545 | 태스크포스 09 · 단독 침투 — WRAITH
↳ 화면 문구 — `0'; this.cap.querySelector('span').textContent =` (js/campaign/intro.js:154)
T0546 | 침묵의 상륙
↳ 문구 — `once('act', 1.8, () => comms.showAct(1,` (js/campaign/intro.js:156)

## js/modes/strike.js
_강습 작전 (목표 이름·무전·배너·알림)_

T0547 | 통신 중계기 파괴
↳ 제목 — `{ id: 'relay', title:` (js/modes/strike.js:42)
T0548 | 유류 탱크 폭파
↳ 제목 — `{ id: 'fuel', title:` (js/modes/strike.js:44)
T0549 | 박격포 진지 제거
↳ 제목 — `{ id: 'mortar', title:` (js/modes/strike.js:46)
T0550 | 관제탑 재밍 장치 파괴
↳ 제목 — `{ id: 'tower', title:` (js/modes/strike.js:48)
T0551 | 서버 자료 확보
↳ 제목 — `{ id: 'data', title:` (js/modes/strike.js:50)
T0552 | <div class="pvHead"><b>강습 작전</b><span id="pvLives"></span></div><ol id="pvObjs"></ol>
↳ 화면 문구 — `box.innerHTML =` (js/modes/strike.js:213)
T0553 | <li class="${this.phase === 'exfil' ? 'cur' : ''}${this.sites.every(s => s.done) ? '' : ' wait'}">탈출${this.exfilT != null && this.phase === 'exfil' ? ` <em>${this.exfilT > 0 ? Math.ceil(this.exfilT) + '초' : '탑승!'}</em>` : ''}</li>
↳ 문구 — `L.push(` (js/modes/strike.js:259)
T0554 | 증원 
↳ 문구 — `const lv =` (js/modes/strike.js:262)
T0555 | 작전 시간
↳ 타이머 표시 — `comms.startTimer(` (js/modes/strike.js:330)
T0556 | 작전 시간이 다 됐습니다.
↳ 타이머 표시 — `tartTimer('작전 시간', D.time, () => this.end(false,` (js/modes/strike.js:330)
T0557 | 낙하 투입. 구역 전체가 감염체 천지다. 목표는 ${this.sites.map(s => s.title).join(', ')}. 머리를 노려라.
↳ 무전 대사 — `gerRadioComms('TF-09 HQ', variant === 'zombie' ?` (js/modes/strike.js:331)
T0558 | 낙하 투입. 목표는 ${this.sites.map(s => s.title).join(', ')}. 스트라타젬은 Z 단말기.
↳ 무전 대사 — `sites.map(s => s.title).join(', ')}. 머리를 노려라.' :` (js/modes/strike.js:331)
T0559 | 작전 목표 ${this.sites.length}개 처리 · 난이도 ${D.n} ${D.name}
↳ 목표 표시 — `objective.updateObjective(` (js/modes/strike.js:332)
T0560 | 자료 내려받기
↳ 상호작용·항목 이름 — `srv.enabled = false; delete srv.pve; srv.label =` (js/modes/strike.js:356)
T0561 | 폭약 설치
↳ 항목 이름 — `'pv_' + s.id + s.targets.length, pos: pp, label:` (js/modes/strike.js:387)
T0562 | 자료 업로드 시작
↳ 상호작용·항목 이름 — `v.pve = { site: s, kind: 'upload' }; srv.label =` (js/modes/strike.js:393)
T0563 | 증원 병력을 모두 잃었습니다.
↳ 작전 실패 이유 — `his.lives < 0) { this.lives = 0; this.end(false,` (js/modes/strike.js:471)
T0564 | 증원 투입. 남은 증원 ${this.lives}.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:485)
T0565 | 업로드 시작. 단말기 곁을 지켜라. 적이 몰려온다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `ristTap?.(); comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:495)
T0566 | ${WEAPONS[T.weapon].name} 장착 · 3번
↳ 화면 알림 — `hud.toast(` (js/modes/strike.js:503)
T0567 | 보급 완료 · 남은 보급품 ${T.uses}
↳ 화면 알림 — `hud.toast(` (js/modes/strike.js:511)
T0568 | 보급품 받기 (${T.uses})
↳ 상호작용·항목 이름 — `it.label =` (js/modes/strike.js:512)
T0569 | 폭약 설치 · 6초 뒤 폭발 — 물러나세요
↳ 화면 알림 — `audio.pin?.(); hud.toast(` (js/modes/strike.js:518)
T0570 | 하나 처리. 남은 것도 끝내.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `ts.length}'; comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:552)
T0571 | ${s.title} 완료. 남은 목표 ${left}.
↳ 무전 대사 — `his.c.comms.triggerRadioComms('TF-09 HQ', left ?` (js/modes/strike.js:559)
T0572 | 모든 목표 완료. 탈출 지점으로 이동, 헬기를 부른다.
↳ 무전 대사 — `09 HQ', left ? '${s.title} 완료. 남은 목표 ${left}.' :` (js/modes/strike.js:559)
T0573 | 탈출 지점으로 이동
↳ 목표 표시 — `exfilT = null; this.c.objective.updateObjective(` (js/modes/strike.js:560)
T0574 | ${C.name} 재사용 대기 ${Math.ceil(this.cool[done])}초
↳ 화면 알림 — `if (this.cool[done] > 0) { this.c.hud.toast(` (js/modes/strike.js:585)
T0575 | 전투기 HAWK
↳ 무전 대사 — `p?.(); comms.triggerRadioComms(C.cat === 'air' ?` (js/modes/strike.js:611)
T0576 | ${C.name} 진입 ${delay}초. 위험 반경 ${C.danger}m, 엄폐하라.
↳ 무전 대사 — `ir' ? '전투기 HAWK' : 'TF-09 HQ', C.cat === 'air' ?` (js/modes/strike.js:611)
T0577 | ${C.name} 요청 확인. ${delay}초.
↳ 무전 대사 — `name} 진입 ${delay}초. 위험 반경 ${C.danger}m, 엄폐하라.' :` (js/modes/strike.js:611)
T0578 | ⚠ ${C.name} — 위험 반경 ${C.danger}m · 나도 다침
↳ 화면 알림 — `if (C.cat === 'air') this.c.hud.toast(` (js/modes/strike.js:612)
T0579 | ${W.name} 줍기
↳ 항목 이름 — `ndom(), pos: p.clone().add(V(0, 0.5, 0)), label:` (js/modes/strike.js:680)
T0580 | ${W.name}을(를) 떨어뜨림 · 그 자리에서 다시 주울 수 있음
↳ 화면 알림 — `if (dropped) this.c.hud.toast(` (js/modes/strike.js:687)
T0581 | ${WEAPONS[key].name} 도착. 포드에서 꺼내.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:704)
T0582 | 보급품 받기 (2)
↳ 항목 이름 — `, pos: F.pos.clone().add(V(1.2, 0.6, 0)), label:` (js/modes/strike.js:707)
T0583 | 보급품 도착.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `this.c.comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:709)
T0584 | 빠른 놈들이 온다. 낮게 달려 오는 것들 조심해.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `0 }); if (n) comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:831)
T0585 | 대형 감염체 접근. 등에 빛나는 혹이 약점이다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `maxD: 75 })) comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:832)
T0586 | 차저다! 앞은 뼈 방패라 안 뚫린다. 돌진을 옆으로 피하고 등 주머니를 쏴라.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `maxD: 90 })) comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:833)
T0587 | 초대형 반응... 기가 워커다! 공중 폭격을 아껴 둬. 가슴 핵이 약점.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `s.yawTo(q)); comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:839)
T0588 | 적 신호탄! 증원 병력이 온다.
↳ 무전 대사 (말하는 사람 TF-09 HQ) — `comms.triggerRadioComms('TF-09 HQ',` (js/modes/strike.js:861)
T0589 | 자료 업로드 ${s.prog}
↳ 화면 중앙 큰 배너 — `hud.waveBanner(on ?` (js/modes/strike.js:970)
T0590 | 업로드 멈춤 — 단말기 곁으로
↳ 화면 중앙 큰 배너 — `hud.waveBanner(on ? '자료 업로드 ${s.prog}' :` (js/modes/strike.js:970)
T0591 | 초
↳ 문구 — `const ct = cd > 0 ? Math.ceil(cd) +` (js/modes/strike.js:993)
T0592 | 같은 줄 탭: 취소
↳ 문구 — `const hint = this.aimCall >= 0 ? (touch ?` (js/modes/strike.js:1000)
T0593 | Z: 취소
↳ 문구 — `nt = this.aimCall >= 0 ? (touch ? '같은 줄 탭: 취소' :` (js/modes/strike.js:1000)
T0594 | 화살표로 코드 입력 · 목록 탭: 닫기
↳ 문구 — `? '같은 줄 탭: 취소' : 'Z: 취소') : this.menu ? (touch ?` (js/modes/strike.js:1000)
T0595 | WASD·방향키로 코드 입력 · Z 닫기
↳ 문구 — `: this.menu ? (touch ? '화살표로 코드 입력 · 목록 탭: 닫기' :` (js/modes/strike.js:1000)
T0596 | 목록을 탭해 스트라타젬
↳ 문구 — ` 목록 탭: 닫기' : 'WASD·방향키로 코드 입력 · Z 닫기') : touch ?` (js/modes/strike.js:1000)
T0597 | Z 스트라타젬
↳ 문구 — `D·방향키로 코드 입력 · Z 닫기') : touch ? '목록을 탭해 스트라타젬' :` (js/modes/strike.js:1000)
T0598 | <b>${this.calls[this.aimCall].name}</b> · ${touch ? '사격 버튼' : '사격(K)'}: 조준한 자리에 호출
↳ 문구 — `const armTxt = this.aimCall >= 0 ?` (js/modes/strike.js:1004)
T0599 | 헬기 KESTREL
↳ 무전 대사 — `.exfilT = this.D.exfil; comms.triggerRadioComms(` (js/modes/strike.js:1033)
T0600 | 탈출 요청 수신. ${this.D.exfil}초 뒤 도착. 착륙 지점을 지켜라.
↳ 무전 대사 — `s.D.exfil; comms.triggerRadioComms('헬기 KESTREL',` (js/modes/strike.js:1033)
T0601 | 헬기가 올 때까지 버티기
↳ 목표 표시 — `this.c.objective.updateObjective(` (js/modes/strike.js:1034)
T0602 | 헬기 도착까지 ${Math.ceil(this.exfilT)}초
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/strike.js:1041)
T0603 | 헬기 KESTREL
↳ 무전 대사 — `comms.triggerRadioComms(` (js/modes/strike.js:1047)
T0604 | 접근 중. 옆문 열었다, 바로 타라.
↳ 무전 대사 — `comms.triggerRadioComms('헬기 KESTREL',` (js/modes/strike.js:1047)
T0605 | 헬기에 탑승
↳ 목표 표시 — `exfilT <= 0) { this.c.objective.updateObjective(` (js/modes/strike.js:1049)
T0606 | 헬기에 탑승하라!
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/strike.js:1061)

## js/modes/insertion.js
_낙하산 투입 안내_

T0607 | 초록 불 · 점프! [점프]
↳ 화면 중앙 큰 배너 — `hud.waveBanner(this.green ?` (js/modes/insertion.js:195)
T0608 | 강하 대기 · 빨간 불
↳ 화면 중앙 큰 배너 — `hud.waveBanner(this.green ? '초록 불 · 점프! [점프]' :` (js/modes/insertion.js:195)
T0609 | 자유 낙하 · 고도 ${Math.round(alt)}m · [점프] 낙하산
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/insertion.js:217)
T0610 | 낙하산 · 고도 ${Math.round(alt)}m
↳ 화면 중앙 큰 배너 — `if (this.stage === 'chute') hud.waveBanner(` (js/modes/insertion.js:247)

## js/modes/difficulty.js
_난이도 이름·설명_

T0611 | 정찰
↳ 이름 — `{ n: 1, name:` (js/modes/difficulty.js:5)
T0612 | 목표 2개 · 적 적음 · 증원 7 · 25분 · 워커·헌터만 (병사: 신호탄 증원·박격포 없음)
↳ 설명 — `* 60, exfil: 60, giga: 'none', ruin: 0.35, desc:` (js/modes/difficulty.js:5)
T0613 | 교전
↳ 이름 — `{ n: 2, name:` (js/modes/difficulty.js:6)
T0614 | 목표 3개 · 적 조금 적음 · 증원 6 · 22분 · 브루저 등장 (병사: 신호탄 증원)
↳ 설명 — `* 60, exfil: 75, giga: 'none', ruin: 0.45, desc:` (js/modes/difficulty.js:6)
T0615 | 강습
↳ 이름 — `{ n: 3, name:` (js/modes/difficulty.js:7)
T0616 | 목표 3개 · 기본 · 증원 5 · 20분 · 차저 등장 (병사: 박격포)
↳ 설명 — `* 60, exfil: 90, giga: 'none', ruin: 0.55, desc:` (js/modes/difficulty.js:7)
T0617 | 섬멸
↳ 이름 — `{ n: 4, name:` (js/modes/difficulty.js:8)
T0618 | 목표 4개 · 적 많음 · 증원 4 · 22분 · 기가 워커 등장 (목표 2개 뒤)
↳ 설명 — ` 22 * 60, exfil: 105, giga: 2, ruin: 0.65, desc:` (js/modes/difficulty.js:8)
T0619 | 지옥
↳ 이름 — `{ n: 5, name:` (js/modes/difficulty.js:9)
T0620 | 목표 5개 · 적 매우 많고 단단함 · 증원 3 · 25분 · 기가 워커 2마리 · 차저 자주
↳ 설명 — ` 25 * 60, exfil: 120, giga: 1, ruin: 0.78, desc:` (js/modes/difficulty.js:9)

## js/modes/stratagems.js
_지원 요청(스트라타젬) 이름·설명_

T0621 | 저격소총
↳ 이름 — `sniper:   { name:` (js/modes/stratagems.js:6)
T0622 | 유탄발사기
↳ 이름 — `launcher: { name:` (js/modes/stratagems.js:7)
T0623 | 화염방사기
↳ 이름 — `flamer:   { name:` (js/modes/stratagems.js:8)
T0624 | 기관총
↳ 이름 — `mg:       { name:` (js/modes/stratagems.js:9)
T0625 | 미니건
↳ 이름 — `minigun:  { name:` (js/modes/stratagems.js:10)
T0626 | 로켓발사기
↳ 이름 — `rocket:   { name:` (js/modes/stratagems.js:11)
T0627 | 공중 정밀 타격
↳ 이름 — `strike:   { name:` (js/modes/stratagems.js:14)
T0628 | 공중 융단 폭격
↳ 이름 — `barrage:  { name:` (js/modes/stratagems.js:15)
T0629 | 공중 네이팜 폭격
↳ 이름 — `napalm:   { name:` (js/modes/stratagems.js:16)
T0630 | 기관총 포탑
↳ 이름 — `sentry:   { name:` (js/modes/stratagems.js:18)
T0631 | 로켓 포탑
↳ 이름 — `rsentry:  { name:` (js/modes/stratagems.js:19)
T0632 | 보급 투하
↳ 이름 — `supply:   { name:` (js/modes/stratagems.js:21)
T0633 | 지원 무기
↳ 문구 — `export const CAT_NAME = { weapon:` (js/modes/stratagems.js:31)
T0634 | 공중 지원
↳ 문구 — `export const CAT_NAME = { weapon: '지원 무기', air:` (js/modes/stratagems.js:31)
T0635 | 포탑
↳ 문구 — `_NAME = { weapon: '지원 무기', air: '공중 지원', sentry:` (js/modes/stratagems.js:31)
T0636 | 보급
↳ 문구 — `on: '지원 무기', air: '공중 지원', sentry: '포탑', supply:` (js/modes/stratagems.js:31)

## js/modes/waves.js
_웨이브 모드 문구_

T0637 | 웨이브 ${this.wave}
↳ 화면 중앙 큰 배너 — `this.c.hud.waveBanner(` (js/modes/waves.js:41)
T0638 | 웨이브 ${this.wave} 클리어 · 보너스 +${250 * this.wave} · 탄약·체력 보급
↳ 화면 알림 — `hud.toast(` (js/modes/waves.js:48)
T0639 | 다음 웨이브까지 ${Math.ceil(this.t)}초
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/waves.js:78)
T0640 | 웨이브 ${this.wave} · 남은 적 ${remain}
↳ 화면 중앙 큰 배너 — `hud.waveBanner(` (js/modes/waves.js:98)

## js/weapons/config.js
_무기 이름·설명_

T0641 | 돌격소총
↳ 이름 — `slot: 1, name:` (js/weapons/config.js:4)
T0642 | 소총
↳ 짧은 이름 — `slot: 1, name: '돌격소총', short:` (js/weapons/config.js:4)
T0643 | 소음 권총
↳ 이름 — `slot: 2, name:` (js/weapons/config.js:11)
T0644 | 소음권총
↳ 짧은 이름 — `slot: 2, name: '소음 권총', short:` (js/weapons/config.js:11)
T0645 | 펌프 산탄총
↳ 이름 — `slot: 1, name:` (js/weapons/config.js:19)
T0646 | 산탄총
↳ 짧은 이름 — `slot: 1, name: '펌프 산탄총', short:` (js/weapons/config.js:19)
T0647 | 지정사수소총
↳ 이름 — `slot: 1, name:` (js/weapons/config.js:28)
T0648 | 저격소총
↳ 이름 — `slot: 3, name:` (js/weapons/config.js:35)
T0649 | 저격
↳ 짧은 이름 — `slot: 3, name: '저격소총', short:` (js/weapons/config.js:35)
T0650 | 유탄발사기
↳ 이름 — `slot: 3, name:` (js/weapons/config.js:44)
T0651 | 유탄
↳ 짧은 이름 — `slot: 3, name: '유탄발사기', short:` (js/weapons/config.js:44)
T0652 | 기관총
↳ 이름 — `slot: 3, name:` (js/weapons/config.js:52)
T0653 | 기관총
↳ 짧은 이름 — `slot: 3, name: '기관총', short:` (js/weapons/config.js:52)
T0654 | 미니건
↳ 이름 — `slot: 3, name:` (js/weapons/config.js:60)
T0655 | 미니건
↳ 짧은 이름 — `slot: 3, name: '미니건', short:` (js/weapons/config.js:60)
T0656 | 화염방사기
↳ 이름 — `slot: 3, name:` (js/weapons/config.js:67)
T0657 | 화염
↳ 짧은 이름 — `slot: 3, name: '화염방사기', short:` (js/weapons/config.js:67)
T0658 | 로켓발사기
↳ 이름 — `slot: 3, name:` (js/weapons/config.js:74)
T0659 | 로켓
↳ 짧은 이름 — `slot: 3, name: '로켓발사기', short:` (js/weapons/config.js:74)
T0660 | 지원 무기 없음
↳ 이름 — `nosupport: { slot: 3, name:` (js/weapons/config.js:81)
T0661 | 지원
↳ 짧은 이름 — `nosupport: { slot: 3, name: '지원 무기 없음', short:` (js/weapons/config.js:81)
T0662 | 세열 수류탄
↳ 이름 — `slot: 3, name:` (js/weapons/config.js:83)
T0663 | 수류탄
↳ 짧은 이름 — `slot: 3, name: '세열 수류탄', short:` (js/weapons/config.js:83)
T0664 | 섬광탄
↳ 이름 — `slot: 4, name:` (js/weapons/config.js:87)
T0665 | 섬광탄
↳ 짧은 이름 — `slot: 4, name: '섬광탄', short:` (js/weapons/config.js:87)
T0666 | 전투 대거
↳ 이름 — `slot: 5, name:` (js/weapons/config.js:91)
T0667 | 대거
↳ 짧은 이름 — `slot: 5, name: '전투 대거', short:` (js/weapons/config.js:91)

## js/weapons/weapons.js
_무기 안내 문구_

T0668 | 지원 무기 없음 · 강습 작전에서 스트라타젬으로 요청
↳ 화면 알림 — `if (w.kind === 'none') { this.ctx.hud.toast(` (js/weapons/weapons.js:92)
T0669 | ${w.short} 없음
↳ 화면 알림 — `his.state[key].count <= 0) { this.ctx.hud.toast(` (js/weapons/weapons.js:93)

## js/enemies/zombies.js
_좀비 종류 이름_

T0670 | 워커
↳ 이름 — `walker: { name:` (js/enemies/zombies.js:19)
T0671 | 헌터 워커
↳ 이름 — `hunter: { name:` (js/enemies/zombies.js:20)
T0672 | 브루저 워커
↳ 이름 — `bruiser: { name:` (js/enemies/zombies.js:21)
T0673 | 차저 워커
↳ 이름 — `charger: { name:` (js/enemies/zombies.js:22)
T0674 | 기가 워커
↳ 이름 — `giga: { name:` (js/enemies/zombies.js:23)

## js/assets/forkliftHD.js
_3D 맵 안의 글자 (지게차 표시)_

T0675 | 정격하중 2.5 t
↳ 문구 — `lText('LOAD CENTER 500 mm', 22, 82); x.fillText(` (js/assets/forkliftHD.js:46)

## js/assets/propsHD.js
_3D 맵 안의 글자 (표지판·상자 글씨)_

T0676 | 일반 쓰레기 전용
↳ 문구 — `x.fillText(` (js/assets/propsHD.js:35)
T0677 | 재활용품 · 대형폐기물 금지
↳ 문구 — `x.fillText(` (js/assets/propsHD.js:37)
T0678 | 무단투기 적발 시 과태료
↳ 문구 — `illText('재활용품 · 대형폐기물 금지', 128, 62); x.fillText(` (js/assets/propsHD.js:37)
T0679 | 현장사무실
↳ 문구 — ` Gothic","Noto Sans KR",sans-serif'; x.fillText(` (js/assets/propsHD.js:82)
T0680 | 관계자 외 출입금지
↳ 문구 — ` Gothic","Noto Sans KR",sans-serif'; x.fillText(` (js/assets/propsHD.js:83)
T0681 | 탄약 · 취급주의
↳ 문구 — ` Gothic","Noto Sans KR",sans-serif'; x.fillText(` (js/assets/propsHD.js:99)

## js/assets/vehicleHD.js
_3D 맵 안의 글자 (번호판)_

T0682 | 12가 3456
↳ 문구 — `nction sedan(color, { burnt = false, plateText =` (js/assets/vehicleHD.js:135)

## js/world/night.js
_3D 맵 안의 글자 (가게 간판)_

T0683 | 부두식당 24시
↳ 문구 — `[` (js/world/night.js:134)
T0684 | 해든마트 24
↳ 문구 — `['부두식당 24시', '#ffd84a'], [` (js/world/night.js:134)
T0685 | 동해해운 대리점
↳ 문구 — `부두식당 24시', '#ffd84a'], ['해든마트 24', '#36ff9a'], [` (js/world/night.js:134)
T0686 | 남항수산 직판장
↳ 문구 — `해든마트 24', '#36ff9a'], ['동해해운 대리점', '#38c8ff'], [` (js/world/night.js:134)
T0687 | 치킨 & 호프
↳ 문구 — `[` (js/world/night.js:135)
T0688 | 코인노래방
↳ 문구 — `['치킨 & 호프', '#ffae1c'], [` (js/world/night.js:135)
T0689 | SHIP CHANDLER 선용품
↳ 문구 — `['치킨 & 호프', '#ffae1c'], ['코인노래방', '#ff4ed6'], [` (js/world/night.js:135)
T0690 | HOTEL 마리나
↳ 문구 — ` '#ff4ed6'], ['SHIP CHANDLER 선용품', '#7cd8ff'], [` (js/world/night.js:135)

## js/world/level.js
_3D 맵 안의 글자 (표지판·간판)_

T0691 | 제3부두 물류창고
↳ 문구 — `= 'center'; x.fillStyle = '#1d3f6e'; x.fillText(` (js/world/level.js:285)
T0692 | 경비실
↳ 문구 — `'center'; c2.fillStyle = '#1d3f6e'; c2.fillText(` (js/world/level.js:354)

## js/world/campaignMap.js
_3D 맵 안의 글자 (캠페인 항구 간판·표지판)_

T0693 | 해든마트 24
↳ 문구 — `[` (js/world/campaignMap.js:66)
T0694 | 항구약국
↳ 문구 — `fffff', '#1d6e3f', 'HAEDEUN MART · 24H OPEN'], [` (js/world/campaignMap.js:66)
T0695 | 바다분식
↳ 문구 — `[` (js/world/campaignMap.js:67)
T0696 | 김밥 · 라면 · 떡볶이 · 포장
↳ 문구 — `['바다분식', '#e2b22a', '#5a1d0e',` (js/world/campaignMap.js:67)
T0697 | 크린세탁
↳ 문구 — `, '#e2b22a', '#5a1d0e', '김밥 · 라면 · 떡볶이 · 포장'], [` (js/world/campaignMap.js:67)
T0698 | LAUNDRY · 수선 · 드라이클리닝
↳ 문구 — ` 라면 · 떡볶이 · 포장'], ['크린세탁', '#2350a8', '#ffffff',` (js/world/campaignMap.js:67)
T0699 | 대성철물
↳ 문구 — `[` (js/world/campaignMap.js:68)
T0700 | HARDWARE · 공구 · 열쇠
↳ 문구 — `['대성철물', '#5a1d0e', '#ffe9b0',` (js/world/campaignMap.js:68)
T0701 | 플로라 꽃집
↳ 문구 — `, '#5a1d0e', '#ffe9b0', 'HARDWARE · 공구 · 열쇠'], [` (js/world/campaignMap.js:68)
T0702 | PC방 · 24시간 · 고사양
↳ 문구 — `['NEXUS PC', '#121418', '#4fd0ff',` (js/world/campaignMap.js:69)
T0703 | 항만공인중개사
↳ 문구 — `C', '#121418', '#4fd0ff', 'PC방 · 24시간 · 고사양'], [` (js/world/campaignMap.js:69)
T0704 | 부동산 · 상가 · 원룸  ☎ 462-0090
↳ 문구 — ` 24시간 · 고사양'], ['항만공인중개사', '#f1efe9', '#b8321f',` (js/world/campaignMap.js:69)
T0705 | 한결수학학원
↳ 문구 — `const SIGN_ROWS = [...SHOPS, [` (js/world/campaignMap.js:71)
T0706 | 3F · 초 · 중 · 고 내신
↳ 문구 — `WS = [...SHOPS, ['한결수학학원', '#f1efe9', '#1d3f6e',` (js/world/campaignMap.js:71)
T0707 | 미소치과
↳ 문구 — `', '#f1efe9', '#1d3f6e', '3F · 초 · 중 · 고 내신'], [` (js/world/campaignMap.js:71)
T0708 | 임대 문의
↳ 문구 — ` '#1d6e6a', '2F · DENTAL CLINIC 09:30-19:00'], [` (js/world/campaignMap.js:71)
T0709 | 한빛물류
↳ 문구 — `); shed(...X(-120, -98), 52, 68, 8, 'S', s < 0 ?` (js/world/campaignMap.js:104)
T0710 | 동방해운
↳ 문구 — `..X(-120, -98), 52, 68, 8, 'S', s < 0 ? '한빛물류' :` (js/world/campaignMap.js:104)
T0711 | 서부 화물창고
↳ 문구 — `shed(-146, -112, 14, 44, 9, 'E',` (js/world/campaignMap.js:167)
T0712 | 제4부두 창고
↳ 문구 — `shed(56, 96, 18, 44, 10, 'S',` (js/world/campaignMap.js:195)
T0713 | 벌크 화물창고
↳ 문구 — `shed(104, 144, 18, 44, 10, 'S',` (js/world/campaignMap.js:196)
T0714 | 경유
↳ 무전 대사 (말하는 사람 T-101) — `const tanks = [[116, -4, 'T-101',` (js/world/campaignMap.js:457)
T0715 | 벙커C유
↳ 무전 대사 (말하는 사람 T-102) — `[[116, -4, 'T-101', '경유', 1], [134, -4, 'T-102',` (js/world/campaignMap.js:457)
T0716 |  · 화기엄금
↳ 문구 — `; cx2.fillStyle = '#b8321f'; cx2.fillText(what +` (js/world/campaignMap.js:488)
T0717 | 항만운영사무소
↳ 문구 — `= 'center'; x.fillStyle = '#f1efe9'; x.fillText(` (js/world/campaignMap.js:639)
T0718 | 자료 내려받기
↳ 항목 이름 — ` id: 'server', pos: term, enabled: false, label:` (js/world/campaignMap.js:700)
T0719 | 안내  INFORMATION
↳ 문구 — `sans-serif'; x.textAlign = 'center'; x.fillText(` (js/world/campaignMap.js:871)
T0720 | 선적 일정
↳ 문구 — `x.fillText(` (js/world/campaignMap.js:939)
T0721 | 제3부두 야적 현황
↳ 문구 — ` Neo", "Malgun Gothic", sans-serif'; x.fillText(` (js/world/campaignMap.js:957)
T0722 | 정상
↳ 문구 — `0, 54, 16); x.fillStyle = '#0b2135'; x.fillText(` (js/world/campaignMap.js:958)
T0723 | 항만운영사무소
↳ 문구 — ` Neo", "Malgun Gothic", sans-serif'; x.fillText(` (js/world/campaignMap.js:981)
T0724 | PORT OPERATIONS · 제3부두
↳ 문구 — `ans-serif'; x.fillStyle = '#a9c0dc'; x.fillText(` (js/world/campaignMap.js:982)
T0725 | 소화기
↳ 문구 — `sans-serif'; x.textAlign = 'center'; x.fillText(` (js/world/campaignMap.js:994)
T0726 | 비상구
↳ 문구 — ` Neo", "Malgun Gothic", sans-serif'; x.fillText(` (js/world/campaignMap.js:1001)

## js/world/blackTide.js
_3D 맵 안의 글자 (캠페인 시설 표지판)_

T0727 | CONTROL TOWER · 제1 관제탑
↳ 문구 — `s-serif'; sx.fillStyle = '#e8e8e2'; sx.fillText(` (js/world/blackTide.js:124)
T0728 | 출입 통제 · RESTRICTED
↳ 문구 — `s-serif'; sx.fillStyle = '#ff8a7a'; sx.fillText(` (js/world/blackTide.js:185)
T0729 | 화물 승강기 · 지하로
↳ 항목 이름 — ` + 1.4, 1.2, LF.z - 1.2), enabled: false, label:` (js/world/blackTide.js:214)
T0730 | 화물 승강기 · 지상으로
↳ 항목 이름 — `4, UG + 1.2, LF.z - 1.2), enabled: false, label:` (js/world/blackTide.js:215)
T0731 | 발사 저지 · 코드 입력
↳ 항목 이름 — `3(99.4, UG + 1.0, -18.5), enabled: false, label:` (js/world/blackTide.js:297)

## js/world/ship.js
_3D 맵 안의 글자 (화물선 표지)_

T0732 | 화물 확인
↳ 항목 이름 — ` 2, Y0 + 1.0, oz1 + 0.5), enabled: false, label:` (js/world/ship.js:189)
T0733 | 항해 기록 내려받기
↳ 항목 이름 — `(-39.2, BY + 1.0, -45.9), enabled: false, label:` (js/world/ship.js:306)

## js/world/zoneMap.js
_3D 맵 안의 글자 (격리구역 간판·경고문)_

T0734 | 감염원 둥지 파괴 (${C.label} 구역)
↳ 제목 — `const title = kind === 'nest' ?` (js/world/zoneMap.js:242)
T0735 | 생존자 무전 중계기 파괴 (${C.label} 구역)
↳ 제목 — `'감염원 둥지 파괴 (${C.label} 구역)' : kind === 'relay' ?` (js/world/zoneMap.js:242)
T0736 | 재밍 장치 파괴 (${C.label} 구역)
↳ 제목 — ` === 'relay' ? '생존자 무전 중계기 파괴 (${C.label} 구역)' :` (js/world/zoneMap.js:242)
T0737 | 고가도로 재밍 장치 파괴
↳ 문구 — `sites: sitesOut.concat(rand() < 0.4 ? [S('jamA',` (js/world/zoneMap.js:402)
