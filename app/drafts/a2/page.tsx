import type { Metadata } from "next";
import Link from "next/link";
import {
  fieldLabel,
  input,
  pageTitle,
  primaryButton,
  textLink,
} from "@/app/ui/classes";
import { DraftNav } from "../draft-nav";
import { LinkRows } from "../link-rows";
import { SAMPLE_LINKS } from "../sample-links";
import { TopicChips } from "../topic-chips";

// '내 자료' 시안 A-2: 시안 A에서 담는 칸만 지금 화면처럼 위로 올렸다. 예시 자료만 그리고 실제 자료는 읽지 않는다.
// - 순서는 지금 화면과 같다: 담기 → 찾기 → 주제 → 목록.
// - 링크는 시안 A와 같은 한 줄 목록이다(../link-rows.tsx).
// - 화면 아래에 붙은 칸이 없으므로 결과 토스트는 지금처럼 아래에서 16px 위에 뜬다.
// 색·크기·여백은 app/ui/classes.ts와 design.md 4장의 토큰만 쓴다.

export const metadata: Metadata = { title: "내 자료 시안 A-2" };

export default function DraftA2Page() {
  return (
    <main className="space-y-6">
      <DraftNav current="a2" />
      <header className="flex items-center justify-between gap-3">
        <h1 className={pageTitle}>내 자료</h1>
        <Link href="/settings" className={`text-sm ${textLink}`}>
          설정
        </Link>
      </header>

      <div className="space-y-2">
        <label htmlFor="draft-a2-url" className={fieldLabel}>
          링크 주소
        </label>
        <div className="flex gap-2">
          <input
            id="draft-a2-url"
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
        <label htmlFor="draft-a2-query" className={fieldLabel}>
          찾기
        </label>
        <input
          id="draft-a2-query"
          type="search"
          autoComplete="off"
          placeholder="기억나는 단어"
          className={input}
        />
      </div>

      <TopicChips />
      <LinkRows links={SAMPLE_LINKS} />
    </main>
  );
}
