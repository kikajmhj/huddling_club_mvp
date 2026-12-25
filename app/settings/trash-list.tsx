"use client";

import { unstable_rethrow } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  badgeOpened,
  badgeOpens,
  card,
  rowList,
  rowWithAction,
  secondaryButton,
  subText,
} from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import type { TrashView } from "@/lib/link-view";
import {
  type PurgeResult,
  purgeFromTrash,
  type RestoreResult,
  restoreFromTrash,
} from "./actions";

// 되살리거나 완전히 지운 결과. 알릴 때마다 새로 만들어 같은 글이어도 다시 보인다.
type Notice = { done?: string; error?: string };
const RESTORED: Notice = { done: "되살렸어요. 내 자료에서 다시 볼 수 있어요." };
const RESTORE_FAILED: Notice = { error: "되살리지 못했어요. 잠시 뒤에 다시 눌러 주세요." };
const PURGED: Notice = { done: "완전히 지웠어요." };
const PURGE_FAILED: Notice = {
  error: "완전히 지우지 못했어요. 잠시 뒤에 다시 눌러 주세요.",
};
const PURGE_WARNING = "완전히 지우면 메모와 본문까지 사라져 되살릴 수 없어요.";

// 줄이 사라진 뒤 커서를 옮길 곳. 되살렸으면 옆 줄의 '되살리기', 완전히 지웠으면 옆 줄의 '지금 지우기'다.
const restoreButtonId = (id: string) => `restore-${id}`;
const purgeToggleId = (id: string) => `purge-${id}`;
type Gone = { gone: string; next: string | null; buttonId: (id: string) => string };

// 설정의 휴지통 목록(S12, S14). 마지막으로 지운 것부터 보인다. headingId는 휴지통 구역 제목의 id다.
// 되살리거나 완전히 지우면 서버가 목록을 새로 그려 보내 그 줄이 사라진다.
// '지금 지우기'의 확인 칸은 한 번에 한 줄만 펼친다.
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
  // 확인 칸이 펼쳐진 줄
  const [openId, setOpenId] = useState<string | null>(null);
  // 방금 사라질 줄과, 그 줄이 사라지면 커서를 옮길 곳. 옮길 줄이 없으면 next는 null이다.
  const focusAfterGone = useRef<Gone | null>(null);
  // 줄이 사라질 때마다 늘려, 목록이 그대로여도 커서 옮기기를 한 번 더 살핀다.
  const [goneCount, setGoneCount] = useState(0);

  // 사라진 줄의 옆 줄 버튼으로, 남은 줄이 없으면 휴지통 제목으로 커서를 옮긴다.
  useEffect(() => {
    const target = focusAfterGone.current;
    if (!target || items.some((item) => item.id === target.gone)) return;
    focusAfterGone.current = null;
    const next = target.next
      ? document.getElementById(target.buttonId(target.next))
      : null;
    (next ?? document.getElementById(headingId))?.focus();
  }, [items, goneCount, headingId]);

  function finish(id: string, result: Notice, buttonId: Gone["buttonId"]) {
    setNotice({ ...result });
    setOpenId((open) => (open === id ? null : open));
    const index = items.findIndex((item) => item.id === id);
    const next = items[index + 1] ?? items[index - 1];
    focusAfterGone.current = { gone: id, next: next?.id ?? null, buttonId };
    setGoneCount((count) => count + 1);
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
              isOpen={openId === item.id}
              onOpen={() => setOpenId(item.id)}
              onClose={() => setOpenId(null)}
              onRestored={() => finish(item.id, RESTORED, restoreButtonId)}
              onPurged={() => finish(item.id, PURGED, purgeToggleId)}
              onFail={(action) =>
                setNotice({ ...(action === "restore" ? RESTORE_FAILED : PURGE_FAILED) })
              }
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

// 휴지통 한 줄. 제목(오른쪽에 '되살리기') → 메모 → 완전히 지워지는 날(오른쪽에 '지금 지우기') → 원래 주소
// → (펼치면) 완전히 지우기 확인 칸. 지운 링크라 제목을 눌러 열지 않는다.
function TrashItem({
  item,
  isOpen,
  onOpen,
  onClose,
  onRestored,
  onPurged,
  onFail,
}: {
  item: TrashView;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onRestored: () => void;
  onPurged: () => void;
  onFail: (action: "restore" | "purge") => void;
}) {
  const [isPending, startTransition] = useTransition();
  // 지금 하는 일. 버튼 글자를 '되살리는 중'이나 '지우는 중'으로 바꾸는 데 쓴다.
  const [action, setAction] = useState<"restore" | "purge" | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  // 지우지 못한 뒤 버튼이 다시 눌릴 수 있게 되면 커서를 '완전히 지우기'로 돌려놓는다.
  const focusAfterFail = useRef(false);
  const titleId = `trash-title-${item.id}`;
  const panelId = `purge-panel-${item.id}`;
  const warningId = `purge-warning-${item.id}`;

  // 펼치면 확인 칸으로 커서를 옮겨, 화면 읽기 프로그램이 안내를 먼저 읽게 한다.
  useEffect(() => {
    if (isOpen) panel.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (isPending || !focusAfterFail.current) return;
    focusAfterFail.current = false;
    confirmButton.current?.focus();
  }, [isPending]);

  function close() {
    onClose();
    toggle.current?.focus();
  }

  function restore() {
    if (isPending) return;
    setAction("restore");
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
      else onFail("restore");
    });
  }

  function purge() {
    if (isPending) return;
    setAction("purge");
    startTransition(async () => {
      let result: PurgeResult;
      try {
        result = await purgeFromTrash(item.id);
      } catch (cause) {
        unstable_rethrow(cause);
        result = { status: "failed" };
      }
      if (result.status === "purged") {
        onPurged();
        return;
      }
      focusAfterFail.current = true;
      onFail("purge");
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
        {isPending && action === "restore" ? "되살리는 중" : "되살리기"}
      </button>
      {item.memo && (
        <p className="col-span-2 text-sm wrap-anywhere">
          <span className="text-sub">메모 · </span>
          {item.memo}
        </p>
      )}
      {/* 완전히 지워지는 날 옆에 '지금 지우기'. '되살리기'와 줄을 달리해 잘못 누르지 않게 한다. */}
      <div className="col-span-2 flex items-center justify-between gap-3">
        <p className={`min-w-0 ${subText}`}>{item.purgeNote}</p>
        <button
          ref={toggle}
          id={purgeToggleId(item.id)}
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? panelId : undefined}
          aria-describedby={titleId}
          disabled={isPending}
          onClick={() => (isOpen ? close() : onOpen())}
          className={`${secondaryButton} ${isOpen ? badgeOpened : badgeOpens}`}
        >
          지금 지우기
        </button>
      </div>
      {/* 원래 주소. 길면 한 줄로 줄이고, 누르면 전체가 골라져 바로 복사할 수 있다. */}
      <p className={`col-span-2 truncate select-all ${subText}`} title={item.address}>
        {item.address}
      </p>
      {isOpen && (
        <div
          ref={panel}
          id={panelId}
          role="group"
          aria-label="완전히 지우기 확인"
          aria-describedby={warningId}
          tabIndex={-1}
          onKeyDown={(event) => {
            // Esc로 닫는다. 지우는 동안에는 닫지 않는다.
            if (event.key === "Escape" && !isPending) {
              event.stopPropagation();
              close();
            }
          }}
          className="col-span-2 space-y-3 border-t border-line pt-3"
        >
          <p id={warningId}>{PURGE_WARNING}</p>
          <div className="flex flex-wrap gap-2">
            <button
              ref={confirmButton}
              type="button"
              disabled={isPending}
              onClick={purge}
              className={secondaryButton}
            >
              {isPending && action === "purge" ? "지우는 중" : "완전히 지우기"}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={close}
              className={secondaryButton}
            >
              취소
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
