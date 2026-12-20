import "server-only";
import { lookup as resolveHost } from "node:dns";
import { request as requestHttp, type IncomingMessage } from "node:http";
import { request as requestHttps } from "node:https";
import { BlockList, isIP, isIPv4, type LookupFunction } from "node:net";
import { pipeline, type Readable } from "node:stream";
import {
  createBrotliDecompress,
  createGunzip,
  createInflate,
} from "node:zlib";

// 사용자가 담은 주소는 믿을 수 없다. 서버만 닿을 수 있는 내부 주소를 대신 열어 주지 않도록,
// 이 파일은 인터넷에 공개된 주소에만 접속하고 읽는 시간과 양을 제한한다.
const TIMEOUT_MS = 15_000;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
// 글자를 뽑을 수 있는 형식. 그림, PDF, 내려받는 파일은 읽지 않는다.
const READABLE_TYPES = /^(text\/html|application\/xhtml\+xml|text\/plain)\b/i;

// 로그인 정보나 쿠키는 넣지 않는다.
const REQUEST_HEADERS = {
  accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
  "accept-encoding": "gzip, deflate, br",
  "accept-language": "ko,en;q=0.8",
  "user-agent": "Mozilla/5.0 (compatible; LinkReader/1.0)",
};

export type FetchedPage = {
  // 다른 주소로 넘어간 뒤 마지막으로 읽은 주소
  url: URL;
  contentType: string;
  bytes: Buffer;
};

export async function fetchPublicPage(address: string): Promise<FetchedPage> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = new URL(address);

  for (let hops = 0; hops <= MAX_REDIRECTS; hops++) {
    const response = await requestPublic(url, signal);
    const status = response.statusCode ?? 0;
    const { location } = response.headers;

    if (REDIRECT_STATUSES.has(status) && location) {
      response.destroy();
      url = new URL(location, url);
      continue;
    }
    if (status !== 200) {
      response.destroy();
      throw fetchError(`HTTP_${status}`);
    }
    const contentType = response.headers["content-type"] ?? "text/html";
    if (!READABLE_TYPES.test(contentType)) {
      response.destroy();
      throw fetchError("NOT_READABLE_TYPE");
    }
    return { url, contentType, bytes: await readBytes(response) };
  }
  throw fetchError("TOO_MANY_REDIRECTS");
}

function requestPublic(url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw fetchError("NOT_HTTP");
  }
  // 숫자로 된 주소는 아래의 lookup을 거치지 않으므로 여기서 확인한다.
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && !isPublicAddress(host)) throw fetchError("NOT_PUBLIC");

  const send = url.protocol === "https:" ? requestHttps : requestHttp;
  return new Promise((resolve, reject) => {
    send(
      {
        hostname: host,
        port: url.port,
        // 주소에 든 아이디와 비밀번호(user:pass@)는 일부러 넘기지 않는다.
        path: url.pathname + url.search,
        headers: REQUEST_HEADERS,
        // 연결을 다시 쓰지 않는다. 접속할 때마다 가리키는 곳을 새로 확인한다.
        agent: false,
        lookup: lookupPublic,
        signal,
      },
      resolve,
    )
      .on("error", reject)
      .end();
  });
}

// 주소 이름이 실제로 가리키는 곳을 확인하고, 확인한 바로 그곳을 접속에 쓰게 돌려준다.
// 확인과 접속을 따로 하면 그 사이에 가리키는 곳을 내부 주소로 바꿔치기할 수 있다.
const lookupPublic: LookupFunction = (hostname, options, callback) => {
  resolveHost(hostname, { all: true, order: "ipv4first" }, (error, found) => {
    if (error) return callback(error, "");
    if (!found.length || !found.every((a) => isPublicAddress(a.address))) {
      return callback(fetchError("NOT_PUBLIC"), "");
    }
    const [first] = found;
    if (options.all) return callback(null, [first]);
    callback(null, first.address, first.family);
  });
};

const PRIVATE_IPV4 = blockList("ipv4", [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
]);

// IPv6는 공개용으로 나눠 준 범위(2000::/3)만 허락하고,
// 그 안에서도 다른 주소를 감싸 나르거나 문서용으로 떼어 둔 범위는 막는다.
const PUBLIC_IPV6 = blockList("ipv6", [["2000::", 3]]);
const SPECIAL_IPV6 = blockList("ipv6", [
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["3fff::", 20],
]);

function isPublicAddress(address: string): boolean {
  if (isIPv4(address)) return !PRIVATE_IPV4.check(address, "ipv4");
  return (
    PUBLIC_IPV6.check(address, "ipv6") && !SPECIAL_IPV6.check(address, "ipv6")
  );
}

function blockList(
  family: "ipv4" | "ipv6",
  subnets: [network: string, prefix: number][],
): BlockList {
  const list = new BlockList();
  for (const [network, prefix] of subnets) {
    list.addSubnet(network, prefix, family);
  }
  return list;
}

// 압축을 푼 뒤의 크기로 세고, 한도를 넘으면 거기까지만 읽는다.
async function readBytes(response: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of decompress(response)) {
    chunks.push(chunk);
    size += chunk.length;
    if (size >= MAX_BYTES) break;
  }
  return Buffer.concat(chunks).subarray(0, MAX_BYTES);
}

function decompress(response: IncomingMessage): Readable {
  const encoding = (response.headers["content-encoding"] ?? "").toLowerCase();
  if (!encoding || encoding === "identity") return response;

  const decoder =
    encoding === "gzip" || encoding === "x-gzip"
      ? createGunzip()
      : encoding === "deflate"
        ? createInflate()
        : encoding === "br"
          ? createBrotliDecompress()
          : null;
  if (!decoder) {
    response.destroy();
    throw fetchError("UNKNOWN_ENCODING");
  }
  // 오류는 decoder를 읽는 쪽으로 전해진다.
  return pipeline(response, decoder, () => {});
}

// 주소는 개인적인 내용이라 오류에 넣지 않는다.
function fetchError(code: string): NodeJS.ErrnoException {
  return Object.assign(new Error("페이지를 가져오지 못함"), { code });
}
