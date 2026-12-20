import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { readSessionUser, type SessionUser } from "./session";
import { createSupabaseClient } from "./supabase";

// 로그인한 사람만 보는 화면과 서버 동작은 모두 이 함수로 시작한다.
// proxy.ts가 먼저 확인하지만, 그것만 믿지 않고 자료를 다루는 곳에서 다시 확인한다.
export const requireUser = cache(async (): Promise<SessionUser> => {
  const supabase = await createSupabaseClient();
  const { data } = await supabase.auth.getClaims();
  const user = readSessionUser(data?.claims);
  if (!user) redirect("/login");
  return user;
});
