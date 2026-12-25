import { type NextRequest, NextResponse } from "next/server";
import { refreshSession } from "@/lib/supabase";

// 로그인하지 않아도 보이는 화면: 소개(/), 둘러보기(/demo, S15), 로그인 화면.
// 둘러보기는 로그인한 사람도 그대로 연다. 예시 자료만 보이고 사용자 자료는 읽지 않는다.
const PUBLIC_PAGES = new Set(["/", "/demo", "/login", "/login/verify"]);

export async function proxy(request: NextRequest) {
  const { user, response } = await refreshSession(request);
  const { pathname } = request.nextUrl;

  // 서버 동작(POST)은 화면 이동으로 답하면 깨지므로, 그 안에서 스스로 확인한다.
  const isPageView = request.method === "GET" || request.method === "HEAD";

  if (isPageView && !user && !PUBLIC_PAGES.has(pathname)) {
    return redirectTo("/login", request, response);
  }
  // 로그인한 사람은 소개와 로그인 화면 대신 '내 자료'로 간다.
  // /login/verify는 로그인한 사람에게도 보여 준다. 이미 쓴 링크를 다시 눌렀을 때 알려야 한다.
  if (isPageView && user && (pathname === "/" || pathname === "/login")) {
    return redirectTo("/links", request, response);
  }
  return response;
}

// 갱신하거나 지운 로그인 쿠키를 잃지 않게 옮겨 담아 이동시킨다.
function redirectTo(path: string, request: NextRequest, from: NextResponse) {
  const response = NextResponse.redirect(new URL(path, request.url));
  for (const cookie of from.cookies.getAll()) response.cookies.set(cookie);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

// 공유 미리보기 이미지(app/opengraph-image.png, twitter-image.png)는 로그인 없이 가져가야 하므로 거치지 않는다.
// 수집기 안내(app/robots.ts → /robots.txt)도 같은 이유로 거치지 않는다.
// Vercel이 부르는 매일 작업(/api/cron/...)도 거치지 않는다. 로그인 대신 CRON_SECRET으로 스스로 확인한다.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|opengraph-image|twitter-image|api/cron/).*)",
  ],
};
