import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { readSessionUser, type SessionUser } from "./session";
import { createSupabaseClient } from "./supabase";
import { hasAiConsent } from "./users";

// 로그인한 사람을 찾는다. 없으면 null을 돌려준다.
// 화면으로 이동시킬 수 없는 곳(서버 주소, route.ts)은 이 함수로 확인하고 직접 거절한다.
export const findUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseClient();
  const { data } = await supabase.auth.getClaims();
  return readSessionUser(data?.claims);
});

// 로그인한 사람만 보는 화면과 서버 동작은 모두 이 함수로 시작한다.
// proxy.ts가 먼저 확인하지만, 그것만 믿지 않고 자료를 다루는 곳에서 다시 확인한다.
export async function requireUser(): Promise<SessionUser> {
  const user = await findUser();
  if (!user) redirect("/login");
  return user;
}

// 링크를 보거나 담는 화면과 서버 동작은 모두 이 함수로 시작한다.
// 외부 AI에 글을 보내는 데 동의하지 않았으면 동의 화면으로 보낸다.
export async function requireConsentedUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (!(await hasAiConsent(user.id))) redirect("/login/consent");
  return user;
}
