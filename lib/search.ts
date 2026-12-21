import type { LinkView } from "./link-view";

// 찾기 화면(link-browser.tsx)과 찾기 서버 주소(app/links/search/route.ts)가 함께 쓰는 약속.
// 화면 코드도 불러오므로 서버 전용 코드를 넣지 않는다.

export const SEARCH_PATH = "/links/search";

// 찾는 칸에 쓸 수 있는 글자 수
export const MAX_QUERY_LENGTH = 100;

// '미분류' 링크만 보고 싶을 때 주제 번호 대신 쓰는 값. lib/links.ts의 UNSORTED와 같다.
export const UNSORTED_TOPIC = "unsorted";

export type SearchRequest = {
  // 찾는 칸의 글자. 빈칸으로 나눈 단어가 모두 들어 있는 링크를 찾는다.
  query: string;
  // 주제 번호, UNSORTED_TOPIC, 또는 null(주제로 좁히지 않음)
  topic: string | null;
};

export type SearchResponse = { links: LinkView[] };
