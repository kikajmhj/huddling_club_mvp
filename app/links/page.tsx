import Link from "next/link";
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
    <main className="space-y-4">
      <h1 className="text-xl font-bold">내 자료</h1>
      {links.some((link) => link.status === "processing" || link.isSorting) && (
        <RefreshWhileReading />
      )}
      <LinkBrowser links={links.map(toLinkView)} topics={countTopics(links)} />
      <Link href="/settings" className="underline">
        설정
      </Link>
    </main>
  );
}
