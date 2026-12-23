import { number, topicButton } from "@/app/ui/classes";
import { sampleTopics } from "./sample-links";

// 시안들이 함께 쓰는 주제 버튼 줄. 실제 화면(app/links/link-browser.tsx)과 같은 모양이다.
// 시안이라 눌러도 좁혀지지 않는다.
export function TopicChips() {
  return (
    <ul aria-label="주제별 개수" className="flex flex-wrap gap-2">
      {sampleTopics().map((topic) => (
        <li key={topic.name} className="min-w-0">
          {topic.canPick ? (
            <button type="button" aria-pressed={false} className={topicButton}>
              {topic.name} <span className={number}>{topic.count}</span>
            </button>
          ) : (
            // '나누는 중'은 누를 수 없으므로 버튼이 아니라 보조 글자로 그린다.
            <span className="flex min-h-11 items-center text-sm text-sub">
              <span>
                {topic.name} <span className={number}>{topic.count}</span>
              </span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
