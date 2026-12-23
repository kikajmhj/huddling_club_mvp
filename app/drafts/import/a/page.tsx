import type { Metadata } from "next";
import { card, number, primaryButton, secondaryButton, sectionTitle } from "@/app/ui/classes";
import {
  FilePicker,
  ImportHeader,
  ImportNav,
  StepsBeforeFile,
  VisitFilter,
  VisitRows,
} from "../parts";
import {
  DAILY_LIMIT,
  PICKED_COUNT,
  SAMPLE_VISITS,
  SAVED_TODAY,
  viewOf,
} from "../sample-visits";

// '방문 기록에서 담기'(S4, S5) 시안 A: 단계 따라가기. 예시 자료만 그리고 실제 파일은 읽지 않는다.
// - 처음 온 사람이 할 일을 1. 위치 복사 → 2. 파일 고르기 → 3. 고르고 담기 순서로 위에서 아래로 따라간다.
// - 파일을 읽으면 1·2단계는 한 줄 요약으로 접고, 3단계 목록이 화면을 차지한다.
// - 담기 버튼은 목록 바로 위의 요약 줄에 둔다. 화면에 떠 있는 것이 없다.
// 색·크기·여백은 app/ui/classes.ts와 design.md 4장의 토큰만 쓴다.

export const metadata: Metadata = { title: "방문 기록에서 담기 시안 A" };

type Props = { searchParams: Promise<{ state?: string | string[] }> };

export default async function ImportDraftAPage({ searchParams }: Props) {
  const view = viewOf((await searchParams).state);

  return (
    <main className="space-y-6">
      <ImportNav current="a" view={view} />
      <ImportHeader />

      {view === "before" ? (
        <StepsBeforeFile />
      ) : (
        <>
          {/* 1·2단계를 마친 뒤의 한 줄 요약 */}
          <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
            <p>
              History 파일에서 최근 방문 <span className={number}>200</span>개를 읽었어요.
            </p>
            <FilePicker className={secondaryButton} label="다른 파일 고르기" />
          </div>

          <section aria-labelledby="step-3" className="space-y-3">
            <h2 id="step-3" className={sectionTitle}>
              3. 담을 링크를 골라요
            </h2>
            <VisitFilter />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                <span className={number}>{PICKED_COUNT}</span>개 고름 · 오늘{" "}
                <span className={number}>{DAILY_LIMIT}</span>개 중{" "}
                <span className={number}>{SAVED_TODAY}</span>개 담음
              </p>
              <button type="button" className={primaryButton}>
                고른 {PICKED_COUNT}개 담기
              </button>
            </div>
            <VisitRows visits={SAMPLE_VISITS} />
          </section>
        </>
      )}
    </main>
  );
}
