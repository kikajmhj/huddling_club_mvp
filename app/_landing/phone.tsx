import type { ReactNode } from "react";

// 아이폰 목업: 실제 크기(393×852, 아이폰 15·16)의 화면을 테두리 안에 넣고, 통째로 줄여서 위 2/3만 보인다.
// 안의 화면은 실제 화면과 같은 클래스(app/ui/classes.ts)로 그리므로 줄인 크기 그대로 실제 모양이다.
// 테두리 색은 글자색 토큰, 모서리(64px·52px)와 섬(가운데 검은 칸)은 기기 모양이라 토큰 밖이다(design.md 5장).
const PHONE_WIDTH = 417;
const SHOWN_HEIGHT = 584; // 테두리까지 876px의 2/3

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="[zoom:0.62] md:[zoom:0.72]">
      <div style={{ height: SHOWN_HEIGHT }} className="overflow-hidden">
        <div style={{ width: PHONE_WIDTH }} className="rounded-[64px] bg-ink p-3">
          <div className="relative h-[852px] overflow-hidden rounded-[52px] bg-page text-base">
            <StatusBar />
            <div className="absolute inset-x-0 top-[54px] bottom-0 overflow-hidden">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 위쪽 상태 줄: 시각, 가운데 섬, 신호·와이파이·배터리.
function StatusBar() {
  return (
    <div className="absolute inset-x-0 top-0 z-10 flex h-[54px] items-center justify-between bg-page px-8 pt-1">
      <span className="w-14 text-center font-semibold">9:41</span>
      <span className="absolute top-[11px] left-1/2 h-9 w-[124px] -translate-x-1/2 rounded-[18px] bg-ink" />
      <span className="flex items-center gap-1.5">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
          <path d="M8 2.5c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .7 10.4 10.4 0 0 0 .8 3.6L2 4.9a8.6 8.6 0 0 1 6-2.4Zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.6 6.6 0 0 0 8 4.3a6.6 6.6 0 0 0-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3Zm0 3.6c.4 0 .8.2 1.1.4L8 11.3 6.9 10.1c.3-.2.7-.4 1.1-.4Z" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
          <rect x=".5" y=".5" width="23" height="12" rx="3.5" stroke="currentColor" opacity=".4" />
          <rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor" />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity=".4" />
        </svg>
      </span>
    </div>
  );
}
