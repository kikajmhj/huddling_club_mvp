import "server-only";
import { getAiServerConfig } from "./env";

const TIMEOUT_MS = 20_000;
// 외부 AI에 보내는 본문 길이. 동의 화면의 안내와 같아야 한다(D7).
const TEXT_MAX_LENGTH = 2_000;

// 글자로 시작하고, 글자·숫자와 이름에 흔히 쓰는 기호만 있는 30자 이하
const TOPIC_NAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .+#&·/()-]{0,29}$/u;

export type PageToSort = {
  title: string;
  // 사이트 주소(도메인)만. 전체 주소는 보내지 않는다.
  site: string;
  text: string;
};

// Railway의 AI 서버에 주제를 하나 물어본다. 맞는 주제가 없거나 이름이 이상하면 null.
// 누구의 글인지는 보내지 않는다.
export async function askTopic(
  { title, site, text }: PageToSort,
  topics: string[],
): Promise<string | null> {
  const { url, secret } = getAiServerConfig();
  const response = await fetch(new URL("/topic", url), {
    method: "POST",
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      title,
      site,
      // 이모지가 중간에서 잘리면 깨진 글자가 남으므로 고쳐서 보낸다.
      text: text.slice(0, TEXT_MAX_LENGTH).toWellFormed(),
      topics,
    }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw Object.assign(new Error("AI 서버가 거절했습니다."), {
      code: `AI_SERVER_${response.status}`,
    });
  }
  return readTopicName(await response.json(), topics);
}

// 페이지 글에 숨은 말에 속아 엉뚱한 글을 돌려줄 수 있으므로, 주제 이름으로 쓸 수 있는지 확인한다.
function readTopicName(answer: unknown, topics: string[]): string | null {
  if (typeof answer !== "object" || answer === null || !("topic" in answer)) {
    return null;
  }
  if (typeof answer.topic !== "string") return null;
  const name = answer.topic.normalize("NFC").trim();
  if (topics.includes(name)) return name;
  // '미분류'는 주제가 없다는 뜻으로 쓰는 말이라 주제 이름이 될 수 없다.
  return TOPIC_NAME.test(name) && name !== "미분류" ? name : null;
}
