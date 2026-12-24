"use server";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSupabaseClient, signOutThisBrowser } from "@/lib/supabase";
import { ensureUser } from "@/lib/users";

export type VerifyResult = "ok" | "expired" | "failed";

// Google에서 돌아왔을 때(그리고 메일 양식을 바꾸기 전에 보낸 메일의 링크): Supabase가 붙인 code로 로그인한다.
export async function verifyLogin(code: string): Promise<VerifyResult> {
  if (typeof code !== "string" || !code) return "expired";

  // 로그인을 요청한 브라우저에만 있는 쿠키와 code가 짝이 맞아야 로그인된다.
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return readError(error);
  return finishLogin(supabase, data.user);
}

// 메일의 링크: '로그인하기'를 눌렀을 때만 token_hash로 로그인한다.
// 메일 보안 검사가 링크를 먼저 열어도 이 화면만 보일 뿐 링크가 쓰이지 않는다.
// 요청한 브라우저의 쿠키가 필요 없어서, PC에서 요청하고 폰에서 메일을 열어도 폰에서 로그인된다.
export async function confirmEmailLogin(tokenHash: string): Promise<VerifyResult> {
  if (typeof tokenHash !== "string" || !tokenHash) return "expired";

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "email",
  });
  if (error) return readError(error);
  if (!data.user) return "failed";
  return finishLogin(supabase, data.user);
}

// Supabase에 닿지 못한 것과 링크가 잘못된 것(만료, 이미 씀)을 나눈다.
function readError(error: Error & { code?: string }): VerifyResult {
  console.error("로그인 링크 확인 실패:", error.code ?? error.name);
  return error.name === "AuthRetryableFetchError" ? "failed" : "expired";
}

async function finishLogin(
  supabase: SupabaseClient,
  user: User,
): Promise<VerifyResult> {
  try {
    await ensureUser(user.id);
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
