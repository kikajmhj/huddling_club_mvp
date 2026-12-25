"use server";

import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { after } from "next/server";
import { findUser, requireConsentedUser } from "@/lib/auth";
import { parseLinkUrl } from "@/lib/link-url";
import { checkLinkText, type LinkTextProblem } from "@/lib/link-text";
import {
  recordLinkOpen,
  recordSearchStart,
  saveLinkText,
  savePastedLink,
  trashLink,
} from "@/lib/links";
import { readLink } from "@/lib/read-link";
import { checkTopicName, type TopicNameProblem } from "@/lib/topic-name";
import { setUserTopic } from "@/lib/topics";
import { hasAiConsent } from "@/lib/users";
import { refetchRestoredYoutube } from "@/lib/youtube-refresh";

// 링크 번호 모양. 이 모양이 아니면 DB에 묻지 않는다.
const LINK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AddLinkState = {
  // restored: 휴지통에 있던 링크라 되살려 맨 위로 올렸다(S12).
  // limit: 새 링크인데 오늘 한도(50개)에 닿아 담지 않았다(S5).
  status:
    | "idle"
    | "saved"
    | "already_saved"
    | "restored"
    | "invalid"
    | "limit"
    | "failed";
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

    const result = await savePastedLink(user.id, link);
    // 한도에 닿으면 칸의 주소를 지우지 않는다. 내일 다시 담을 수 있게 남겨 둔다.
    if (result.status === "limit") return { status: "limit", input };
    status = result.status;
    // 저장을 먼저 끝내고 화면에 답한 뒤에 본문을 읽는다.
    if (result.status === "saved") {
      const { linkId } = result;
      after(() => readLink(user.id, linkId, link.url));
    }
    // 되살린 YouTube 링크는 제목을 다시 받은 뒤에 답한다. 그래야 목록에 원래 제목이 보인다.
    if (result.status === "restored") {
      await refetchRestoredYoutube(user.id, [result.link]);
    }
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

// 이보다 긴 글은 이름을 확인하지 않고 거절한다. 화면의 입력칸은 30자까지만 받는다.
const MAX_TOPIC_INPUT_LENGTH = 200;

export type ChangeTopicResult =
  // changed: 바꿨다. unchanged: 지금 주제와 같아 그대로 둔다.
  // not_found: 내 링크가 아니거나 없다. failed: 저장하지 못했다.
  | { status: "changed" | "unchanged" | "not_found" | "failed" }
  // 이름이 비었거나 너무 길거나 쓸 수 없는 이름이다.
  | { status: "invalid"; problem: TopicNameProblem };

// 링크의 주제를 기존 주제나 새 이름으로 바꾼다(S8).
// 화면이 기존 주제를 고를 때도 번호가 아니라 이름을 보낸다. 서버는 그 사람의 주제 중에서만 이름으로 찾는다.
export async function changeTopic(
  linkId: string,
  name: string,
): Promise<ChangeTopicResult> {
  try {
    const user = await requireConsentedUser();
    // 서버 동작은 누구나 아무 값으로나 부를 수 있으므로 받은 값을 다시 확인한다.
    if (
      typeof linkId !== "string" ||
      !LINK_ID.test(linkId) ||
      typeof name !== "string" ||
      name.length > MAX_TOPIC_INPUT_LENGTH
    ) {
      return { status: "not_found" };
    }
    const checked = checkTopicName(name);
    if (!checked.ok) return { status: "invalid", problem: checked.problem };

    const result = await setUserTopic(user.id, linkId, checked.name);
    if (result === "changed") refresh();
    return { status: result };
  } catch (cause) {
    // 로그인하지 않았거나 동의하지 않은 사람을 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    // 주제 이름은 개인적인 내용일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("주제를 바꾸지 못함:", errorCode);
    return { status: "failed" };
  }
}

// 이보다 긴 글은 확인하지 않고 거절한다. 화면의 입력칸은 제목 300자, 메모 200자까지만 받는다.
const MAX_TEXT_INPUT_LENGTH = 2_000;

export type SaveLinkTextResult =
  // saved: 저장했다. not_found: 내 링크가 아니거나 없다. failed: 저장하지 못했다.
  | { status: "saved" | "not_found" | "failed" }
  // 제목이 비었거나, 제목이나 메모가 너무 길다.
  | { status: "invalid"; problem: LinkTextProblem };

// 링크의 제목과 메모를 저장한다(S9). title은 고쳤을 때만 보내고, 고치지 않았으면 null이다.
// 그래서 칸을 연 사이에 본문을 읽어 제목이 바뀌어도, 메모만 고치면 제목은 그대로 남는다.
// 메모는 AI에 보내지 않는다(D7).
export async function saveTitleAndMemo(
  linkId: string,
  title: string | null,
  memo: string,
): Promise<SaveLinkTextResult> {
  try {
    const user = await requireConsentedUser();
    // 서버 동작은 누구나 아무 값으로나 부를 수 있으므로 받은 값을 다시 확인한다.
    if (
      typeof linkId !== "string" ||
      !LINK_ID.test(linkId) ||
      (title !== null &&
        (typeof title !== "string" || title.length > MAX_TEXT_INPUT_LENGTH)) ||
      typeof memo !== "string" ||
      memo.length > MAX_TEXT_INPUT_LENGTH
    ) {
      return { status: "not_found" };
    }
    const checked = checkLinkText(title, memo);
    if (!checked.ok) return { status: "invalid", problem: checked.problem };

    const result = await saveLinkText(user.id, linkId, checked);
    if (result === "saved") refresh();
    return { status: result };
  } catch (cause) {
    // 로그인하지 않았거나 동의하지 않은 사람을 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    // 제목과 메모는 개인적인 내용일 수 있어 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("제목과 메모를 저장하지 못함:", errorCode);
    return { status: "failed" };
  }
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

// 목록에서 링크 제목을 누른 순간 '열기'를 남긴다(D14). 본인 링크일 때만 남는다.
// 페이지는 브라우저가 링크로 직접 여므로, 여기서 실패해도 페이지는 열린다.
// '내 자료' 화면이 그대로 남아야 하므로, 로그인이 끝났거나 동의하지 않았으면
// 다른 화면으로 보내지 않고 기록만 건너뛴다.
export async function markLinkOpened(linkId: string): Promise<void> {
  // 서버 동작은 누구나 아무 값으로나 부를 수 있으므로 받은 값을 다시 확인한다.
  if (typeof linkId !== "string" || !LINK_ID.test(linkId)) return;
  try {
    const user = await findUser();
    if (!user || !(await hasAiConsent(user.id))) return;
    await recordLinkOpen(user.id, linkId);
  } catch (cause) {
    unstable_rethrow(cause);
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("링크 열기를 기록하지 못함:", errorCode);
  }
}

export type TrashLinkResult = {
  // trashed: 휴지통에 넣었다. not_found: 내 링크가 아니거나 없다. failed: 넣지 못했다.
  status: "trashed" | "not_found" | "failed";
};

// 링크를 휴지통에 넣는다(S12). 설정의 휴지통에서 30일 안에 되살릴 수 있어 확인을 묻지 않는다.
export async function moveToTrash(linkId: string): Promise<TrashLinkResult> {
  try {
    const user = await requireConsentedUser();
    // 서버 동작은 누구나 아무 값으로나 부를 수 있으므로 받은 값을 다시 확인한다.
    if (typeof linkId !== "string" || !LINK_ID.test(linkId)) {
      return { status: "not_found" };
    }
    const result = await trashLink(user.id, linkId);
    if (result === "trashed") refresh();
    return { status: result };
  } catch (cause) {
    // 로그인하지 않았거나 동의하지 않은 사람을 다른 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("링크를 휴지통에 넣지 못함:", errorCode);
    return { status: "failed" };
  }
}
