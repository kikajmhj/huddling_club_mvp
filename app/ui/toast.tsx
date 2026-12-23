"use client";

import { useEffect } from "react";
import { secondaryButton } from "./classes";

// 성공 알림이 떠 있는 시간
const DONE_MS = 3_000;

// 행동의 결과를 알리는 토스트(docs/design.md 5장). 화면 아래 가운데에 떠서 목록을 밀어내지 않는다.
// done: 성공. 3초 뒤 onClose를 부른다. error: 실패. '닫기'를 누를 때까지 남는다.
// aboveBar: 화면 아래에 담기 바(높이 77px)가 붙어 있으면 그 위로 올린다(아래에서 96px).
// 화면 읽기 프로그램이 알아채도록 읽어 주는 영역은 늘 그려 두고, 안의 글만 바꾼다.
export function Toast({
  done,
  error,
  onClose,
  aboveBar = false,
}: {
  done?: string;
  error?: string;
  onClose: () => void;
  aboveBar?: boolean;
}) {
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(onClose, DONE_MS);
    return () => clearTimeout(timer);
  }, [done, onClose]);

  return (
    <div
      className={`pointer-events-none fixed inset-x-4 z-10 mx-auto max-w-[360px] ${aboveBar ? "bottom-24" : "bottom-4"}`}
    >
      <div role="status">
        {done && (
          <p className="rounded-xl border border-line bg-white px-4 py-3 text-sm">
            {done}
          </p>
        )}
      </div>
      <div role="alert">
        {error && (
          <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border border-error-line bg-white px-4 py-3 text-sm text-error">
            <p>{error}</p>
            <button
              type="button"
              onClick={onClose}
              className={`${secondaryButton} text-sm text-ink`}
            >
              닫기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
