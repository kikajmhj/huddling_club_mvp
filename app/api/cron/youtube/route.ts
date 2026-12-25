import { errorCode, isFromVercelCron } from "@/lib/cron";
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
