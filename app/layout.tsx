import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "내 자료",
  description: "예전에 봤던 페이지를 주제와 단어로 다시 찾아요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="mx-auto max-w-xl break-keep p-4 text-gray-900">{children}</body>
    </html>
  );
}
