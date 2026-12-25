import "server-only";
import { withUser } from "./db";

// 주제가 이만큼 있으면 AI는 새 주제를 만들지 않는다(D10).
const MAX_TOPICS_FOR_AI = 20;

export async function listTopicNames(userId: string): Promise<string[]> {
  const topics = await withUser(
    userId,
    (sql) => sql<{ name: string }[]>`
      select name from topics where user_id = ${userId} order by name
    `,
  );
  return topics.map((topic) => topic.name);
}

// changed: 주제를 바꿨다. unchanged: 지금 주제와 같아 바꾸지 않았다.
// not_found: 그 사람의 링크가 아니거나 없거나 휴지통에 있다.
export type UserTopicResult = "changed" | "unchanged" | "not_found";

// 사용자가 고르거나 적은 주제를 링크에 붙이고 '사용자가 정함'으로 표시한다(S8).
// name은 checkTopicName으로 확인한 이름이다. 같은 이름(대소문자 무시)의 주제가 있으면 그것을 쓴다.
// 그래서 남의 주제는 고를 수 없다. AI가 처음 정한 주제(ai_topic_id)는 바꾸지 않아 수정률을 셀 수 있다.
// 주제를 바꾸면 '주제 수정'을 남긴다(D14). 남의 링크면 아무것도 만들거나 바꾸지 않는다.
export async function setUserTopic(
  userId: string,
  linkId: string,
  name: string,
): Promise<UserTopicResult> {
  return withUser(userId, async (sql) => {
    // AI가 주제를 만드는 것(saveAiTopic)과 같은 잠금이라, 같은 이름의 주제가 둘 생기지 않는다.
    await sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;

    // 휴지통에 있는 링크는 주제를 바꾸지 않는다(S12).
    const [link] = await sql<{ topicId: string | null }[]>`
      select topic_id as "topicId" from links
      where id = ${linkId} and user_id = ${userId} and deleted_at is null
    `;
    if (!link) return "not_found";

    const topics = await sql<{ id: string; name: string }[]>`
      select id, name from topics where user_id = ${userId}
    `;
    const same = topics.find(
      (topic) => topic.name.toLowerCase() === name.toLowerCase(),
    );
    if (same && same.id === link.topicId) return "unchanged";

    let topicId = same?.id;
    if (!topicId) {
      const [created] = await sql<{ id: string }[]>`
        insert into topics (user_id, name) values (${userId}, ${name})
        returning id
      `;
      topicId = created.id;
    }

    await sql`
      update links set topic_id = ${topicId}, topic_set_by = 'user'
      where id = ${linkId} and user_id = ${userId}
    `;
    await sql`
      insert into events (user_id, type, link_id)
      values (${userId}, 'topic_change', ${linkId})
    `;
    return "changed";
  });
}

// AI가 고른 주제를 링크에 붙인다. name이 null이면 '미분류'로 둔다.
// askedWith는 AI에 보냈던 주제 이름이다. 그사이 다른 링크가 새 주제를 만들었으면
// 저장하지 않고 false를 돌려준다. 늘어난 목록으로 다시 물어야 비슷한 주제가 둘로 갈라지지 않는다.
export async function saveAiTopic(
  userId: string,
  linkId: string,
  name: string | null,
  askedWith?: string[],
): Promise<boolean> {
  return withUser(userId, async (sql) => {
    // 같은 사람의 주제는 한 번에 하나씩만 만든다.
    await sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;

    let topicId: string | null = null;
    if (name !== null) {
      const topics = await sql<{ id: string; name: string }[]>`
        select id, name from topics where user_id = ${userId}
      `;
      const same = topics.find(
        (topic) => topic.name.toLowerCase() === name.toLowerCase(),
      );
      if (same) {
        topicId = same.id;
      } else {
        if (askedWith && topics.some((topic) => !askedWith.includes(topic.name))) {
          return false;
        }
        if (topics.length < MAX_TOPICS_FOR_AI) {
          const [created] = await sql<{ id: string }[]>`
            insert into topics (user_id, name) values (${userId}, ${name})
            returning id
          `;
          topicId = created.id;
        }
      }
    }

    // 사용자가 먼저 정한 주제는 바꾸지 않는다.
    await sql`
      update links
      set ai_topic_id = ${topicId},
        topic_id = case when topic_set_by = 'user' then topic_id else ${topicId} end,
        topic_set_by = coalesce(topic_set_by, 'ai')
      where id = ${linkId} and user_id = ${userId}
    `;
    return true;
  });
}
