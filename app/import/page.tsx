import { headers } from "next/headers";
import Link from "next/link";
import { userAgentFromString } from "next/server";
import { card, pageTitle, textLink } from "@/app/ui/classes";
import { requireConsentedUser } from "@/lib/auth";
import { DAILY_SAVE_LIMIT, getImportContext } from "@/lib/links";
import { ImportFlow } from "./import-flow";

// 방문 기록에서 여러 개를 담으면, 답한 뒤에 4개씩 나눠 본문을 읽고 주제를 나눈다.
// 링크 하나에 보통 몇 초, 길면 1분이 걸리므로 넉넉히 잡는다.
export const maxDuration = 300;

// 방문 기록에서 링크를 골라 담는다(S4, S5). 디자인은 docs/design.md 6장의 '방문 기록에서 담기'다.
export default async function ImportPage() {
  const user = await requireConsentedUser();
  // 폰에서는 방문 기록 파일을 열 수 없으므로 안내만 보인다(D1-1, D2).
  const { device } = userAgentFromString((await headers()).get("user-agent") ?? undefined);
  const isPhone = device.type === "mobile" || device.type === "tablet";

  return (
    <main className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className={pageTitle}>방문 기록에서 담기</h1>
        <Link href="/links" className={`text-sm ${textLink}`}>
          내 자료
        </Link>
      </header>
      {isPhone ? (
        <p className={card}>PC에서 열어 주세요.</p>
      ) : (
        <ImportFlow {...await getImportContext(user.id)} dailyLimit={DAILY_SAVE_LIMIT} />
      )}
    </main>
  );
}
