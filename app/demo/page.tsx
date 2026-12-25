import type { Metadata } from "next";
import { pageTitle } from "@/app/ui/classes";
import { Analytics } from "@/app/ui/google-analytics";
import { DemoBrowser } from "./demo-browser";

// 탭 제목. 기본값(app/layout.tsx)은 '내 자료'라서, GA 보고서에서 둘러보기가 '내 자료'로 보이지 않게 따로 정한다.
export const metadata: Metadata = { title: "둘러보기" };

// 로그인하지 않아도 예시 자료로 '내 자료' 화면을 써 보는 둘러보기(S15, D22). 로그인한 사람이 열어도 예시만 보인다.
// 서버는 화면만 그린다. 사용자 자료를 읽거나 쓰지 않고, 찾기와 고치기는 브라우저 안에서 한다.
export default function DemoPage() {
  return (
    <>
      {/* 아래 여백(pb-20): 결과 토스트가 마지막 링크를 가리지 않게 한다('내 자료'와 같다). */}
      <main className="space-y-6 pb-20">
        <header>
          <h1 className={pageTitle}>둘러보기</h1>
        </header>
        <DemoBrowser />
      </main>
      <Analytics />
    </>
  );
}
