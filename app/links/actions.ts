"use server";

import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { after } from "next/server";
import { requireConsentedUser } from "@/lib/auth";
import { parseLinkUrl } from "@/lib/link-url";
import { recordSearchStart, savePastedLink } from "@/lib/links";
import { readLink } from "@/lib/read-link";

export type AddLinkState = {
  status: "idle" | "saved" | "already_saved" | "invalid" | "failed";
  // 담지 못했을 때 칸에 다시 채울 글자
  input: string;
};

export async function addLink(
  _previous: AddLinkState,
  formData: FormData,
): Promise<AddLinkState> {
  const value = formData.get("url");
  const input = typeof value === "string" ? value : "";

  let status: AddLinkState["status"];
  try {
    const user = await requireConsentedUser();
    const link = parseLinkUrl(input);
    if (!link) return { status: "invalid", input };

    const newLinkId = await savePastedLink(user.id, link);
    status = newLinkId ? "saved" : "already_saved";
    // 저장을 먼저 끝내고 화면에 답한 뒤에 본문을 읽는다.
    if (newLinkId) after(() => readLink(user.id, newLinkId, link.url));
  } catch (cause) {
    // 로그인하지 않았거나 동의하지 않은 사람을 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    // DB 오류 내용에는 접속 정보나 담은 주소가 섞일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("링크를 저장하지 못함:", errorCode);
    return { status: "failed", input };
  }

  refresh();
  return { status, input: "" };
}

// 찾는 칸에 첫 글자를 쓰거나 주제를 처음 누른 순간 '찾기 시작'을 한 번 남긴다(D14).
// 검색어와 누른 주제는 받지도 남기지도 않는다.
// 기록하지 못해도 찾기는 그대로 되므로 화면에 오류를 알리지 않는다.
export async function markSearchStart(): Promise<void> {
  try {
    const user = await requireConsentedUser();
    await recordSearchStart(user.id);
  } catch (cause) {
    // 로그인하지 않았거나 동의하지 않은 사람을 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("찾기 시작을 기록하지 못함:", errorCode);
  }
}
