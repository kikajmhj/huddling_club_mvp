// 화면마다 같은 모양을 쓰도록 모은 Tailwind 클래스. 값의 기준은 docs/design.md 5장이다.
// 화면 코드도 불러오므로 서버 전용 코드를 넣지 않는다.

// 글자
export const pageTitle = "text-2xl font-bold";
export const sectionTitle = "text-lg font-bold";
export const subText = "text-sm text-sub";
// 숫자는 둘레 글자와 같은 크기로, 자릿수 폭을 맞춘다.
export const number = "font-semibold tabular-nums";
export const textLink = "underline underline-offset-2";

// 버튼. 누르는 곳은 모두 높이 44px 이상, 모서리 12px. 핵심 버튼은 한 화면에 하나다.
export const primaryButton =
  "h-11 shrink-0 rounded-xl bg-primary px-4 font-semibold text-on-primary disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-ink";
export const secondaryButton =
  "h-11 shrink-0 rounded-xl border border-line bg-white px-4 disabled:cursor-not-allowed disabled:text-disabled-ink";
// 링크(a)를 버튼 모양으로 보일 때 덧붙인다.
export const asButton = "inline-flex items-center justify-center";

// 주제 버튼. 긴 이름은 줄을 바꾸므로 높이는 44px 이상으로만 정한다.
// 선택되면 주색 바탕에 굵게 바뀐다(색을 못 봐도 알 수 있게).
export const topicButton =
  "min-h-11 rounded-xl border border-line bg-white px-3 py-2 text-left text-sm wrap-anywhere";
export const topicButtonPicked =
  "min-h-11 rounded-xl border border-primary bg-primary px-3 py-2 text-left text-sm font-bold text-on-primary wrap-anywhere";

// 입력칸
export const fieldLabel = "block text-sm font-semibold";
export const input =
  "h-11 w-full min-w-0 rounded-xl border border-field bg-white px-3 placeholder:text-sub aria-invalid:border-error";
// 입력한 값이 잘못됐을 때 칸 바로 아래에 보이는 글
export const fieldError = "text-sm text-error";

// 묶음
export const card = "rounded-2xl border border-line bg-white p-4";
// 한 줄 목록: 흰 바탕 한 덩어리를 1px 선으로 나눈다(무드보드 HabitKit의 한 줄 표).
// 줄이 하나도 없으면(ul이 비면) 숨겨서 빈 테두리만 남지 않게 한다.
export const rowList =
  "divide-y divide-line rounded-2xl border border-line bg-white empty:hidden";
// 한 줄 목록의 한 줄: 안쪽 16px, 안의 줄 사이 8px.
export const row = "space-y-2 p-4";
// 첫 줄 오른쪽에 버튼이 붙는 한 줄(S9). 안쪽 여백과 줄 사이는 row와 같고,
// 첫 줄 뒤의 것은 col-span-2로 줄 너비를 다 쓴다. 왼쪽 칸은 긴 제목이 넘치지 않게 0까지 줄어든다.
export const rowWithAction =
  "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 p-4";
// 배지. 띄어쓰기 없는 긴 주제 이름(최대 30자)도 폰 너비를 넘지 않게, 넘칠 때만 아무 곳에서나 줄을 바꾼다.
export const badge =
  "inline-block rounded-lg border border-line px-2 py-0.5 text-sm wrap-anywhere";
// 눌러서 펼치는 주제 배지(S8)의 끝에 붙는 ▾(접힘)와 ▴(펼침). CSS로 그려 글자로 복사되지 않는다.
// 화면 읽기 프로그램은 버튼의 이름(aria-label)과 펼침 상태(aria-expanded)를 읽는다.
export const badgeOpens = "after:ml-1 after:text-sub after:content-['▾']";
export const badgeOpened = "after:ml-1 after:text-sub after:content-['▴']";
export const errorBadge =
  "inline-block rounded-lg border border-error-line px-2 py-0.5 text-sm text-error wrap-anywhere";
// 목록의 링크 제목: 검정 글자에 밑줄. 파랑은 쓰지 않는다.
export const linkTitle =
  "block w-fit font-semibold underline underline-offset-2 wrap-anywhere";
