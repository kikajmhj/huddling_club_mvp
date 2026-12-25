import type { Metadata } from "next";
import { pageTitle, sectionTitle } from "@/app/ui/classes";
import { FOR_WHOM, NAME, WHAT } from "../../_landing/copy";
import { WordMockup } from "../../_landing/mockups";

// 공유 미리보기 이미지(app/opengraph-image.png, app/twitter-image.png)를 찍는 화면.
// #og 칸(600×315)을 기기 배율 2로 찍으면 1200×630 이미지가 된다. 글자와 색은 소개 화면과 같은 토큰이다.
// 목업은 소개 첫 화면의 움직임이 끝난 한 장('월별 매출'로 찾아 '피벗 테이블 만드는 법'만 남음)이다.

export const metadata: Metadata = { title: "공유 미리보기 이미지" };

export default function OgImagePage() {
  return (
    <main data-landing>
      <div
        id="og"
        className="flex h-[315px] w-[600px] items-center gap-6 overflow-hidden bg-page pl-8"
      >
        <div className="min-w-0 flex-1 space-y-3">
          <p className={pageTitle}>{NAME}</p>
          <p className={sectionTitle}>{FOR_WHOM}</p>
          <p className="text-sm">{WHAT}</p>
        </div>
        <div className="self-end pr-8 [zoom:0.7]">
          <WordMockup />
        </div>
      </div>
    </main>
  );
}
