import type { Metadata } from "next";
import { card, pageTitle, subText } from "@/app/ui/classes";
import { Analytics } from "@/app/ui/google-analytics";
import { GoogleButton } from "./google-button";
import { LoginForm } from "./login-form";

// 탭 제목. 기본값(app/layout.tsx)은 '내 자료'라서, GA 보고서에서 로그인 화면이 '내 자료'로 보이지 않게 따로 정한다.
export const metadata: Metadata = { title: "로그인" };

// 탈퇴하면(S13) 서버가 ?withdrawn=1을 붙여 이 화면으로 보낸다.
// 방문 분석(GA)은 이 화면까지만 넣는다. 아래 /login/verify(주소에 로그인 토큰)에는 넣지 않는다(D21).
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { withdrawn } = await searchParams;

  return (
    <>
      <main className="space-y-6">
        {withdrawn === "1" && (
          <p role="status" className={card}>
            탈퇴했어요. 자료는 30일 뒤 완전히 지워져요. 그 전에 같은 이메일로
            로그인하면 되살릴 수 있어요.
          </p>
        )}
        <header className="space-y-1">
          <h1 className={pageTitle}>로그인</h1>
          <p>예전에 봤던 페이지를 주제와 단어로 다시 찾아요.</p>
        </header>
        <LoginForm />
        <p className={`text-center ${subText}`}>또는</p>
        <GoogleButton />
      </main>
      <Analytics />
    </>
  );
}
