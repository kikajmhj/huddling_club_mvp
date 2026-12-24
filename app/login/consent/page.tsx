import { redirect } from "next/navigation";
import { logOut } from "@/app/settings/actions";
import { card, pageTitle, secondaryButton } from "@/app/ui/classes";
import { YoutubeTerms } from "@/app/ui/youtube-terms";
import { requireUser } from "@/lib/auth";
import { hasAiConsent } from "@/lib/users";
import { ConsentForm } from "./consent-form";

export default async function ConsentPage() {
  const user = await requireUser();
  if (await hasAiConsent(user.id)) redirect("/links");

  return (
    <main className="space-y-6">
      <h1 className={pageTitle}>시작하기 전에</h1>
      <p className={card}>
        주제를 나누려고 제목, 사이트 주소, 본문 앞 2,000자, 내 주제 이름을 외부
        AI에 보내요. 메모와 이메일은 보내지 않아요.
      </p>
      <YoutubeTerms className={card} />
      <ConsentForm />
      <form action={logOut}>
        <button type="submit" className={secondaryButton}>
          로그아웃
        </button>
      </form>
    </main>
  );
}
