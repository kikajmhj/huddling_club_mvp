import type { Metadata } from "next";
import Link from "next/link";
import {
  badge,
  card,
  errorBadge,
  fieldLabel,
  input,
  linkTitle,
  number,
  pageTitle,
  primaryButton,
  sectionTitle,
  subText,
  textLink,
} from "@/app/ui/classes";
import { DraftNav } from "../draft-nav";
import {
  SAMPLE_LINKS,
  SORTING,
  UNSORTED,
  type SampleLink,
} from "../sample-links";
import { TopicChips } from "../topic-chips";

// '내 자료' 시안 B: 주제 묶음. 예시 자료만 그리고 실제 자료는 읽지 않는다.
// - 도메인 스토리의 '주제별로 나뉘어 있는 자료 목록'(S7: 어떤 자료가 어디에 있는지 안다)을 그대로 화면으로 옮긴다.
// - 전체 목록을 주제마다 구역으로 나누고, 구역 제목이 주제를 알려 주므로 카드에서는 주제 배지를 뺀다.
// - '나누는 중' 구역을 맨 위에 두어 방금 담은 링크가 맨 위에 보이게 한다(S3). '미분류'는 맨 아래다.
// - 담기와 찾기는 지금 화면처럼 위에 둔다.
// 색·크기·여백은 app/ui/classes.ts와 design.md 4장의 토큰만 쓴다.

export const metadata: Metadata = { title: "내 자료 시안 B" };

type Group = { name: string; links: SampleLink[] };

// 구역 순서: 나누는 중 → 보통 주제(많은 순, 이름 순) → 미분류. 구역 안은 마지막으로 담은 순서다.
function groupByTopic(links: SampleLink[]): Group[] {
  const groups = new Map<string, SampleLink[]>();
  for (const link of links) groups.set(link.topic, [...(groups.get(link.topic) ?? []), link]);
  const rank = (name: string) => (name === SORTING ? 0 : name === UNSORTED ? 2 : 1);
  return [...groups.entries()]
    .map(([name, items]) => ({ name, links: items }))
    .sort(
      (a, b) =>
        rank(a.name) - rank(b.name) ||
        b.links.length - a.links.length ||
        a.name.localeCompare(b.name, "ko"),
    );
}

export default function DraftBPage() {
  const groups = groupByTopic(SAMPLE_LINKS);

  return (
    <main className="space-y-6">
      <DraftNav current="b" />
      <header className="flex items-center justify-between gap-3">
        <h1 className={pageTitle}>내 자료</h1>
        <Link href="/settings" className={`text-sm ${textLink}`}>
          설정
        </Link>
      </header>

      <div className="space-y-2">
        <label htmlFor="draft-b-url" className={fieldLabel}>
          링크 주소
        </label>
        <div className="flex gap-2">
          <input
            id="draft-b-url"
            type="url"
            autoComplete="off"
            placeholder="https://"
            className={input}
          />
          <button type="button" className={primaryButton}>
            담기
          </button>
        </div>
      </div>

      <div role="search" className="space-y-2">
        <label htmlFor="draft-b-query" className={fieldLabel}>
          찾기
        </label>
        <input
          id="draft-b-query"
          type="search"
          autoComplete="off"
          placeholder="기억나는 단어"
          className={input}
        />
      </div>

      <TopicChips />

      {groups.map((group, index) => (
        <section
          key={group.name}
          aria-labelledby={`draft-b-group-${index}`}
          className="space-y-3"
        >
          <div className="flex items-baseline gap-2">
            <h2 id={`draft-b-group-${index}`} className={sectionTitle}>
              {group.name}
            </h2>
            <p className={subText}>
              <span className={number}>{group.links.length}</span>개
            </p>
          </div>
          <ul className="space-y-3">
            {group.links.map((link) => (
              <LinkCard key={link.id} link={link} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

// 카드: 제목 → 원래 주소 → 상태와 담은 날. 주제는 구역 제목에 있으므로 카드에는 쓰지 않는다.
function LinkCard({ link }: { link: SampleLink }) {
  return (
    <li className={`${card} space-y-2`}>
      <p>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className={linkTitle}
        >
          {link.title}
        </a>
      </p>
      <p className={`truncate select-all ${subText}`} title={link.url}>
        {link.url}
      </p>
      <p className="flex flex-wrap items-center gap-2">
        <span className={link.status === "본문 못 읽음" ? errorBadge : badge}>
          <span className="sr-only">상태: </span>
          {link.status}
        </span>
        <span className={subText}>{link.savedOn}에 담음</span>
      </p>
    </li>
  );
}
