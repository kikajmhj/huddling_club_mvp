"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const REFRESH_MS = 2_000;

// 처리 중인 링크가 있을 때만 화면에 넣는다. 모두 끝나면 사라지면서 새로 고치기도 멈춘다.
export function RefreshWhileReading() {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      // 인터넷이 끊겼을 때 새로 고치면 화면이 오류로 바뀐다.
      if (navigator.onLine) router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  return null;
}
