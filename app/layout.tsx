import type { Metadata } from "next";
import localFont from "next/font/local";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  // 공유 정보(og:url, og:image)를 배포 주소로 적는다. 로그인 메일의 주소와 같은 값이다.
  metadataBase: new URL(getSiteUrl()),
  title: "내 자료",
  description: "예전에 봤던 페이지를 주제와 단어로 다시 찾아요.",
};

// SUIT Variable(SIL OFL 1.1, app/fonts/SUIT-LICENSE.txt). globals.css의 --font-sans가 이 값을 쓴다.
const suit = localFont({
  src: "./fonts/SUIT-Variable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-suit",
});

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={suit.variable}>
      {/* 화면 너비는 576px까지. 소개 화면(data-landing)만 PC에서 글과 목업을 나란히 두려고 1024px까지 넓힌다. */}
      <body className="mx-auto max-w-xl break-keep bg-page p-4 text-ink has-[[data-landing]]:max-w-5xl">
        {children}
      </body>
    </html>
  );
}
