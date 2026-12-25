// 사용자가 입력칸에 적은 한 줄 글(주제 이름, 제목, 메모)을 다듬는다.
// 화면 코드도 불러오므로 서버 전용 코드를 넣지 않는다.

// 줄바꿈과 여러 칸의 빈칸은 한 칸으로 바꾸고 앞뒤 빈칸을 지운다.
// 보이는 글자가 하나도 없으면 빈 글("")을 돌려준다.
export function tidyLine(raw: string): string {
  const text = raw
    .normalize("NFC")
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(text) ? text : "";
}

// DB처럼 글자 수를 센다. 이모지 하나는 글자 하나다.
export function lineLength(text: string): number {
  return [...text].length;
}
