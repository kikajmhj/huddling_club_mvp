import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { readSessionUser, type SessionUser } from "./session";
import { createSupabaseClient } from "./supabase";
import { hasAiConsent, readAccount } from "./users";

// 로그인 쿠키만 읽는다. 탈퇴했는지는 보지 않는다.
// 탈퇴와 되살리기를 다루는 곳(/login/restore, /login/withdrawn)만 직접 쓴다.
export const findSession = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseClient();
  const { data } = await supabase.auth.getClaims();
  return readSessionUser(data?.claims);
});

// 탈퇴한 뒤에 새로 한 로그인인지 가른다(S13).
// 탈퇴하면 모든 기기에서 로그아웃시키지만, 이미 받은 토큰은 만료될 때까지 남는다.
// 탈퇴하기 전에 한 로그인은 되살리기를 묻지 않고 로그아웃시킨다.
export function signedInAfter(session: SessionUser, withdrawnAt: Date): boolean {
  return session.signedInAt * 1000 > withdrawnAt.getTime();
}

// 로그인한 사람을 찾는다. 없거나 탈퇴했으면 null을 돌려준다.
// 화면으로 이동시킬 수 없는 곳(서버 주소, route.ts)은 이 함수로 확인하고 직접 거절한다.
export const findUser = cache(async (): Promise<SessionUser | null> => {
  const session = await findSession();
  if (!session) return null;
  const account = await readAccount(session.id);
  return account?.withdrawnAt ? null : session;
});

// 로그인한 사람만 보는 화면과 서버 동작은 모두 이 함수로 시작한다.
// proxy.ts가 먼저 확인하지만, 그것만 믿지 않고 자료를 다루는 곳에서 다시 확인한다.
// 탈퇴한 사람은 자료를 보기 전에 되살리기 화면으로 보낸다(S13).
export async function requireUser(): Promise<SessionUser> {
  const session = await findSession();
  if (!session) redirect("/login");
  const account = await readAccount(session.id);
  if (account?.withdrawnAt) {
    redirect(
      signedInAfter(session, account.withdrawnAt)
        ? "/login/restore"
        : "/login/withdrawn",
    );
  }
  return session;
}

// 링크를 보거나 담는 화면과 서버 동작은 모두 이 함수로 시작한다.
// 외부 AI에 글을 보내는 데 동의하지 않았으면 동의 화면으로 보낸다.
export async function requireConsentedUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (!(await hasAiConsent(user.id))) redirect("/login/consent");
  return user;
}

// 되살리기 화면과 그 서버 동작만 쓴다(S13).
// 탈퇴한 뒤에 새로 로그인한 사람만 통과한다. 탈퇴하지 않았으면 '내 자료'로 보낸다.
export async function requireReturningUser(): Promise<{
  user: SessionUser;
  withdrawnAt: Date;
}> {
  const session = await findSession();
  if (!session) redirect("/login");
  const account = await readAccount(session.id);
  if (!account?.withdrawnAt) redirect("/links");
  if (!signedInAfter(session, account.withdrawnAt)) redirect("/login/withdrawn");
  return { user: session, withdrawnAt: account.withdrawnAt };
}
