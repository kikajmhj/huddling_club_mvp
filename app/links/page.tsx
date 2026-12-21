import Link from "next/link";
import { requireConsentedUser } from "@/lib/auth";
import { displayUrl } from "@/lib/link-url";
import { listLinks, type LinkStatus, type SavedLink } from "@/lib/links";
import { AddLinkForm } from "./add-link-form";
import { RefreshWhileReading } from "./refresh-while-reading";

// 담은 뒤 본문을 읽고(최대 15초) 주제를 나누는 시간(20초씩 최대 세 번)까지 넉넉히 잡는다.
export const maxDuration = 90;

const STATUS_LABELS: Record<LinkStatus, string> = {
  processing: "처리 중",
  done: "완료",
  failed: "본문 못 읽음",
};

const SORTING = "나누는 중";
const UNSORTED = "미분류";

// 서버가 어디에 있든 날짜는 한국 시간으로 보여 준다.
const DATE_FORMAT = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeZone: "Asia/Seoul",
});

export default async function LinksPage() {
  const user = await requireConsentedUser();
  const links = await listLinks(user.id);

  return (
    <main className="space-y-4">
      <h1 className="text-xl font-bold">내 자료</h1>
      <AddLinkForm />
      {links.some((link) => link.status === "processing" || link.isSorting) && (
        <RefreshWhileReading />
      )}
      {links.length === 0 ? (
        <p>아직 담은 링크가 없어요.</p>
      ) : (
        <>
          <ul
            aria-label="주제별 개수"
            className="flex flex-wrap gap-x-4 gap-y-1 text-sm"
          >
            {countTopics(links).map(([topic, count]) => (
              <li key={topic} className="min-w-0 break-words">
                {topic} {count}
              </li>
            ))}
          </ul>
          <ul aria-label="링크 목록" className="divide-y divide-gray-300">
            {links.map((link) => (
              <li key={link.id} className="break-words py-3">
                <p>{link.title}</p>
                <p className="text-sm">주제: {topicLabel(link)}</p>
                {/* 원래 주소. 길면 한 줄로 줄이고, 누르면 전체가 골라져 바로 복사할 수 있다. */}
                <p
                  className="truncate text-sm text-gray-600 select-all"
                  title={displayUrl(link.url)}
                >
                  {displayUrl(link.url)}
                </p>
                <p className="text-sm text-gray-600">
                  {DATE_FORMAT.format(link.lastSavedAt)} ·{" "}
                  {STATUS_LABELS[link.status]}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      <Link href="/settings" className="underline">
        설정
      </Link>
    </main>
  );
}

function topicLabel({ topic, isSorting }: SavedLink): string {
  return topic ?? (isSorting ? SORTING : UNSORTED);
}

// 링크가 많은 주제부터 센다. '나누는 중'과 '미분류'는 주제가 아니므로 맨 뒤에 둔다.
function countTopics(links: SavedLink[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const link of links) {
    const label = topicLabel(link);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const order = (label: string) => [SORTING, UNSORTED].indexOf(label);
  return [...counts].sort(
    ([a, countA], [b, countB]) =>
      order(a) - order(b) || countB - countA || a.localeCompare(b, "ko"),
  );
}
