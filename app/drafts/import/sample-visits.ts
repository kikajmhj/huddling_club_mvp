// '방문 기록에서 담기' 시안(/drafts/import/a, /drafts/import/b)에 쓰는 예시 자료다.
// 실제 방문 기록 파일은 읽지 않는다. 실제 화면은 최근 방문 200개를 보여 준다(S4).

export type SampleVisit = {
  id: string;
  title: string;
  url: string;
  visitedAt: string;
  // 이미 '내 자료'에 담은 링크(S5: '담음' 표시, 다시 고를 수 없음)
  saved: boolean;
  // 시안에서 미리 골라 둔 것
  picked: boolean;
};

// 마지막으로 방문한 순서
export const SAMPLE_VISITS: SampleVisit[] = [
  { id: "1", title: "피벗 테이블로 월별 합계 내기", url: "https://example.com/excel/pivot-monthly", visitedAt: "12월 23일 14:05", saved: false, picked: true },
  { id: "2", title: "잡채 황금 레시피", url: "https://example.org/recipe/japchae", visitedAt: "12월 23일 12:40", saved: true, picked: false },
  { id: "3", title: "Next.js 16 캐시 정리", url: "https://example.com/nextjs/cache-16", visitedAt: "12월 23일 11:18", saved: false, picked: true },
  { id: "4", title: "로그인 - 예시 메일", url: "https://example.com/mail/login?continue=https%3A%2F%2Fexample.com%2Fmail%2Finbox", visitedAt: "12월 23일 09:02", saved: false, picked: false },
  { id: "5", title: "CSS Grid 레이아웃 한 번에 정리", url: "https://example.net/css/grid-layout", visitedAt: "12월 22일 22:31", saved: false, picked: false },
  { id: "6", title: "VLOOKUP 대신 XLOOKUP 쓰기", url: "https://example.com/excel/xlookup", visitedAt: "12월 22일 20:15", saved: false, picked: true },
  { id: "7", title: "엑셀 피벗 - 예시 검색", url: "https://example.com/search?q=%EC%97%91%EC%85%80+%ED%94%BC%EB%B2%97", visitedAt: "12월 22일 20:10", saved: false, picked: false },
  { id: "8", title: "김치찌개 맛있게 끓이는 법", url: "https://example.org/recipe/kimchi-jjigae", visitedAt: "12월 22일 18:47", saved: true, picked: false },
];

export const PICKED_COUNT = SAMPLE_VISITS.filter((visit) => visit.picked).length;
// 오늘 담은 개수와 하루 한도(S5, D5: 붙여 넣은 것과 가져온 것을 합쳐 하루 50개)
export const SAVED_TODAY = 12;
export const DAILY_LIMIT = 50;

// 브라우저별 방문 기록 파일 위치(D1-1, Windows에서 확인)
export const HISTORY_PATHS = [
  { browser: "Chrome", path: "%LOCALAPPDATA%\\Google\\Chrome\\User Data\\Default\\History" },
  { browser: "Edge", path: "%LOCALAPPDATA%\\Microsoft\\Edge\\User Data\\Default\\History" },
];

export type ImportView = "before" | "list";

// 주소의 ?state=before 로 '파일 고르기 전'을, 그 밖에는 '목록'을 보여 준다.
export function viewOf(state: string | string[] | undefined): ImportView {
  return state === "before" ? "before" : "list";
}
