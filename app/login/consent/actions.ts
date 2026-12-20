"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { recordAiConsent } from "@/lib/users";

export type ConsentState = { status: "idle" | "failed" };

// 누구의 동의인지는 로그인 정보에서만 읽는다. 화면에서 보낸 값은 쓰지 않는다.
export async function agreeToAi(): Promise<ConsentState> {
  const user = await requireUser();

  try {
    await recordAiConsent(user.id);
  } catch (cause) {
    // DB 오류 내용에는 접속 정보가 섞일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("동의를 저장하지 못함:", errorCode);
    return { status: "failed" };
  }
  redirect("/links");
}
