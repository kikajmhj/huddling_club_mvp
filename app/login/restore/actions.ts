"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { requireReturningUser } from "@/lib/auth";
import { restoreAccount } from "@/lib/users";
import { refetchClearedYoutube } from "@/lib/youtube-refresh";

export type RestoreAccountResult = { status: "failed" };

// 탈퇴한 계정을 되살리고 '내 자료'로 보낸다(S13).
// 누구의 계정인지는 로그인 정보에서만 읽는다. 탈퇴한 뒤에 새로 로그인한 사람만 부를 수 있다.
export async function restoreMyAccount(): Promise<RestoreAccountResult> {
  try {
    const { user } = await requireReturningUser();
    // 30일이 지났으면 되살리지 않는다. 화면이 '되살릴 수 없어요'로 바뀐다.
    if (!(await restoreAccount(user.id))) redirect("/login/restore");
    // 탈퇴한 동안 지운 YouTube 제목과 설명을 다시 받는다. 실패해도 되살리기는 끝났다.
    await refetchClearedYoutube(user.id);
  } catch (cause) {
    // 로그인 화면이나 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    // 오류 내용에는 접속 정보가 섞일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("계정을 되살리지 못함:", errorCode);
    return { status: "failed" };
  }
  redirect("/links");
}
