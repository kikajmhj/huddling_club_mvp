"use client";

import { unstable_rethrow } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import {
  fieldError,
  fieldLabel,
  input,
  secondaryButton,
  topicButton,
  topicButtonPicked,
} from "@/app/ui/classes";
import {
  checkTopicName,
  MAX_TOPIC_NAME_LENGTH,
  TOPIC_NAME_MESSAGES,
  type TopicNameProblem,
} from "@/lib/topic-name";
import type { ChangeTopicResult } from "./actions";
import { useLinkActions } from "./link-actions";

// 고를 수 있는 기존 주제. 링크가 하나 이상 있는 주제만 보인다(S8).
export type TopicChoice = { id: string; name: string };

// 닫는 까닭. changed: 바꿨다. unchanged: 지금 주제를 골라 그대로 둔다. cancel: 취소했다.
export type TopicEditorClose = "changed" | "unchanged" | "cancel";

// 링크 한 줄 안에서 펼쳐지는 주제 바꾸기 칸(S8).
// 기존 주제를 누르면 바로 바뀌고, 새 주제는 적은 뒤 '바꾸기'를 누른다.
// 저장하지 못하면 onFail을 부르고 칸은 열어 둔다. 이름이 잘못되면 입력칸 바로 아래에 알린다.
export function TopicEditor({
  id,
  linkId,
  currentTopicId,
  choices,
  onClose,
  onFail,
}: {
  id: string;
  linkId: string;
  currentTopicId: string | null;
  choices: TopicChoice[];
  onClose: (reason: TopicEditorClose) => void;
  onFail: () => void;
}) {
  // '내 자료'는 서버에 저장하고, 둘러보기(S15)는 그 화면에만 남긴다.
  const { changeTopic } = useLinkActions();
  const [isPending, startTransition] = useTransition();
  // 누른 기존 주제의 이름. 저장하는 동안 그 주제를 '고름'으로 보여 준다.
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [problem, setProblem] = useState<TopicNameProblem | null>(null);
  const firstChoice = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  // 저장하지 못한 뒤 다시 누를 수 있게 되면 커서를 돌려놓을 곳
  const focusAfterFail = useRef<HTMLElement | null>(null);

  // 펼치면 지금 주제(없으면 첫 주제)에, 기존 주제가 없으면 입력칸에 커서를 둔다.
  const focusIndex = Math.max(
    0,
    choices.findIndex((choice) => choice.id === currentTopicId),
  );
  useEffect(() => {
    (firstChoice.current ?? field.current)?.focus();
  }, []);

  useEffect(() => {
    if (isPending || !focusAfterFail.current) return;
    focusAfterFail.current.focus();
    focusAfterFail.current = null;
  }, [isPending]);

  function save(name: string, from: HTMLElement) {
    startTransition(async () => {
      let result: ChangeTopicResult;
      try {
        result = await changeTopic(linkId, name);
      } catch (cause) {
        // 로그인 화면이나 동의 화면으로 보내는 것은 오류가 아니다.
        unstable_rethrow(cause);
        // 인터넷이 끊겨 서버에 닿지 못해도 화면이 오류로 바뀌지 않고 저장 실패로 알린다.
        result = { status: "failed" };
      }
      if (result.status === "changed" || result.status === "unchanged") {
        onClose(result.status);
        return;
      }
      setPickedName(null);
      focusAfterFail.current = from;
      if (result.status === "invalid" && from === field.current) {
        setProblem(result.problem);
        return;
      }
      onFail();
    });
  }

  function pick(choice: TopicChoice, button: HTMLButtonElement) {
    if (isPending) return;
    // 지금 주제를 다시 누르면 서버에 묻지 않고 그대로 닫는다.
    if (choice.id === currentTopicId) {
      onClose("unchanged");
      return;
    }
    setPickedName(choice.name);
    save(choice.name, button);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || !field.current) return;
    const checked = checkTopicName(newName);
    if (!checked.ok) {
      setProblem(checked.problem);
      field.current.focus();
      return;
    }
    setProblem(null);
    save(checked.name, field.current);
  }

  return (
    <div
      id={id}
      role="group"
      aria-label="주제 바꾸기"
      onKeyDown={(event) => {
        // Esc로 닫는다. 저장하는 동안에는 닫지 않는다.
        if (event.key === "Escape" && !isPending) {
          event.stopPropagation();
          onClose("cancel");
        }
      }}
      className="space-y-3 border-t border-line pt-3"
    >
      {choices.length > 0 && (
        <div className="space-y-2">
          <p id={`${id}-choices`} className={fieldLabel}>
            주제 고르기
          </p>
          <ul aria-labelledby={`${id}-choices`} className="flex flex-wrap gap-2">
            {choices.map((choice, index) => {
              const picked =
                pickedName === null
                  ? choice.id === currentTopicId
                  : choice.name === pickedName;
              return (
                <li key={choice.id} className="min-w-0">
                  <button
                    type="button"
                    ref={index === focusIndex ? firstChoice : undefined}
                    aria-pressed={picked}
                    disabled={isPending}
                    onClick={(event) => pick(choice, event.currentTarget)}
                    className={
                      picked
                        ? topicButtonPicked
                        : `${topicButton} disabled:text-disabled-ink`
                    }
                  >
                    {choice.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {/* 이름 확인은 우리 문구로 알리려고 noValidate를 쓴다. 이름(name)이 없어 주소창에 붙지 않는다. */}
      <form noValidate onSubmit={submit} className="space-y-2">
        <label htmlFor={`${id}-name`} className={fieldLabel}>
          새 주제
        </label>
        <div className="flex gap-2">
          <input
            id={`${id}-name`}
            ref={field}
            type="text"
            value={newName}
            onChange={(event) => {
              setNewName(event.target.value);
              setProblem(null);
            }}
            maxLength={MAX_TOPIC_NAME_LENGTH}
            autoComplete="off"
            // 저장하는 동안 글자만 막는다. disabled로 막으면 커서가 사라진다.
            readOnly={isPending}
            aria-invalid={problem !== null}
            aria-describedby={problem ? `${id}-error` : undefined}
            className={input}
          />
          <button type="submit" disabled={isPending} className={secondaryButton}>
            {isPending && pickedName === null ? "바꾸는 중" : "바꾸기"}
          </button>
        </div>
        {problem && (
          <p id={`${id}-error`} role="alert" className={fieldError}>
            {TOPIC_NAME_MESSAGES[problem]}
          </p>
        )}
      </form>
      <button
        type="button"
        disabled={isPending}
        onClick={() => onClose("cancel")}
        className={secondaryButton}
      >
        취소
      </button>
    </div>
  );
}
