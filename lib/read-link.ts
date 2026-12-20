import "server-only";
import { saveReadResult, type ReadResult } from "./links";
import { extractPage, LOGIN_TEXT_MAX_LENGTH } from "./page-text";
import { fetchPublicPage } from "./public-fetch";
import { sortLink } from "./sort-link";

// /blog-intro나 /design-inspiration처럼 글자만 겹치는 주소는 빼고 찾는다.
const LOGIN_ADDRESS =
  /(?<!b)login|(?<![a-z])signin(?!g)|(?<![a-z])(log|sign)[-_]in(?![a-z])|\bsso\b|oauth|authorize\b/i;

// 담은 주소를 한 번 읽어 제목과 본문 글자를 저장하고, 본문이 있으면 주제를 나눈다.
// 실패해도 링크는 그대로 남는다.
export async function readLink(
  userId: string,
  linkId: string,
  address: string,
): Promise<void> {
  try {
    const result = await readPage(address);
    await saveReadResult(userId, linkId, result);
    if (result.status === "failed") return;
    await sortLink(userId, linkId, {
      title: result.title ?? "",
      site: new URL(address).hostname,
      text: result.body,
    });
  } catch (cause) {
    console.error("읽은 결과를 저장하지 못함:", errorCode(cause));
  }
}

async function readPage(address: string): Promise<ReadResult> {
  try {
    const page = await fetchPublicPage(address);
    const { title, text, isLogin } = extractPage(page.bytes, page.contentType);

    // 로그인 화면의 제목과 글자는 담은 페이지의 것이 아니므로 버린다.
    const isShort = text === null || text.length < LOGIN_TEXT_MAX_LENGTH;
    if (isLogin || (isShort && wasSentToLogin(new URL(address), page.url))) {
      return { status: "failed", title: null, body: null };
    }
    if (text === null) return { status: "failed", title, body: null };
    return { status: "done", title, body: text };
  } catch (cause) {
    // 어떤 주소인지는 기록에 남기지 않는다.
    console.error("본문을 읽지 못함:", errorCode(cause));
    return { status: "failed", title: null, body: null };
  }
}

// 다른 주소로 넘어갔는데, 처음에는 없던 로그인 낱말이 생겼으면 로그인 화면으로 보낸 것이다.
function wasSentToLogin(asked: URL, reached: URL): boolean {
  return (
    !LOGIN_ADDRESS.test(asked.host + asked.pathname) &&
    LOGIN_ADDRESS.test(reached.host + reached.pathname)
  );
}

function errorCode(cause: unknown): unknown {
  return cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
}
