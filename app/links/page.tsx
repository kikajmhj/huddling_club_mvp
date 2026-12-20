import Link from "next/link";
import { requireConsentedUser } from "@/lib/auth";
import { listLinks } from "@/lib/links";
import { AddLinkForm } from "./add-link-form";

// 서버가 어디에 있든 날짜는 한국 시간으로 보여 준다.
const DATE_FORMAT = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeZone: "Asia/Seoul",
});

export default async function LinksPage() {
  const user = await requireConsentedUser();
  const links = await listLinks(user.id);

  return (
    <main className="space-y-4">
      <h1 className="text-xl font-bold">내 자료</h1>
      <AddLinkForm />
      {links.length === 0 ? (
        <p>아직 담은 링크가 없어요.</p>
      ) : (
        <ul className="divide-y divide-gray-300">
          {links.map((link) => (
            <li key={link.id} className="break-words py-3">
              <p>{link.title}</p>
              <p className="text-sm text-gray-600">
                {new URL(link.url).hostname} ·{" "}
                {DATE_FORMAT.format(link.lastSavedAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <Link href="/settings" className="underline">
        설정
      </Link>
    </main>
  );
}
