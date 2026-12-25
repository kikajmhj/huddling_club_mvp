// 사용자가 고친 링크 제목과 메모를 확인한다(S9). 화면 코드도 불러오므로 서버 전용 코드를 넣지 않는다.
// 화면은 서버에 보내기 전에 미리 확인하고, 서버는 받은 값을 다시 확인한다.

import { lineLength, tidyLine } from "./line-text";

// 본문을 읽어 얻는 제목(lib/page-text.ts)과 같은 길이
export const MAX_TITLE_LENGTH = 300;
// DB의 links.memo와 같은 한도 [가정]
export const MAX_MEMO_LENGTH = 200;

export type LinkTextProblem = "title_empty" | "title_too_long" | "memo_too_long";

export type LinkTextCheck =
  // title이 null이면 제목은 그대로 둔다. memo가 null이면 메모를 비운다.
  | { ok: true; title: string | null; memo: string | null }
  | { ok: false; problem: LinkTextProblem };

// title: 고친 제목. 고치지 않았으면 null이다. 메모는 비워도 된다(D6).
export function checkLinkText(title: string | null, memo: string): LinkTextCheck {
  let tidyTitle: string | null = null;
  if (title !== null) {
    tidyTitle = tidyLine(title);
    if (tidyTitle === "") return { ok: false, problem: "title_empty" };
    if (lineLength(tidyTitle) > MAX_TITLE_LENGTH) {
      return { ok: false, problem: "title_too_long" };
    }
  }
  const tidyMemo = tidyLine(memo);
  if (lineLength(tidyMemo) > MAX_MEMO_LENGTH) {
    return { ok: false, problem: "memo_too_long" };
  }
  return { ok: true, title: tidyTitle, memo: tidyMemo || null };
}

export const LINK_TEXT_MESSAGES: Record<LinkTextProblem, string> = {
  title_empty: "제목을 적어 주세요.",
  title_too_long: `제목은 ${MAX_TITLE_LENGTH}자까지 쓸 수 있어요.`,
  memo_too_long: `메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있어요.`,
};
