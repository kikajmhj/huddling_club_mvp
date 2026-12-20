import "server-only";
import { withUser } from "./db";

// 처음 로그인한 사람이면 users에 추가한다. 이미 있으면 그대로 둔다.
export async function ensureUser(userId: string): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`insert into users (id) values (${userId}) on conflict do nothing`,
  );
}

// 외부 AI에 글을 보내는 데 동의했는지 읽는다.
export async function hasAiConsent(userId: string): Promise<boolean> {
  const rows = await withUser(
    userId,
    (sql) => sql`
      select 1 from users where id = ${userId} and ai_consent_at is not null
    `,
  );
  return rows.length > 0;
}

// 동의한 때를 남긴다. 이미 동의했으면 처음 동의한 때를 그대로 둔다.
export async function recordAiConsent(userId: string): Promise<void> {
  const result = await withUser(
    userId,
    (sql) => sql`
      update users set ai_consent_at = coalesce(ai_consent_at, now())
      where id = ${userId}
    `,
  );
  if (result.count !== 1) {
    throw Object.assign(new Error("users에 이 사람의 줄이 없습니다."), {
      code: "USER_ROW_MISSING",
    });
  }
}
