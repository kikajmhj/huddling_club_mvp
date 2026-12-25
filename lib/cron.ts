import "server-only";
import { timingSafeEqual } from "node:crypto";
import { getCronSecret } from "./env";

// Vercel이 부른 매일 작업인지 확인한다(vercel.json의 crons).
// Vercel은 CRON_SECRET을 'Authorization: Bearer 값'으로 보낸다. 값이 없으면 누구도 부를 수 없다.
export function isFromVercelCron(request: Request): boolean {
  const secret = getCronSecret();
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// 오류 내용에는 접속 정보가 섞일 수 있어 오류 번호만 남긴다.
export function errorCode(cause: unknown): unknown {
  return cause instanceof Error && "code" in cause ? cause.code : "알 수 없음";
}
