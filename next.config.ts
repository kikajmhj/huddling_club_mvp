import type { NextConfig } from "next";

// cacheComponents는 켜지 않는다. 로그인한 뒤의 화면은 모두 개인 자료라서
// 요청할 때마다 새로 그리고, 어디에도 캐시를 남기지 않는다.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
