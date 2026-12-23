"use client";

import { useEffect, useRef, useState } from "react";
import { asButton, primaryButton } from "@/app/ui/classes";
import { verifyLogin, type VerifyResult } from "./actions";

export type FailureReason =
  | Exclude<VerifyResult, "ok">
  | "discord_cancelled"
  | "discord_failed";

const FAILURE_MESSAGES: Record<FailureReason, string> = {
  expired: "만료되었거나 이미 쓴 링크예요.",
  failed: "로그인을 마치지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
  discord_cancelled: "Discord 로그인을 취소했어요.",
  discord_failed:
    "Discord로 로그인하지 못했어요. Discord 계정의 이메일이 인증되어 있는지 확인하고 다시 시도해 주세요.",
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

export function VerifyFailed({ reason }: { reason: FailureReason }) {
  return (
    <div className="space-y-4">
      <p role="alert">{FAILURE_MESSAGES[reason]}</p>
      {reason === "expired" && (
        <p>로그인 링크를 요청한 브라우저에서 메일을 열었는지도 확인해 주세요.</p>
      )}
      <a href="/login" className={`${primaryButton} ${asButton}`}>
        {reason === "expired" ? "다시 받기" : "로그인 화면으로"}
      </a>
    </div>
  );
}
