"use client";

import { useActionState } from "react";
import { agreeToAi, type ConsentState } from "./actions";

const INITIAL_STATE: ConsentState = { status: "idle" };

export function ConsentForm() {
  const [state, formAction, isPending] = useActionState(
    agreeToAi,
    INITIAL_STATE,
  );

  return (
    <form action={formAction} className="space-y-3">
      {state.status === "failed" && (
        <p role="alert" className="text-red-700">
          동의를 저장하지 못했어요. 잠시 뒤에 다시 눌러 주세요.
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="border border-gray-900 px-4 py-2 disabled:opacity-50"
      >
        {isPending ? "저장 중" : "동의하고 시작하기"}
      </button>
    </form>
  );
}
