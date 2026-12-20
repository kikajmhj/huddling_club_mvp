export type Config = {
  secret: string;
  dailyCallLimit: number;
};

// 설정이 잘못되면 서버를 켜지 않는다. 요청이 온 뒤에야 아는 것보다 낫다.
export function readConfig(): Config {
  const secret = process.env.AI_SERVER_SECRET ?? "";
  if (secret.length < 32) {
    throw new Error("AI_SERVER_SECRET은 32자 이상이어야 합니다.");
  }
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY가 비어 있습니다.");
  }
  const dailyCallLimit = Number(process.env.DAILY_CALL_LIMIT || 1_000);
  if (!Number.isInteger(dailyCallLimit) || dailyCallLimit < 0) {
    throw new Error("DAILY_CALL_LIMIT에는 0 이상의 정수를 넣어야 합니다.");
  }
  return { secret, dailyCallLimit };
}
