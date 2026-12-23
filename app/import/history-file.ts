import type { Database, SqlJsStatic } from "sql.js";
import { parseLinkUrl } from "@/lib/link-url";

// 브라우저 안에서 방문 기록 파일(Chrome, Edge의 History)을 읽는다(D1-1, D1-2).
// 파일은 서버로 보내지 않는다. 이 파일의 결과도 화면 코드 안에만 둔다.

// 목록에 보여 주는 최근 방문 수(S4)
export const VISIT_COUNT = 200;

// sql.js가 쓰는 WebAssembly 파일. public 폴더에 있다.
// sql.js 판을 올리면 node_modules/sql.js/dist/sql-wasm-browser.wasm을 새 판 번호의 이름으로 다시 복사한다.
const WASM_PATH = "/sql-wasm-1.17.0.wasm";

// SQLite 파일은 언제나 이 16바이트로 시작한다.
const SQLITE_HEADER = "SQLite format 3\u0000";

// 같은 주소가 꼬리표만 다르게 여러 번 있을 수 있어, 넉넉히 읽은 뒤 200개를 고른다.
// 방문 기록의 시각은 1601년 1월 1일부터 센 마이크로초다. 1970년 1월 1일까지의 차이(밀리초)를 빼서 바꾼다.
// hidden은 브라우저가 방문 기록 화면에 보여 주지 않는 주소(페이지 안의 작은 창 등)다.
const RECENT_VISITS = `
  select url, title, last_visit_time / 1000 - 11644473600000 as visited_at
  from urls
  where hidden = 0 and last_visit_time > 0
    and (url like 'http://%' or url like 'https://%')
  order by last_visit_time desc
  limit 1000
`;

export type Visit = {
  url: string;
  // '담음'을 비교하는 주소. 서버와 같은 규칙(lib/link-url.ts)으로 만든다.
  key: string;
  // 파일에 있던 제목. 없으면 빈 글자다.
  title: string;
  // 사이트 주소(도메인). 목록을 좁힐 때 쓴다.
  site: string;
  // 마지막으로 방문한 때(1970년부터 센 밀리초)
  visitedAt: number;
};

export type HistoryReadResult =
  | { status: "ok"; visits: Visit[] }
  // SQLite 파일이 아니거나, SQLite 파일이지만 방문 기록 표(urls)가 없다.
  | { status: "not_history" }
  // 파일을 열 수 없거나 망가졌다.
  | { status: "unreadable" };

let sqlite: Promise<SqlJsStatic> | undefined;

// sql.js는 파일을 처음 고를 때 불러온다. 화면을 열 때마다 내려받지 않게 한다.
function loadSqlite(): Promise<SqlJsStatic> {
  sqlite ??= import("sql.js")
    .then(({ default: initSqlJs }) => initSqlJs({ locateFile: () => WASM_PATH }))
    .catch((cause: unknown) => {
      // 인터넷이 잠깐 끊겼을 수 있으므로 다음에 고를 때 다시 불러온다.
      sqlite = undefined;
      throw cause;
    });
  return sqlite;
}

export async function readHistoryFile(file: File): Promise<HistoryReadResult> {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    // 다른 프로그램이 파일을 잠갔거나, 고른 뒤에 파일이 바뀌었다.
    return { status: "unreadable" };
  }
  if (!hasSqliteHeader(bytes)) return { status: "not_history" };

  let db: Database;
  try {
    const SQL = await loadSqlite();
    db = new SQL.Database(bytes);
  } catch {
    return { status: "unreadable" };
  }
  try {
    if (!hasVisitTable(db)) return { status: "not_history" };
    return { status: "ok", visits: toVisits(db.exec(RECENT_VISITS)[0]?.values ?? []) };
  } catch {
    // 머리는 SQLite인데 안이 망가졌으면 처음 읽을 때 오류가 난다.
    return { status: "unreadable" };
  } finally {
    db.close();
  }
}

function hasSqliteHeader(bytes: Uint8Array): boolean {
  return new TextDecoder().decode(bytes.subarray(0, SQLITE_HEADER.length)) === SQLITE_HEADER;
}

function hasVisitTable(db: Database): boolean {
  return db.exec("select 1 from sqlite_master where type = 'table' and name = 'urls'").length > 0;
}

// 담을 수 있는 주소만 남기고, 꼬리표만 다른 주소는 가장 최근 것 하나만 남긴다.
function toVisits(rows: unknown[][]): Visit[] {
  const visits = new Map<string, Visit>();
  for (const [url, title, visitedAt] of rows) {
    if (visits.size >= VISIT_COUNT) break;
    if (typeof url !== "string" || typeof visitedAt !== "number") continue;
    const link = parseLinkUrl(url);
    if (!link || visits.has(link.key)) continue;
    visits.set(link.key, {
      url: link.url,
      key: link.key,
      title: typeof title === "string" ? title.replace(/\s+/g, " ").trim() : "",
      site: new URL(link.url).hostname,
      visitedAt,
    });
  }
  return [...visits.values()];
}
