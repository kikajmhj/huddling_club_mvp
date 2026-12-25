"use client";

import Link from "next/link";
import { useState } from "react";
import { type LinkActions, LinkActionsContext } from "@/app/links/link-actions";
import { type DoneTexts, LinkBrowser } from "@/app/links/link-browser";
import { asButton, card, primaryButton } from "@/app/ui/classes";
import { checkLinkText } from "@/lib/link-text";
import type { LinkView } from "@/lib/link-view";
import { checkTopicName } from "@/lib/topic-name";
import {
  EXAMPLE_BODIES,
  EXAMPLE_LINKS,
  EXAMPLE_TOPICS,
  type ExampleTopic,
} from "./examples";
import { countTopics, findLinks } from "./find";

// 바꾼 것이 저장되지 않는다는 것을 함께 알린다 [가정: 문구].
const NOT_SAVED = "둘러보기라 새로 고치면 처음으로 돌아가요.";
const DONE_TEXTS: DoneTexts = {
  topic: `바꿨어요. ${NOT_SAVED}`,
  text: `바꿨어요. ${NOT_SAVED}`,
  trash: `목록에서 뺐어요. ${NOT_SAVED}`,
};

// 둘러보기(S15) 화면의 찾는 칸, 주제, 예시 링크 목록. '내 자료'의 목록(LinkBrowser)을 그대로 쓴다.
// 서버에 아무것도 보내지 않는다. 찾기와 고치기는 이 화면 안에서만 하고, 새로 고치면 처음 예시로 돌아간다.
export function DemoBrowser() {
  const [links, setLinks] = useState(EXAMPLE_LINKS);
  // 화면을 열 때 한 번 만든다. setLinks는 바뀌지 않는 함수다.
  const [actions] = useState(() => createExampleActions(setLinks));

  return (
    <LinkActionsContext value={actions}>
      <LinkBrowser
        links={links}
        topics={countTopics(links)}
        addArea={<DemoNotice />}
        doneTexts={DONE_TEXTS}
      />
    </LinkActionsContext>
  );
}

// 담기 칸 자리에 두는 안내. '시작하기'가 이 화면의 핵심 버튼이다 [가정: 문구].
function DemoNotice() {
  return (
    <section
      aria-label="둘러보기 안내"
      className={`${card} flex flex-col gap-3 md:flex-row md:items-center`}
    >
      <p className="md:flex-1">예시 자료예요. 내 링크를 담으려면 시작하기를 눌러 주세요.</p>
      <Link href="/login" className={`${primaryButton} ${asButton} w-full md:w-auto`}>
        시작하기
      </Link>
    </section>
  );
}

// '내 자료'의 서버 동작과 같은 모양으로 답하되, 예시 목록만 바꾼다.
// 찾기와 고치기가 늘 마지막 목록을 보도록 목록을 여기에도 들고 있고, 바뀔 때마다 화면(onChange)에 알린다.
function createExampleActions(onChange: (links: LinkView[]) => void): LinkActions {
  let links = EXAMPLE_LINKS;
  // 링크가 하나도 없게 된 주제도 남겨 둔다. 그 이름을 다시 적으면 그 주제로 돌아간다('내 자료'와 같다).
  const topics: ExampleTopic[] = [...EXAMPLE_TOPICS];

  function update(next: LinkView[]) {
    links = next;
    onChange(next);
  }

  function addTopic(name: string): ExampleTopic {
    const topic = { id: `new-topic-${topics.length + 1}`, name };
    topics.push(topic);
    return topic;
  }

  return {
    search: async (request) => findLinks(links, EXAMPLE_BODIES, request),
    // 행동 기록(D14)은 남기지 않는다. 둘러보기에는 계정이 없다.
    markSearchStart: async () => {},
    markLinkOpened: async () => {},

    // 기존 주제는 이름으로 찾는다. 영어 대소문자는 가리지 않는다(lib/topics.ts setUserTopic).
    changeTopic: async (linkId, name) => {
      const checked = checkTopicName(name);
      if (!checked.ok) return { status: "invalid", problem: checked.problem };
      const link = links.find((item) => item.id === linkId);
      if (!link) return { status: "not_found" };
      const same = topics.find(
        (topic) => topic.name.toLowerCase() === checked.name.toLowerCase(),
      );
      if (same && same.id === link.topicId) return { status: "unchanged" };
      const topic = same ?? addTopic(checked.name);
      update(
        links.map((item) =>
          item.id === linkId
            ? { ...item, topicId: topic.id, topicLabel: topic.name }
            : item,
        ),
      );
      return { status: "changed" };
    },

    // title은 고쳤을 때만 온다. 메모를 비우면 null이 된다(lib/link-text.ts).
    saveTitleAndMemo: async (linkId, title, memo) => {
      const checked = checkLinkText(title, memo);
      if (!checked.ok) return { status: "invalid", problem: checked.problem };
      if (!links.some((item) => item.id === linkId)) return { status: "not_found" };
      update(
        links.map((item) =>
          item.id === linkId
            ? { ...item, title: checked.title ?? item.title, memo: checked.memo }
            : item,
        ),
      );
      return { status: "saved" };
    },

    // 휴지통이 없으므로 목록에서 빼기만 한다 [가정].
    moveToTrash: async (linkId) => {
      if (!links.some((item) => item.id === linkId)) return { status: "not_found" };
      update(links.filter((item) => item.id !== linkId));
      return { status: "trashed" };
    },
  };
}
