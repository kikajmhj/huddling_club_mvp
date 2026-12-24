import "server-only";

const THIRTY_DAYS_IN_SECONDS = 30 * 24 * 60 * 60;

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw Object.assign(new Error(`환경 변수 ${name}이(가) 비어 있습니다.`), {
      code: `MISSING_${name}`,
    });
  }
  return value;
}

export function getSupabaseConfig() {
  return {
    url: required(
      "NEXT_PUBLIC_SUPABASE_URL",
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    publishableKey: required(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  };
}

export function getDatabaseUrl(): string {
  return required("DATABASE_URL", process.env.DATABASE_URL);
}

// Railway에 있는 AI 서버의 주소와, 우리 서버인지 확인하는 비밀 키
export function getAiServerConfig() {
  return {
    url: required("AI_SERVER_URL", process.env.AI_SERVER_URL),
    secret: required("AI_SERVER_SECRET", process.env.AI_SERVER_SECRET),
  };
}

// YouTube 영상의 제목과 설명을 받는 YouTube Data API 키(D20). 서버에서만 쓴다.
export function getYoutubeApiKey(): string {
  return required("YOUTUBE_API_KEY", process.env.YOUTUBE_API_KEY);
}

// Vercel이 매일 부르는 작업인지 확인하는 비밀 값. Vercel이 Authorization 머리글에 실어 보낸다.
// 비어 있으면 매일 작업은 누구의 요청도 받지 않는다.
export function getCronSecret(): string | null {
  return process.env.CRON_SECRET || null;
}

// 메일 링크나 Google에서 로그인하고 돌아올 주소. 요청에 담긴 주소는 바꿔 보낼 수 있으므로 쓰지 않는다.
export function getSiteUrl(): string {
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return productionHost ? `https://${productionHost}` : "http://localhost:3000";
}

// 로그인 유지 기간. 시험할 때 줄일 수만 있고, 30일보다 늘릴 수는 없다.
export function getSessionMaxAgeSeconds(): number {
  const configured = Number(process.env.SESSION_MAX_AGE_SECONDS);
  return configured > 0
    ? Math.min(configured, THIRTY_DAYS_IN_SECONDS)
    : THIRTY_DAYS_IN_SECONDS;
}
