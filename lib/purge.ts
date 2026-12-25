import "server-only";
import { withoutUser } from "./db";

// 하루에 지우는 최대 개수. 넘는 것은 다음 날 지운다.
const MAX_LINKS_PER_RUN = 5000;
const MAX_ACCOUNTS_PER_RUN = 100;

export type PurgeResult = {
  // 휴지통에 들어간 지 30일이 지나 완전히 지운 링크 수
  links: number;
  // 탈퇴한 지 30일이 지나 완전히 지운 계정 수
  accounts: number;
};

// 30일이 지난 것을 완전히 지운다(S14, D13). 매일 한 번 부른다. 같은 날 두 번 불려도 결과는 같다.
// 매일 작업은 누구의 요청도 아니라서, 다른 사람의 자료는 30일이 지난 것만 지우는 DB 함수로만 지운다.
// Supabase 비밀 키는 쓰지 않는다. 로그인 계정(이메일)도 DB 함수가 지운다.
export async function purgeExpired(): Promise<PurgeResult> {
  // 휴지통의 링크. 그 링크의 행동 기록도 함께 지워진다.
  const [{ links }] = await withoutUser(
    (sql) =>
      sql<{ links: number }[]>`select purge_trashed_links(${MAX_LINKS_PER_RUN}) as links`,
  );

  // 탈퇴한 사람: 링크, 행동 기록, 주제, 로그인 계정을 지운다. 탈퇴한 사람 수는 DB가 하나 늘린다.
  const [{ accounts }] = await withoutUser(
    (sql) =>
      sql<{ accounts: number }[]>`
        select purge_withdrawn_users(${MAX_ACCOUNTS_PER_RUN}) as accounts
      `,
  );
  return { links, accounts };
}
