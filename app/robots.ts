import type { MetadataRoute } from "next";

// 수집기가 읽는 안내(/robots.txt). 로그인하지 않고 여는 화면만 열어 두고, 개인 화면과 내부 경로는 막는다.
// facebookexternalhit(Threads·Facebook 링크 미리보기)은 따로 적어 둔다. Meta가 이름을 적어 허용하라고 안내한다.
// proxy.ts는 이 파일을 거치지 않는다. 로그인 화면으로 넘기면 수집기가 안내를 읽지 못한다.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: ["*", "facebookexternalhit"],
      allow: ["/", "/demo", "/login"],
      disallow: ["/links", "/import", "/settings", "/drafts", "/login/", "/api/"],
    },
  };
}
