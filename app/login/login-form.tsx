"use client";

import { useActionState } from "react";
import { type LoginState, requestLoginLink } from "./actions";

const INITIAL_STATE: LoginState = { status: "idle", email: "" };

const ERROR_MESSAGES: Partial<Record<LoginState["status"], string>> = {
  invalid: "이메일 주소가 잘못됐어요. 다시 확인해 주세요.",
  rate_limited:
    "메일을 보내지 못했어요. 짧은 시간에 너무 많이 요청했어요. 길면 1시간 뒤에 다시 시도해 주세요.",
  failed: "메일을 보내지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    requestLoginLink,
    INITIAL_STATE,
  );

  if (state.status === "sent") {
    return (
      <div role="status" className="space-y-2">
        <p className="break-words">
          <strong>{state.email}</strong>로 로그인 링크를 보냈어요.
        </p>
        <p>지금 쓰는 브라우저에서 메일을 열어 주세요.</p>
        <p>링크는 15분 동안 한 번만 쓸 수 있어요.</p>
      </div>
    );
  }

  const errorMessage = ERROR_MESSAGES[state.status];

  // 주소 확인은 서버가 한다. 브라우저마다 다른 안내 대신 우리 문구를 보여 주려고 noValidate를 쓴다.
  return (
    <form action={formAction} noValidate className="space-y-3">
      <label className="block">
        이메일
        <input
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          aria-invalid={state.status === "invalid"}
          aria-describedby={errorMessage ? "login-error" : undefined}
          className="mt-1 block w-full border border-gray-400 p-2"
        />
      </label>
      {errorMessage && (
        <p id="login-error" role="alert" className="text-red-700">
          {errorMessage}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="border border-gray-900 px-4 py-2 disabled:opacity-50"
      >
        {isPending ? "보내는 중" : "로그인 링크 받기"}
      </button>
    </form>
  );
}
