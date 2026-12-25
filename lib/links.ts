import "server-only";
import type postgres from "postgres";
import { withUser } from "./db";
import type { LinkUrl } from "./link-url";
import { UNSORTED_TOPIC } from "./search";
import { youtubeVideoId } from "./youtube";

// 한 사람이 하루(한국 시간)에 새로 담을 수 있는 링크 수(D5). 붙여 넣은 것과 가져온 것을 합쳐 센다.
export const DAILY_SAVE_LIMIT = 50;

export type LinkStatus = "processing" | "done" | "failed";

export type SavedLink = {
  id: string;
  url: string;
  title: string;
  // 한 줄 메모. 적지 않았으면 null(S9).
  memo: string | null;
  status: LinkStatus;
  // 주제가 없으면 null. isSorting이 true면 아직 나누는 중이고, false면 '미분류'다.
  topicId: string | null;
  topic: string | null;
  isSorting: boolean;
  lastSavedAt: Date;
};

// '미분류' 링크만 보고 싶을 때 주제 번호 대신 쓰는 값
export const UNSORTED = UNSORTED_TOPIC;

// 목록을 좁히는 조건. 둘 다 비어 있으면 전체 목록이다.
export type LinkFilter = {
  // 모두 들어 있어야 하는 단어들. 제목, 메모, 본문, 주제 이름, 주소에서 찾는다.
  words: string[];
  // 주제 번호, UNSORTED, 또는 null(주제로 좁히지 않음).
  // 주제 번호는 서버가 형식을 확인한 값만 넣는다. 남의 주제 번호면 아무것도 나오지 않는다.
  topic: string | null;
};

const ALL_LINKS: LinkFilter = { words: [], topic: null };

// 본문을 읽은 결과. title이 null이면 지금 제목(주소)을 그대로 둔다.
export type ReadResult =
  | { status: "done"; title: string | null; body: string }
  | { status: "failed"; title: string | null; body: null };

// YouTube API로 받은 제목과 설명을 저장한다(D20). 받은 때를 남겨 30일이 되기 전에 다시 받는다.
export async function saveYoutubeVideo(
  userId: string,
  linkId: string,
  videoId: string,
  { title, body }: { title: string; body: string },
): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`
      update links
      set status = 'done', title = ${title}, body = ${body},
        youtube_video_id = ${videoId}, youtube_fetched_at = now()
      where id = ${linkId} and user_id = ${userId}
    `,
  );
}

// 다시 받으려는데 영상이 지워졌거나 비공개가 되었으면, YouTube에서 받았던 제목과 설명을 지운다.
// 제목은 주소로 되돌린다. 영상 번호는 남겨 두어 다음에 다시 물어본다.
export async function clearYoutubeVideo(
  userId: string,
  linkId: string,
): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`
      update links
      set status = 'failed', title = url, body = null, youtube_fetched_at = now()
      where id = ${linkId} and user_id = ${userId}
    `,
  );
}

// 마지막으로 담은 것부터 보여 준다. 본문은 찾는 데만 쓰고 화면에 보내지 않으므로 고르지 않는다.
// 휴지통에 있는 링크는 목록에도 찾기에도 나오지 않는다(S12).
// 단어로 찾을 때는 단어가 모두 제목이나 메모에 있는 링크를 먼저 보여 준다(D12).
// 읽거나 나누다가 서버가 멈추면 '처리 중'이나 '나누는 중'으로 남는다.
// 5분이 넘으면 읽기는 실패로, 주제는 '미분류'로 본다.
export async function listLinks(
  userId: string,
  { words, topic }: LinkFilter = ALL_LINKS,
): Promise<SavedLink[]> {
  return withUser(userId, (sql) => {
    const isSorting = sql`(
      topic_set_by is null and status <> 'failed'
        and first_saved_at >= now() - interval '5 minutes'
    )`;

    // 단어마다 제목, 메모, 본문, 주제 이름, 주소 중 한 곳에 있어야 한다.
    // 주소의 한글은 %로 바뀌어 저장되므로, 단어도 같은 모양으로 바꿔 한 번 더 찾는다.
    const hasEveryWord = sql`and`.join(
      words.map((word) => {
        const text = containsPattern(word);
        const inAddress = containsPattern(asInAddress(word));
        return sql`(
          links.title ilike ${text} escape '\\'
          or links.memo ilike ${text} escape '\\'
          or links.body ilike ${text} escape '\\'
          or topics.name ilike ${text} escape '\\'
          or links.url ilike ${text} escape '\\'
          or links.url ilike ${inAddress} escape '\\'
        )`;
      }),
    );
    // 단어마다 제목이나 메모에 있으면 먼저 보여 준다. 메모가 없으면 제목만 본다.
    const titleOrMemoHasEveryWord = sql`and`.join(
      words.map((word) => {
        const text = containsPattern(word);
        return sql`(
          links.title ilike ${text} escape '\\'
          or coalesce(links.memo ilike ${text} escape '\\', false)
        )`;
      }),
    );

    let onlyTopic = sql``;
    if (topic === UNSORTED) {
      onlyTopic = sql`and links.topic_id is null and not ${isSorting}`;
    } else if (topic) {
      onlyTopic = sql`and links.topic_id = ${topic}`;
    }

    return sql<SavedLink[]>`
      select links.id, url, title, memo, last_saved_at as "lastSavedAt",
        case
          when status = 'processing' and first_saved_at < now() - interval '5 minutes'
          then 'failed'
          else status
        end as status,
        links.topic_id as "topicId",
        topics.name as topic,
        ${isSorting} as "isSorting"
      from links left join topics on topics.id = links.topic_id
      where links.user_id = ${userId}
        and links.deleted_at is null
        ${onlyTopic}
        ${words.length > 0 ? sql`and ${hasEveryWord}` : sql``}
      order by
        ${words.length > 0 ? sql`(${titleOrMemoHasEveryWord}) desc,` : sql``}
        last_saved_at desc
    `;
  });
}

// 단어가 어디에 있든 맞도록 앞뒤에 %를 붙인다.
// 단어 안의 %와 _는 '아무 글자'라는 뜻이 되지 않게 \를 붙여 글자 그대로 찾는다.
function containsPattern(word: string): string {
  return `%${word.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

// 주소에 저장된 모양으로 바꾼다. 예: 잡채 → %EC%9E%A1%EC%B1%84
// 바꿀 수 없는 글자(짝이 없는 특수 문자)가 있으면 그대로 둔다.
function asInAddress(word: string): string {
  try {
    return encodeURI(word);
  } catch {
    return word;
  }
}

// '찾기 시작'을 남긴다(D14). 검색어와 누른 주제는 남기지 않는다.
export async function recordSearchStart(userId: string): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`
      insert into events (user_id, type) values (${userId}, 'search_start')
    `,
  );
}

// 목록에서 링크를 연 것을 남긴다(D14). 본인 링크일 때만 한 줄을 넣는다.
// 남의 링크나 없는 링크, 휴지통에 있는 링크의 번호면 아무것도 남기지 않는다. 링크가 있는지는 알려 주지 않는다.
export async function recordLinkOpen(
  userId: string,
  linkId: string,
): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`
      insert into events (user_id, type, link_id)
      select ${userId}, 'open', links.id
      from links
      where links.id = ${linkId} and links.user_id = ${userId}
        and links.deleted_at is null
    `,
  );
}

// 되살린 링크. YouTube 링크면 제목과 설명을 다시 받는 데 쓴다.
export type RestoredLink = { id: string; url: string };

export type PasteResult =
  | { status: "saved"; linkId: string }
  | { status: "already_saved" }
  // 휴지통에 있던 링크라 되살려 맨 위로 올렸다(S12).
  | { status: "restored"; link: RestoredLink }
  // 새 링크인데 오늘 한도에 닿아 담지 않았다(S5).
  | { status: "limit" };

// 붙여 넣은 링크를 담는다.
// 이미 담은 링크면 마지막으로 담은 때만 바꿔 맨 위로 올린다. 새로 담는 것이 아니므로 하루 한도와 상관없다.
// 휴지통에 있던 링크면 새로 만들지 않고 되살린다(S12, D13). 제목, 메모, 주제는 그대로다.
// 새 링크는 오늘 한도 안에서만 담는다.
export async function savePastedLink(
  userId: string,
  { url, key }: LinkUrl,
): Promise<PasteResult> {
  return withUser(userId, async (sql) => {
    const savedToday = await lockAndCountToday(sql, userId);

    // before는 바꾸기 전의 줄이다. 휴지통에 있었는지 알려고 쓴다.
    const [moved] = await sql<(RestoredLink & { wasTrashed: boolean })[]>`
      with before as (
        select id, deleted_at from links
        where user_id = ${userId} and url_key = ${key}
      )
      update links set last_saved_at = now(), deleted_at = null
      from before
      where links.id = before.id
      returning links.id, links.url, before.deleted_at is not null as "wasTrashed"
    `;
    if (moved) {
      return moved.wasTrashed
        ? { status: "restored", link: { id: moved.id, url: moved.url } }
        : { status: "already_saved" };
    }
    if (savedToday >= DAILY_SAVE_LIMIT) return { status: "limit" };

    // 제목은 아직 모르므로 주소를 넣어 둔다.
    const [created] = await sql<{ id: string }[]>`
      insert into links (user_id, url, url_key, title, source)
      values (${userId}, ${url}, ${key}, ${url}, 'paste')
      on conflict (user_id, url_key) do nothing
      returning id
    `;
    if (!created) return { status: "already_saved" };

    await sql`
      insert into events (user_id, type, link_id, source)
      values (${userId}, 'save', ${created.id}, 'paste')
    `;
    return { status: "saved", linkId: created.id };
  });
}

// 방문 기록에서 고른 링크 하나. title은 방문 기록 파일에 있던 제목이다.
export type ImportLink = LinkUrl & { title: string };

export type ImportResult =
  | {
      status: "saved";
      // 새로 담은 링크. 담은 뒤에 본문을 읽는다.
      created: { id: string; url: string }[];
      // 이미 담은 링크라 맨 위로만 올린 수
      alreadySaved: number;
      // 휴지통에 있던 링크라 되살려 맨 위로 올린 것(S12)
      restored: RestoredLink[];
    }
  // 새 링크가 오늘 남은 개수보다 많아 하나도 담지 않았다(S5).
  | { status: "over_limit"; remaining: number };

// 방문 기록에서 고른 링크를 한 번에 담는다(S4). 담은 방법은 '가져오기'다.
// 이미 담은 링크는 마지막으로 담은 때만 바꾼다(S3과 같은 규칙). 휴지통에 있던 링크는 되살린다(S12).
// 새 링크가 오늘 남은 개수보다 많으면 하나도 담지 않는다. 일부만 담으면 어느 것이 빠졌는지 알기 어렵다.
// links에는 같은 비교용 주소가 두 번 들어 있지 않아야 한다.
export async function saveImportedLinks(
  userId: string,
  links: ImportLink[],
): Promise<ImportResult> {
  return withUser(userId, async (sql) => {
    const savedToday = await lockAndCountToday(sql, userId);

    const keys = links.map((link) => link.key);
    const found = await sql<(RestoredLink & { urlKey: string; trashed: boolean })[]>`
      select id, url, url_key as "urlKey", deleted_at is not null as trashed
      from links
      where user_id = ${userId} and url_key in ${sql(keys)}
    `;
    const savedKeys = found.map((row) => row.urlKey);
    const restored = found
      .filter((row) => row.trashed)
      .map(({ id, url }) => ({ id, url }));
    const alreadySaved = found.length - restored.length;
    const fresh = links.filter((link) => !savedKeys.includes(link.key));

    const remaining = Math.max(0, DAILY_SAVE_LIMIT - savedToday);
    if (fresh.length > remaining) return { status: "over_limit", remaining };

    if (savedKeys.length > 0) {
      await sql`
        update links set last_saved_at = now(), deleted_at = null
        where user_id = ${userId} and url_key in ${sql(savedKeys)}
      `;
    }
    if (fresh.length === 0) {
      return { status: "saved", created: [], alreadySaved, restored };
    }

    const rows = fresh.map((link) => ({
      user_id: userId,
      url: link.url,
      url_key: link.key,
      title: link.title,
      source: "import",
    }));
    const created = await sql<{ id: string; url: string }[]>`
      insert into links ${sql(rows, "user_id", "url", "url_key", "title", "source")}
      returning id, url
    `;
    const saves = created.map((link) => ({
      user_id: userId,
      type: "save",
      link_id: link.id,
      source: "import",
    }));
    await sql`
      insert into events ${sql(saves, "user_id", "type", "link_id", "source")}
    `;
    return {
      status: "saved",
      created: [...created],
      alreadySaved,
      restored,
    };
  });
}

// 방문 기록 목록에 '담음'을 붙이고 오늘 담은 개수를 보여 주는 데 쓴다(S5).
// 비교용 주소만 돌려준다. '담음' 비교는 브라우저 안에서 한다.
// 휴지통에 있는 링크는 '담음'이 아니다. 골라 담으면 되살린다(S12).
export async function getImportContext(
  userId: string,
): Promise<{ savedKeys: string[]; savedToday: number }> {
  return withUser(userId, async (sql) => {
    const rows = await sql<{ urlKey: string }[]>`
      select url_key as "urlKey" from links
      where user_id = ${userId} and deleted_at is null
    `;
    return {
      savedKeys: rows.map((row) => row.urlKey),
      savedToday: await countSavedToday(sql, userId),
    };
  });
}

// 오늘(한국 시간 자정부터) 새로 담은 개수. 새로 담을 때만 남는 '저장' 기록으로 센다.
async function countSavedToday(
  sql: postgres.TransactionSql,
  userId: string,
): Promise<number> {
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from events
    where user_id = ${userId} and type = 'save'
      and created_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'
  `;
  return count;
}

// 같은 사람의 저장은 한 번에 하나씩 하도록 잠근 뒤에 오늘 담은 개수를 센다.
// 잠금은 이 저장이 끝날 때(transaction이 끝날 때) 풀린다.
// 그래서 여러 탭에서 동시에 담아도 하루 한도를 넘지 않는다.
async function lockAndCountToday(
  sql: postgres.TransactionSql,
  userId: string,
): Promise<number> {
  await sql`select pg_advisory_xact_lock(hashtextextended(${"daily-save:" + userId}, 0))`;
  return countSavedToday(sql, userId);
}

// 사용자가 제목을 고쳤으면(S9) 읽은 제목으로 덮어쓰지 않는다.
export async function saveReadResult(
  userId: string,
  linkId: string,
  { status, title, body }: ReadResult,
): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`
      update links
      set status = ${status}, body = ${body},
        title = case when title_edited then title else coalesce(${title}, title) end
      where id = ${linkId} and user_id = ${userId}
    `,
  );
}

// saved: 저장했다. not_found: 그 사람의 링크가 아니거나 없거나 휴지통에 있다.
export type LinkTextResult = "saved" | "not_found";

// 사용자가 고친 제목과 메모를 저장한다(S9). checkLinkText로 확인한 값이다.
// title이 null이면 제목은 그대로 둔다. 제목을 바꾸면 '사용자가 고침'으로 표시한다.
// YouTube 링크의 제목은 YouTube에 있는 그대로 보여 주므로 바꾸지 않고 메모만 저장한다(D20).
// 휴지통에 있는 링크는 고치지 않는다(S12).
export async function saveLinkText(
  userId: string,
  linkId: string,
  { title, memo }: { title: string | null; memo: string | null },
): Promise<LinkTextResult> {
  return withUser(userId, async (sql) => {
    const [link] = await sql<{ url: string }[]>`
      select url from links
      where id = ${linkId} and user_id = ${userId} and deleted_at is null
    `;
    if (!link) return "not_found";
    const newTitle = youtubeVideoId(link.url) === null ? title : null;
    await sql`
      update links
      set memo = ${memo},
        title = coalesce(${newTitle}, title),
        title_edited = title_edited or ${newTitle !== null}
      where id = ${linkId} and user_id = ${userId}
    `;
    return "saved";
  });
}

// trashed: 휴지통에 넣었다. 이미 들어 있었으면 넣은 때를 그대로 둔다.
// not_found: 그 사람의 링크가 아니거나 없다.
export type TrashResult = "trashed" | "not_found";

// 링크를 휴지통에 넣는다(S12). 지운 때를 남길 뿐 제목, 메모, 주제, 본문은 그대로 둔다.
// 30일 안에 되살릴 수 있다(D13). YouTube에서 받은 제목과 설명은 매일 작업이 4일 뒤에 지운다(D20).
export async function trashLink(
  userId: string,
  linkId: string,
): Promise<TrashResult> {
  const moved = await withUser(
    userId,
    (sql) => sql`
      update links set deleted_at = coalesce(deleted_at, now())
      where id = ${linkId} and user_id = ${userId}
    `,
  );
  return moved.count > 0 ? "trashed" : "not_found";
}

// 휴지통에서 링크를 되살린다(S12). 지운 때만 비우므로 제목, 메모, 주제, 목록의 자리가 그대로다.
// 이미 휴지통에 없던 링크도 되살린 것으로 본다(다른 탭에서 먼저 되살린 경우).
// 그 사람의 링크가 아니거나 없으면 null이다.
export async function restoreLink(
  userId: string,
  linkId: string,
): Promise<RestoredLink | null> {
  const [link] = await withUser(
    userId,
    (sql) => sql<RestoredLink[]>`
      update links set deleted_at = null
      where id = ${linkId} and user_id = ${userId}
      returning id, url
    `,
  );
  return link ?? null;
}

// purged: 완전히 지웠다.
// not_found: 그 사람의 휴지통에 없다(남의 링크, 없는 링크, 다른 탭에서 되살렸거나 이미 지운 링크).
export type PurgeLinkResult = "purged" | "not_found";

// 휴지통의 링크를 바로 완전히 지운다(S14). 제목, 메모, 본문, 그 링크의 행동 기록까지 사라져 되살릴 수 없다.
// 휴지통에 없는 링크는 지우지 않는다. DB의 행 단위 권한도 본인의 휴지통 링크만 지우게 막는다.
export async function purgeLink(
  userId: string,
  linkId: string,
): Promise<PurgeLinkResult> {
  const gone = await withUser(
    userId,
    (sql) => sql`
      delete from links
      where id = ${linkId} and user_id = ${userId} and deleted_at is not null
    `,
  );
  return gone.count > 0 ? "purged" : "not_found";
}

export type TrashedLink = {
  id: string;
  url: string;
  title: string;
  memo: string | null;
  deletedAt: Date;
};

// 설정의 휴지통 목록. 마지막으로 지운 것부터 보여 준다.
export async function listTrash(userId: string): Promise<TrashedLink[]> {
  return withUser(
    userId,
    (sql) => sql<TrashedLink[]>`
      select id, url, title, memo, deleted_at as "deletedAt"
      from links
      where user_id = ${userId} and deleted_at is not null
      order by deleted_at desc
    `,
  );
}

// 되살린 YouTube 링크의 제목과 설명을 다시 받지 못했을 때 부른다(S12).
// 휴지통에서 지워진 것(본문이 비어 있음)만 받은 때를 26일 전으로 돌려,
// 다음 매일 작업이 다시 받게 한다(25일 규칙). 지워지지 않은 것은 30일 규칙이 그대로 지켜지게 두고 손대지 않는다.
export async function refetchYoutubeLater(
  userId: string,
  linkIds: string[],
): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`
      update links set youtube_fetched_at = now() - interval '26 days'
      where user_id = ${userId} and id in ${sql(linkIds)}
        and youtube_video_id is not null and body is null
    `,
  );
}

// 탈퇴한 동안 매일 작업이 제목과 설명을 지운 YouTube 링크(S13, D20)를
// 다음 매일 작업에서 다시 받게 표시하고, 목록의 맨 위부터 돌려준다.
// 휴지통의 링크는 빼고, 휴지통에서 되살릴 때 받는다(S12).
export async function markClearedYoutubeForRefetch(
  userId: string,
): Promise<RestoredLink[]> {
  return withUser(
    userId,
    (sql) => sql<RestoredLink[]>`
      with cleared as (
        update links set youtube_fetched_at = now() - interval '26 days'
        where user_id = ${userId} and deleted_at is null
          and youtube_video_id is not null and body is null
        returning id, url, last_saved_at
      )
      select id, url from cleared order by last_saved_at desc
    `,
  );
}
