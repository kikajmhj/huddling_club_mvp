import Link from "next/link";
import { requireConsentedUser } from "@/lib/auth";

export default async function LinksPage() {
  await requireConsentedUser();

  return (
    <main className="space-y-4">
      <h1 className="text-xl font-bold">내 자료</h1>
      <p>아직 담은 링크가 없어요.</p>
      <Link href="/settings" className="underline">
        설정
      </Link>
    </main>
  );
}
