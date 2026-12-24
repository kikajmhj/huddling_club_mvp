import "server-only";
import { saveReadResult, saveYoutubeVideo, type ReadResult } from "./links";
import { extractPage, LOGIN_TEXT_MAX_LENGTH } from "./page-text";
import { fetchPublicPage } from "./public-fetch";
import { sortLink } from "./sort-link";
import { saveAiTopic } from "./topics";
import { fetchYoutubeVideos, youtubeVideoId } from "./youtube";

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
    const videoId = youtubeVideoId(address);
    if (videoId) {
      await readYoutubeLink(userId, linkId, videoId);
      return;
    }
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

// 한 번에 같이 읽는 링크 수. 방문 기록에서 여러 개를 담았을 때 바깥 사이트와 AI 서버에 한꺼번에 몰리지 않게 한다.
const READ_AT_ONCE = 4;

// 방문 기록에서 한 번에 담은 링크를 몇 개씩 나눠 읽는다(S4).
// readLink가 실패를 스스로 처리하므로 하나가 실패해도 나머지는 계속 읽는다.
export async function readLinks(
  userId: string,
  links: { id: string; url: string }[],
): Promise<void> {
  const queue = [...links];
  const readNext = async () => {
    for (let link = queue.shift(); link; link = queue.shift()) {
      await readLink(userId, link.id, link.url);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(READ_AT_ONCE, queue.length) }, readNext),
  );
}

// YouTube 영상은 YouTube API로 제목과 설명을 받는다(D20).
// YouTube 정책상 API로 받은 정보로 주제를 추측할 수 없으므로 AI에 보내지 않고 바로 '미분류'로 둔다.
async function readYoutubeLink(
  userId: string,
  linkId: string,
  videoId: string,
): Promise<void> {
  let videos;
  try {
    videos = await fetchYoutubeVideos([videoId]);
  } catch (cause) {
    console.error("YouTube 정보를 받지 못함:", errorCode(cause));
  }
  const video = videos?.get(videoId);
  if (!video) {
    // 키가 없거나 YouTube가 거절했거나, 지워졌거나 비공개인 영상이다.
    await saveReadResult(userId, linkId, { status: "failed", title: null, body: null });
    return;
  }
  await saveYoutubeVideo(userId, linkId, videoId, video);
  await saveAiTopic(userId, linkId, null);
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
