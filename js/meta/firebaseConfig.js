// 다른 기기에서도 같은 계정으로 로그인하려면 서버(Firebase)가 필요합니다.
//   1) https://console.firebase.google.com 에서 프로젝트 만들기 → 웹 앱 추가 → 나오는 firebaseConfig 값을 아래에 붙여 넣기
//   2) Authentication → 로그인 방법 → '이메일/비밀번호' 사용 설정
//   3) Firestore Database 만들기 → 규칙(Rules)에 아래 내용:
//        rules_version = '2';
//        service cloud.firestore { match /databases/{db}/documents {
//          match /players/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; } } }
//   4) Authentication → 설정 → 승인된 도메인에 jjw1065462-dev.github.io 추가
// 이 값들은 공개돼도 되는 웹 설정입니다 (비밀번호는 Firebase 가 보관하고, 게임 코드에는 저장되지 않음).
// null 이면 계정이 이 기기 안에만 저장됩니다 (비밀번호는 해시로만 저장).
export const FIREBASE = null;
/* 예시
export const FIREBASE = {
  apiKey: '...',
  authDomain: 'xxx.firebaseapp.com',
  projectId: 'xxx',
  appId: '...',
};
*/
