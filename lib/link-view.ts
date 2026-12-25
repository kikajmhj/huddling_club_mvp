import "server-only";
import { displayUrl } from "./link-url";
import { type LinkStatus, type SavedLink, type TrashedLink, UNSORTED } from "./links";
import { youtubeVideoId } from "./youtube";

// 화면에 보내는 링크 한 줄. 첫 화면과 찾기 결과가 같은 모양을 쓴다.
// 본문과 사용자 번호는 넣지 않는다.
export type LinkView = {
  id: string;
  title: string;
  // 한 줄 메모. 적지 않았으면 null(S9). 본인 화면에만 보낸다.
  memo: string | null;
  // 제목을 고칠 수 있는지. YouTube 링크는 YouTube에 있는 그대로 보여 주므로 false다(D20).
  canEditTitle: boolean;
  // 제목을 누르면 여는 원래 주소. DB가 http:// 또는 https://로 시작하는 주소만 받는다.
  url: string;
  // 원래 주소를 읽기 쉽게 바꾼 것
  address: string;
  // 지금 주제의 번호. '미분류'와 '나누는 중'은 null이다. 주제 바꾸기(S8)에서 지금 주제를 표시한다.
  topicId: string | null;
  topicLabel: string;
  statusLabel: string;
  // 본문을 못 읽었으면 true. 상태를 오류 색으로 보인다.
  failed: boolean;
  savedOn: string;
};

// 설정의 휴지통에 보이는 링크 한 줄(S12). 본문과 사용자 번호, 주소 원문은 넣지 않는다.
export type TrashView = {
  id: string;
  title: string;
  memo: string | null;
  // 원래 주소를 읽기 쉽게 바꾼 것
  address: string;
  // 완전히 지워지는 날을 알리는 글. 예: 2027년 1월 24일에 완전히 지워져요
  purgeNote: string;
};

// 목록 위의 주제 하나. key는 주제 번호, '미분류'는 UNSORTED, '나누는 중'은 SORTING_KEY다.
export type TopicCount = {
  key: string;
  label: string;
  count: number;
  // '나누는 중'은 잠깐 지나가는 상태라 눌러서 좁히지 않는다.
  canPick: boolean;
};

const STATUS_LABELS: Record<LinkStatus, string> = {
  processing: "처리 중",
  done: "완료",
  failed: "본문 못 읽음",
};

const SORTING = "나누는 중";
const SORTING_KEY = "sorting";
const UNSORTED_LABEL = "미분류";

// 서버가 어디에 있든 날짜는 한국 시간으로 보여 준다.
const DATE_FORMAT = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeZone: "Asia/Seoul",
});

// 화면에 보이는 날짜(예: 2026년 12월 25일)
export function formatDate(date: Date): string {
  return DATE_FORMAT.format(date);
}

export function toLinkView(link: SavedLink): LinkView {
  return {
    id: link.id,
    title: link.title,
    memo: link.memo,
    canEditTitle: youtubeVideoId(link.url) === null,
    url: link.url,
    address: displayUrl(link.url),
    topicId: link.topicId,
    topicLabel: topicLabel(link),
    statusLabel: STATUS_LABELS[link.status],
    failed: link.status === "failed",
    savedOn: DATE_FORMAT.format(link.lastSavedAt),
  };
}

// 휴지통에 넣은 지 이만큼 지나면 완전히 지운다(D13). 매일 작업(/api/cron/purge, S14)이 지운다.
const TRASH_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export function toTrashView(link: TrashedLink, now = new Date()): TrashView {
  const purgeAt = new Date(link.deletedAt.getTime() + TRASH_DAYS * DAY_MS);
  return {
    id: link.id,
    title: link.title,
    memo: link.memo,
    address: displayUrl(link.url),
    // 날이 지났는데 아직 남아 있으면 다음 매일 작업에서 지워진다.
    purgeNote:
      purgeAt <= now
        ? "곧 완전히 지워져요"
        : `${DATE_FORMAT.format(purgeAt)}에 완전히 지워져요`,
  };
}

function topicLabel({ topic, isSorting }: SavedLink): string {
  return topic ?? (isSorting ? SORTING : UNSORTED_LABEL);
}

// 링크가 많은 주제부터 센다. '나누는 중'과 '미분류'는 주제가 아니므로 맨 뒤에 둔다.
export function countTopics(links: SavedLink[]): TopicCount[] {
  const counts = new Map<string, TopicCount>();
  for (const link of links) {
    const key = link.topicId ?? (link.isSorting ? SORTING_KEY : UNSORTED);
    const found = counts.get(key);
    if (found) {
      found.count += 1;
    } else {
      counts.set(key, {
        key,
        label: topicLabel(link),
        count: 1,
        canPick: key !== SORTING_KEY,
      });
    }
  }
  const order = (key: string) => [SORTING_KEY, UNSORTED].indexOf(key);
  return [...counts.values()].sort(
    (a, b) =>
      order(a.key) - order(b.key) ||
      b.count - a.count ||
      a.label.localeCompare(b.label, "ko"),
  );
}
