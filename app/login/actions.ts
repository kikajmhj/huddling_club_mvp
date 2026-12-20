"use server";

import { getSiteUrl } from "@/lib/env";
import { createSupabaseClient, rememberPendingLink } from "@/lib/supabase";

export type LoginState = {
  status: "idle" | "sent" | "invalid" | "rate_limited" | "failed";
  email: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX_LENGTH = 254;

export async function requestLoginLink(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const input = formData.get("email");
  const email = typeof input === "string" ? input.trim() : "";
  if (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email)) {
    return { status: "invalid", email };
  }

  const restorePendingLink = await rememberPendingLink();
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${getSiteUrl()}/login/verify` },
  });
  if (!error) return { status: "sent", email };
  restorePendingLink();

  if (error.code === "email_address_invalid") {
    return { status: "invalid", email };
  }
  // 이메일 주소는 기록에 남기지 않는다.
  console.error("로그인 메일을 보내지 못함:", error.code ?? error.name);
  if (error.status === 429) return { status: "rate_limited", email };
  return { status: "failed", email };
}
