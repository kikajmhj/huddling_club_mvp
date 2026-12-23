// '내 자료' 시안(/drafts/a, /drafts/b)에 쓰는 예시 링크다. 실제 자료는 읽지 않는다.
// 두 시안이 같은 자료를 그려야 레이아웃만 비교할 수 있으므로 한곳에 둔다.

export type SampleLink = {
  id: string;
  title: string;
  url: string;
  // 화면에 보이는 주제 이름. '나누는 중'과 '미분류'도 여기에 쓴다.
  topic: string;
  status: "처리 중" | "완료" | "본문 못 읽음";
  savedOn: string;
};

export const SORTING = "나누는 중";
export const UNSORTED = "미분류";

// 마지막으로 담은 순서(S3: 새로 담은 링크가 맨 위).
// 본문을 아직 못 읽었거나 못 읽은 링크는 제목 자리에 주소가 그대로 보인다(S3, S6).
export const SAMPLE_LINKS: SampleLink[] = [
  {
    id: "1",
    title: "https://example.com/css/grid-layout",
    url: "https://example.com/css/grid-layout",
    topic: SORTING,
    status: "처리 중",
    savedOn: "2026년 12월 23일",
  },
  {
    id: "2",
    title: "당면으로 잡채 만들기",
    url: "https://example.com/recipe/japchae",
    topic: "요리",
    status: "완료",
    savedOn: "2026년 12월 22일",
  },
  {
    id: "3",
    title: "피벗 테이블 만드는 법",
    url: "https://example.com/excel/pivot-table",
    topic: "엑셀",
    status: "완료",
    savedOn: "2026년 12월 21일",
  },
  {
    id: "4",
    title: "https://example.com/settings/emails",
    url: "https://example.com/settings/emails",
    topic: UNSORTED,
    status: "본문 못 읽음",
    savedOn: "2026년 12월 20일",
  },
  {
    id: "5",
    title: "VLOOKUP 함수 모음",
    url: "https://example.com/excel/vlookup?utm_source=newsletter&utm_medium=email",
    topic: "엑셀",
    status: "완료",
    savedOn: "2026년 12월 18일",
  },
  {
    id: "6",
    title: "김치찌개 맛있게 끓이는 법",
    url: "https://example.com/recipe/kimchi-jjigae",
    topic: "요리",
    status: "완료",
    savedOn: "2026년 12월 15일",
  },
  {
    id: "7",
    title: "Next.js 캐시 정리",
    url: "https://example.com/nextjs/caching",
    topic: "개발 공부",
    status: "완료",
    savedOn: "2026년 12월 12일",
  },
  {
    id: "8",
    title: "조건부 서식으로 칸에 색 칠하기",
    url: "https://example.com/excel/conditional-formatting",
    topic: "엑셀",
    status: "완료",
    savedOn: "2026년 12월 10일",
  },
];

export type SampleTopic = { name: string; count: number; canPick: boolean };

// 실제 화면(lib/link-view.ts의 countTopics)과 같은 순서: 보통 주제(많은 순, 이름 순) → 나누는 중 → 미분류.
export function sampleTopics(links: SampleLink[] = SAMPLE_LINKS): SampleTopic[] {
  const counts = new Map<string, number>();
  for (const link of links) counts.set(link.topic, (counts.get(link.topic) ?? 0) + 1);
  const order = (name: string) => [SORTING, UNSORTED].indexOf(name);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count, canPick: name !== SORTING }))
    .sort(
      (a, b) =>
        order(a.name) - order(b.name) ||
        b.count - a.count ||
        a.name.localeCompare(b.name, "ko"),
    );
}
