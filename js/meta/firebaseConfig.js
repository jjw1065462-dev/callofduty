// 다른 기기에서도 같은 계정으로 로그인하려면 계정 서버(Firebase, 무료)가 필요합니다.
//   1) https://console.firebase.google.com 에서 프로젝트 만들기 → 첫 화면의 웹(</>) 아이콘으로 앱 등록 → 나오는 firebaseConfig 에서 apiKey · projectId 두 값만 아래에 넣기
//   2) Security → Authentication → Sign-in method → Email/Password 켜기
//   3) Databases & Storage → Firestore → Create database (Production mode) → Rules 탭에 docs/firestore.rules 내용을 붙여 넣고 게시
// 이 값들은 공개돼도 되는 웹 설정입니다 (비밀번호는 Firebase 가 보관. 기록은 규칙 때문에 본인만 읽고 쓸 수 있음).
// null 이면 계정이 이 기기 안에만 저장됩니다 (비밀번호는 해시로만 저장).
export const FIREBASE = null;
/* 예시
export const FIREBASE = { apiKey: '...', projectId: '...' };
*/
