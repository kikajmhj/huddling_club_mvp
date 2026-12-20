import "server-only";
import { withUser } from "./db";

// 처음 로그인한 사람이면 users에 추가한다. 이미 있으면 그대로 둔다.
export async function ensureUser(userId: string): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`insert into users (id) values (${userId}) on conflict do nothing`,
  );
}
