"use client";

import { useEffect, useRef, useState } from "react";
import { secondaryButton } from "@/app/ui/classes";
import { startGoogleLogin } from "./actions";

// 'Google로 계속하기'. 스크립트가 없어도 폼으로 Google에 간다.
// - 빠르게 두 번 눌러도 한 번만 보낸다(두 번째 제출은 막는다).
// - Google로 이동하는 동안에는 누를 수 없고, Google에서 뒤로 가기로 돌아오면 다시 누를 수 있다.
export function GoogleButton() {
  const [isMoving, setIsMoving] = useState(false);
  const hasSubmitted = useRef(false);

  useEffect(() => {
    // 브라우저가 보관해 둔 화면으로 돌아오면(뒤로 가기) 처음 상태로 되돌린다.
    function reset(event: PageTransitionEvent) {
      if (!event.persisted) return;
      hasSubmitted.current = false;
      setIsMoving(false);
    }
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <form
      action={startGoogleLogin}
      onSubmit={(event) => {
        if (hasSubmitted.current) {
          event.preventDefault();
          return;
        }
        hasSubmitted.current = true;
        setIsMoving(true);
      }}
    >
      <button
        type="submit"
        disabled={isMoving}
        className={`${secondaryButton} w-full`}
      >
        {isMoving ? "이동하는 중" : "Google로 계속하기"}
      </button>
    </form>
  );
}
