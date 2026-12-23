import Link from "next/link";
import { subText, textLink } from "@/app/ui/classes";

const DRAFTS = [
  { key: "a", label: "A" },
  { key: "a2", label: "A-2" },
  { key: "b", label: "B" },
] as const;

export type DraftKey = (typeof DRAFTS)[number]["key"];

// 시안 맨 위의 작은 줄. 지금 보는 시안이 무엇인지 알리고 다른 시안과 오가게 한다.
export function DraftNav({ current }: { current: DraftKey }) {
  return (
    <nav aria-label="시안" className={`flex flex-wrap gap-x-4 gap-y-2 ${subText}`}>
      <span>예시 자료 · 시안</span>
      {DRAFTS.map((draft) =>
        draft.key === current ? (
          <span key={draft.key} aria-current="page" className="font-semibold text-ink">
            {draft.label}
          </span>
        ) : (
          <Link key={draft.key} href={`/drafts/${draft.key}`} className={textLink}>
            {draft.label}
          </Link>
        ),
      )}
      <Link href="/links" className={textLink}>
        지금 화면
      </Link>
    </nav>
  );
}
