import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logOut } from "./actions";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <main className="space-y-4">
      <h1 className="text-xl font-bold">설정</h1>
      <p className="break-words">내 이메일: {user.email}</p>
      <form action={logOut}>
        <button type="submit" className="border border-gray-900 px-4 py-2">
          로그아웃
        </button>
      </form>
      <Link href="/links" className="underline">
        내 자료
      </Link>
    </main>
  );
}
