import type { LinkView, TopicCount } from "@/lib/link-view";
import { type SearchRequest, toSearchWords, UNSORTED_TOPIC } from "@/lib/search";

// 둘러보기(S15)에서 서버 없이 브라우저 안에서 찾는다. '내 자료'의 찾기(lib/links.ts listLinks)와 같은 규칙이다.
// - 단어마다 제목, 메모, 본문, 주제 이름, 주소 중 한 곳에 들어 있어야 한다. 영어 대소문자는 가리지 않는다.
// - 주소의 한글은 %로 바뀌어 있으므로, 단어도 같은 모양으로 바꿔 한 번 더 찾는다.
// - 단어가 모두 제목이나 메모에 있는 링크를 먼저 보여 주고, 그다음은 목록 순서(마지막으로 담은 것부터)다.
export function findLinks(
  links: LinkView[],
  bodies: ReadonlyMap<string, string>,
  { query, topic }: SearchRequest,
): LinkView[] {
  const words = toSearchWords(query).map((word) => word.toLowerCase());

  const found = links.filter((link) => {
    const inTopic =
      topic === null ||
      (topic === UNSORTED_TOPIC ? link.topicId === null : link.topicId === topic);
    if (!inTopic) return false;
    // '미분류'와 '나누는 중'은 주제 이름이 아니다.
    const places = [
      link.title,
      link.memo,
      bodies.get(link.id) ?? null,
      link.topicId === null ? null : link.topicLabel,
    ];
    return words.every(
      (word) =>
        places.some((place) => contains(place, word)) ||
        contains(link.url, word) ||
        contains(link.url, asInAddress(word)),
    );
  });

  if (words.length === 0) return found;
  const inTitleOrMemo = (link: LinkView) =>
    words.every((word) => contains(link.title, word) || contains(link.memo, word));
  // sort는 같은 순위끼리 원래 순서를 지킨다.
  return found.sort((a, b) => Number(inTitleOrMemo(b)) - Number(inTitleOrMemo(a)));
}

// 목록 위의 주제별 개수. '내 자료'(lib/link-view.ts countTopics)처럼 링크가 많은 주제부터,
// 개수가 같으면 이름 순서이고, '미분류'는 맨 뒤다. 링크가 하나도 없는 주제는 보이지 않는다.
export function countTopics(links: LinkView[]): TopicCount[] {
  const counts = new Map<string, TopicCount>();
  for (const link of links) {
    const key = link.topicId ?? UNSORTED_TOPIC;
    const found = counts.get(key);
    if (found) {
      found.count += 1;
    } else {
      counts.set(key, { key, label: link.topicLabel, count: 1, canPick: true });
    }
  }
  const isUnsorted = (item: TopicCount) => Number(item.key === UNSORTED_TOPIC);
  return [...counts.values()].sort(
    (a, b) =>
      isUnsorted(a) - isUnsorted(b) ||
      b.count - a.count ||
      a.label.localeCompare(b.label, "ko"),
  );
}

// word는 이미 소문자다.
function contains(text: string | null, word: string): boolean {
  return text !== null && text.toLowerCase().includes(word);
}

// 주소에 저장된 모양으로 바꾼다. 예: 잡채 → %ec%9e%a1%ec%b1%84(소문자로 견준다)
// 바꿀 수 없는 글자(짝이 없는 특수 문자)가 있으면 그대로 둔다.
function asInAddress(word: string): string {
  try {
    return encodeURI(word).toLowerCase();
  } catch {
    return word;
  }
}
