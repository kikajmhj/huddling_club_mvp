import "server-only";
import { withoutUser } from "./db";
import {
  clearYoutubeVideo,
  markClearedYoutubeForRefetch,
  refetchYoutubeLater,
  type RestoredLink,
  saveYoutubeVideo,
} from "./links";
import { fetchYoutubeVideos, VIDEOS_PER_REQUEST, youtubeVideoId } from "./youtube";

// 하루에 다시 받는 최대 개수. 넘는 것은 다음 날 받는다. 이만큼 받아도 YouTube 한도는 10만 쓴다.
const MAX_PER_RUN = 500;

export type RefreshResult = {
  // 다시 받아 고친 링크 수
  refreshed: number;
  // 영상이 지워졌거나 비공개가 되어 제목과 설명을 지운 링크 수
  gone: number;
  // 30일이 넘도록 다시 받지 못해 제목과 설명을 지운 링크 수
  expired: number;
  // 휴지통에 들어간 지 4일이 지나 제목과 설명을 지운 링크 수(S12)
  trashed: number;
  // 탈퇴한 지 4일이 지나 제목과 설명을 지운 링크 수(S13)
  withdrawn: number;
};

type Due = { link_id: string; user_id: string; video_id: string };

// YouTube의 30일 규칙(D20): API로 받은 제목과 설명은 30일이 지나기 전에 다시 받고, 못 받으면 지운다.
// 7일 규칙(D20): 휴지통에 넣은 링크와 탈퇴한 사람의 링크는 제목과 설명을 7일 안에 지운다.
// 휴지통의 링크와 탈퇴한 사람의 링크는 다시 받지 않는다.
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
  const [{ trashed }] = await withoutUser(
    (sql) => sql<{ trashed: number }[]>`select clear_trashed_youtube_data() as trashed`,
  );
  const [{ withdrawn }] = await withoutUser(
    (sql) =>
      sql<{ withdrawn: number }[]>`select clear_withdrawn_youtube_data() as withdrawn`,
  );
  return { refreshed, gone, expired, trashed, withdrawn };
}

// 휴지통에서 되살린 YouTube 링크는 제목과 설명을 다시 받는다(S12, D20).
// 휴지통에 4일 넘게 있었으면 지워졌으므로, 다시 받아야 원래 제목이 보인다.
// 지워지지 않았어도 받은 때를 새로 한다. YouTube 링크가 아니면 아무것도 하지 않는다.
// 영상이 지워졌거나 비공개가 되었으면 그대로 둔다. 매일 작업이 정리한다.
// 받지 못해도(키가 없거나 한도를 넘음) 되살리기는 끝난 것이므로 오류를 던지지 않는다.
export async function refetchRestoredYoutube(
  userId: string,
  links: RestoredLink[],
): Promise<void> {
  const targets = links.flatMap((link) => {
    const videoId = youtubeVideoId(link.url);
    return videoId ? [{ id: link.id, videoId }] : [];
  });
  for (let start = 0; start < targets.length; start += VIDEOS_PER_REQUEST) {
    const batch = targets.slice(start, start + VIDEOS_PER_REQUEST);
    try {
      let videos;
      try {
        videos = await fetchYoutubeVideos(batch.map((link) => link.videoId));
      } catch (cause) {
        console.error("되살린 YouTube 정보를 받지 못함:", errorCode(cause));
        // 지워진 것은 다음 매일 작업이 받는다.
        await refetchYoutubeLater(userId, batch.map((link) => link.id));
        continue;
      }
      for (const link of batch) {
        const video = videos.get(link.videoId);
        if (video) await saveYoutubeVideo(userId, link.id, link.videoId, video);
      }
    } catch (cause) {
      console.error("되살린 YouTube 정보를 저장하지 못함:", errorCode(cause));
    }
  }
}

// 되살린 계정(S13)의 YouTube 링크 가운데 탈퇴한 동안 제목과 설명을 지운 것을 다시 받는다(D20).
// 목록 맨 위의 한 묶음은 바로 받고, 나머지는 다음 매일 작업이 받는다.
// 받지 못해도 되살리기는 끝난 것이므로 오류를 던지지 않는다.
export async function refetchClearedYoutube(userId: string): Promise<void> {
  let cleared: RestoredLink[];
  try {
    cleared = await markClearedYoutubeForRefetch(userId);
  } catch (cause) {
    console.error("되살린 계정의 YouTube 링크를 표시하지 못함:", errorCode(cause));
    return;
  }
  await refetchRestoredYoutube(userId, cleared.slice(0, VIDEOS_PER_REQUEST));
}

function errorCode(cause: unknown): unknown {
  return cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
}
