// 하루는 한국 시간 자정에 바뀐다.
const DAY_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" });

// 서비스 전체에서 하루에 AI를 부르는 횟수를 센다.
// 메모리에만 세므로 서버가 다시 켜지면 0부터 센다. 그래서 AI 회사에도 월 사용 한도를 건다.
export function createDailyLimit(limit: number) {
  let day = "";
  let count = 0;

  // 아직 부를 수 있으면 하나 세고 true를 돌려준다.
  return function take(): boolean {
    const today = DAY_FORMAT.format(new Date());
    if (today !== day) {
      day = today;
      count = 0;
    }
    if (count >= limit) return false;
    count++;
    return true;
  };
}
