import type { Metadata } from "next";
import { primaryButton, subText, textLink } from "@/app/ui/classes";
import { FilePicker, HistoryPaths, ImportHeader, ImportNav, ListWithBottomBar } from "../parts";
import { viewOf } from "../sample-visits";

// '방문 기록에서 담기'(S4, S5) 시안 B: 목록 먼저, 아래 담기 바. 예시 자료만 그리고 실제 파일은 읽지 않는다.
// - 파일 고르기는 버튼 하나로 줄이고, 파일 위치는 '파일이 어디 있나요?'를 눌러 펼쳐 본다.
// - 파일을 읽으면 한 줄짜리 파일 정보만 남기고 목록이 화면을 차지한다.
// - 고른 개수, 오늘 남은 개수, 담기 버튼을 화면 아래에 붙여 둔다(무드보드 Luma: 행동이 아래에 모인다).
//   목록이 200개라 어디까지 내려가도 바로 담을 수 있다. 이 화면은 PC에서만 보여 준다(D2).
// 색·크기·여백은 app/ui/classes.ts와 design.md 4장의 토큰만 쓴다.

export const metadata: Metadata = { title: "방문 기록에서 담기 시안 B" };

type Props = { searchParams: Promise<{ state?: string | string[] }> };

export default async function ImportDraftBPage({ searchParams }: Props) {
  const view = viewOf((await searchParams).state);

  return (
    <main className="space-y-6">
      <ImportNav current="b" view={view} />
      <ImportHeader />

      {view === "before" ? (
        <>
          <p>
            방문 기록 파일을 고르면 최근 방문 200개가 보여요. 파일은 이 브라우저 안에서만 읽고
            서버로 보내지 않아요.
          </p>
          <FilePicker className={`${primaryButton} w-full`} label="방문 기록 파일 고르기" />
          <details open className="space-y-3">
            {/* flex를 주면 펼침 삼각형이 사라진다. 높이 44px은 글자 20px + 위아래 12px로 맞춘다. */}
            <summary className={`cursor-pointer py-3 text-sm ${textLink}`}>
              파일이 어디 있나요?
            </summary>
            <p className={subText}>위치를 복사해 파일 고르기 창의 주소 칸에 붙여 넣으면 바로 열려요.</p>
            <HistoryPaths />
          </details>
        </>
      ) : (
        <ListWithBottomBar />
      )}
    </main>
  );
}
