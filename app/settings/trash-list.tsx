"use client";

import { unstable_rethrow } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  card,
  rowList,
  rowWithAction,
  secondaryButton,
  subText,
} from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import type { TrashView } from "@/lib/link-view";
import { type RestoreResult, restoreFromTrash } from "./actions";

// 되살린 결과. 알릴 때마다 새로 만들어 같은 글이어도 다시 보인다.
type Notice = { done?: string; error?: string };
const RESTORED: Notice = { done: "되살렸어요. 내 자료에서 다시 볼 수 있어요." };
const FAILED: Notice = { error: "되살리지 못했어요. 잠시 뒤에 다시 눌러 주세요." };

// 줄을 되살린 뒤 커서를 옮길 곳
const restoreButtonId = (id: string) => `restore-${id}`;

// 설정의 휴지통 목록(S12). 마지막으로 지운 것부터 보인다. headingId는 휴지통 구역 제목의 id다.
// 되살리면 서버가 목록을 새로 그려 보내 그 줄이 사라진다.
export function TrashList({
  items,
  headingId,
}: {
  items: TrashView[];
  headingId: string;
}) {
  const [notice, setNotice] = useState<Notice | null>(null);
  // 토스트를 닫았거나 3초가 지난 결과
  const [closedNotice, setClosedNotice] = useState<Notice | null>(null);
  const closeNotice = useCallback(() => setClosedNotice(notice), [notice]);
  const showNotice = notice !== null && notice !== closedNotice;
  // 방금 되살린 링크와, 그 줄이 사라지면 커서를 옮길 줄. 옮길 줄이 없으면 null이다.
  const focusAfterRestore = useRef<{ gone: string; next: string | null } | null>(
    null,
  );
  // 되살릴 때마다 늘려, 목록이 그대로여도 커서 옮기기를 한 번 더 살핀다.
  const [restoreCount, setRestoreCount] = useState(0);

  // 되살린 줄이 사라지면 커서를 옆 줄의 '되살리기'로, 줄이 남지 않으면 휴지통 제목으로 옮긴다.
  useEffect(() => {
    const target = focusAfterRestore.current;
    if (!target || items.some((item) => item.id === target.gone)) return;
    focusAfterRestore.current = null;
    const next = target.next
      ? document.getElementById(restoreButtonId(target.next))
      : null;
    (next ?? document.getElementById(headingId))?.focus();
  }, [items, restoreCount, headingId]);

  function finishRestore(id: string) {
    setNotice({ ...RESTORED });
    const index = items.findIndex((item) => item.id === id);
    const next = items[index + 1] ?? items[index - 1];
    focusAfterRestore.current = { gone: id, next: next?.id ?? null };
    setRestoreCount((count) => count + 1);
  }

  return (
    <>
      {items.length === 0 ? (
        <p className={`${card} text-sub`}>휴지통이 비어 있어요.</p>
      ) : (
        <ul aria-label="휴지통 목록" className={rowList}>
          {items.map((item) => (
            <TrashItem
              key={item.id}
              item={item}
              onRestored={() => finishRestore(item.id)}
              onFail={() => setNotice({ ...FAILED })}
            />
          ))}
        </ul>
      )}
      <Toast
        done={showNotice ? notice.done : undefined}
        error={showNotice ? notice.error : undefined}
        onClose={closeNotice}
      />
    </>
  );
}

// 휴지통 한 줄. 제목(오른쪽에 '되살리기') → 메모 → 완전히 지워지는 날 → 원래 주소.
// 지운 링크라 제목을 눌러 열지 않는다.
function TrashItem({
  item,
  onRestored,
  onFail,
}: {
  item: TrashView;
  onRestored: () => void;
  onFail: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const titleId = `trash-title-${item.id}`;

  function restore() {
    if (isPending) return;
    startTransition(async () => {
      let result: RestoreResult;
      try {
        result = await restoreFromTrash(item.id);
      } catch (cause) {
        // 로그인 화면이나 동의 화면으로 보내는 것은 오류가 아니다.
        unstable_rethrow(cause);
        // 인터넷이 끊겨 서버에 닿지 못해도 화면이 오류로 바뀌지 않고 실패로 알린다.
        result = { status: "failed" };
      }
      if (result.status === "restored") onRestored();
      else onFail();
    });
  }

  return (
    <li className={rowWithAction}>
      <p id={titleId} className="font-semibold wrap-anywhere">
        {item.title}
      </p>
      {/* 버튼이 여럿이라, 화면 읽기 프로그램이 어느 링크의 버튼인지 제목을 함께 읽게 한다. */}
      <button
        id={restoreButtonId(item.id)}
        type="button"
        disabled={isPending}
        onClick={restore}
        aria-describedby={titleId}
        className={secondaryButton}
      >
        {isPending ? "되살리는 중" : "되살리기"}
      </button>
      {item.memo && (
        <p className="col-span-2 text-sm wrap-anywhere">
          <span className="text-sub">메모 · </span>
          {item.memo}
        </p>
      )}
      <p className={`col-span-2 ${subText}`}>{item.purgeNote}</p>
      {/* 원래 주소. 길면 한 줄로 줄이고, 누르면 전체가 골라져 바로 복사할 수 있다. */}
      <p className={`col-span-2 truncate select-all ${subText}`} title={item.address}>
        {item.address}
      </p>
    </li>
  );
}
