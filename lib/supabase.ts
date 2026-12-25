import "server-only";
import {
  createServerClient,
  type CookieOptionsWithName,
} from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig } from "./env";
import { readSessionUser, type SessionUser } from "./session";

// 로그인 쿠키는 서버만 읽는다. 브라우저 코드에서는 볼 수 없다(httpOnly).
// 쿠키의 수명은 라이브러리가 400일로 고정한다. 30일 제한은 lib/session.ts가 지킨다.
const COOKIE_OPTIONS: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

// 화면과 서버 동작(server action)에서 쓴다.
export async function createSupabaseClient(): Promise<SupabaseClient> {
  const { url, publishableKey } = getSupabaseConfig();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookieOptions: COOKIE_OPTIONS,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // 화면을 그리는 중에는 쿠키를 바꿀 수 없다. 갱신은 proxy.ts가 이미 했다.
        }
      },
    },
  });
}

// 로그인 링크는 요청한 브라우저의 쿠키와 짝이 맞아야 쓸 수 있다.
// 다시 요청했다가 실패하면 라이브러리가 앞서 받은 링크의 짝까지 지운다.
// 요청하기 전에 담아 두었다가 되돌려야, 먼저 온 메일의 링크를 계속 쓸 수 있다.
export async function rememberPendingLink(): Promise<() => void> {
  const cookieStore = await cookies();
  const pending = cookieStore
    .getAll()
    .filter(
      ({ name }) => name.startsWith("sb-") && name.endsWith("-code-verifier"),
    );
  return () => {
    for (const { name, value } of pending) {
      cookieStore.set(name, value, COOKIE_OPTIONS);
    }
  };
}

// 이 브라우저에서만 로그아웃한다. 다른 기기의 로그인은 그대로 둔다.
export async function signOutThisBrowser(
  supabase: SupabaseClient,
): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (!error) return;

  // Supabase에 닿지 못해도 이 브라우저의 로그인 쿠키는 반드시 지운다.
  await deleteSessionCookies();
}

// 모든 기기에서 로그아웃한다(S13 탈퇴). 다른 기기의 로그인은 다시 갱신되지 않는다.
// 다른 기기가 이미 받은 토큰은 만료될 때까지 남지만, lib/auth.ts가 탈퇴하기 전의 로그인을 막는다.
export async function signOutEverywhere(
  supabase: SupabaseClient,
): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (!error) return;

  console.error("모든 기기에서 로그아웃하지 못함:", error.code ?? error.name);
  await deleteSessionCookies();
}

async function deleteSessionCookies(): Promise<void> {
  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) {
    if (name.startsWith("sb-")) cookieStore.delete(name);
  }
}

// proxy.ts에서 쓴다. 토큰이 오래됐으면 갱신하고, 새 쿠키를 응답에 담는다.
export async function refreshSession(
  request: NextRequest,
): Promise<{ user: SessionUser | null; response: NextResponse }> {
  const { url, publishableKey } = getSupabaseConfig();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookieOptions: COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const user = readSessionUser(data?.claims);

  // 로그인 기록은 있는데 유지 기간이 지났으면 로그아웃시킨다.
  if (data && !user) await supabase.auth.signOut({ scope: "local" });

  return { user, response };
}
