"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { asButton, primaryButton } from "@/app/ui/classes";
import { confirmEmailLogin, verifyLogin, type VerifyResult } from "./actions";

export type FailureReason =
  | Exclude<VerifyResult, "ok">
  | "google_cancelled"
  | "google_failed";

const FAILURE_MESSAGES: Record<FailureReason, string> = {
  expired: "만료되었거나 이미 쓴 링크예요.",
  failed: "로그인을 마치지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
  google_cancelled: "Google 로그인을 취소했어요.",
  google_failed: "Google로 로그인하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
};

export function VerifyLogin({ code }: { code: string }) {
  const [failure, setFailure] = useState<FailureReason | null>(null);
  const hasStarted = useRef(false);

  useEffect(() => {
    // code는 한 번만 쓸 수 있으므로 두 번 보내지 않는다.
    if (hasStarted.current) return;
    hasStarted.current = true;

    verifyLogin(code)
      .catch((): VerifyResult => "failed")
      .then((result) => {
        if (result === "ok") {
          // 로그인한 뒤에는 항상 이 화면으로만 간다. code가 든 주소는 방문 기록에 남기지 않는다.
          window.location.replace("/links");
        } else {
          setFailure(result);
        }
      });
  }, [code]);

  if (failure) return <VerifyFailed reason={failure} />;
  return <p role="status">확인 중이에요.</p>;
}

// 메일의 링크로 왔을 때: 저절로 로그인하지 않고 '로그인하기'를 눌러야 로그인한다.
// 메일 보안 검사가 링크를 먼저 열어도 한 번만 쓰는 링크가 쓰이지 않게 하기 위해서다.
export function ConfirmEmailLogin({ tokenHash }: { tokenHash: string }) {
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [isPending, startTransition] = useTransition();
  // 두 번 눌러도 한 번만 보낸다. 링크는 한 번만 쓸 수 있다.
  const isSending = useRef(false);

  function confirm() {
    if (isSending.current) return;
    isSending.current = true;
    startTransition(async () => {
      const next = await confirmEmailLogin(tokenHash).catch(
        (): VerifyResult => "failed",
      );
      setResult(next);
      if (next === "ok") {
        // 로그인한 뒤에는 항상 이 화면으로만 간다. 링크가 든 주소는 방문 기록에 남기지 않는다.
        window.location.replace("/links");
      } else {
        isSending.current = false;
      }
    });
  }

  if (result === "expired") return <VerifyFailed reason="expired" fromEmailButton />;
  const isBusy = isPending || result === "ok";
  return (
    <div className="space-y-4">
      <p>&apos;로그인하기&apos;를 누르면 이 브라우저에서 로그인돼요.</p>
      {result === "failed" && <p role="alert">{FAILURE_MESSAGES.failed}</p>}
      <button
        type="button"
        onClick={confirm}
        disabled={isBusy}
        className={`${primaryButton} w-full`}
      >
        {isBusy ? "로그인하는 중" : "로그인하기"}
      </button>
    </div>
  );
}

export function VerifyFailed({
  reason,
  fromEmailButton = false,
}: {
  reason: FailureReason;
  // 버튼으로 로그인하는 메일 링크는 어느 브라우저에서 열어도 되므로, 브라우저 안내를 뺀다.
  fromEmailButton?: boolean;
}) {
  return (
    <div className="space-y-4">
      <p role="alert">{FAILURE_MESSAGES[reason]}</p>
      {reason === "expired" && !fromEmailButton && (
        <p>로그인 링크를 요청한 브라우저에서 메일을 열었는지도 확인해 주세요.</p>
      )}
      <a href="/login" className={`${primaryButton} ${asButton}`}>
        {reason === "expired" ? "다시 받기" : "로그인 화면으로"}
      </a>
    </div>
  );
}
