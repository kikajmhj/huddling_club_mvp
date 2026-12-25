import type { LinkView } from "./link-view";

// 찾기 화면(link-browser.tsx, link-actions.tsx)과 찾기 서버 주소(app/links/search/route.ts)가 함께 쓰는 약속.
// 화면 코드도 불러오므로 서버 전용 코드를 넣지 않는다.

export const SEARCH_PATH = "/links/search";

// 찾는 칸에 쓸 수 있는 글자 수
export const MAX_QUERY_LENGTH = 100;

// 단어가 이보다 많으면 앞의 것만 쓴다.
const MAX_WORDS = 10;

// 찾는 칸의 글자를 빈칸으로 나눈 단어들. 같은 단어를 여러 번 써도 한 번만 찾는다.
// 찾기 서버 주소와 둘러보기(S15, 브라우저 안에서 찾음)가 같은 규칙을 쓴다.
export function toSearchWords(query: string): string[] {
  const words = [...new Set(query.trim().split(/\s+/).filter(Boolean))];
  return words.slice(0, MAX_WORDS);
}

// '미분류' 링크만 보고 싶을 때 주제 번호 대신 쓰는 값. lib/links.ts의 UNSORTED와 같다.
export const UNSORTED_TOPIC = "unsorted";

export type SearchRequest = {
  // 찾는 칸의 글자. 빈칸으로 나눈 단어가 모두 들어 있는 링크를 찾는다.
  query: string;
  // 주제 번호, UNSORTED_TOPIC, 또는 null(주제로 좁히지 않음)
  topic: string | null;
};

export type SearchResponse = { links: LinkView[] };
