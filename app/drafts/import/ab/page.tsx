import type { Metadata } from "next";
import { ImportHeader, ImportNav, ListWithBottomBar, StepsBeforeFile } from "../parts";
import { viewOf } from "../sample-visits";

// '방문 기록에서 담기'(S4, S5) 시안 A+B. 예시 자료만 그리고 실제 파일은 읽지 않는다.
// - 파일 고르기 전은 시안 A: 1. 위치 복사 → 2. 파일 고르기 → 3. 고르고 담기를 위에서 아래로 따라간다.
//   처음 온 사람이 순서를 놓치지 않는다.
// - 목록은 시안 B: 파일 정보 한 줄만 남기고, 고른 개수·오늘 한도·담기 버튼을 화면 아래에 붙여 둔다.
//   단계 번호가 끊기지 않게 목록 위에 '3. 담을 링크를 골라요'를 둔다.
//   목록이 200개라 어디까지 내려가도 바로 담을 수 있다. 이 화면은 PC에서만 보여 준다(D2).
// 색·크기·여백은 app/ui/classes.ts와 design.md 4장의 토큰만 쓴다.

export const metadata: Metadata = { title: "방문 기록에서 담기 시안 A+B" };

type Props = { searchParams: Promise<{ state?: string | string[] }> };

export default async function ImportDraftABPage({ searchParams }: Props) {
  const view = viewOf((await searchParams).state);

  return (
    <main className="space-y-6">
      <ImportNav current="ab" view={view} />
      <ImportHeader />
      {view === "before" ? <StepsBeforeFile /> : <ListWithBottomBar stepTitle />}
    </main>
  );
}
