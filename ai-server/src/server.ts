import { createHash, timingSafeEqual } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { readConfig } from "./config.ts";
import { createDailyLimit } from "./daily-limit.ts";
import { askOpenAI } from "./openai.ts";
import type { Page } from "./prompt.ts";

const MAX_BODY_BYTES = 32 * 1024;

const { secret, dailyCallLimit } = readConfig();
const secretHash = hash(`Bearer ${secret}`);
const takeCall = createDailyLimit(dailyCallLimit);

const server = createServer((request, response) => {
  handle(request, response).catch((cause: unknown) => {
    // 받은 글이 섞일 수 있으므로 오류 내용은 남기지 않고 번호만 남긴다.
    console.error("주제를 정하지 못함:", errorCode(cause));
    if (!response.headersSent) reply(response, 502, { error: "ai_failed" });
  });
});
server.requestTimeout = 10_000;
server.listen(Number(process.env.PORT || 8080), () => {
  console.log("AI 서버가 켜졌습니다.");
});
// 새 버전으로 바뀔 때 처리하던 요청은 끝내고 꺼진다.
process.on("SIGTERM", () => server.close());

async function handle(request: IncomingMessage, response: ServerResponse) {
  // Railway가 서버가 켜졌는지 확인하는 주소. 여기만 비밀 키 없이 답한다.
  if (request.url === "/health") return reply(response, 200, { ok: true });

  // 길이가 달라도 걸리는 시간이 같게 비교해, 키를 조금씩 알아맞히지 못하게 한다.
  const isOurServer = timingSafeEqual(
    hash(request.headers.authorization ?? ""),
    secretHash,
  );
  if (!isOurServer) return reply(response, 401, { error: "unauthorized" });

  if (request.method !== "POST" || request.url !== "/topic") {
    return reply(response, 404, { error: "not_found" });
  }
  const body = await readBody(request);
  if (body === null) return reply(response, 413, { error: "too_large" });
  const page = parsePage(body);
  if (page === null) return reply(response, 400, { error: "bad_request" });
  if (!takeCall()) return reply(response, 429, { error: "daily_limit" });

  reply(response, 200, { topic: await askOpenAI(page) });
}

function hash(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function reply(response: ServerResponse, status: number, body: object) {
  // 다 읽지 않은 요청이 남아 있을 수 있으므로, 거절할 때는 연결도 끊는다.
  if (status >= 400) response.setHeader("connection", "close");
  response
    .writeHead(status, {
      "content-type": "application/json",
      "cache-control": "no-store",
    })
    .end(JSON.stringify(body));
}

// 너무 크면 끝까지 받지 않고 null을 돌려준다.
async function readBody(request: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

// 정해진 네 가지만 꺼내고, 모양이나 길이가 다르면 null을 돌려준다.
function parsePage(body: string): Page | null {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;

  const { title, site, text, topics } = value as Record<string, unknown>;
  if (!isText(title, 300) || !isText(site, 253) || !isText(text, 2_000)) {
    return null;
  }
  if (!Array.isArray(topics)) return null;
  // 이름은 30자까지지만, 이모지는 여기서 두 글자로 센다.
  if (!topics.every((topic): topic is string => isText(topic, 60))) return null;
  return { title, site, text, topics };
}

function isText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.length <= maxLength;
}

function errorCode(cause: unknown): unknown {
  if (typeof cause !== "object" || cause === null) return "알 수 없음";
  if ("code" in cause && typeof cause.code === "string") return cause.code;
  if ("status" in cause && typeof cause.status === "number") {
    return `HTTP_${cause.status}`;
  }
  return cause.constructor.name;
}
