"use server";

import { createSupabaseClient, signOutThisBrowser } from "@/lib/supabase";
import { ensureUser } from "@/lib/users";

export type VerifyResult = "ok" | "expired" | "failed";

export async function verifyLogin(code: string): Promise<VerifyResult> {
  if (typeof code !== "string" || !code) return "expired";

  // 로그인을 요청한 브라우저에만 있는 쿠키와 code가 짝이 맞아야 로그인된다.
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("로그인 링크 확인 실패:", error.code ?? error.name);
    // Supabase에 닿지 못한 것과 링크가 잘못된 것을 나눈다.
    return error.name === "AuthRetryableFetchError" ? "failed" : "expired";
  }

  try {
    await ensureUser(data.user.id);
  } catch (cause) {
    // DB 오류 내용에는 접속 정보가 섞일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("users에 추가하지 못함:", errorCode);
    await signOutThisBrowser(supabase);
    return "failed";
  }
  return "ok";
}
