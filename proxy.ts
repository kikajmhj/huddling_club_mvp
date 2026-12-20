import { type NextRequest, NextResponse } from "next/server";
import { refreshSession } from "@/lib/supabase";

export async function proxy(request: NextRequest) {
  const { user, response } = await refreshSession(request);
  const { pathname } = request.nextUrl;
  const isLoginScreen = pathname === "/login" || pathname === "/login/verify";

  // 서버 동작(POST)은 화면 이동으로 답하면 깨지므로, 그 안에서 스스로 확인한다.
  const isPageView = request.method === "GET" || request.method === "HEAD";

  if (isPageView && !user && !isLoginScreen) {
    return redirectTo("/login", request, response);
  }
  // /login/verify는 로그인한 사람에게도 보여 준다. 이미 쓴 링크를 다시 눌렀을 때 알려야 한다.
  if (isPageView && user && pathname === "/login") {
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

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
