import { type NextRequest, NextResponse } from "next/server";
import { findSession, signedInAfter } from "@/lib/auth";
import { createSupabaseClient, signOutThisBrowser } from "@/lib/supabase";
import { readAccount } from "@/lib/users";

// 탈퇴하기 전에 로그인해 둔 기기가 여기로 온다(S13, lib/auth.ts의 requireUser).
// 화면을 그리는 중에는 쿠키를 지울 수 없어서, 로그아웃은 이 주소에서 한다.
// 탈퇴하지 않았거나 탈퇴한 뒤에 새로 로그인했으면 아무것도 지우지 않고 '내 자료'로 보낸다.
export async function GET(request: NextRequest) {
  const session = await findSession();
  const account = session ? await readAccount(session.id) : null;
  if (session && account?.withdrawnAt && !signedInAfter(session, account.withdrawnAt)) {
    await signOutThisBrowser(await createSupabaseClient());
    return redirectTo("/login?withdrawn=1", request);
  }
  return redirectTo("/links", request);
}

function redirectTo(path: string, request: NextRequest) {
  const response = NextResponse.redirect(new URL(path, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
