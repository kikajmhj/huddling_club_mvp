"use server";

import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { after } from "next/server";
import { requireConsentedUser } from "@/lib/auth";
import { parseLinkUrl } from "@/lib/link-url";
import { DAILY_SAVE_LIMIT, saveImportedLinks, type ImportLink } from "@/lib/links";
import { readLinks } from "@/lib/read-link";
import { refetchRestoredYoutube } from "@/lib/youtube-refresh";

// 본문을 읽어 얻는 제목(lib/page-text.ts)과 같은 길이로 자른다.
const TITLE_MAX_LENGTH = 300;

// 방문 기록에서 고른 링크 하나. 화면은 고른 링크의 주소와 제목만 보낸다(S4).
export type PickedVisit = { url: string; title: string };

export type ImportResponse =
  // restored: 휴지통에 있던 링크라 되살린 수(S12)
  | { status: "saved"; saved: number; alreadySaved: number; restored: number }
  // 새 링크가 오늘 남은 개수보다 많아 하나도 담지 않았다(S5).
  | { status: "over_limit"; remaining: number }
  | { status: "failed" };

// 방문 기록에서 고른 링크를 담는다. 고르지 않은 주소는 이 요청에 들어 있지 않다.
export async function importVisits(picked: PickedVisit[]): Promise<ImportResponse> {
  let response: ImportResponse;
  try {
    const user = await requireConsentedUser();
    const links = toImportLinks(picked);
    if (!links) return { status: "failed" };

    const result = await saveImportedLinks(user.id, links);
    if (result.status === "over_limit") {
      response = result;
    } else {
      // 저장을 먼저 끝내고 화면에 답한 뒤에 본문을 읽는다.
      if (result.created.length > 0) after(() => readLinks(user.id, result.created));
      // 되살린 YouTube 링크는 제목을 다시 받은 뒤에 답한다. 그래야 목록에 원래 제목이 보인다.
      await refetchRestoredYoutube(user.id, result.restored);
      response = {
        status: "saved",
        saved: result.created.length,
        alreadySaved: result.alreadySaved,
        restored: result.restored.length,
      };
    }
  } catch (cause) {
    // 로그인하지 않았거나 동의하지 않은 사람을 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    // DB 오류 내용에는 접속 정보나 담은 주소가 섞일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("방문 기록에서 고른 링크를 저장하지 못함:", errorCode);
    return { status: "failed" };
  }

  // 오늘 담은 개수와 '담음' 표시를 새로 받는다.
  refresh();
  return response;
}

// 서버 동작은 누구나 아무 값으로나 부를 수 있으므로 받은 값을 다시 확인한다.
// 하나라도 담을 수 없는 주소면 모두 거절한다. 화면은 담을 수 있는 주소만 보낸다.
function toImportLinks(picked: unknown): ImportLink[] | null {
  if (!Array.isArray(picked) || picked.length === 0 || picked.length > DAILY_SAVE_LIMIT) {
    return null;
  }
  const links = new Map<string, ImportLink>();
  for (const item of picked) {
    if (typeof item !== "object" || item === null) return null;
    const { url, title } = item as Record<string, unknown>;
    if (typeof url !== "string" || typeof title !== "string") return null;
    const link = parseLinkUrl(url);
    if (!link) return null;
    if (links.has(link.key)) continue;
    // 제목이 없으면 붙여 넣은 링크처럼 주소를 제목으로 쓴다(D8).
    const tidyTitle = title
      .slice(0, TITLE_MAX_LENGTH * 4)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, TITLE_MAX_LENGTH);
    links.set(link.key, { ...link, title: tidyTitle || link.url });
  }
  return [...links.values()];
}
