import "server-only";
import { withUser } from "./db";
import type { LinkUrl } from "./link-url";

export type SavedLink = {
  id: string;
  url: string;
  title: string;
  lastSavedAt: Date;
};

// 마지막으로 담은 것부터 보여 준다.
export async function listLinks(userId: string): Promise<SavedLink[]> {
  return withUser(
    userId,
    (sql) => sql<SavedLink[]>`
      select id, url, title, last_saved_at as "lastSavedAt"
      from links
      where user_id = ${userId}
      order by last_saved_at desc
    `,
  );
}

// 붙여 넣은 링크를 담는다. 이미 담은 링크면 마지막으로 담은 때만 바꾼다.
export async function savePastedLink(
  userId: string,
  { url, key }: LinkUrl,
): Promise<"saved" | "already_saved"> {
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
      return "already_saved";
    }

    await sql`
      insert into events (user_id, type, link_id, source)
      values (${userId}, 'save', ${created.id}, 'paste')
    `;
    return "saved";
  });
}
