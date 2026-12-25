// 사용자가 적은 주제 이름을 확인한다(S8). 화면 코드도 불러오므로 서버 전용 코드를 넣지 않는다.
// 화면은 서버에 보내기 전에 미리 확인하고, 서버는 받은 값을 다시 확인한다.

import { lineLength, tidyLine } from "./line-text";

// DB의 topics.name과 같은 한도(글자 수)
export const MAX_TOPIC_NAME_LENGTH = 30;

// 목록에서 주제가 아닌 상태를 나타내는 이름이라 주제 이름으로 쓰지 않는다 [가정].
const RESERVED_NAMES = ["미분류", "나누는 중"];

export type TopicNameProblem = "empty" | "too_long" | "reserved";

export type TopicNameCheck =
  | { ok: true; name: string }
  | { ok: false; problem: TopicNameProblem };

// 빈칸을 정리하고(tidyLine), 보이지 않는 글자만 있으면 비어 있는 것으로 본다.
export function checkTopicName(raw: string): TopicNameCheck {
  const name = tidyLine(raw);
  if (name === "") return { ok: false, problem: "empty" };
  if (lineLength(name) > MAX_TOPIC_NAME_LENGTH) {
    return { ok: false, problem: "too_long" };
  }
  if (RESERVED_NAMES.includes(name)) return { ok: false, problem: "reserved" };
  return { ok: true, name };
}

export const TOPIC_NAME_MESSAGES: Record<TopicNameProblem, string> = {
  empty: "주제 이름을 적어 주세요.",
  too_long: `주제 이름은 ${MAX_TOPIC_NAME_LENGTH}자까지 쓸 수 있어요.`,
  reserved: "'미분류'와 '나누는 중'은 주제 이름으로 쓸 수 없어요.",
};
