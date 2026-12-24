"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LinkView, TopicCount } from "@/lib/link-view";
import {
  MAX_QUERY_LENGTH,
  SEARCH_PATH,
  type SearchRequest,
  type SearchResponse,
  UNSORTED_TOPIC,
} from "@/lib/search";
import {
  badge,
  badgeOpened,
  badgeOpens,
  card,
  errorBadge,
  fieldLabel,
  input,
  linkTitle,
  number,
  row,
  rowList,
  secondaryButton,
  subText,
  topicButton,
  topicButtonPicked,
} from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import { markLinkOpened, markSearchStart } from "./actions";
import { AddLinkForm } from "./add-link-form";
import {
  type TopicChoice,
  TopicEditor,
  type TopicEditorClose,
} from "./topic-editor";

// 글자를 쓰다가 이만큼 멈추면 찾는다.
const TYPING_PAUSE_MS = 300;

// 주제를 바꾼 결과(S8). 바꿀 때마다 새로 만들어 같은 글이어도 다시 보인다.
type TopicNotice = { done?: string; error?: string };
const TOPIC_CHANGED: TopicNotice = { done: "주제를 바꿨어요." };
const TOPIC_FAILED: TopicNotice = {
  error: "주제를 바꾸지 못했어요. 잠시 뒤에 다시 바꿔 주세요.",
};

// idle: 전체 목록, searching: 찾는 중, found: 결과 있음, empty: 결과 없음, failed: 실패
type Phase = "idle" | "searching" | "found" | "empty" | "failed";

// '내 자료' 화면의 담기 칸, 찾는 칸, 주제, 목록.
// links와 topics는 서버가 그린 전체 목록이다. 찾을 때만 서버에 따로 물어본다.
export function LinkBrowser({
  links,
  topics,
}: {
  links: LinkView[];
  topics: TopicCount[];
}) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  // 아직 찾은 적이 없으면 null. 찾는 동안에는 앞서 찾은 결과를 그대로 보여 준다.
  const [results, setResults] = useState<LinkView[] | null>(null);
  // 이번 찾기에서 '찾기 시작'을 남겼는지. 전체 목록으로 돌아가면 다시 남긴다.
  const started = useRef(false);
  const request = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 주제 바꾸기 칸을 펼친 링크. 한 번에 한 줄만 펼친다(S8).
  const [editing, setEditing] = useState<string | null>(null);
  const [topicNotice, setTopicNotice] = useState<TopicNotice | null>(null);
  // 토스트를 닫았거나 3초가 지난 결과
  const [closedNotice, setClosedNotice] = useState<TopicNotice | null>(null);
  const closeTopicNotice = useCallback(
    () => setClosedNotice(topicNotice),
    [topicNotice],
  );
  const showTopicNotice = topicNotice !== null && topicNotice !== closedNotice;

  const search = useCallback(
    async (nextQuery: string, nextTopic: string | null) => {
      clearTimeout(timer.current);
      // 앞서 보낸 요청의 답이 늦게 와서 새 결과를 덮지 않게 취소한다.
      request.current?.abort();
      request.current = null;

      if (nextQuery.trim() === "" && nextTopic === null) {
        setPhase("idle");
        setResults(null);
        started.current = false;
        return;
      }

      const controller = new AbortController();
      request.current = controller;
      setPhase("searching");
      try {
        // 검색어는 주소창에 넣지 않고 요청 본문에 담는다.
        const body: SearchRequest = { query: nextQuery, topic: nextTopic };
        const response = await fetch(SEARCH_PATH, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
          cache: "no-store",
        });
        if (await needsReload(response)) {
          // 로그인이 끝났거나 동의가 필요하면 새로 고쳐 알맞은 화면으로 보낸다.
          window.location.reload();
          return;
        }
        if (!response.ok) throw new Error(`찾기 실패 ${response.status}`);
        const data: SearchResponse = await response.json();
        if (controller.signal.aborted) return;
        setResults(data.links);
        setPhase(data.links.length > 0 ? "found" : "empty");
      } catch {
        // 인터넷이 끊겼거나 서버가 실패해도 화면은 그대로 두고 실패를 알린다.
        if (controller.signal.aborted) return;
        setPhase("failed");
      }
    },
    [],
  );

  // 화면을 떠나면 기다리던 찾기를 멈춘다.
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      request.current?.abort();
    },
    [],
  );

  // 찾기 시작은 한 번만 남긴다. 기다리지 않고, 기록하지 못해도 찾기는 그대로 된다.
  function markStart() {
    if (started.current) return;
    started.current = true;
    markSearchStart().catch(() => {});
  }

  function changeQuery(value: string) {
    setQuery(value);
    clearTimeout(timer.current);
    if (value.trim() === "" && topic === null) {
      void search(value, null);
      return;
    }
    if (value.trim() !== "") markStart();
    timer.current = setTimeout(() => void search(value, topic), TYPING_PAUSE_MS);
  }

  // 같은 주제를 다시 누르면 주제로 좁히기를 푼다.
  function pickTopic(key: string) {
    const next = topic === key ? null : key;
    setTopic(next);
    if (next !== null) markStart();
    void search(query, next);
  }

  // 단어와 주제를 한 번에 풀고 전체 목록으로 돌아간다.
  const showAll = useCallback(() => {
    setQuery("");
    setTopic(null);
    void search("", null);
  }, [search]);

  const isNarrowed = phase !== "idle";
  const shown = isNarrowed ? (results ?? links) : links;

  // 주제 바꾸기 칸에서 고를 수 있는 기존 주제. 위의 주제 버튼과 같은 순서이고,
  // 링크가 하나도 없는 주제는 위 목록처럼 감춘다. '미분류'와 '나누는 중'은 주제가 아니다.
  const choices: TopicChoice[] = topics
    .filter((item) => item.canPick && item.key !== UNSORTED_TOPIC)
    .map((item) => ({ id: item.key, name: item.label }));

  function finishEditing(reason: TopicEditorClose) {
    setEditing(null);
    if (reason !== "changed") return;
    // 같은 글이어도 다시 보이도록 새로 만든다.
    setTopicNotice({ ...TOPIC_CHANGED });
    // 전체 목록은 서버가 새로 그려 보낸다. 좁혀 본 목록은 서버에 다시 물어 바뀐 주제를 보여 준다.
    if (isNarrowed) void search(query, topic);
  }

  return (
    <>
      <AddLinkForm onSaved={showAll} />
      {links.length === 0 ? (
        // 빈 목록도 목록과 같은 흰 덩어리 안에 안내를 둔다.
        <p className={`${card} text-sub`}>아직 담은 링크가 없어요.</p>
      ) : (
        <>
          {/* 이름(name)이 없어서, 화면이 준비되기 전에 Enter를 눌러도 검색어가 주소창에 붙지 않는다. */}
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              void search(query, topic);
            }}
            className="space-y-2"
          >
            <label htmlFor="search-query" className={fieldLabel}>
              찾기
            </label>
            <input
              id="search-query"
              type="search"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              maxLength={MAX_QUERY_LENGTH}
              autoComplete="off"
              placeholder="기억나는 단어"
              className={input}
            />
          </form>
          <ul aria-label="주제별 개수" className="flex flex-wrap gap-2">
            {topics.map((item) => (
              <li key={item.key} className="min-w-0">
                {item.canPick ? (
                  <button
                    type="button"
                    aria-pressed={topic === item.key}
                    onClick={() => pickTopic(item.key)}
                    // 화면은 한국어 단어를 끊지 않으므로(break-keep), 띄어쓰기 없는 긴 이름은
                    // 넘칠 때만 아무 곳에서나 줄을 바꿔 폰 너비를 넘지 않게 한다(wrap-anywhere).
                    className={
                      topic === item.key ? topicButtonPicked : topicButton
                    }
                  >
                    {item.label} <span className={number}>{item.count}</span>
                  </button>
                ) : (
                  // '나누는 중'은 잠깐 지나가는 상태라 누를 수 없으므로 버튼으로 그리지 않는다.
                  <span className="flex min-h-11 items-center px-1 text-sm text-sub wrap-anywhere">
                    {item.label} <span className={`ml-1 ${number}`}>{item.count}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {/* 전체 목록일 때는 알릴 글이 없으므로 자리를 차지하지 않게 감춘다.
              읽어 주는 칸(role=status)은 화면 읽기 프로그램이 알아듣도록 늘 남겨 둔다. */}
          <div
            className={
              phase === "idle"
                ? "sr-only"
                : "flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
            }
          >
            <p role="status" className={phase === "failed" ? "text-error" : undefined}>
              <StatusText phase={phase} results={results} />
            </p>
            {phase === "failed" && (
              <button
                type="button"
                onClick={() => void search(query, topic)}
                className={secondaryButton}
              >
                다시 찾기
              </button>
            )}
            {isNarrowed && (
              <button
                type="button"
                onClick={showAll}
                className={secondaryButton}
              >
                전체 보기
              </button>
            )}
          </div>
          {/* 찾은 것이 없으면 목록이 비고, 빈 목록은 rowList가 감춘다. */}
          <ul aria-label="링크 목록" className={rowList}>
            {shown.map((link) => (
              <LinkItem
                key={link.id}
                link={link}
                choices={choices}
                isEditing={editing === link.id}
                onToggleEditor={() =>
                  setEditing((current) => (current === link.id ? null : link.id))
                }
                onFinishEditing={finishEditing}
                onEditFailed={() => setTopicNotice({ ...TOPIC_FAILED })}
              />
            ))}
          </ul>
          <Toast
            done={showTopicNotice ? topicNotice.done : undefined}
            error={showTopicNotice ? topicNotice.error : undefined}
            onClose={closeTopicNotice}
          />
        </>
      )}
    </>
  );
}

// 링크 한 줄. 제목 → 주제·상태·담은 날 → 원래 주소 순서로 보인다(한 줄 목록, design.md 5장).
// 주제 배지를 누르면 줄 아래에 주제 바꾸기 칸이 펼쳐진다(S8).
function LinkItem({
  link,
  choices,
  isEditing,
  onToggleEditor,
  onFinishEditing,
  onEditFailed,
}: {
  link: LinkView;
  choices: TopicChoice[];
  isEditing: boolean;
  onToggleEditor: () => void;
  onFinishEditing: (reason: TopicEditorClose) => void;
  onEditFailed: () => void;
}) {
  const topicBadge = useRef<HTMLButtonElement>(null);
  const editorId = `topic-editor-${link.id}`;

  // '열기'를 남긴다. 기다리지 않고, 기록하지 못해도 페이지는 브라우저가 그대로 연다.
  function markOpened() {
    markLinkOpened(link.id).catch(() => {});
  }

  // 칸을 닫으면 커서를 주제 배지로 돌려놓는다.
  function finishEditing(reason: TopicEditorClose) {
    topicBadge.current?.focus();
    onFinishEditing(reason);
  }

  return (
    <li className={row}>
      <p>
        {/* 새 탭에서 원래 페이지를 열고, '내 자료' 화면은 그대로 남긴다.
            noreferrer: 열린 페이지가 이 화면에서 왔다는 것을 알 수 없게 한다. */}
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={markOpened}
          // 가운데 버튼으로 눌러 새 탭에서 연 것도 남긴다.
          onAuxClick={(event) => {
            if (event.button === 1) markOpened();
          }}
          className={linkTitle}
        >
          {link.title}
        </a>
      </p>
      <p className="flex flex-wrap items-center gap-2">
        {/* 배지는 그대로 작게 보이고, 누르는 곳만 위아래로 9px씩 넓혀 44px로 맞춘다.
            넓힌 만큼 바깥 여백을 줄여 줄 높이는 그대로다. */}
        <button
          ref={topicBadge}
          type="button"
          aria-expanded={isEditing}
          aria-controls={isEditing ? editorId : undefined}
          aria-label={`주제 바꾸기, 지금 주제: ${link.topicLabel}`}
          onClick={onToggleEditor}
          className="-my-[9px] max-w-full py-[9px] text-left"
        >
          <span className={`${badge} ${isEditing ? badgeOpened : badgeOpens}`}>
            <span className="sr-only">주제: </span>
            {link.topicLabel}
          </span>
        </button>
        <span className={link.failed ? errorBadge : badge}>
          <span className="sr-only">상태: </span>
          {link.statusLabel}
        </span>
        <span className={subText}>{link.savedOn}에 담음</span>
      </p>
      {/* 원래 주소. 길면 한 줄로 줄이고, 누르면 전체가 골라져 바로 복사할 수 있다. */}
      <p className={`truncate select-all ${subText}`} title={link.address}>
        {link.address}
      </p>
      {isEditing && (
        <TopicEditor
          id={editorId}
          linkId={link.id}
          currentTopicId={link.topicId}
          choices={choices}
          onClose={finishEditing}
          onFail={onEditFailed}
        />
      )}
    </li>
  );
}

// 찾기 상태 글. 찾은 개수는 숫자 모양(굵기 600, 자릿수 폭 맞춤)으로 보인다.
function StatusText({
  phase,
  results,
}: {
  phase: Phase;
  results: LinkView[] | null;
}) {
  switch (phase) {
    case "searching":
      return "찾는 중…";
    case "found":
      return (
        <>
          <span className={number}>{results?.length ?? 0}</span>개 찾았어요.
        </>
      );
    case "empty":
      return "찾는 자료가 없어요.";
    case "failed":
      return "찾지 못했어요. 잠시 뒤에 다시 찾아 주세요.";
    default:
      return null;
  }
}

// 로그인이 끝났거나(401) 동의가 필요하면(403 no_consent) 새로 고쳐야 한다.
// 다른 이유의 403은 새로 고쳐도 같으므로 실패로 보여 준다.
async function needsReload(response: Response): Promise<boolean> {
  if (response.status === 401) return true;
  if (response.status !== 403) return false;
  const body = await response.json().catch(() => null);
  return body?.error === "no_consent";
}
