// 계정 서버(Firebase) 연결 값: 다른 기기에서도 같은 계정으로 로그인하고 기록을 이어 감 (v0.38.1 부터 켜짐)
// 공개돼도 되는 웹 설정입니다 (비밀번호는 Firebase 가 보관. 기록은 규칙 때문에 본인만 읽고 쓸 수 있음).
// 콘솔에서 켜 둔 것: Authentication → 이메일/비밀번호 · Firestore (default) → 규칙은 docs/firestore.rules 와 같게
//   저장하는 항목을 바꾸면 docs/firestore.rules 를 고치고 콘솔의 규칙 탭에도 다시 게시해야 함
// null 로 두면 계정이 이 기기 안에만 저장됩니다 (비밀번호는 해시로만 저장).
export const FIREBASE = { apiKey: 'AIzaSyAKDMJux2kkuLISF053rmVBBW0MXw0AxKU', projectId: 'city-front-47fba' };
