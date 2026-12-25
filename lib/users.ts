import "server-only";
import { cache } from "react";
import { withUser } from "./db";

// 탈퇴한 뒤 이 기간 안에 다시 로그인하면 되살릴 수 있다(D13).
export const RESTORE_DAYS = 30;

export type Account = {
  // 외부 AI에 글을 보내는 데 동의했는지(S2)
  consented: boolean;
  // 탈퇴한 때. 탈퇴하지 않았으면 null(S13)
  withdrawnAt: Date | null;
};

// 그 사람의 계정 상태를 읽는다. users에 줄이 없으면 null이다.
// 한 요청 안에서 여러 번 불러도 DB에는 한 번만 묻는다.
export const readAccount = cache(async (userId: string): Promise<Account | null> => {
  const [row] = await withUser(
    userId,
    (sql) => sql<Account[]>`
      select ai_consent_at is not null as consented, deleted_at as "withdrawnAt"
      from users where id = ${userId}
    `,
  );
  return row ?? null;
});

// 처음 로그인한 사람이면 users에 추가한다. 이미 있으면 그대로 둔다.
export async function ensureUser(userId: string): Promise<void> {
  await withUser(
    userId,
    (sql) => sql`insert into users (id) values (${userId}) on conflict do nothing`,
  );
}

// 외부 AI에 글을 보내는 데 동의했는지 읽는다.
export async function hasAiConsent(userId: string): Promise<boolean> {
  return (await readAccount(userId))?.consented ?? false;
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

// 탈퇴한 때를 남긴다(S13). 이미 탈퇴했으면 처음 탈퇴한 때를 그대로 둔다.
// 링크와 주제는 지우지 않는다. 30일 안에 되살릴 수 있다(D13).
export async function markWithdrawn(userId: string): Promise<void> {
  const result = await withUser(
    userId,
    (sql) => sql`
      update users set deleted_at = coalesce(deleted_at, now())
      where id = ${userId}
    `,
  );
  if (result.count !== 1) {
    throw Object.assign(new Error("users에 이 사람의 줄이 없습니다."), {
      code: "USER_ROW_MISSING",
    });
  }
}

// 탈퇴한 계정을 되살린다(S13). 탈퇴한 지 30일이 지났으면 되살리지 않고 false를 돌려준다.
// 탈퇴하지 않은 계정이면 그대로 두고 true다(다른 탭에서 먼저 되살린 경우).
export async function restoreAccount(userId: string): Promise<boolean> {
  const rows = await withUser(
    userId,
    (sql) => sql`
      update users set deleted_at = null
      where id = ${userId}
        and (deleted_at is null
          or deleted_at > now() - make_interval(days => ${RESTORE_DAYS}))
      returning 1
    `,
  );
  return rows.length === 1;
}
