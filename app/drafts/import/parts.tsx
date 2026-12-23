import Link from "next/link";
import {
  badge,
  fieldLabel,
  input,
  number,
  pageTitle,
  primaryButton,
  row,
  rowList,
  secondaryButton,
  sectionTitle,
  subText,
  textLink,
} from "@/app/ui/classes";
import {
  DAILY_LIMIT,
  HISTORY_PATHS,
  PICKED_COUNT,
  SAMPLE_VISITS,
  SAVED_TODAY,
  type ImportView,
  type SampleVisit,
} from "./sample-visits";

// '방문 기록에서 담기' 시안 A, B, A+B가 함께 쓰는 조각. 같은 조각을 써야 레이아웃만 비교할 수 있다.

// 시안 맨 위의 작은 줄: 지금 보는 시안과 상태를 알리고 오가게 한다.
export function ImportNav({ current, view }: { current: "a" | "b" | "ab"; view: ImportView }) {
  const query = view === "before" ? "?state=before" : "";
  const item = (isHere: boolean, label: string, href: string) =>
    isHere ? (
      <span aria-current="page" className="font-semibold text-ink">
        {label}
      </span>
    ) : (
      <Link href={href} className={textLink}>
        {label}
      </Link>
    );
  return (
    <nav aria-label="시안" className={`flex flex-wrap gap-x-4 gap-y-2 ${subText}`}>
      <span>예시 자료 · 방문 기록 시안</span>
      {item(current === "a", "A", `/drafts/import/a${query}`)}
      {item(current === "b", "B", `/drafts/import/b${query}`)}
      {item(current === "ab", "A+B", `/drafts/import/ab${query}`)}
      <span>· 상태</span>
      {item(view === "before", "파일 고르기 전", `/drafts/import/${current}?state=before`)}
      {item(view === "list", "목록", `/drafts/import/${current}`)}
    </nav>
  );
}

// 화면 머리: 제목과 '내 자료'로 돌아가는 링크
export function ImportHeader() {
  return (
    <header className="flex items-center justify-between gap-3">
      <h1 className={pageTitle}>방문 기록에서 담기</h1>
      <Link href="/links" className={`text-sm ${textLink}`}>
        내 자료
      </Link>
    </header>
  );
}

// 브라우저별 파일 위치와 복사 버튼(D1-2). 시안이라 눌러도 복사되지 않는다.
export function HistoryPaths() {
  return (
    <ul aria-label="방문 기록 파일 위치" className={rowList}>
      {HISTORY_PATHS.map((item) => (
        <li key={item.browser} className={row}>
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">{item.browser}</p>
            <button type="button" className={secondaryButton}>
              복사
            </button>
          </div>
          <p className={`select-all wrap-anywhere ${subText}`}>{item.path}</p>
        </li>
      ))}
    </ul>
  );
}

// 파일 고르기 버튼. 고른 파일은 브라우저 안에서만 읽는다(D1-2). 시안이라 골라도 읽지 않는다.
export function FilePicker({ className, label }: { className: string; label: string }) {
  return (
    <label className={`inline-flex cursor-pointer items-center justify-center ${className}`}>
      {label}
      <input type="file" className="sr-only" />
    </label>
  );
}

// 제목이나 사이트로 좁히는 칸(S5)
export function VisitFilter() {
  return (
    <div className="space-y-2">
      <label htmlFor="visit-filter" className={fieldLabel}>
        제목이나 사이트로 좁히기
      </label>
      <input
        id="visit-filter"
        type="search"
        autoComplete="off"
        placeholder="예: 엑셀, example.com"
        className={input}
      />
    </div>
  );
}

// 방문 링크 목록(한 줄 목록). 줄 전체를 눌러 고른다. 이미 담은 링크는 '담음'이 붙고 고를 수 없다(S5).
// 선택 칸은 브라우저 기본 칸에 주색(accent-primary)만 입힌다. 체크 모양이 있어 색을 못 봐도 알 수 있다.
export function VisitRows({ visits }: { visits: SampleVisit[] }) {
  return (
    <ul aria-label="최근 방문 목록" className={rowList}>
      {visits.map((visit) => (
        <li key={visit.id}>
          <label
            className={`flex items-center gap-3 p-4 ${visit.saved ? "" : "cursor-pointer"}`}
          >
            <input
              type="checkbox"
              defaultChecked={visit.picked}
              disabled={visit.saved}
              className="shrink-0 accent-primary"
            />
            <span className="min-w-0 flex-1 space-y-2">
              <span className="block font-semibold wrap-anywhere">{visit.title}</span>
              <span className="flex flex-wrap items-center gap-2">
                {visit.saved && <span className={badge}>담음</span>}
                <span className={subText}>{visit.visitedAt} 방문</span>
              </span>
              <span className={`block truncate ${subText}`} title={visit.url}>
                {visit.url}
              </span>
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

// 시안 A의 '파일 고르기 전': 1. 위치 복사 → 2. 파일 고르기 → 3. 고르고 담기(아직 흐리게)를 위에서 아래로 따라간다.
export function StepsBeforeFile() {
  return (
    <>
      <section aria-labelledby="step-1" className="space-y-3">
        <h2 id="step-1" className={sectionTitle}>
          1. 방문 기록 파일 위치를 복사해요
        </h2>
        <p className={subText}>
          쓰는 브라우저의 위치를 복사해 두세요. 다음 단계의 파일 고르기 창에서 주소 칸에 붙여
          넣으면 바로 열려요.
        </p>
        <HistoryPaths />
      </section>

      <section aria-labelledby="step-2" className="space-y-3">
        <h2 id="step-2" className={sectionTitle}>
          2. 파일을 골라요
        </h2>
        <p className={subText}>
          파일은 이 브라우저 안에서만 읽고 서버로 보내지 않아요. 고른 링크만 담겨요.
        </p>
        <FilePicker className={`${primaryButton} w-full`} label="방문 기록 파일 고르기" />
      </section>

      <section aria-labelledby="step-3" className="space-y-3">
        <h2 id="step-3" className={`${sectionTitle} text-sub`}>
          3. 담을 링크를 골라요
        </h2>
        <p className={subText}>파일을 고르면 최근 방문 200개가 여기에 보여요.</p>
      </section>
    </>
  );
}

// 시안 B의 '목록': 파일 정보 한 줄, 좁히기 칸, 목록, 화면 아래에 붙은 담기 바.
// 목록이 200개라 어디까지 내려가도 바로 담을 수 있게 고른 개수·오늘 한도·담기 버튼을 아래에 붙여 둔다.
// stepTitle을 켜면 '파일 고르기 전'의 단계 번호를 이어 '3. 담을 링크를 골라요' 아래에 좁히기 칸과 목록을 둔다(시안 A+B).
export function ListWithBottomBar({ stepTitle = false }: { stepTitle?: boolean }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={subText}>
          History · 최근 방문 <span className={number}>200</span>개
        </p>
        <FilePicker className={secondaryButton} label="다른 파일 고르기" />
      </div>
      {stepTitle ? (
        <section aria-labelledby="step-3" className="space-y-3">
          <h2 id="step-3" className={sectionTitle}>
            3. 담을 링크를 골라요
          </h2>
          <VisitFilter />
          <VisitRows visits={SAMPLE_VISITS} />
        </section>
      ) : (
        <>
          <VisitFilter />
          <VisitRows visits={SAMPLE_VISITS} />
        </>
      )}

      {/* 아래에 붙은 담기 바가 마지막 줄을 가리지 않게, 같은 높이의 빈 자리를 둔다. */}
      <div aria-hidden="true" className="invisible py-4">
        <div className="h-11" />
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 p-4">
          <p className="text-sm">
            <span className={number}>{PICKED_COUNT}</span>개 고름 · 오늘{" "}
            <span className={number}>{DAILY_LIMIT}</span>개 중{" "}
            <span className={number}>{SAVED_TODAY}</span>개 담음
          </p>
          <button type="button" className={primaryButton}>
            고른 {PICKED_COUNT}개 담기
          </button>
        </div>
      </div>
    </>
  );
}
