import "server-only";
import { askTopic, type PageToSort } from "./ai-server";
import { listTopicNames, saveAiTopic } from "./topics";

const MAX_TRIES = 3;

// 본문을 읽은 링크에 AI가 고른 주제를 붙인다. 실패하면 '미분류'로 둔다.
export async function sortLink(
  userId: string,
  linkId: string,
  page: PageToSort,
): Promise<void> {
  try {
    for (let tries = 1; tries <= MAX_TRIES; tries++) {
      const topics = await listTopicNames(userId);
      const name = await askTopic(page, topics);
      const isLastTry = tries === MAX_TRIES;
      if (await saveAiTopic(userId, linkId, name, isLastTry ? undefined : topics)) {
        return;
      }
    }
  } catch (cause) {
    // 어떤 글인지는 기록에 남기지 않는다.
    console.error("주제를 나누지 못함:", errorCode(cause));
    await saveAiTopic(userId, linkId, null);
  }
}

// fetch가 실패하면 진짜 이유는 cause에 들어 있다.
function errorCode(cause: unknown): unknown {
  if (!(cause instanceof Error)) return "알 수 없음";
  if ("code" in cause && typeof cause.code === "string") return cause.code;
  if (cause.cause instanceof Error) return errorCode(cause.cause);
  return cause.name;
}
