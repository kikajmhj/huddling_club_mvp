import "server-only";
import postgres from "postgres";
import { getDatabaseUrl } from "./env";

let client: postgres.Sql | undefined;

function getClient(): postgres.Sql {
  client ??= postgres(getDatabaseUrl(), {
    ssl: "require",
    // Supabase의 transaction 방식 연결(6543)은 prepared statement를 지원하지 않는다.
    prepare: false,
    max: 3,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  return client;
}

// DB에는 항상 이 함수로 들어간다. 누구의 요청인지 DB에 알려 주면,
// DB의 행 단위 권한(RLS)이 그 사람의 줄만 보여 준다.
// userId에는 서버가 확인한 로그인 정보의 번호만 넣는다. 화면에서 받은 값을 넣지 않는다.
export async function withUser<T>(
  userId: string,
  run: (sql: postgres.TransactionSql) => Promise<T>,
) {
  return getClient().begin(async (sql) => {
    await sql`select set_config('app.user_id', ${userId}, true)`;
    return run(sql);
  });
}
