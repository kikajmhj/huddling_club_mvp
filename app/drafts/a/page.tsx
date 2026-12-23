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

// '내 자료' 시안 A: 찾기 먼저, 한 줄 목록. 예시 자료만 그리고 실제 자료는 읽지 않는다.
// - 이 화면에 다시 오는 가장 큰 이유는 다시 찾기(핵심 흐름 2→3)라서 찾는 칸을 맨 위에 둔다.
// - 링크는 한 덩어리 목록에 줄로 나눠 담는다(../link-rows.tsx).
// - 담기는 화면 아래에 붙여 둔다(무드보드 Luma: 행동이 아래에 모인다). 목록이 길어도 바로 담을 수 있다.
// 색·크기·여백은 app/ui/classes.ts와 design.md 4장의 토큰만 쓴다.

export const metadata: Metadata = { title: "내 자료 시안 A" };

export default function DraftAPage() {
  return (
    <main className="space-y-6">
      <DraftNav current="a" />
      <header className="flex items-center justify-between gap-3">
        <h1 className={pageTitle}>내 자료</h1>
        <Link href="/settings" className={`text-sm ${textLink}`}>
          설정
        </Link>
      </header>

      <div role="search" className="space-y-2">
        <label htmlFor="draft-a-query" className={fieldLabel}>
          찾기
        </label>
        <input
          id="draft-a-query"
          type="search"
          autoComplete="off"
          placeholder="기억나는 단어"
          className={input}
        />
      </div>

      <TopicChips />
      <LinkRows links={SAMPLE_LINKS} />

      {/* 아래에 붙은 담기 칸이 마지막 줄을 가리지 않게, 같은 높이의 빈 자리를 둔다. */}
      <div aria-hidden="true" className="invisible space-y-2 py-4">
        <p className={fieldLabel}>링크 주소</p>
        <div className="h-11" />
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-white">
        <div className="mx-auto max-w-xl space-y-2 p-4">
          <label htmlFor="draft-a-url" className={fieldLabel}>
            링크 주소
          </label>
          <div className="flex gap-2">
            <input
              id="draft-a-url"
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
      </div>
    </main>
  );
}
