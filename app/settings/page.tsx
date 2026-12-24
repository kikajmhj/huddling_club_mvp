import Link from "next/link";
import {
  card,
  pageTitle,
  secondaryButton,
  textLink,
} from "@/app/ui/classes";
import { YoutubeTerms } from "@/app/ui/youtube-terms";
import { requireUser } from "@/lib/auth";
import { logOut } from "./actions";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <main className="space-y-6">
      <h1 className={pageTitle}>설정</h1>
      <p className={`${card} wrap-anywhere`}>내 이메일: {user.email}</p>
      <YoutubeTerms className={card} />
      <form action={logOut}>
        <button type="submit" className={secondaryButton}>
          로그아웃
        </button>
      </form>
      <Link href="/links" className={`inline-block text-sm ${textLink}`}>
        내 자료
      </Link>
    </main>
  );
}
