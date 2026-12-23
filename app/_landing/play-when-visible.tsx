"use client";

import { type ReactNode, useEffect, useRef } from "react";
import styles from "./landing.module.css";

// 목업을 화면에 보일 때만 움직인다. 그림이라 화면 읽기 프로그램이 읽지 않게 감춘다.
// - 보이면 data-motion="play", 벗어나면 "pause"(그 자리에서 멈춤).
// - 움직임 줄이기 설정이면 data-motion을 달지 않는다. 그러면 움직임이 끝난 한 장만 보인다(CSS도 한 번 더 막는다).
export function PlayWhenVisible({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;

    function apply() {
      if (!element) return;
      if (reduce.matches) delete element.dataset.motion;
      else if (visible) element.dataset.motion = "play";
      else if (element.dataset.motion) element.dataset.motion = "pause";
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      apply();
    });
    observer.observe(element);
    reduce.addEventListener("change", apply);
    return () => {
      observer.disconnect();
      reduce.removeEventListener("change", apply);
    };
  }, []);

  return (
    <div ref={box} aria-hidden="true" className={styles.player}>
      {children}
    </div>
  );
}
