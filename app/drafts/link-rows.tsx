import {
  badge,
  errorBadge,
  linkTitle,
  row,
  rowList,
  subText,
} from "@/app/ui/classes";
import type { SampleLink } from "./sample-links";

// 시안 A와 A-2가 함께 쓰는 한 줄 목록. A-2가 실제 화면에 쓰였다(app/links/link-browser.tsx).
// 카드 여러 장 대신 한 덩어리 목록에 1px 선으로 나눠 담는다(무드보드 HabitKit의 한 줄 표).
export function LinkRows({ links }: { links: SampleLink[] }) {
  return (
    <ul aria-label="링크 목록" className={rowList}>
      {links.map((link) => (
        <LinkRow key={link.id} link={link} />
      ))}
    </ul>
  );
}

// 링크 한 줄: 제목 → 주제·상태·담은 날 → 원래 주소. 카드보다 한 줄 짧고 줄 사이에 틈이 없다.
function LinkRow({ link }: { link: SampleLink }) {
  return (
    <li className={row}>
      <p>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className={linkTitle}
        >
          {link.title}
        </a>
      </p>
      <p className="flex flex-wrap items-center gap-2">
        <span className={badge}>
          <span className="sr-only">주제: </span>
          {link.topic}
        </span>
        <span className={link.status === "본문 못 읽음" ? errorBadge : badge}>
          <span className="sr-only">상태: </span>
          {link.status}
        </span>
        <span className={subText}>{link.savedOn}에 담음</span>
      </p>
      <p className={`truncate select-all ${subText}`} title={link.url}>
        {link.url}
      </p>
    </li>
  );
}
