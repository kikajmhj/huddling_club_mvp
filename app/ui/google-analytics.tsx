import { GoogleAnalytics } from "@next/third-parties/google";

// Google Analytics(방문 분석). 소개(/), 둘러보기(/demo, D22), 로그인(/login) 화면에만 넣는다(decisions.md D21).
// - 모든 화면에 넣지 않는 이유: GA는 지금 주소 전체를 Google에 보낸다. 메일 로그인 링크 화면(/login/verify)
//   주소에는 로그인 토큰이 있고, 로그인 뒤 화면은 사용자 자료 화면이다.
// - 측정 ID는 비밀이 아니다(페이지 소스에 그대로 보인다).
// - Vercel의 실제 배포(Production)에서만 불러온다. 내 PC 시험과 미리보기 배포 방문은 통계에 섞지 않는다.
const MEASUREMENT_ID = "G-KYVXEH84VG";

export function Analytics() {
  if (process.env.VERCEL_ENV !== "production") return null;
  return <GoogleAnalytics gaId={MEASUREMENT_ID} />;
}
