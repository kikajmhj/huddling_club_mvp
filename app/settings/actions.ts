"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireConsentedUser, requireUser } from "@/lib/auth";
import { purgeLink, restoreLink } from "@/lib/links";
import {
  createSupabaseClient,
  signOutEverywhere,
  signOutThisBrowser,
} from "@/lib/supabase";
import { markWithdrawn } from "@/lib/users";
import { refetchRestoredYoutube } from "@/lib/youtube-refresh";

// 링크 번호 모양. 이 모양이 아니면 DB에 묻지 않는다.
const LINK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function logOut(): Promise<void> {
  await signOutThisBrowser(await createSupabaseClient());
  redirect("/login");
}

export type WithdrawResult = { status: "failed" };

// 탈퇴한다(S13). 탈퇴한 때를 남기고 모든 기기에서 로그아웃시킨 뒤 로그인 화면으로 보낸다.
// 링크와 주제는 지우지 않는다. 30일 안에 같은 이메일로 로그인하면 되살릴 수 있다(D13).
// 누구의 계정인지는 로그인 정보에서만 읽는다.
export async function withdraw(): Promise<WithdrawResult> {
  try {
    const user = await requireUser();
    await markWithdrawn(user.id);
    await signOutEverywhere(await createSupabaseClient());
  } catch (cause) {
    // 로그인 화면이나 되살리기 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    // 오류 내용에는 접속 정보가 섞일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("탈퇴하지 못함:", errorCode);
    return { status: "failed" };
  }
  redirect("/login?withdrawn=1");
}

export type RestoreResult = {
  // restored: 되살렸다. not_found: 내 링크가 아니거나 없다. failed: 되살리지 못했다.
  status: "restored" | "not_found" | "failed";
};

// 휴지통의 링크를 되살린다(S12). 제목, 메모, 주제, 목록의 자리가 그대로 돌아온다.
// YouTube 링크는 제목과 설명을 다시 받은 뒤에 답한다(D20).
export async function restoreFromTrash(linkId: string): Promise<RestoreResult> {
  try {
    const user = await requireConsentedUser();
    // 서버 동작은 누구나 아무 값으로나 부를 수 있으므로 받은 값을 다시 확인한다.
    if (typeof linkId !== "string" || !LINK_ID.test(linkId)) {
      return { status: "not_found" };
    }
    const link = await restoreLink(user.id, linkId);
    if (!link) return { status: "not_found" };
    await refetchRestoredYoutube(user.id, [link]);
    refresh();
    return { status: "restored" };
  } catch (cause) {
    // 로그인하지 않았거나 동의하지 않은 사람을 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    // 오류 내용에는 접속 정보나 주소가 섞일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("링크를 되살리지 못함:", errorCode);
    return { status: "failed" };
  }
}

export type PurgeResult = {
  // purged: 완전히 지웠다. not_found: 휴지통에 없다(다른 탭에서 되살렸거나 이미 지운 경우 포함). failed: 지우지 못했다.
  status: "purged" | "not_found" | "failed";
};

// 휴지통의 링크를 바로 완전히 지운다(S14). 되살릴 수 없으므로 화면에서 한 번 더 확인한 뒤에 부른다.
// 지웠거나 휴지통에 없으면 휴지통 목록을 새로 그려 보낸다.
export async function purgeFromTrash(linkId: string): Promise<PurgeResult> {
  try {
    const user = await requireConsentedUser();
    // 서버 동작은 누구나 아무 값으로나 부를 수 있으므로 받은 값을 다시 확인한다.
    if (typeof linkId !== "string" || !LINK_ID.test(linkId)) {
      return { status: "not_found" };
    }
    const status = await purgeLink(user.id, linkId);
    refresh();
    return { status };
  } catch (cause) {
    // 로그인하지 않았거나 동의하지 않은 사람을 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    // 오류 내용에는 접속 정보나 주소가 섞일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("링크를 완전히 지우지 못함:", errorCode);
    return { status: "failed" };
  }
}
