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
