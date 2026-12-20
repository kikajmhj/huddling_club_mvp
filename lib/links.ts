import "server-only";
import { withUser } from "./db";
import type { LinkUrl } from "./link-url";

export type LinkStatus = "processing" | "done" | "failed";

export type SavedLink = {
  id: string;
  url: string;
  title: string;
  status: LinkStatus;
  // 주제가 없으면 null. isSorting이 true면 아직 나누는 중이고, false면 '미분류'다.
  topic: string | null;
  isSorting: boolean;
  lastSavedAt: Date;
};

// 본문을 읽은 결과. title이 null이면 지금 제목(주소)을 그대로 둔다.
export type ReadResult =
  | { status: "done"; title: string | null; body: string }
  | { status: "failed"; title: string | null; body: null };

// 마지막으로 담은 것부터 보여 준다. 본문은 화면에 보내지 않으므로 읽지 않는다.
// 읽거나 나누다가 서버가 멈추면 '처리 중'이나 '나누는 중'으로 남는다.
// 5분이 넘으면 읽기는 실패로, 주제는 '미분류'로 본다.
export async function listLinks(userId: string): Promise<SavedLink[]> {
  return withUser(
    userId,
    (sql) => sql<SavedLink[]>`
      select links.id, url, title, last_saved_at as "lastSavedAt",
        case
          when status = 'processing' and first_saved_at < now() - interval '5 minutes'
          then 'failed'
          else status
        end as status,
        topics.name as topic,
        topic_set_by is null and status <> 'failed'
          and first_saved_at >= now() - interval '5 minutes' as "isSorting"
      from links left join topics on topics.id = links.topic_id
      where links.user_id = ${userId}
      order by last_saved_at desc
    `,
  );
}

// 붙여 넣은 링크를 담고 새 링크의 번호를 돌려준다.
// 이미 담은 링크면 마지막으로 담은 때만 바꾸고 null을 돌려준다.
export async function savePastedLink(
  userId: string,
  { url, key }: LinkUrl,
): Promise<string | null> {
  return withUser(userId, async (sql) => {
    // 제목은 아직 모르므로 주소를 넣어 둔다.
    const [created] = await sql<{ id: string }[]>`
      insert into links (user_id, url, url_key, title, source)
      values (${userId}, ${url}, ${key}, ${url}, 'paste')
      on conflict (user_id, url_key) do nothing
      returning id
    `;
    if (!created) {
      await sql`
        update links set last_saved_at = now()
        where user_id = ${userId} and url_key = ${key}
      `;
      return null;
    }

    await sql`
      insert into events (user_id, type, link_id, source)
      values (${userId}, 'save', ${created.id}, 'paste')
    `;
    return created.id;
  });
}

export async function saveReadResult(
  userId: string,
  linkId: string,
  { status, title, body }: ReadResult,
): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`
      update links
      set status = ${status}, body = ${body}, title = coalesce(${title}, title)
      where id = ${linkId} and user_id = ${userId}
    `,
  );
}
