import "server-only";
import { withUser } from "./db";
import type { LinkUrl } from "./link-url";
import { UNSORTED_TOPIC } from "./search";

export type LinkStatus = "processing" | "done" | "failed";

export type SavedLink = {
  id: string;
  url: string;
  title: string;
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
  // 모두 들어 있어야 하는 단어들. 제목, 본문, 주제 이름, 주소에서 찾는다.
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

// 마지막으로 담은 것부터 보여 준다. 본문은 찾는 데만 쓰고 화면에 보내지 않으므로 고르지 않는다.
// 단어로 찾을 때는 제목에 단어가 모두 있는 링크를 먼저 보여 준다.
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

    // 단어마다 제목, 본문, 주제 이름, 주소 중 한 곳에 있어야 한다.
    // 주소의 한글은 %로 바뀌어 저장되므로, 단어도 같은 모양으로 바꿔 한 번 더 찾는다.
    const hasEveryWord = sql`and`.join(
      words.map((word) => {
        const text = containsPattern(word);
        const inAddress = containsPattern(asInAddress(word));
        return sql`(
          links.title ilike ${text} escape '\\'
          or links.body ilike ${text} escape '\\'
          or topics.name ilike ${text} escape '\\'
          or links.url ilike ${text} escape '\\'
          or links.url ilike ${inAddress} escape '\\'
        )`;
      }),
    );
    const titleHasEveryWord = sql`and`.join(
      words.map(
        (word) => sql`links.title ilike ${containsPattern(word)} escape '\\'`,
      ),
    );

    let onlyTopic = sql``;
    if (topic === UNSORTED) {
      onlyTopic = sql`and links.topic_id is null and not ${isSorting}`;
    } else if (topic) {
      onlyTopic = sql`and links.topic_id = ${topic}`;
    }

    return sql<SavedLink[]>`
      select links.id, url, title, last_saved_at as "lastSavedAt",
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
        ${onlyTopic}
        ${words.length > 0 ? sql`and ${hasEveryWord}` : sql``}
      order by
        ${words.length > 0 ? sql`(${titleHasEveryWord}) desc,` : sql``}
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
// 남의 링크나 없는 링크의 번호면 아무것도 남기지 않는다. 링크가 있는지는 알려 주지 않는다.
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
