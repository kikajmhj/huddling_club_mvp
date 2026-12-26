"use client";

import { unstable_rethrow } from "next/navigation";
import {
  type ChangeEvent,
  type ReactNode,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  badge,
  badgeOpened,
  badgeOpens,
  card,
  fieldError,
  fieldLabel,
  input,
  number,
  primaryButton,
  row,
  rowList,
  secondaryButton,
  sectionTitle,
  subText,
  textLink,
} from "@/app/ui/classes";
import { Toast } from "@/app/ui/toast";
import { displayUrl } from "@/lib/link-url";
import { importVisits, type ImportResponse } from "./actions";
import { readHistoryFile, VISIT_COUNT, type Visit } from "./history-file";
import { historyPathFrom } from "./profile-path";

// 화면 순서는 docs/design.md 6장 '방문 기록에서 담기'(시안 A+B)를 따른다.
// - 파일 고르기 전: 1. 위치 복사 → 2. 파일 고르기 → 3. 고르고 담기(흐리게)를 위에서 아래로 따라간다.
// - 목록: 파일 정보 한 줄, '3. 담을 링크를 골라요', 좁히기 칸, 방문 목록. 고른 개수·오늘 한도·담기 버튼은 화면 아래에 붙인다.
// 방문 기록은 이 화면 안에만 둔다. 서버로는 고른 링크의 주소와 제목만 보낸다(D1-2).

// 브라우저별 방문 기록 파일 위치(D1-1, Windows에서 확인)
const HISTORY_PATHS = [
  { browser: "Chrome", path: "%LOCALAPPDATA%\\Google\\Chrome\\User Data\\Default\\History" },
  { browser: "Edge", path: "%LOCALAPPDATA%\\Microsoft\\Edge\\User Data\\Default\\History" },
];

const FILE_ERRORS = {
  not_history: "방문 기록 파일이 아니에요. 위에서 복사한 위치의 History 파일을 골라 주세요.",
  unreadable: "파일을 읽지 못했어요. 다시 골라 주세요.",
} as const;

const COPY_FAILED = "복사하지 못했어요. 위치 글자를 눌러 골라 복사해 주세요.";
const PROFILE_COPIED = "History 파일 위치를 복사했어요. 파일 이름 칸에 붙여 넣고 Enter를 누르세요.";
const PROFILE_PATH_INVALID = "'프로필 경로' 줄 전체를 붙여 넣어 주세요.";

const SAVE_FAILED = "링크를 담지 못했어요. 잠시 뒤에 다시 담아 주세요.";
const LIMIT_REACHED = "오늘은 더 담을 수 없어요. 내일 다시 담아 주세요.";

// 방문한 때는 다른 날짜처럼 한국 시간으로 보여 준다. 예: 12월 23일 14:05
const VISIT_TIME = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Seoul",
});

const NO_VISITS: Visit[] = [];

type FileState =
  | { phase: "before"; error: keyof typeof FILE_ERRORS | null }
  | { phase: "reading" }
  | { phase: "list"; fileName: string; visits: Visit[] };

type ToastMessage = { done?: string; error?: string };

export function ImportFlow({
  savedKeys,
  savedToday,
  dailyLimit,
}: {
  // 이미 담은 링크의 비교용 주소(S5: '담음' 표시)
  savedKeys: string[];
  // 오늘 새로 담은 개수와 하루 한도(S5, D5)
  savedToday: number;
  dailyLimit: number;
}) {
  const [file, setFile] = useState<FileState>({ phase: "before", error: null });
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [filter, setFilter] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isSaving, startSaving] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const saved = useMemo(() => new Set(savedKeys), [savedKeys]);
  const visits = file.phase === "list" ? file.visits : NO_VISITS;
  const query = filter.trim().toLowerCase();
  const shown = useMemo(
    () =>
      query
        ? visits.filter(
            (visit) => visit.title.toLowerCase().includes(query) || visit.site.includes(query),
          )
        : visits,
    [visits, query],
  );
  // 다른 탭에서 담아 '담음'이 된 링크는 고른 것에서 뺀다.
  const pickedVisits = visits.filter((visit) => picked.has(visit.key) && !saved.has(visit.key));
  const remaining = Math.max(0, dailyLimit - savedToday);

  const chooseFile = () => fileInput.current?.click();

  async function onFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    // 같은 파일을 다시 골라도 읽도록 비워 둔다.
    event.target.value = "";
    if (!chosen) return;
    setFile({ phase: "reading" });
    setPicked(new Set());
    setFilter("");
    const result = await readHistoryFile(chosen);
    setFile(
      result.status === "ok"
        ? { phase: "list", fileName: chosen.name, visits: result.visits }
        : { phase: "before", error: result.status },
    );
  }

  async function copyPath(browser: string, path: string) {
    try {
      await navigator.clipboard.writeText(path);
      setToast({ done: `${browser} 파일 위치를 복사했어요.` });
    } catch {
      setToast({ error: COPY_FAILED });
    }
  }

  // 다른 프로필: 만든 위치를 복사하고 바로 파일 고르기 창을 연다. 사용자는 붙여 넣고 Enter만 누른다.
  // 복사는 금방 끝나서 파일 고르기 창을 여는 데 필요한 '사용자가 누름' 상태가 그대로 남아 있다.
  // 복사하지 못하면 창을 열지 않는다(위치 없이 창만 열리면 찾을 수 없다).
  async function copyAndChoose(path: string) {
    try {
      await navigator.clipboard.writeText(path);
    } catch {
      setToast({ error: COPY_FAILED });
      return;
    }
    setToast({ done: PROFILE_COPIED });
    chooseFile();
  }

  function togglePick(key: string) {
    setPicked((before) => {
      const next = new Set(before);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  function save() {
    const chosen = pickedVisits.map(({ url, title }) => ({ url, title }));
    setToast(null);
    startSaving(async () => {
      let result: ImportResponse;
      try {
        result = await importVisits(chosen);
      } catch (cause) {
        // 로그인 화면이나 동의 화면으로 보내는 것은 오류가 아니다.
        unstable_rethrow(cause);
        // 인터넷이 끊겨 서버에 닿지 못해도 화면이 오류로 바뀌지 않고 실패로 알린다.
        result = { status: "failed" };
      }
      if (result.status === "saved") {
        setPicked(new Set());
        setToast({
          done: savedMessage(result.saved, result.alreadySaved, result.restored),
        });
      } else if (result.status === "over_limit") {
        setToast({ error: overLimitMessage(result.remaining) });
      } else {
        setToast({ error: SAVE_FAILED });
      }
    });
  }

  return (
    <>
      <input ref={fileInput} type="file" className="hidden" onChange={onFileChosen} />

      {file.phase !== "list" ? (
        <BeforeFile
          reading={file.phase === "reading"}
          error={file.phase === "before" ? file.error : null}
          onChoose={chooseFile}
          onCopy={copyPath}
          onCopyAndChoose={copyAndChoose}
        />
      ) : (
        <>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className={`wrap-anywhere ${subText}`}>
                {file.fileName} · 최근 방문 <span className={number}>{visits.length}</span>개
              </p>
              <button type="button" onClick={chooseFile} className={secondaryButton}>
                다른 파일 고르기
              </button>
            </div>
            <OtherProfileToggle onCopyAndChoose={copyAndChoose} />
          </div>

          <section aria-labelledby="import-step-3" className="space-y-3">
            <h2 id="import-step-3" className={sectionTitle}>
              3. 담을 링크를 골라요
            </h2>
            <div className="space-y-2">
              <label htmlFor="visit-filter" className={fieldLabel}>
                제목이나 사이트로 좁히기
              </label>
              <input
                id="visit-filter"
                type="search"
                autoComplete="off"
                placeholder="예: 엑셀, example.com"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className={input}
              />
            </div>
            {shown.length === 0 && (
              <p className={`${card} text-sub`}>
                {visits.length === 0
                  ? "담을 수 있는 방문 기록이 없어요."
                  : "맞는 방문 기록이 없어요."}
              </p>
            )}
            <ul aria-label="최근 방문 목록" className={rowList}>
              {shown.map((visit) => {
                const isSaved = saved.has(visit.key);
                const isPicked = picked.has(visit.key) && !isSaved;
                return (
                  <VisitRow
                    key={visit.key}
                    visit={visit}
                    isSaved={isSaved}
                    isPicked={isPicked}
                    // 한도에 닿으면 더 고를 수 없다(S5).
                    canPick={!isSaved && (isPicked || remaining > 0)}
                    onToggle={togglePick}
                  />
                );
              })}
            </ul>
          </section>

          {/* 아래에 붙은 담기 바가 마지막 줄을 가리지 않게, 같은 높이의 빈 자리를 둔다. */}
          <div aria-hidden="true" className="invisible py-4">
            <div className="h-11" />
          </div>
        </>
      )}

      {/* 화면에 떠 있는 것은 맨 끝의 한 묶음에 둔다. main의 구역 사이 여백(24px)이 붙으면 화면 아래에서 떠 버린다. */}
      <div>
        {file.phase === "list" && (
          <SaveBar
            pickedCount={pickedVisits.length}
            savedToday={savedToday}
            dailyLimit={dailyLimit}
            remaining={remaining}
            isSaving={isSaving}
            onSave={save}
          />
        )}
        <Toast
          done={toast?.done}
          error={toast?.error}
          onClose={closeToast}
          aboveBar={file.phase === "list"}
        />
      </div>
    </>
  );
}

// 파일 고르기 전, 읽는 중, 방문 기록 파일이 아님, 읽지 못함
function BeforeFile({
  reading,
  error,
  onChoose,
  onCopy,
  onCopyAndChoose,
}: {
  reading: boolean;
  error: keyof typeof FILE_ERRORS | null;
  onChoose: () => void;
  onCopy: (browser: string, path: string) => void;
  onCopyAndChoose: (path: string) => void;
}) {
  return (
    <>
      <section aria-labelledby="import-step-1" className="space-y-3">
        <h2 id="import-step-1" className={sectionTitle}>
          1. 방문 기록 파일 위치를 복사해요
        </h2>
        <p className={subText}>
          쓰는 브라우저의 위치를 복사해 두세요. 다음 단계의 파일 고르기 창에서 &apos;파일 이름&apos;
          칸에 붙여 넣고 Enter를 누르면 바로 열려요.
        </p>
        <ul aria-label="방문 기록 파일 위치" className={rowList}>
          {HISTORY_PATHS.map(({ browser, path }) => (
            <li key={browser} className={row}>
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold">{browser}</p>
                <button
                  type="button"
                  onClick={() => onCopy(browser, path)}
                  aria-label={`${browser} 파일 위치 복사`}
                  className={secondaryButton}
                >
                  복사
                </button>
              </div>
              <p className={`select-all wrap-anywhere ${subText}`}>{path}</p>
            </li>
          ))}
          <li className={row}>
            <p className="font-semibold">다른 프로필</p>
            <OtherProfilePath disabled={reading} onCopyAndChoose={onCopyAndChoose} />
          </li>
        </ul>
      </section>

      <section aria-labelledby="import-step-2" className="space-y-3">
        <h2 id="import-step-2" className={sectionTitle}>
          2. 파일을 골라요
        </h2>
        <p className={subText}>
          파일은 이 브라우저 안에서만 읽고 서버로 보내지 않아요. 고른 링크만 담겨요.
        </p>
        <button
          type="button"
          onClick={onChoose}
          disabled={reading}
          aria-describedby={error ? "import-file-error" : undefined}
          className={`${primaryButton} w-full`}
        >
          {reading ? "읽는 중…" : "방문 기록 파일 고르기"}
        </button>
        {error && (
          <p id="import-file-error" role="alert" className={fieldError}>
            {FILE_ERRORS[error]}
          </p>
        )}
      </section>

      <section aria-labelledby="import-step-3" className="space-y-3">
        <h2 id="import-step-3" className={`${sectionTitle} text-sub`}>
          3. 담을 링크를 골라요
        </h2>
        <p className={subText}>파일을 고르면 최근 방문 {VISIT_COUNT}개가 여기에 보여요.</p>
      </section>
    </>
  );
}

// 방문 링크 한 줄. 줄 전체를 눌러 고른다. 이미 담은 링크는 '담음'이 붙고 고를 수 없다(S5).
// 선택 칸은 브라우저 기본 칸에 주색만 입힌다. 체크 모양이 있어 색을 못 봐도 알 수 있다.
function VisitRow({
  visit,
  isSaved,
  isPicked,
  canPick,
  onToggle,
}: {
  visit: Visit;
  isSaved: boolean;
  isPicked: boolean;
  canPick: boolean;
  onToggle: (key: string) => void;
}) {
  const address = displayUrl(visit.url);
  return (
    <li>
      <label className={`flex items-center gap-3 p-4 ${canPick ? "cursor-pointer" : ""}`}>
        <input
          type="checkbox"
          checked={isPicked}
          disabled={!canPick}
          onChange={() => onToggle(visit.key)}
          className="shrink-0 accent-primary"
        />
        <span className="min-w-0 flex-1 space-y-2">
          <span className="block font-semibold wrap-anywhere">{visit.title || address}</span>
          <span className="flex flex-wrap items-center gap-2">
            {isSaved && <span className={badge}>담음</span>}
            <span className={subText}>{VISIT_TIME.format(visit.visitedAt)} 방문</span>
          </span>
          <span className={`block truncate ${subText}`} title={address}>
            {address}
          </span>
        </span>
      </label>
    </li>
  );
}

// 화면 아래에 붙은 담기 바. 고른 개수, 오늘 한도, 담기 버튼(핵심 버튼)
// 상태는 한도 안 / 고른 개수가 남은 개수보다 많음 / 한도에 닿음(S5)
function SaveBar({
  pickedCount,
  savedToday,
  dailyLimit,
  remaining,
  isSaving,
  onSave,
}: {
  pickedCount: number;
  savedToday: number;
  dailyLimit: number;
  remaining: number;
  isSaving: boolean;
  onSave: () => void;
}) {
  let message: ReactNode;
  let isOver = true;
  if (remaining === 0) {
    message = LIMIT_REACHED;
  } else if (pickedCount > remaining) {
    message = (
      <>
        <span className={number}>{pickedCount}</span>개 고름 · 오늘은{" "}
        <span className={number}>{remaining}</span>개만 더 담을 수 있어요
      </>
    );
  } else {
    isOver = false;
    message = (
      <>
        <span className={number}>{pickedCount}</span>개 고름 · 오늘{" "}
        <span className={number}>{dailyLimit}</span>개 중{" "}
        <span className={number}>{savedToday}</span>개 담음
      </>
    );
  }

  let label = "담기";
  if (isSaving) label = "담는 중";
  else if (pickedCount > 0) label = `고른 ${pickedCount}개 담기`;

  return (
    <div className="fixed inset-x-0 bottom-0 border-t border-line bg-white">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3 p-4">
        <p aria-live="polite" className={`text-sm ${isOver ? "text-error" : ""}`}>
          {message}
        </p>
        <button
          type="button"
          onClick={onSave}
          disabled={isSaving || isOver || pickedCount === 0}
          className={primaryButton}
        >
          {label}
        </button>
      </div>
    </div>
  );
}

// 다른 프로필(D1-1): 브라우저의 '프로필 경로'를 붙여 넣으면 끝에 History를 붙인 위치를 보여 주고,
// '복사하고 파일 고르기'로 복사와 파일 고르기 창 열기를 한 번에 한다.
// 경로에는 PC 사용자 이름이 들어 있어서 이 화면 안에서만 쓰고 서버로 보내지 않는다.
// chrome://version은 웹 페이지가 열 수 없어서, 한 번 누르면 전체가 골라지게만 한다.
function OtherProfilePath({
  disabled = false,
  onCopyAndChoose,
}: {
  disabled?: boolean;
  onCopyAndChoose: (path: string) => void;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [pasted, setPasted] = useState("");
  const [invalid, setInvalid] = useState(false);
  const path = historyPathFrom(pasted);

  function copyAndChoose() {
    if (!path) {
      setInvalid(true);
      field.current?.focus();
      return;
    }
    onCopyAndChoose(path);
  }

  return (
    <>
      <p className={subText}>
        주소창에 <span className="select-all font-semibold">chrome://version</span>(Edge는{" "}
        <span className="select-all font-semibold">edge://version</span>)을 입력해
        &apos;프로필 경로&apos;를 복사해 붙여 넣으세요.
      </p>
      <label htmlFor={`${id}-path`} className={fieldLabel}>
        프로필 경로
      </label>
      <input
        ref={field}
        id={`${id}-path`}
        type="text"
        value={pasted}
        onChange={(event) => {
          setPasted(event.target.value);
          setInvalid(false);
        }}
        placeholder="예: …\User Data\Profile 1"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className={input}
      />
      {invalid && (
        <p id={`${id}-error`} role="alert" className={fieldError}>
          {PROFILE_PATH_INVALID}
        </p>
      )}
      {path && <p className={`select-all wrap-anywhere ${subText}`}>{path}</p>}
      <button
        type="button"
        onClick={copyAndChoose}
        disabled={disabled}
        className={secondaryButton}
      >
        복사하고 파일 고르기
      </button>
    </>
  );
}

// 목록 화면: 먼저 Default로 담아 본 뒤, 다른 프로필의 기록도 담으려는 사람에게 같은 칸을 펼쳐 준다.
function OtherProfileToggle({ onCopyAndChoose }: { onCopyAndChoose: (path: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className={subText}>
        다른 프로필도 쓰면{" "}
        <button
          type="button"
          onClick={() => setOpen((before) => !before)}
          aria-expanded={open}
          aria-controls={`${id}-box`}
          className={`inline-flex min-h-11 items-center text-ink ${textLink} ${open ? badgeOpened : badgeOpens}`}
        >
          프로필 경로로 위치 만들기
        </button>
      </p>
      {open && (
        <div id={`${id}-box`} className={`${card} space-y-2`}>
          <OtherProfilePath onCopyAndChoose={onCopyAndChoose} />
        </div>
      )}
    </>
  );
}

// 새로 담은 것, 휴지통에서 되살린 것(S12), 이미 모아 둔 것 순서로 있는 것만 알린다.
function savedMessage(saved: number, alreadySaved: number, restored: number): string {
  const parts: string[] = [];
  if (saved > 0) parts.push(`${saved}개를 담았어요.`);
  if (restored > 0) {
    parts.push(
      saved > 0
        ? `${restored}개는 휴지통에 있던 링크라 되살렸어요.`
        : `휴지통에 있던 링크 ${restored}개를 되살렸어요.`,
    );
  }
  if (alreadySaved > 0) {
    parts.push(
      parts.length > 0
        ? `${alreadySaved}개는 이미 모아 둔 링크라 맨 위로 올렸어요.`
        : "이미 모아 둔 링크예요. 목록 맨 위로 올렸어요.",
    );
  }
  return parts.join(" ");
}

function overLimitMessage(remaining: number): string {
  if (remaining === 0) return LIMIT_REACHED;
  return `오늘은 ${remaining}개만 더 담을 수 있어요. 고른 링크를 줄여 주세요.`;
}
