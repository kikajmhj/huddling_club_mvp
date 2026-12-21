// DB의 links.url, links.url_key 길이 제한과 같은 값이다.
const URL_MAX_LENGTH = 2048;

// 어디서 눌러 들어왔는지 알려고 광고나 뉴스레터가 붙이는 꼬리표. 떼어도 같은 페이지가 열린다.
const TRACKING_PREFIX = "utm_";
const TRACKING_NAMES = new Set([
  "gclid",
  "gbraid",
  "wbraid",
  "dclid",
  "fbclid",
  "igshid",
  "msclkid",
  "mc_cid",
  "mc_eid",
]);

// 보이지 않거나 글의 방향을 바꾸는 글자. 이런 글자가 풀려 나오면 주소가 실제와 다르게 보일 수 있다.
const HIDDEN_CHARS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

export type LinkUrl = {
  url: string;
  // 같은 링크인지 비교할 때만 쓰는 주소
  key: string;
};

// 붙여 넣은 글자가 담을 수 있는 주소면 정리해서 돌려주고, 아니면 null을 돌려준다.
export function parseLinkUrl(input: string): LinkUrl | null {
  const text = input.trim();
  // 주소 뒤에 다른 글이 붙어 있으면 URL이 빈칸까지 주소로 바꿔 버리므로 먼저 거른다.
  if (/\s/.test(text) || !URL.canParse(text)) return null;

  const url = new URL(text);
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.href.length > URL_MAX_LENGTH) return null;

  return { url: url.href, key: toKey(url) };
}

// 저장한 주소를 사람이 읽기 쉽게 바꾼다. 한글처럼 %로 바뀌어 저장된 글자를 되돌린다.
// 복사해서 브라우저에 붙여 넣으면 같은 페이지가 열려야 하므로, 되돌리면 뜻이 바뀌는 글자
// (/, ?, #, & 같은 기호와 % 자체)는 그대로 둔다. 숨은 글자가 나오면 저장한 주소를 그대로 보여 준다.
export function displayUrl(href: string): string {
  try {
    // decodeURI는 기호는 되돌리지 않지만 %25는 %로 되돌리므로, 한 번 더 감싸서 %25로 남긴다.
    const text = decodeURI(href.replace(/%25/gi, "%2525"));
    return HIDDEN_CHARS.test(text) ? href : text;
  } catch {
    // 잘못된 % 표기가 있으면 되돌리지 않는다.
    return href;
  }
}

function toKey(url: URL): string {
  const key = new URL(url);
  // searchParams로 지우면 남은 글자의 표기까지 바뀐다. 꼬리표만 빼고 나머지는 그대로 둔다.
  key.search = url.search
    .slice(1)
    .split("&")
    .filter((part) => !isTracking(part.split("=", 1)[0]))
    .join("&");
  return key.href;
}

function isTracking(name: string): boolean {
  const lowerName = name.toLowerCase();
  return (
    lowerName.startsWith(TRACKING_PREFIX) || TRACKING_NAMES.has(lowerName)
  );
}
