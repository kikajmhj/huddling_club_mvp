"use client";

import { unstable_rethrow } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { badgeOpened, badgeOpens, card, secondaryButton } from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import { logOut, type WithdrawResult, withdraw } from "./actions";

const PANEL_ID = "withdraw-panel";
const WARNING_ID = "withdraw-warning";
const FAILED_MESSAGE = "탈퇴하지 못했어요. 잠시 뒤에 다시 눌러 주세요.";

// 설정 맨 아래의 '로그아웃'과 '탈퇴하기'(S13).
// '탈퇴하기'를 누르면 바로 아래에 확인 칸이 펼쳐지고, 그 안의 '탈퇴하기'를 눌러야 탈퇴한다.
export function AccountActions() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  // 실패할 때마다 새로 만들어 같은 글이어도 다시 보인다.
  const [failure, setFailure] = useState<WithdrawResult | null>(null);
  const [closedFailure, setClosedFailure] = useState<WithdrawResult | null>(null);
  const closeToast = useCallback(() => setClosedFailure(failure), [failure]);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  // 실패한 뒤 버튼이 다시 눌릴 수 있게 되면 커서를 돌려놓는다.
  const focusAfterFail = useRef(false);

  // 펼치면 확인 칸으로 커서를 옮겨, 화면 읽기 프로그램이 안내를 먼저 읽게 한다.
  useEffect(() => {
    if (isOpen) panel.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (isPending || !focusAfterFail.current) return;
    focusAfterFail.current = false;
    confirmButton.current?.focus();
  }, [isPending]);

  function close() {
    setIsOpen(false);
    toggle.current?.focus();
  }

  function confirm() {
    if (isPending) return;
    startTransition(async () => {
      try {
        // 탈퇴하면 서버가 로그인 화면으로 보내므로, 돌아오는 것은 실패뿐이다.
        setFailure(await withdraw());
      } catch (cause) {
        // 로그인 화면으로 보내는 것은 오류가 아니다.
        unstable_rethrow(cause);
        // 인터넷이 끊겨 서버에 닿지 못해도 화면이 오류로 바뀌지 않고 실패로 알린다.
        setFailure({ status: "failed" });
      }
      focusAfterFail.current = true;
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <form action={logOut}>
          <button type="submit" disabled={isPending} className={secondaryButton}>
            로그아웃
          </button>
        </form>
        <button
          ref={toggle}
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? PANEL_ID : undefined}
          disabled={isPending}
          onClick={() => (isOpen ? close() : setIsOpen(true))}
          className={`${secondaryButton} ${isOpen ? badgeOpened : badgeOpens}`}
        >
          탈퇴하기
        </button>
      </div>
      {isOpen && (
        <div
          ref={panel}
          id={PANEL_ID}
          role="group"
          aria-label="탈퇴 확인"
          aria-describedby={WARNING_ID}
          tabIndex={-1}
          onKeyDown={(event) => {
            // Esc로 닫는다. 탈퇴하는 동안에는 닫지 않는다.
            if (event.key === "Escape" && !isPending) {
              event.stopPropagation();
              close();
            }
          }}
          className={`${card} space-y-3`}
        >
          <p id={WARNING_ID}>
            탈퇴하면 모든 기기에서 바로 로그아웃돼요. 자료는 30일 뒤 완전히
            지워져요. 그 전에 같은 이메일로 로그인하면 되살릴 수 있어요.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              ref={confirmButton}
              type="button"
              disabled={isPending}
              onClick={confirm}
              className={secondaryButton}
            >
              {isPending ? "탈퇴하는 중" : "탈퇴하기"}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={close}
              className={secondaryButton}
            >
              취소
            </button>
          </div>
        </div>
      )}
      <Toast
        error={
          !isPending && failure && failure !== closedFailure
            ? FAILED_MESSAGE
            : undefined
        }
        onClose={closeToast}
      />
    </div>
  );
}
