import { Parser } from "htmlparser2";

const TITLE_MAX_LENGTH = 300;
// DB의 links.body 길이 제한과 같은 값이다.
const TEXT_MAX_LENGTH = 50_000;
// 링크 글자를 뺀 글이 이보다 짧으면 본문이 없는 페이지로 본다.
// 화면을 브라우저에서 그리는 사이트는 서버가 읽으면 메뉴와 저작권 글자만 온다.
const TEXT_MIN_LENGTH = 80;
// 로그인 화면은 글이 이보다 짧다. 실제 로그인 화면 10곳은 모두 400자보다 짧았다.
export const LOGIN_TEXT_MAX_LENGTH = 500;

// 글자가 사람에게 보이지 않거나, 어느 페이지에나 똑같이 있는 부분
const SKIPPED_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "iframe",
  "select",
  "textarea",
  "button",
  "nav",
  "footer",
  "aside",
]);

// 글자 중간에 끼어도 단어를 나누지 않는 태그
const INLINE_TAGS = new Set([
  "a",
  "abbr",
  "b",
  "bdi",
  "bdo",
  "cite",
  "code",
  "del",
  "dfn",
  "em",
  "font",
  "i",
  "ins",
  "kbd",
  "mark",
  "q",
  "s",
  "samp",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "time",
  "u",
  "var",
  "wbr",
]);

export type PageText = {
  // 제목이 없으면 null
  title: string | null;
  // 본문이 없으면 null
  text: string | null;
  // 비밀번호 칸이 있고 글이 짧으면 true
  isLogin: boolean;
};

export function extractPage(bytes: Buffer, contentType: string): PageText {
  const content = decode(bytes, contentType);
  if (/^text\/plain\b/i.test(contentType)) {
    const text = tidy(content).slice(0, TEXT_MAX_LENGTH);
    return { title: null, text: text || null, isLogin: false };
  }
  return extractHtml(content);
}

// 글자 표기 방식(UTF-8, EUC-KR 등)은 응답에 적힌 것을 먼저 쓰고, 없으면 HTML 앞부분에서 찾는다.
function decode(bytes: Buffer, contentType: string): string {
  const head = bytes.subarray(0, 4096).toString("latin1");
  const charset =
    /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ??
    /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1] ??
    "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    // 모르는 이름이 적혀 있으면 가장 흔한 방식으로 읽는다.
    return new TextDecoder().decode(bytes);
  }
}

function extractHtml(html: string): PageText {
  let title = "";
  let socialTitle = "";
  let hasPasswordInput = false;
  let isInTitle = false;
  // 열려 있는 태그의 깊이. 0보다 크면 그 태그 안에 있다.
  let skipDepth = 0;
  let linkDepth = 0;
  let mainDepth = 0;

  const all: string[] = [];
  const main: string[] = [];
  const allPlain: string[] = [];
  const mainPlain: string[] = [];

  function addText(text: string, isLink: boolean) {
    all.push(text);
    if (!isLink) allPlain.push(text);
    if (mainDepth === 0) return;
    main.push(text);
    if (!isLink) mainPlain.push(text);
  }

  const parser = new Parser({
    onopentag(name, attributes) {
      if (name === "meta" && attributes.property === "og:title") {
        socialTitle ||= attributes.content ?? "";
      }
      if (name === "input" && attributes.type?.toLowerCase() === "password") {
        hasPasswordInput = true;
      }
      if (name === "title" && skipDepth === 0 && !title) isInTitle = true;
      if (SKIPPED_TAGS.has(name)) skipDepth++;
      if (name === "a") linkDepth++;
      if (name === "main" || name === "article") mainDepth++;
      if (!INLINE_TAGS.has(name)) addText(" ", false);
    },
    ontext(text) {
      if (isInTitle) title += text;
      else if (skipDepth === 0) addText(text, linkDepth > 0);
    },
    onclosetag(name) {
      if (name === "title") isInTitle = false;
      if (!INLINE_TAGS.has(name)) addText(" ", false);
      if (SKIPPED_TAGS.has(name)) skipDepth--;
      if (name === "a") linkDepth--;
      if (name === "main" || name === "article") mainDepth--;
    },
  });
  parser.end(html);

  const allLength = tidy(allPlain.join("")).length;
  const mainLength = tidy(mainPlain.join("")).length;
  // 본문 자리(main, article)에 글이 있으면 그 부분만 쓴다. 메뉴나 추천 글이 섞이지 않는다.
  const body = mainLength >= TEXT_MIN_LENGTH ? main : all;

  return {
    title: tidy(title || socialTitle).slice(0, TITLE_MAX_LENGTH) || null,
    text:
      allLength >= TEXT_MIN_LENGTH
        ? tidy(body.join("")).slice(0, TEXT_MAX_LENGTH)
        : null,
    isLogin: hasPasswordInput && allLength < LOGIN_TEXT_MAX_LENGTH,
  };
}

// 이어진 빈칸과 줄바꿈을 하나로 줄인다. DB에 넣을 수 없는 글자(\0)도 뺀다.
function tidy(text: string): string {
  return text.replace(/[\s\0]+/g, " ").trim();
}
