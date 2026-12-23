import { pageTitle, subText } from "@/app/ui/classes";
import { startDiscordLogin } from "./actions";
import { DiscordButton } from "./discord-button";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="space-y-6">
      <header className="space-y-1">
        <h1 className={pageTitle}>로그인</h1>
        <p>예전에 봤던 페이지를 주제와 단어로 다시 찾아요.</p>
      </header>
      <LoginForm />
      <p className={`text-center ${subText}`}>또는</p>
      <form action={startDiscordLogin}>
        <DiscordButton />
      </form>
    </main>
  );
}
