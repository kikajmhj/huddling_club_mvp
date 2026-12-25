"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useCallback, useEffect, useState } from "react";
import {
  fieldError,
  fieldLabel,
  input,
  primaryButton,
} from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import { addLink, type AddLinkState } from "./actions";

const INITIAL_STATE: AddLinkState = { status: "idle", input: "" };

const DONE_MESSAGES: Partial<Record<AddLinkState["status"], string>> = {
  saved: "담았어요.",
  already_saved: "이미 모아 둔 링크예요. 목록 맨 위로 올렸어요.",
  restored: "휴지통에 있던 링크예요. 되살려서 목록 맨 위로 올렸어요.",
};

const INVALID_MESSAGE =
  "담을 수 있는 주소가 아니에요. http:// 또는 https://로 시작하는 2,048자 이하의 주소를 붙여 넣어 주세요.";
const FAILED_MESSAGES: Partial<Record<AddLinkState["status"], string>> = {
  failed: "링크를 저장하지 못했어요. 잠시 뒤에 다시 담아 주세요.",
  // 하루 한도(S5). 놓치지 않게 실패처럼 닫을 때까지 남긴다.
  limit: "오늘은 더 담을 수 없어요. 내일 다시 담아 주세요.",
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

// onSaved: 담았거나, 이미 담은 링크나 휴지통에 있던 링크를 맨 위로 올렸을 때 부른다.
// '내 자료' 화면은 이때 찾기를 풀어, 방금 담은 링크가 맨 위에 보이게 한다.
export function AddLinkForm({ onSaved }: { onSaved?: () => void }) {
  const [state, formAction, isPending] = useActionState(
    submitLink,
    INITIAL_STATE,
  );
  // 토스트를 닫았거나 3초가 지난 결과. 담을 때마다 state가 새로 만들어지므로 다음 결과는 다시 보인다.
  const [closed, setClosed] = useState<AddLinkState | null>(null);
  const closeToast = useCallback(() => setClosed(state), [state]);

  useEffect(() => {
    if (
      state.status === "saved" ||
      state.status === "already_saved" ||
      state.status === "restored"
    ) {
      onSaved?.();
    }
  }, [state, onSaved]);

  // 담는 중에는 앞서 담은 결과를 감춘다.
  const showToast = !isPending && state !== closed;
  const doneMessage = showToast ? DONE_MESSAGES[state.status] : undefined;
  const failedMessage = showToast ? FAILED_MESSAGES[state.status] : undefined;
  // 주소가 잘못된 것은 고칠 곳 바로 아래에 알린다.
  const invalidMessage =
    !isPending && state.status === "invalid" ? INVALID_MESSAGE : undefined;

  // 주소 확인은 서버가 한다. 브라우저마다 다른 안내 대신 우리 문구를 보여 주려고 noValidate를 쓴다.
  return (
    <form action={formAction} noValidate className="space-y-2">
      <label htmlFor="add-link-url" className={fieldLabel}>
        링크 주소
      </label>
      <div className="flex gap-2">
        <input
          id="add-link-url"
          name="url"
          type="url"
          autoComplete="off"
          placeholder="https://"
          defaultValue={state.input}
          aria-invalid={state.status === "invalid"}
          aria-describedby={invalidMessage ? "add-link-error" : undefined}
          className={input}
        />
        <button type="submit" disabled={isPending} className={primaryButton}>
          {isPending ? "담는 중" : "담기"}
        </button>
      </div>
      {invalidMessage && (
        <p id="add-link-error" role="alert" className={fieldError}>
          {invalidMessage}
        </p>
      )}
      <Toast done={doneMessage} error={failedMessage} onClose={closeToast} />
    </form>
  );
}
