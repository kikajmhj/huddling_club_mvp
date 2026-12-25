import { errorCode, isFromVercelCron } from "@/lib/cron";
import { purgeExpired } from "@/lib/purge";

// Vercel이 하루에 한 번 부른다(vercel.json의 crons). 30일이 지난 휴지통 링크와 탈퇴한 계정을 완전히 지운다(S14, D13).
// 주소를 아는 사람이 직접 불러도 CRON_SECRET이 없으면 거절한다.
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isFromVercelCron(request)) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    return Response.json(await purgeExpired());
  } catch (cause) {
    console.error("완전히 지우는 매일 작업 실패:", errorCode(cause));
    return new Response("Failed", { status: 500 });
  }
}
