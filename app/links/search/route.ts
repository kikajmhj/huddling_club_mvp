import type { NextRequest } from "next/server";
import { findUser } from "@/lib/auth";
import { toLinkView } from "@/lib/link-view";
import { type LinkFilter, listLinks, UNSORTED } from "@/lib/links";
import {
  MAX_QUERY_LENGTH,
  type SearchRequest,
  type SearchResponse,
} from "@/lib/search";
import { hasAiConsent } from "@/lib/users";

// 찾기는 글자를 쓸 때마다 부르므로, 한 번에 하나씩만 처리하는 서버 동작 대신 이 주소를 쓴다.
// 검색어가 주소창과 서버 접속 기록에 남지 않도록 POST 요청 본문으로만 받는다.
// 검색어는 DB와 기록 어디에도 남기지 않는다.

const MAX_BODY_LENGTH = 1_000;
// 단어가 이보다 많으면 앞의 것만 쓴다.
const MAX_WORDS = 10;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest): Promise<Response> {
  // 다른 사이트의 화면이 로그인한 사람의 브라우저로 보낸 요청은 받지 않는다.
  if (!isFromThisSite(request)) return reply(403, { error: "forbidden" });
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return reply(415, { error: "json_only" });
  }

  try {
    // 로그인 화면으로 이동시키지 않고 거절한다. 화면이 이 답을 보고 새로 고친다.
    const user = await findUser();
    if (!user) return reply(401, { error: "unauthorized" });
    if (!(await hasAiConsent(user.id))) {
      return reply(403, { error: "no_consent" });
    }

    const text = await request.text();
    if (text.length > MAX_BODY_LENGTH) {
      return reply(413, { error: "too_large" });
    }
    const filter = readFilter(text);
    if (!filter) return reply(400, { error: "bad_request" });

    const links = await listLinks(user.id, filter);
    const body: SearchResponse = { links: links.map(toLinkView) };
    return reply(200, body);
  } catch (cause) {
    // 검색어와 DB 접속 정보가 기록에 남지 않게 오류 번호만 남긴다.
    const errorCode =
      cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
    console.error("링크를 찾지 못함:", errorCode);
    return reply(500, { error: "failed" });
  }
}

// 요청 본문을 확인해 찾는 조건으로 바꾼다. 모양이 틀리면 null이다.
function readFilter(text: string): LinkFilter | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) return null;

  const { query, topic } = body as Partial<SearchRequest>;
  if (typeof query !== "string" || query.length > MAX_QUERY_LENGTH) {
    return null;
  }
  const isTopic =
    topic === null ||
    topic === UNSORTED ||
    (typeof topic === "string" && UUID.test(topic));
  if (!isTopic) return null;

  // 같은 단어를 여러 번 써도 한 번만 찾는다.
  const words = [...new Set(query.trim().split(/\s+/).filter(Boolean))];
  return { words: words.slice(0, MAX_WORDS), topic };
}

// 브라우저는 POST 요청에 어느 사이트에서 보냈는지(Origin)를 붙인다.
// 서버 동작(Server Action)과 같은 방법으로, 받은 주소(Host)와 같을 때만 받는다.
function isFromThisSite(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}

// 개인 자료가 담긴 답이므로 어디에도 저장(캐시)하지 않게 한다.
function reply(status: number, body: object): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
