"use client";

import { useActionState, useCallback, useState } from "react";
import { primaryButton } from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import { agreeToAi, type ConsentState } from "./actions";

const INITIAL_STATE: ConsentState = { status: "idle" };

export function ConsentForm() {
  const [state, formAction, isPending] = useActionState(
    agreeToAi,
    INITIAL_STATE,
  );
  // 닫은 실패 알림. 다시 누르면 state가 새로 만들어지므로 다음 실패는 다시 보인다.
  const [closed, setClosed] = useState<ConsentState | null>(null);
  const closeToast = useCallback(() => setClosed(state), [state]);

  const failedMessage =
    !isPending && state !== closed && state.status === "failed"
      ? "동의를 저장하지 못했어요. 잠시 뒤에 다시 눌러 주세요."
      : undefined;

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={isPending}
        className={`${primaryButton} w-full`}
      >
        {isPending ? "저장 중" : "동의하고 시작하기"}
      </button>
      <Toast error={failedMessage} onClose={closeToast} />
    </form>
  );
}
