import { timingSafeEqual } from "node:crypto";
import { getCronSecret } from "@/lib/env";
import { refreshYoutubeLinks } from "@/lib/youtube-refresh";

// Vercel이 하루에 한 번 부른다(vercel.json의 crons). YouTube 정보의 30일 규칙을 지킨다(D20).
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isFromVercelCron(request)) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    return Response.json(await refreshYoutubeLinks());
  } catch (cause) {
    console.error("YouTube 매일 작업 실패:", errorCode(cause));
    return new Response("Failed", { status: 500 });
  }
}

// Vercel은 CRON_SECRET을 'Authorization: Bearer 값'으로 보낸다. 값이 없으면 누구도 부를 수 없다.
function isFromVercelCron(request: Request): boolean {
  const secret = getCronSecret();
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function errorCode(cause: unknown): unknown {
  return cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
}
