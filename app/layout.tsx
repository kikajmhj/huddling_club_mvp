import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

export const metadata: Metadata = {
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
      <body className="mx-auto max-w-xl break-keep bg-page p-4 text-ink">
        {children}
      </body>
    </html>
  );
}
