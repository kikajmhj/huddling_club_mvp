import type { Metadata } from "next";
import {
  badge,
  card,
  errorBadge,
  input,
  linkTitle,
  number,
  pageTitle,
  primaryButton,
  row,
  rowList,
  secondaryButton,
  sectionTitle,
  subText,
  textLink,
  topicButton,
  topicButtonPicked,
} from "@/app/ui/classes";

// 컴포넌트와 '내 자료' 화면을 예시 글로 그려 보는 연습 화면이다. 실제 자료는 읽지 않는다.
// 실제 화면과 같은 클래스(app/ui/classes.ts)를 쓴다. 값의 기준은 docs/design.md다.

export const metadata: Metadata = { title: "디자인 실험실" };

// 실제 화면의 토스트(app/ui/toast.tsx)는 떠 있으므로, 여기서는 같은 모양을 제자리에 그린다.
const toast =
  "flex w-full max-w-[360px] items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm";
const toastError =
  "flex w-full max-w-[360px] items-center justify-between gap-3 rounded-xl border border-error-line bg-white px-4 py-3 text-sm text-error";

const PICKED = [
  ["여백", "보통 · 카드 안쪽 16px, 카드 사이 12px, 구역 사이 24px"],
  ["묶는 방법", "테두리 · 회색 화면 위 흰 카드 + 1px 선 #E0E2E3"],
  ["모서리", "둥글게 · 버튼 12px, 카드 16px, 배지 8px"],
  ["제목 크기", "중간 · 화면 제목 24px, 구역 제목 18px, 본문 16px, 작은 글 14px"],
  ["숫자", "둘레 글자와 같은 크기 · 굵기 600, 자릿수 폭 맞춤"],
  ["주색", "인디고 #5F61EF, 흰 글자 · 핵심 버튼 + 선택된 것의 바탕"],
  ["보조 버튼", "테두리 · 흰 바탕 + 1px 선"],
  ["있음·없음", "진한 칸(#001114) / 빈 칸(1px 선)"],
  ["결과 알림", "아래 토스트 · 성공은 3초 뒤 사라지고, 실패는 닫을 때까지"],
];

const TOPICS = [
  { name: "엑셀", count: 12, picked: true },
  { name: "요리", count: 3, picked: false },
  { name: "기타 글", count: 8, picked: false },
  { name: "미분류", count: 2, picked: false },
];

const WEEK = [
  { day: "월", saved: true },
  { day: "화", saved: true },
  { day: "수", saved: false },
  { day: "목", saved: true },
  { day: "금", saved: false },
  { day: "토", saved: false },
  { day: "일", saved: true },
];

const LINKS = [
  {
    title: "피벗 테이블 만드는 법",
    topic: "엑셀",
    status: "완료",
    failed: false,
    address: "https://example.com/excel/pivot-table",
    savedOn: "2026년 12월 20일",
  },
  {
    title: "VLOOKUP 함수 모음",
    topic: "엑셀",
    status: "본문 못 읽음",
    failed: true,
    address: "https://example.com/excel/vlookup",
    savedOn: "2026년 12월 18일",
  },
];

export default function DesignLabPage() {
  return (
    <main className="space-y-6">
      <header className="space-y-1">
        <h1 className={pageTitle}>디자인 실험실</h1>
        <p className={subText}>
          docs/design.md의 값으로 그렸어요. 맨 아래에 &apos;내 자료&apos;
          화면이 있어요.
        </p>
      </header>

      <section className={card} aria-label="고른 값">
        <dl className="space-y-2 text-sm">
          {PICKED.map(([name, value]) => (
            <div key={name} className="flex gap-3">
              <dt className="w-16 shrink-0 font-semibold">{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>버튼</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={primaryButton}>
            담기
          </button>
          <button type="button" className={secondaryButton}>
            전체 보기
          </button>
          <button type="button" className={primaryButton} disabled>
            담는 중…
          </button>
        </div>
        {/* Luma처럼 화면 너비만큼 긴 큰 버튼 하나로 끝내는 경우 */}
        <button type="button" className={`${primaryButton} w-full`}>
          이 링크 담기
        </button>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>주제 고르기와 숫자</h2>
        <input
          type="search"
          placeholder="기억나는 단어"
          aria-label="찾기"
          className={input}
        />
        <ul className="flex flex-wrap gap-2" aria-label="주제별 개수">
          {TOPICS.map((topic) => (
            <li key={topic.name}>
              <button
                type="button"
                aria-pressed={topic.picked}
                className={topic.picked ? topicButtonPicked : topicButton}
              >
                {topic.name} <span className={number}>{topic.count}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          <span className={number}>12</span>개 찾았어요.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>링크 목록 (한 줄 목록)</h2>
        <ul className={rowList} aria-label="링크 목록 예시">
          <LinkRow link={LINKS[0]} />
          <LinkRow link={LINKS[1]} />
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>표 한 줄</h2>
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="text-sub">
              <tr className="border-b border-line">
                <th className="px-4 py-2 font-medium">제목</th>
                <th className="px-4 py-2 font-medium">주제</th>
                <th className="px-4 py-2 font-medium">담은 날</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-4 py-3 font-semibold">피벗 테이블 만드는 법</td>
                <td className="px-4 py-3">
                  <span className={badge}>엑셀</span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                  12월 20일
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        {/* 있음·없음 한 줄 표. 예시: 이번 주에 링크를 담은 날 */}
        <div className={card}>
          <table className="text-sm">
            <caption className="mb-2 text-left font-semibold">
              이번 주 담은 날 <span className={number}>4</span>일
            </caption>
            <thead>
              <tr>
                {WEEK.map(({ day }) => (
                  <th key={day} className={`w-8 pb-1 font-normal ${subText}`}>
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {WEEK.map(({ day, saved }) => (
                  <td key={day} className="px-0.5">
                    <span
                      className={`block size-7 rounded-lg ${
                        saved ? "bg-ink" : "border border-line"
                      }`}
                    >
                      <span className="sr-only">
                        {day}요일 {saved ? "있음" : "없음"}
                      </span>
                    </span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>배지</h2>
        <p className="flex flex-wrap gap-2">
          <span className={badge}>엑셀</span>
          <span className={badge}>요리</span>
          <span className={badge}>완료</span>
          <span className={badge}>처리 중</span>
          <span className={errorBadge}>본문 못 읽음</span>
          <span className={badge}>미분류</span>
        </p>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>결과 알림(아래 토스트)</h2>
        <p className={subText}>
          실제 화면에서는 아래 가운데에서 16px 떨어져 떠요. 성공은 3초 뒤
          사라지고, 실패는 닫을 때까지 남아요.
        </p>
        <div className="flex flex-col items-center gap-3">
          <div role="status" className={toast}>
            <span>담았어요.</span>
          </div>
          <div role="alert" className={toastError}>
            <span>담지 못했어요. 잠시 뒤에 다시 담아 주세요.</span>
            <button type="button" className={`${secondaryButton} text-sm text-ink`}>
              닫기
            </button>
          </div>
        </div>
      </section>

      <MyLinksScreen />
    </main>
  );
}

// 실제 화면(app/links/link-browser.tsx)의 한 줄과 같은 모양: 제목 → 주제·상태·담은 날 → 원래 주소.
function LinkRow({ link }: { link: (typeof LINKS)[number] }) {
  return (
    <li className={row}>
      <p>
        <a href="#" className={linkTitle}>
          {link.title}
        </a>
      </p>
      <p className="flex flex-wrap items-center gap-2">
        <span className={badge}>{link.topic}</span>
        <span className={link.failed ? errorBadge : badge}>{link.status}</span>
        <span className={subText}>{link.savedOn}에 담음</span>
      </p>
      <p className={`truncate ${subText}`}>{link.address}</p>
    </li>
  );
}

// '내 자료' 화면을 질문 9개를 모두 적용해 그린다. '엑셀'을 눌러 좁힌 뒤 링크를 하나 담은 순간이다.
function MyLinksScreen() {
  return (
    <section className="space-y-3" aria-label="내 자료 화면">
      <h2 className={sectionTitle}>&apos;내 자료&apos; 화면</h2>
      <div className="relative space-y-6 rounded-2xl border border-line bg-page p-4 pb-24">
        <div className="flex items-center justify-between gap-3">
          <h3 className={pageTitle}>내 자료</h3>
          <a href="#" className={`text-sm ${textLink}`}>
            설정
          </a>
        </div>

        <form className="space-y-2">
          <label className="block text-sm font-semibold" htmlFor="lab-url">
            링크 주소
          </label>
          <div className="flex gap-2">
            <input
              id="lab-url"
              type="url"
              placeholder="https://"
              className={input}
            />
            <button type="button" className={primaryButton}>
              담기
            </button>
          </div>
        </form>

        <div className="space-y-3">
          <input
            type="search"
            defaultValue="피벗"
            aria-label="찾기"
            placeholder="기억나는 단어"
            className={input}
          />
          <ul className="flex flex-wrap gap-2" aria-label="주제별 개수">
            {TOPICS.map((topic) => (
              <li key={topic.name}>
                <button
                  type="button"
                  aria-pressed={topic.picked}
                  className={topic.picked ? topicButtonPicked : topicButton}
                >
                  {topic.name} <span className={number}>{topic.count}</span>
                </button>
              </li>
            ))}
            {/* '나누는 중'은 잠깐 지나가는 상태라 누를 수 없다 */}
            <li className="flex min-h-11 items-center px-1 text-sm text-sub">
              나누는 중 <span className={`ml-1 ${number}`}>1</span>
            </li>
          </ul>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm">
              <span className={number}>2</span>개 찾았어요.
            </p>
            <button type="button" className={`${secondaryButton} text-sm text-ink`}>
              전체 보기
            </button>
          </div>
        </div>

        <ul className={rowList} aria-label="링크 목록">
          {LINKS.map((link) => (
            <LinkRow key={link.title} link={link} />
          ))}
        </ul>

        {/* 실제 화면에서는 아래 가운데에 떠 있는 토스트 */}
        <div className="absolute inset-x-4 bottom-4 flex justify-center">
          <div role="status" className={toast}>
            <span>담았어요.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
