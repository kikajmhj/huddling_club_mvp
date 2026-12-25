"use client";

import { unstable_rethrow } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import {
  fieldError,
  fieldLabel,
  input,
  secondaryButton,
  subText,
} from "@/app/ui/classes";
import {
  checkLinkText,
  LINK_TEXT_MESSAGES,
  type LinkTextProblem,
  MAX_MEMO_LENGTH,
  MAX_TITLE_LENGTH,
} from "@/lib/link-text";
import { tidyLine } from "@/lib/line-text";
import type { SaveLinkTextResult, TrashLinkResult } from "./actions";
import { useLinkActions } from "./link-actions";

// 닫는 까닭. saved: 저장했다. unchanged: 고친 것이 없어 그대로 닫았다. cancel: 취소했다.
// trashed: 휴지통에 넣었다(S12).
export type TextEditorClose = "saved" | "unchanged" | "cancel" | "trashed";

// 하지 못한 일. save: 제목·메모 저장, trash: 휴지통에 넣기
export type TextEditorFail = "save" | "trash";

// 칸과 칸을 여는 버튼의 이름. 화면 읽기 프로그램이 칸 안에 '지우기'도 있다는 것을 알게 한다.
// YouTube 영상은 제목을 고칠 수 없고 메모만 고친다(D20).
export function textEditorName(canEditTitle: boolean): string {
  return `${canEditTitle ? "제목과 메모 고치기" : "메모 고치기"}, 지우기`;
}

// 링크 한 줄 안에서 펼쳐지는 제목·메모 고치기 칸(S9). 맨 아래 오른쪽 끝에서 링크를 지운다(S12).
// YouTube 링크(canEditTitle이 false)는 제목 칸 대신 안내를 보여 주고 메모만 고친다(D20).
// 저장하거나 지우지 못하면 onFail을 부르고 칸은 열어 둔다. 글이 잘못되면 그 칸 바로 아래에 알린다.
// 지우면 확인을 묻지 않고 휴지통에 넣는다. 설정의 휴지통에서 30일 안에 되살릴 수 있다(D13).
export function TextEditor({
  id,
  linkId,
  title,
  memo,
  canEditTitle,
  onClose,
  onFail,
}: {
  id: string;
  linkId: string;
  title: string;
  memo: string | null;
  canEditTitle: boolean;
  onClose: (reason: TextEditorClose) => void;
  onFail: (what: TextEditorFail) => void;
}) {
  // '내 자료'는 서버에 저장하고, 둘러보기(S15)는 그 화면에만 남긴다.
  const { saveTitleAndMemo, moveToTrash } = useLinkActions();
  const [isPending, startTransition] = useTransition();
  // '지우기'를 눌러 기다리는 중인지. 아니면 '저장'을 기다리는 중이다.
  const [isTrashing, setIsTrashing] = useState(false);
  // 칸을 연 때의 글. 고쳤는지는 이것과 견준다.
  const [initial] = useState({ title, memo: memo ?? "" });
  const [newTitle, setNewTitle] = useState(initial.title);
  const [newMemo, setNewMemo] = useState(initial.memo);
  const [problem, setProblem] = useState<LinkTextProblem | null>(null);
  const titleField = useRef<HTMLInputElement>(null);
  const memoField = useRef<HTMLInputElement>(null);
  // 저장하지 못한 뒤 다시 누를 수 있게 되면 커서를 돌려놓을 곳
  const focusAfterFail = useRef<HTMLElement | null>(null);

  // 펼치면 제목 칸에, YouTube 링크는 메모 칸에 커서를 둔다.
  useEffect(() => {
    (titleField.current ?? memoField.current)?.focus();
  }, []);

  useEffect(() => {
    if (isPending || !focusAfterFail.current) return;
    focusAfterFail.current.focus();
    focusAfterFail.current = null;
  }, [isPending]);

  const titleProblem = problem === "title_empty" || problem === "title_too_long";
  const memoProblem = problem === "memo_too_long";

  function focusProblem(next: LinkTextProblem) {
    (next === "memo_too_long" ? memoField : titleField).current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    // 제목은 고쳤을 때만 보낸다. 칸을 연 사이에 본문을 읽어 바뀐 제목을 덮어쓰지 않는다.
    // 빈칸만 더하거나 뺀 것은 고친 것으로 보지 않는다.
    const title =
      canEditTitle && tidyLine(newTitle) !== tidyLine(initial.title)
        ? newTitle
        : null;
    const checked = checkLinkText(title, newMemo);
    if (!checked.ok) {
      setProblem(checked.problem);
      focusProblem(checked.problem);
      return;
    }
    setProblem(null);
    // 고친 것이 없으면 서버에 묻지 않고 닫는다.
    if (checked.title === null && (checked.memo ?? "") === initial.memo) {
      onClose("unchanged");
      return;
    }
    // '저장'을 눌렀으면 그 버튼에, 칸에서 Enter를 눌렀으면 그 칸에 커서가 있다.
    const from =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    startTransition(async () => {
      let result: SaveLinkTextResult;
      try {
        result = await saveTitleAndMemo(linkId, title, newMemo);
      } catch (cause) {
        // 로그인 화면이나 동의 화면으로 보내는 것은 오류가 아니다.
        unstable_rethrow(cause);
        // 인터넷이 끊겨 서버에 닿지 못해도 화면이 오류로 바뀌지 않고 저장 실패로 알린다.
        result = { status: "failed" };
      }
      if (result.status === "saved") {
        onClose("saved");
        return;
      }
      if (result.status === "invalid") {
        setProblem(result.problem);
        focusAfterFail.current = (
          result.problem === "memo_too_long" ? memoField : titleField
        ).current;
        return;
      }
      focusAfterFail.current = from;
      onFail("save");
    });
  }

  // 휴지통에 넣는다. 넣으면 줄이 목록에서 사라지므로 칸을 닫는다.
  function trash() {
    if (isPending) return;
    const from =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setIsTrashing(true);
    startTransition(async () => {
      let result: TrashLinkResult;
      try {
        result = await moveToTrash(linkId);
      } catch (cause) {
        // 로그인 화면이나 동의 화면으로 보내는 것은 오류가 아니다.
        unstable_rethrow(cause);
        // 인터넷이 끊겨 서버에 닿지 못해도 화면이 오류로 바뀌지 않고 실패로 알린다.
        result = { status: "failed" };
      }
      if (result.status === "trashed") {
        onClose("trashed");
        return;
      }
      setIsTrashing(false);
      focusAfterFail.current = from;
      onFail("trash");
    });
  }

  return (
    <div
      id={id}
      role="group"
      aria-label={textEditorName(canEditTitle)}
      onKeyDown={(event) => {
        // Esc로 닫는다. 저장하는 동안에는 닫지 않는다.
        if (event.key === "Escape" && !isPending) {
          event.stopPropagation();
          onClose("cancel");
        }
      }}
      className="space-y-3 border-t border-line pt-3"
    >
      {/* 글 확인은 우리 문구로 알리려고 noValidate를 쓴다. 이름(name)이 없어 주소창에 붙지 않는다. */}
      <form noValidate onSubmit={submit} className="space-y-3">
        {canEditTitle ? (
          <div className="space-y-2">
            <label htmlFor={`${id}-title`} className={fieldLabel}>
              제목
            </label>
            <input
              id={`${id}-title`}
              ref={titleField}
              type="text"
              value={newTitle}
              onChange={(event) => {
                setNewTitle(event.target.value);
                if (titleProblem) setProblem(null);
              }}
              maxLength={MAX_TITLE_LENGTH}
              autoComplete="off"
              // 저장하는 동안 글자만 막는다. disabled로 막으면 커서가 사라진다.
              readOnly={isPending}
              aria-invalid={titleProblem}
              aria-describedby={titleProblem ? `${id}-title-error` : undefined}
              className={input}
            />
            {titleProblem && problem && (
              <p id={`${id}-title-error`} role="alert" className={fieldError}>
                {LINK_TEXT_MESSAGES[problem]}
              </p>
            )}
          </div>
        ) : (
          <p className={subText}>YouTube 영상 제목은 YouTube에 있는 그대로 보여 줘요.</p>
        )}
        <div className="space-y-2">
          <label htmlFor={`${id}-memo`} className={fieldLabel}>
            메모
          </label>
          <input
            id={`${id}-memo`}
            ref={memoField}
            type="text"
            value={newMemo}
            onChange={(event) => {
              setNewMemo(event.target.value);
              if (memoProblem) setProblem(null);
            }}
            maxLength={MAX_MEMO_LENGTH}
            autoComplete="off"
            placeholder="왜 모았는지 한 줄로"
            readOnly={isPending}
            aria-invalid={memoProblem}
            aria-describedby={memoProblem ? `${id}-memo-error` : undefined}
            className={input}
          />
          {memoProblem && problem && (
            <p id={`${id}-memo-error`} role="alert" className={fieldError}>
              {LINK_TEXT_MESSAGES[problem]}
            </p>
          )}
        </div>
        {/* '지우기'는 오른쪽 끝에 떼어 두어 '저장'·'취소'와 잘못 누르지 않게 한다. */}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={isPending} className={secondaryButton}>
            {isPending && !isTrashing ? "저장하는 중" : "저장"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => onClose("cancel")}
            className={secondaryButton}
          >
            취소
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={trash}
            className={`ml-auto ${secondaryButton}`}
          >
            {isTrashing ? "지우는 중" : "지우기"}
          </button>
        </div>
      </form>
    </div>
  );
}
