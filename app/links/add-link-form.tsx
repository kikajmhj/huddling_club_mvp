"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect } from "react";
import { addLink, type AddLinkState } from "./actions";

const INITIAL_STATE: AddLinkState = { status: "idle", input: "" };

const DONE_MESSAGES: Partial<Record<AddLinkState["status"], string>> = {
  saved: "담았어요.",
  already_saved: "이미 모아 둔 링크예요. 목록 맨 위로 올렸어요.",
};

const ERROR_MESSAGES: Partial<Record<AddLinkState["status"], string>> = {
  invalid:
    "담을 수 있는 주소가 아니에요. http:// 또는 https://로 시작하는 2,048자 이하의 주소를 붙여 넣어 주세요.",
  failed: "링크를 저장하지 못했어요. 잠시 뒤에 다시 담아 주세요.",
};

// 인터넷이 끊겨 서버에 닿지 못해도, 화면이 오류로 바뀌지 않고 저장 실패로 알린다.
async function submitLink(
  previous: AddLinkState,
  formData: FormData,
): Promise<AddLinkState> {
  try {
    return await addLink(previous, formData);
  } catch (cause) {
    // 로그인 화면이나 동의 화면으로 보내는 것은 오류가 아니다.
    unstable_rethrow(cause);
    return { status: "failed", input: String(formData.get("url") ?? "") };
  }
}

// onSaved: 담았거나 이미 담은 링크를 맨 위로 올렸을 때 부른다.
// '내 자료' 화면은 이때 찾기를 풀어, 방금 담은 링크가 맨 위에 보이게 한다.
export function AddLinkForm({ onSaved }: { onSaved?: () => void }) {
  const [state, formAction, isPending] = useActionState(
    submitLink,
    INITIAL_STATE,
  );

  // 담을 때마다 state가 새로 만들어지므로, 같은 결과가 두 번 나와도 매번 알린다.
  useEffect(() => {
    if (state.status === "saved" || state.status === "already_saved") {
      onSaved?.();
    }
  }, [state, onSaved]);

  // 담는 중에는 앞서 담은 결과를 감춘다.
  const doneMessage = isPending ? undefined : DONE_MESSAGES[state.status];
  const errorMessage = isPending ? undefined : ERROR_MESSAGES[state.status];

  // 주소 확인은 서버가 한다. 브라우저마다 다른 안내 대신 우리 문구를 보여 주려고 noValidate를 쓴다.
  return (
    <form action={formAction} noValidate className="space-y-3">
      <label className="block">
        링크 주소
        <input
          name="url"
          type="url"
          autoComplete="off"
          defaultValue={state.input}
          aria-invalid={state.status === "invalid"}
          aria-describedby={errorMessage ? "add-link-error" : undefined}
          className="mt-1 block w-full border border-gray-400 p-2"
        />
      </label>
      {errorMessage && (
        <p id="add-link-error" role="alert" className="text-red-700">
          {errorMessage}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="border border-gray-900 px-4 py-2 disabled:opacity-50"
      >
        {isPending ? "담는 중" : "담기"}
      </button>
      <p role="status">{doneMessage}</p>
    </form>
  );
}
