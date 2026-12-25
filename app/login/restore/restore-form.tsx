"use client";

import { unstable_rethrow } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { logOut } from "@/app/settings/actions";
import { primaryButton, secondaryButton } from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import { type RestoreAccountResult, restoreMyAccount } from "./actions";

const FAILED_MESSAGE = "되살리지 못했어요. 잠시 뒤에 다시 눌러 주세요.";

// 되살리기(핵심 버튼)와 그대로 두기. 되살리면 서버가 '내 자료'로 보낸다.
export function RestoreForm() {
  const [isPending, startTransition] = useTransition();
  // 실패할 때마다 새로 만들어 같은 글이어도 다시 보인다.
  const [failure, setFailure] = useState<RestoreAccountResult | null>(null);
  const [closed, setClosed] = useState<RestoreAccountResult | null>(null);
  const closeToast = useCallback(() => setClosed(failure), [failure]);

  function restore() {
    if (isPending) return;
    startTransition(async () => {
      try {
        setFailure(await restoreMyAccount());
      } catch (cause) {
        // 다른 화면으로 보내는 것은 오류가 아니다.
        unstable_rethrow(cause);
        // 인터넷이 끊겨 서버에 닿지 못해도 화면이 오류로 바뀌지 않고 실패로 알린다.
        setFailure({ status: "failed" });
      }
    });
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={restore}
        disabled={isPending}
        className={`${primaryButton} w-full`}
      >
        {isPending ? "되살리는 중" : "되살리기"}
      </button>
      <form action={logOut}>
        <button
          type="submit"
          disabled={isPending}
          className={`${secondaryButton} w-full`}
        >
          그대로 두기
        </button>
      </form>
      <Toast
        error={
          !isPending && failure && failure !== closed ? FAILED_MESSAGE : undefined
        }
        onClose={closeToast}
      />
    </div>
  );
}
