"use client";

import { createContext, useContext } from "react";
import type { LinkView } from "@/lib/link-view";
import {
  SEARCH_PATH,
  type SearchRequest,
  type SearchResponse,
} from "@/lib/search";
import {
  type ChangeTopicResult,
  changeTopic,
  markLinkOpened,
  markSearchStart,
  moveToTrash,
  type SaveLinkTextResult,
  saveTitleAndMemo,
  type TrashLinkResult,
} from "./actions";

// 링크 목록(link-browser.tsx)과 그 안의 고치기 칸(topic-editor.tsx, text-editor.tsx)이 부르는 일.
// '내 자료'는 서버에 보낸다. 둘러보기(/demo, S15)는 서버에 아무것도 보내지 않고
// 같은 모양의 일을 그 화면 안에서만 한다(app/demo/demo-browser.tsx).
export type LinkActions = {
  // 단어와 주제로 좁힌 링크. 로그인이 끝났거나 동의가 필요해 새로 고쳐야 하면 "reload"다.
  // 찾지 못하면 던진다.
  search: (
    request: SearchRequest,
    signal: AbortSignal,
  ) => Promise<LinkView[] | "reload">;
  // 행동 기록(D14). 기다리지 않고, 실패해도 화면에 알리지 않는다.
  markSearchStart: () => Promise<void>;
  markLinkOpened: (linkId: string) => Promise<void>;
  // 주제 바꾸기(S8), 제목·메모 고치기(S9), 휴지통에 넣기(S12)
  changeTopic: (linkId: string, name: string) => Promise<ChangeTopicResult>;
  saveTitleAndMemo: (
    linkId: string,
    title: string | null,
    memo: string,
  ) => Promise<SaveLinkTextResult>;
  moveToTrash: (linkId: string) => Promise<TrashLinkResult>;
};

// '내 자료': 찾기는 찾기 서버 주소에, 나머지는 서버 동작(actions.ts)에 보낸다.
const SERVER_ACTIONS: LinkActions = {
  search: searchOnServer,
  markSearchStart,
  markLinkOpened,
  changeTopic,
  saveTitleAndMemo,
  moveToTrash,
};

// 감싸지 않으면 '내 자료'처럼 서버에 보낸다.
export const LinkActionsContext = createContext<LinkActions>(SERVER_ACTIONS);

export function useLinkActions(): LinkActions {
  return useContext(LinkActionsContext);
}

async function searchOnServer(
  request: SearchRequest,
  signal: AbortSignal,
): Promise<LinkView[] | "reload"> {
  // 검색어는 주소창에 넣지 않고 요청 본문에 담는다.
  const response = await fetch(SEARCH_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
    cache: "no-store",
  });
  if (await needsReload(response)) return "reload";
  if (!response.ok) throw new Error(`찾기 실패 ${response.status}`);
  const data: SearchResponse = await response.json();
  return data.links;
}

// 로그인이 끝났거나(401) 동의가 필요하면(403 no_consent) 새로 고쳐야 한다.
// 다른 이유의 403은 새로 고쳐도 같으므로 실패로 보여 준다.
async function needsReload(response: Response): Promise<boolean> {
  if (response.status === 401) return true;
  if (response.status !== 403) return false;
  const body = await response.json().catch(() => null);
  return body?.error === "no_consent";
}
