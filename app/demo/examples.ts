import { displayUrl } from "@/lib/link-url";
import type { LinkView } from "@/lib/link-view";

// 둘러보기(S15, D22)의 예시 자료. 화면 코드가 불러오므로 서버 전용 코드를 넣지 않는다.
// - 제목을 누르면 한국어 위키백과의 실제 문서가 새 탭에 열린다. 그 문서는 바뀌거나 사라질 수 있어 가끔 열어 본다.
// - 본문(body)은 그 문서의 글을 옮기지 않고 우리가 짧게 새로 썼다. 화면에는 보이지 않고 찾는 데만 쓴다.
// - 제목에는 없고 본문에만 있는 단어로 찾히는 링크가 있다(PRD 지킬 것 3).
//   예: '월별 매출' → 피벗 테이블, '당면' → 잡채, '올레길' → 제주도, '어깨' → 스트레칭

// 예시 주제. 번호는 예시 안에서만 쓰는 이름이다.
export type ExampleTopic = { id: string; name: string };

const DEV: ExampleTopic = { id: "dev", name: "개발" };
const COOKING: ExampleTopic = { id: "cooking", name: "요리" };
const EXCEL: ExampleTopic = { id: "excel", name: "엑셀" };
const TRAVEL: ExampleTopic = { id: "travel", name: "여행" };
const HEALTH: ExampleTopic = { id: "health", name: "건강" };

export const EXAMPLE_TOPICS: ExampleTopic[] = [DEV, COOKING, EXCEL, TRAVEL, HEALTH];

type Example = {
  // 위키백과 문서 이름. 주소는 https://ko.wikipedia.org/wiki/ 뒤에 붙인다.
  page: string;
  title: string;
  memo: string | null;
  topic: ExampleTopic;
  savedOn: string;
  body: string;
};

// 마지막으로 담은 것부터('내 자료'와 같은 순서)
const EXAMPLES: Example[] = [
  {
    page: "피벗_테이블",
    title: "피벗 테이블",
    memo: "다음 주 보고서 만들 때 보기",
    topic: EXCEL,
    savedOn: "2026년 12월 24일",
    body: "월별 매출을 한눈에 보려면 피벗 테이블을 만든다. 날짜를 행에, 금액을 값에 넣고 날짜를 월 단위로 묶는다. 지역이나 담당자를 열에 넣으면 나눠서 견줘 볼 수 있다.",
  },
  {
    page: "스트레칭",
    title: "스트레칭",
    memo: "점심 먹고 5분",
    topic: HEALTH,
    savedOn: "2026년 12월 23일",
    body: "근육을 천천히 늘려 몸을 풀어 준다. 오래 앉아 일하면 목과 어깨가 뻐근해지므로 한 시간에 한 번쯤 일어나서 한다.",
  },
  {
    page: "잡채",
    title: "잡채",
    memo: "설날에 해 볼 것",
    topic: COOKING,
    savedOn: "2026년 12월 22일",
    body: "당면을 삶아 시금치, 당근, 양파, 버섯, 고기와 함께 간장과 참기름으로 무친다. 명절이나 잔칫상에 자주 오른다.",
  },
  {
    page: "종속형_시트",
    title: "종속형 시트",
    memo: "그리드 부분 다시 읽기",
    topic: DEV,
    savedOn: "2026년 12월 21일",
    body: "웹 페이지의 색, 글꼴, 배치를 정하는 언어(CSS). 그리드와 플렉스박스로 카드를 줄 맞춰 배치한다.",
  },
  {
    page: "제주도",
    title: "제주도",
    memo: "봄 여행 후보",
    topic: TRAVEL,
    savedOn: "2026년 12월 19일",
    body: "한국에서 가장 큰 섬. 한라산과 올레길, 오름이 유명하다. 봄에는 유채꽃이 핀다.",
  },
  {
    page: "김치찌개",
    title: "김치찌개",
    memo: null,
    topic: COOKING,
    savedOn: "2026년 12월 18일",
    body: "잘 익은 김치에 돼지고기나 참치를 넣고 끓인다. 김치가 너무 시면 설탕을 조금 넣어 맛을 맞춘다.",
  },
  {
    page: "리액트_(자바스크립트_라이브러리)",
    title: "리액트 (자바스크립트 라이브러리)",
    memo: null,
    topic: DEV,
    savedOn: "2026년 12월 16일",
    body: "화면을 컴포넌트로 나눠 만드는 라이브러리. 상태가 바뀌면 화면을 다시 그린다. 폼에 입력한 값도 상태로 다룬다.",
  },
  {
    page: "마이크로소프트_엑셀",
    title: "마이크로소프트 엑셀",
    memo: null,
    topic: EXCEL,
    savedOn: "2026년 12월 15일",
    body: "셀에 숫자와 수식을 넣어 계산하는 스프레드시트 프로그램. 차트를 그리고, 매크로로 반복 작업을 줄인다.",
  },
  {
    page: "경주시",
    title: "경주시",
    memo: null,
    topic: TRAVEL,
    savedOn: "2026년 12월 13일",
    body: "신라의 수도였던 도시. 불국사, 석굴암, 첨성대, 대릉원을 돌아볼 수 있다.",
  },
  {
    page: "수면",
    title: "수면",
    memo: null,
    topic: HEALTH,
    savedOn: "2026년 12월 12일",
    body: "잠을 자는 동안 몸과 뇌가 회복된다. 자기 전에 휴대폰 화면을 오래 보면 잠들기 어렵다.",
  },
  {
    page: "깃_(소프트웨어)",
    title: "깃 (소프트웨어)",
    memo: null,
    topic: DEV,
    savedOn: "2026년 12월 10일",
    body: "파일이 바뀐 기록을 남기는 버전 관리 도구. 브랜치를 나눠 작업하고 커밋을 합친다.",
  },
  {
    page: "떡볶이",
    title: "떡볶이",
    memo: null,
    topic: COOKING,
    savedOn: "2026년 12월 9일",
    body: "가래떡을 고추장 양념에 어묵, 대파와 함께 졸인다. 간장으로 만드는 궁중 떡볶이도 있다.",
  },
  {
    page: "스프레드시트",
    title: "스프레드시트",
    memo: null,
    topic: EXCEL,
    savedOn: "2026년 12월 7일",
    body: "행과 열로 된 표에 데이터를 넣고 계산하는 프로그램. 가계부나 일정표처럼 표로 정리하는 일에 두루 쓴다.",
  },
  {
    page: "자바스크립트",
    title: "자바스크립트",
    memo: null,
    topic: DEV,
    savedOn: "2026년 12월 5일",
    body: "웹 브라우저에서 돌아가는 프로그래밍 언어. 버튼을 누르면 화면이 바뀌는 것처럼 페이지에 움직임을 더한다.",
  },
  {
    page: "된장찌개",
    title: "된장찌개",
    memo: null,
    topic: COOKING,
    savedOn: "2026년 12월 3일",
    body: "멸치 육수에 된장을 풀고 애호박, 두부, 감자, 양파를 넣어 끓인다.",
  },
];

// 처음 보이는 예시 링크 목록. '내 자료'와 같은 모양이다. 상태는 모두 '완료'다.
export const EXAMPLE_LINKS: LinkView[] = EXAMPLES.map((example, index) => {
  // 실제로 담은 링크처럼 한글을 %로 바꾼 주소를 쓴다.
  const url = new URL(`https://ko.wikipedia.org/wiki/${example.page}`).href;
  return {
    id: `example-${index + 1}`,
    title: example.title,
    memo: example.memo,
    canEditTitle: true,
    url,
    address: displayUrl(url),
    topicId: example.topic.id,
    topicLabel: example.topic.name,
    statusLabel: "완료",
    failed: false,
    savedOn: example.savedOn,
  };
});

// 링크 번호별 본문. 찾을 때만 쓴다.
export const EXAMPLE_BODIES: ReadonlyMap<string, string> = new Map(
  EXAMPLE_LINKS.map((link, index) => [link.id, EXAMPLES[index].body]),
);
