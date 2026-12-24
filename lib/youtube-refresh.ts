import "server-only";
import { withoutUser } from "./db";
import { clearYoutubeVideo, saveYoutubeVideo } from "./links";
import { fetchYoutubeVideos, VIDEOS_PER_REQUEST } from "./youtube";

// 하루에 다시 받는 최대 개수. 넘는 것은 다음 날 받는다. 이만큼 받아도 YouTube 한도는 10만 쓴다.
const MAX_PER_RUN = 500;

export type RefreshResult = {
  // 다시 받아 고친 링크 수
  refreshed: number;
  // 영상이 지워졌거나 비공개가 되어 제목과 설명을 지운 링크 수
  gone: number;
  // 30일이 넘도록 다시 받지 못해 제목과 설명을 지운 링크 수
  expired: number;
};

type Due = { link_id: string; user_id: string; video_id: string };

// YouTube의 30일 규칙(D20): API로 받은 제목과 설명은 30일이 지나기 전에 다시 받고, 못 받으면 지운다.
// 매일 한 번 부른다. 같은 날 두 번 불려도 결과는 같다.
export async function refreshYoutubeLinks(): Promise<RefreshResult> {
  const due = await withoutUser(
    (sql) => sql<Due[]>`select * from youtube_links_to_refresh(${MAX_PER_RUN})`,
  );

  let refreshed = 0;
  let gone = 0;
  for (let start = 0; start < due.length; start += VIDEOS_PER_REQUEST) {
    const batch = due.slice(start, start + VIDEOS_PER_REQUEST);
    let videos;
    try {
      videos = await fetchYoutubeVideos(batch.map((link) => link.video_id));
    } catch (cause) {
      // 한도를 넘었거나 키가 잘못되었으면 나머지도 실패하므로 멈추고 다음 날 다시 한다.
      console.error("YouTube 정보를 다시 받지 못함:", errorCode(cause));
      break;
    }
    for (const link of batch) {
      const video = videos.get(link.video_id);
      if (video) {
        await saveYoutubeVideo(link.user_id, link.link_id, link.video_id, video);
        refreshed++;
      } else {
        await clearYoutubeVideo(link.user_id, link.link_id);
        gone++;
      }
    }
  }

  // 다시 받기가 모두 끝난 뒤에 지운다. 방금 받은 링크는 지우지 않는다.
  const [{ expired }] = await withoutUser(
    (sql) => sql<{ expired: number }[]>`select expire_youtube_data() as expired`,
  );
  return { refreshed, gone, expired };
}

function errorCode(cause: unknown): unknown {
  return cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
}
