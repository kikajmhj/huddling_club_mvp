"use client";

import { useActionState, useCallback, useState } from "react";
import {
  card,
  fieldError,
  fieldLabel,
  input,
  primaryButton,
} from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import { type LoginState, requestLoginLink } from "./actions";

const INITIAL_STATE: LoginState = { status: "idle", email: "" };

const INVALID_MESSAGE = "이메일 주소가 잘못됐어요. 다시 확인해 주세요.";

const FAILED_MESSAGES: Partial<Record<LoginState["status"], string>> = {
  rate_limited:
    "메일을 보내지 못했어요. 짧은 시간에 너무 많이 요청했어요. 길면 1시간 뒤에 다시 시도해 주세요.",
  failed: "메일을 보내지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    requestLoginLink,
    INITIAL_STATE,
  );
  // 닫은 실패 알림. 다시 보내면 state가 새로 만들어지므로 다음 실패는 다시 보인다.
  const [closed, setClosed] = useState<LoginState | null>(null);
  const closeToast = useCallback(() => setClosed(state), [state]);

  if (state.status === "sent") {
    return (
      <div role="status" className={`${card} space-y-2`}>
        <p className="wrap-anywhere">
          <strong>{state.email}</strong>로 로그인 링크를 보냈어요.
        </p>
        <p>메일을 연 기기에서 &apos;로그인하기&apos;를 누르면 로그인돼요.</p>
        <p>링크는 15분 동안 한 번만 쓸 수 있어요.</p>
      </div>
    );
  }

  // 주소가 잘못된 것은 고칠 곳 바로 아래에, 메일을 못 보낸 것은 아래 토스트로 알린다.
  const invalidMessage =
    !isPending && state.status === "invalid" ? INVALID_MESSAGE : undefined;
  const failedMessage =
    !isPending && state !== closed ? FAILED_MESSAGES[state.status] : undefined;

  // 주소 확인은 서버가 한다. 브라우저마다 다른 안내 대신 우리 문구를 보여 주려고 noValidate를 쓴다.
  return (
    <form action={formAction} noValidate className="space-y-2">
      <label htmlFor="login-email" className={fieldLabel}>
        이메일
      </label>
      <input
        id="login-email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.email}
        aria-invalid={state.status === "invalid"}
        aria-describedby={invalidMessage ? "login-error" : undefined}
        className={input}
      />
      {invalidMessage && (
        <p id="login-error" role="alert" className={fieldError}>
          {invalidMessage}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className={`${primaryButton} mt-2 w-full`}
      >
        {isPending ? "보내는 중" : "로그인 링크 받기"}
      </button>
      <Toast error={failedMessage} onClose={closeToast} />
    </form>
  );
}
