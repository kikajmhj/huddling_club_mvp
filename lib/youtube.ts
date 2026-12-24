import "server-only";
import { getYoutubeApiKey } from "./env";

// YouTube 영상은 페이지를 읽지 않고 YouTube Data API로 제목과 설명을 받는다(D20).
// 페이지는 화면을 브라우저에서 그려서, 서버가 읽으면 제목도 본문도 비어 있다.

const API_URL = "https://www.googleapis.com/youtube/v3/videos";
// 한 번에 물을 수 있는 영상 수. YouTube가 정한 최대이고, 몇 개를 묻든 한도는 1만 쓴다.
export const VIDEOS_PER_REQUEST = 50;
const TIMEOUT_MS = 10_000;
// DB의 links.body 길이 제한과 같은 값이다.
const BODY_MAX_LENGTH = 50_000;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
// 영상 번호가 주소의 경로 두 번째 칸에 오는 경우. 예: /shorts/번호
const ID_IN_PATH = new Set(["shorts", "live", "embed", "v"]);

export type YoutubeVideo = {
  // YouTube에 있는 그대로의 제목. 고치지 않고 보여 준다(YouTube 정책).
  title: string;
  // 찾기에만 쓰는 글: 채널 이름, 설명, 태그
  body: string;
};

type ApiItem = {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
    tags?: string[];
  };
};

// YouTube 영상 주소면 영상 번호를, 아니면 null을 돌려준다.
// 예: youtube.com/watch?v=번호, youtu.be/번호, youtube.com/shorts/번호
export function youtubeVideoId(address: string): string | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  const [, first, second] = url.pathname.split("/");

  let id: string | null | undefined = null;
  if (host === "youtu.be") {
    id = first;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (first === "watch") id = url.searchParams.get("v");
    else if (ID_IN_PATH.has(first)) id = second;
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

// 영상 번호로 제목과 설명을 받는다. 지워졌거나 비공개인 영상은 결과에 없다.
// API 키가 없거나 YouTube가 거절하면 오류를 던진다. 키와 영상 번호는 기록에 남기지 않는다.
export async function fetchYoutubeVideos(
  ids: string[],
): Promise<Map<string, YoutubeVideo>> {
  const url = new URL(API_URL);
  url.searchParams.set("part", "snippet");
  url.searchParams.set("id", ids.join(","));
  url.searchParams.set(
    "fields",
    "items(id,snippet(title,description,channelTitle,tags))",
  );

  // 키는 주소가 아니라 머리글에 실어 보낸다. 주소에 넣으면 기록에 남을 수 있다.
  const response = await fetch(url, {
    headers: { "x-goog-api-key": getYoutubeApiKey() },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw Object.assign(new Error("YouTube API가 거절함"), {
      code: `YOUTUBE_${response.status}`,
    });
  }

  const { items = [] } = (await response.json()) as { items?: ApiItem[] };
  const videos = new Map<string, YoutubeVideo>();
  for (const item of items) {
    const video = toVideo(item);
    if (video) videos.set(item.id, video);
  }
  return videos;
}

function toVideo({ snippet }: ApiItem): YoutubeVideo | null {
  const title = clean(snippet?.title ?? "");
  if (!title) return null;
  const body = [snippet?.channelTitle, snippet?.description, snippet?.tags?.join(" ")]
    .map((part) => clean(part ?? ""))
    .filter(Boolean)
    .join("\n")
    .slice(0, BODY_MAX_LENGTH);
  return { title, body };
}

// DB에 넣을 수 없는 글자(\0)를 빼고 앞뒤 빈칸을 지운다.
function clean(text: string): string {
  return text.replaceAll("\0", "").trim();
}
