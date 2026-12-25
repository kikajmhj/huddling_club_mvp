import Link from "next/link";
import {
  card,
  pageTitle,
  secondaryButton,
  sectionTitle,
  subText,
  textLink,
} from "@/app/ui/classes";
import { YoutubeTerms } from "@/app/ui/youtube-terms";
import { requireUser } from "@/lib/auth";
import { toTrashView } from "@/lib/link-view";
import { listTrash } from "@/lib/links";
import { logOut } from "./actions";
import { TrashList } from "./trash-list";

const TRASH_HEADING = "trash-heading";

export default async function SettingsPage() {
  const user = await requireUser();
  const trash = await listTrash(user.id);

  return (
    // 아래 여백(pb-20): 결과 토스트가 마지막 줄을 가리지 않게 한다.
    <main className="space-y-6 pb-20">
      <h1 className={pageTitle}>설정</h1>
      <p className={`${card} wrap-anywhere`}>내 이메일: {user.email}</p>
      {/* 휴지통(S12, D13). 제목은 마지막 줄을 되살린 뒤 커서를 둘 곳이라 tabIndex를 준다. */}
      <section aria-labelledby={TRASH_HEADING} className="space-y-3">
        <h2 id={TRASH_HEADING} tabIndex={-1} className={sectionTitle}>
          휴지통
        </h2>
        <p className={subText}>지운 링크는 30일 동안 여기 있다가 완전히 지워져요.</p>
        <TrashList
          items={trash.map((link) => toTrashView(link))}
          headingId={TRASH_HEADING}
        />
      </section>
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
