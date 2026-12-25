import "server-only";
import type { JwtPayload } from "@supabase/supabase-js";
import { getSessionMaxAgeSeconds } from "./env";

export type SessionUser = {
  id: string;
  email: string;
  // 이 로그인을 한 때(초). 탈퇴하기 전의 로그인인지 가르는 데 쓴다(S13).
  signedInAt: number;
};

// 서명을 확인한 토큰 내용(claims)으로 로그인한 사람인지 판단한다.
// 로그인한 때를 알 수 없거나 유지 기간이 지났으면 로그인하지 않은 것으로 본다.
export function readSessionUser(
  claims: JwtPayload | undefined,
): SessionUser | null {
  if (!claims?.sub || !claims.email || claims.is_anonymous) return null;

  const signedInAt = readSignedInAt(claims);
  if (signedInAt === null) return null;

  const ageInSeconds = Date.now() / 1000 - signedInAt;
  if (ageInSeconds >= getSessionMaxAgeSeconds()) return null;

  return { id: claims.sub, email: claims.email, signedInAt };
}

// amr에는 로그인한 방법과 때가 들어 있다. 토큰을 갱신해도 이 때는 바뀌지 않는다.
function readSignedInAt(claims: JwtPayload): number | null {
  const times: number[] = [];
  for (const entry of claims.amr ?? []) {
    if (typeof entry === "object" && Number.isFinite(entry.timestamp)) {
      times.push(entry.timestamp);
    }
  }
  return times.length > 0 ? Math.min(...times) : null;
}
