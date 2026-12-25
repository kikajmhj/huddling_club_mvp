import { card, pageTitle, subText } from "@/app/ui/classes";
import { GoogleButton } from "./google-button";
import { LoginForm } from "./login-form";

// 탈퇴하면(S13) 서버가 ?withdrawn=1을 붙여 이 화면으로 보낸다.
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { withdrawn } = await searchParams;

  return (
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
  );
}
