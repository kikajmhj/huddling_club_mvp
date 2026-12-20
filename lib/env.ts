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

// 메일 링크나 Discord에서 로그인하고 돌아올 주소. 요청에 담긴 주소는 바꿔 보낼 수 있으므로 쓰지 않는다.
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
