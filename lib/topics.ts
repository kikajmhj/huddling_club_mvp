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
