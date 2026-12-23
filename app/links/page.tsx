import Link from "next/link";
import { pageTitle, textLink } from "@/app/ui/classes";
import { requireConsentedUser } from "@/lib/auth";
import { countTopics, toLinkView } from "@/lib/link-view";
import { listLinks } from "@/lib/links";
import { LinkBrowser } from "./link-browser";
import { RefreshWhileReading } from "./refresh-while-reading";

// 담은 뒤 본문을 읽고(최대 15초) 주제를 나누는 시간(20초씩 최대 세 번)까지 넉넉히 잡는다.
export const maxDuration = 90;

export default async function LinksPage() {
  const user = await requireConsentedUser();
  const links = await listLinks(user.id);

  return (
    // 아래 여백(pb-20): 결과 토스트가 마지막 링크를 가리지 않게 한다.
    <main className="space-y-6 pb-20">
      <header className="flex items-center justify-between gap-3">
        <h1 className={pageTitle}>내 자료</h1>
        <nav aria-label="다른 화면" className="flex flex-wrap justify-end gap-x-4 gap-y-2 text-sm">
          <Link href="/import" className={textLink}>
            방문 기록에서 담기
          </Link>
          <Link href="/settings" className={textLink}>
            설정
          </Link>
        </nav>
      </header>
      {links.some((link) => link.status === "processing" || link.isSorting) && (
        <RefreshWhileReading />
      )}
      <LinkBrowser links={links.map(toLinkView)} topics={countTopics(links)} />
    </main>
  );
}
