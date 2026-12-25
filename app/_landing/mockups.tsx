import type { ReactNode } from "react";
import {
  asButton,
  badge,
  badgeOpens,
  fieldLabel,
  input,
  linkTitle,
  number,
  pageTitle,
  primaryButton,
  rowWithAction,
  secondaryButton,
  subText,
  textLink,
  topicButton,
  topicButtonPicked,
} from "@/app/ui/classes";
import styles from "./landing.module.css";
import { Phone } from "./phone";

// 소개 화면(/)의 아이폰 목업 세 장. 실제 '내 자료' 화면(app/links)을 같은 클래스로 작게 그린 그림이다.
// - 그림이라 누를 수 있는 것(button, input, a)과 제목(h1~h6)을 넣지 않는다. 화면 읽기 프로그램은 읽지 않는다.
// - 예시 링크만 그린다. 실제 자료는 읽지 않는다.
// - 움직임은 landing.module.css에 있다. 클래스 없이 보이는 모양이 움직임이 끝난 한 장이다.

type Sample = { title: string; address: string; topic: string; savedOn: string };

const GRID: Sample = {
  title: "CSS 그리드로 카드 배치하기",
  address: "https://example.com/css/grid-cards",
  topic: "개발",
  savedOn: "2026년 12월 24일",
};
const JAPCHAE: Sample = {
  title: "당면으로 잡채 만들기",
  address: "https://example.org/recipe/japchae",
  topic: "요리",
  savedOn: "2026년 12월 23일",
};
const FORM: Sample = {
  title: "리액트 폼 상태 다루기",
  address: "https://example.net/react/form-state",
  topic: "개발",
  savedOn: "2026년 12월 22일",
};
const PIVOT: Sample = {
  title: "피벗 테이블 만드는 법",
  address: "https://example.com/excel/pivot-table",
  topic: "엑셀",
  savedOn: "2026년 12월 21일",
};

// 머리와 링크 담기 칸의 높이(32 + 24 + 72 + 24). 2·3번 목업은 찾기 칸까지 내린 화면이다.
const SCROLLED_PAST_ADD = -152;

// 움직이는 칸: 공통(5초 한 바퀴)과 그 칸의 움직임을 함께 붙인다.
function m(...names: string[]) {
  return [styles.anim, ...names.map((name) => styles[name])].join(" ");
}

/** 1. 링크를 붙여 넣으면 담겨요 */
export function CollectMockup() {
  return (
    <Phone>
      <div className="space-y-6 p-4">
        <Header />
        <Field label="링크 주소">
          <div className="flex gap-2">
            <Box>
              <Stack>
                <span className={`text-sub ${m("collectPlaceholder")}`}>https://</span>
                <span className={`truncate ${m("collectPasted")}`}>{GRID.address}</span>
              </Stack>
            </Box>
            <span className="relative grid shrink-0 *:[grid-area:1/1]">
              <span className={`${primaryButton} ${asButton}`}>담기</span>
              <span
                className={`h-11 rounded-xl bg-disabled px-4 font-semibold text-disabled-ink ${asButton} ${m("collectBusy")}`}
              >
                담는 중
              </span>
              <Tap className={m("collectTap")} />
            </span>
          </div>
        </Field>
        <Field label="찾기">
          <Box>
            <span className="text-sub">기억나는 단어</span>
          </Box>
        </Field>
        <div className="flex flex-wrap gap-2">
          <TopicChip
            name="개발"
            count={
              <span className="inline-grid *:[grid-area:1/1]">
                <span className={m("collectCountBefore")}>1</span>
                <span className={m("collectCountAfter")}>2</span>
              </span>
            }
          />
          <TopicChip name="요리" count="1" />
          <TopicChip name="엑셀" count="1" />
        </div>
        <List>
          {/* 새로 담은 링크: 맨 위에 들어오고, 본문을 읽기 전에는 제목 자리에 주소가 보인다(S3, S6, S7). */}
          <Item fold={`${styles.open} ${m("collectNew")}`} line="bottom">
            <div className={rowWithAction}>
              {/* 겹쳐 둔 두 글자 중 긴 쪽이 칸 높이를 정한다. 주소가 두 줄로 넘어가면 제목만 보일 때
                  빈 줄이 남으므로, 주소는 한 줄로 줄인다(그림이라 실제 화면과 이 점만 다르다). */}
              <Stack>
                <span className={`${linkTitle} max-w-full truncate ${m("collectBefore")}`}>{GRID.address}</span>
                <span className={`${linkTitle} ${m("collectAfter")}`}>{GRID.title}</span>
              </Stack>
              <EditBadge />
              <Stack className="col-span-2">
                <Meta topic="나누는 중" status="처리 중" savedOn={GRID.savedOn} className={m("collectBefore")} />
                <Meta topic={GRID.topic} status="완료" savedOn={GRID.savedOn} className={m("collectAfter")} />
              </Stack>
              <p className={`col-span-2 truncate ${subText}`}>{GRID.address}</p>
            </div>
          </Item>
          <Item>
            <Row link={JAPCHAE} />
          </Item>
          <Item line="top">
            <Row link={FORM} />
          </Item>
          <Item line="top">
            <Row link={PIVOT} />
          </Item>
        </List>
      </div>
    </Phone>
  );
}

/** 2. 기억나는 단어로 좁혀요 */
export function NarrowMockup() {
  return (
    <Phone>
      <div style={{ marginTop: SCROLLED_PAST_ADD }} className="space-y-6 p-4">
        <Header />
        <AddField />
        <Field label="찾기">
          <Box>
            <Stack>
              <span className={`text-sub ${m("narrowPlaceholder")}`}>기억나는 단어</span>
              <span className={`justify-self-start ${m("narrowTyped")}`}>그리드</span>
            </Stack>
          </Box>
        </Field>
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="relative grid *:[grid-area:1/1]">
              <TopicChip name="개발" count="2" />
              <TopicChip name="개발" count="2" picked className={m("narrowPicked")} />
              <Tap className={m("narrowTap")} />
            </span>
            <TopicChip name="요리" count="1" />
            <TopicChip name="엑셀" count="1" />
          </div>
          <Fold className={`${styles.open} ${m("narrowLine")}`}>
            <ResultLine>
              <span className="grid *:[grid-area:1/1]">
                <span className={m("narrowSearching")}>찾는 중…</span>
                <span className={m("narrowFoundTwo")}>
                  <span className={number}>2</span>개 찾았어요.
                </span>
                <span className={m("narrowSearchingAgain")}>찾는 중…</span>
                <span className={m("narrowFoundOne")}>
                  <span className={number}>1</span>개 찾았어요.
                </span>
              </span>
            </ResultLine>
          </Fold>
          <div className="pt-6">
            <List>
              <Item>
                <Row link={GRID} />
              </Item>
              <Item fold={`${styles.shut} ${m("narrowOtherTopic")}`} line="top">
                <Row link={JAPCHAE} />
              </Item>
              <Item fold={`${styles.shut} ${m("narrowOtherWord")}`} line="top">
                <Row link={FORM} />
              </Item>
              <Item fold={`${styles.shut} ${m("narrowOtherTopic")}`} line="top">
                <Row link={PIVOT} />
              </Item>
            </List>
          </div>
        </div>
      </div>
    </Phone>
  );
}

/** 3. 찾던 자료를 바로 열어요 */
export function OpenMockup() {
  return (
    <Phone>
      <div style={{ marginTop: SCROLLED_PAST_ADD }} className="space-y-6 p-4">
        <Header />
        <AddField />
        <Field label="찾기">
          <Box>
            <span>그리드</span>
          </Box>
        </Field>
        <div>
          <div className="flex flex-wrap gap-2">
            <TopicChip name="개발" count="2" picked />
            <TopicChip name="요리" count="1" />
            <TopicChip name="엑셀" count="1" />
          </div>
          <ResultLine>
            <span>
              <span className={number}>1</span>개 찾았어요.
            </span>
          </ResultLine>
          <div className="pt-6">
            <List>
              <Item>
                <Row link={GRID} tap={m("openTap")} />
              </Item>
            </List>
          </div>
        </div>
      </div>
      <NewTab />
    </Phone>
  );
}

// 제목을 누르면 열리는 새 탭: 위에 주소 칸과 탭 개수, 아래에 원래 페이지(예시 글).
function NewTab() {
  return (
    <div className={`absolute inset-0 z-[5] bg-white ${styles.openTab} ${m("openTab")}`}>
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-line px-3 text-sm text-sub">
          <span className="truncate">example.com/css/grid-cards</span>
        </span>
        <span className="flex size-7 items-center justify-center rounded-lg border border-ink text-sm font-semibold">
          2
        </span>
      </div>
      <div className="space-y-3 p-4">
        <p className={subText}>example.com · 개발 노트</p>
        <p className={pageTitle}>{GRID.title}</p>
        <p>
          카드를 여러 줄로 늘어놓을 때는 grid-template-columns에 repeat와
          minmax를 함께 써요.
        </p>
        <p>
          화면이 좁아지면 한 줄에 들어가는 카드 수가 저절로 줄어서, 폰과 PC에서
          모두 고르게 보여요.
        </p>
        <p>카드 사이 간격은 gap 하나로 정해요.</p>
      </div>
    </div>
  );
}

// ── 실제 화면의 조각 (app/links/page.tsx, link-browser.tsx, add-link-form.tsx와 같은 모양) ──

function Header() {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={pageTitle}>내 자료</span>
      <span className="flex gap-x-4 text-sm">
        <span className={textLink}>방문 기록에서 담기</span>
        <span className={textLink}>설정</span>
      </span>
    </div>
  );
}

function AddField() {
  return (
    <Field label="링크 주소">
      <div className="flex gap-2">
        <Box>
          <span className="text-sub">https://</span>
        </Box>
        <span className={`${primaryButton} ${asButton}`}>담기</span>
      </div>
    </Field>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <span className={fieldLabel}>{label}</span>
      {children}
    </div>
  );
}

// 입력칸 모양
function Box({ children }: { children: ReactNode }) {
  return <div className={`${input} flex items-center`}>{children}</div>;
}

function TopicChip({
  name,
  count,
  picked = false,
  className = "",
}: {
  name: string;
  count: ReactNode;
  picked?: boolean;
  className?: string;
}) {
  return (
    <span className={`${picked ? topicButtonPicked : topicButton} flex items-center ${className}`}>
      <span>
        {name} <span className={number}>{count}</span>
      </span>
    </span>
  );
}

// 결과 줄: 'N개 찾았어요.'와 보조 버튼 '전체 보기'. 주제 버튼과 24px 띄운다.
function ResultLine({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-x-4 pt-6 text-sm">
      {children}
      <span className={`${secondaryButton} ${asButton}`}>전체 보기</span>
    </div>
  );
}

// 한 줄 목록 덩어리. 줄 사이 선은 줄마다 정해(Item의 line), 접힌 줄의 선이 남지 않게 한다.
function List({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">{children}</div>
  );
}

function Item({
  children,
  line,
  fold,
}: {
  children: ReactNode;
  line?: "top" | "bottom";
  fold?: string;
}) {
  const lined =
    line === "top" ? "border-t border-line" : line === "bottom" ? "border-b border-line" : "";
  const body = <div className={lined}>{children}</div>;
  return fold ? <Fold className={fold}>{body}</Fold> : body;
}

// 높이째 접었다 펴는 칸
function Fold({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div className={`grid ${className}`}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

function Row({ link, tap }: { link: Sample; tap?: string }) {
  return (
    <div className={rowWithAction}>
      <p className="relative w-fit">
        <span className={linkTitle}>{link.title}</span>
        {tap && <Tap className={tap} />}
      </p>
      <EditBadge />
      <Meta topic={link.topic} status="완료" savedOn={link.savedOn} className="col-span-2" />
      <p className={`col-span-2 truncate ${subText}`}>{link.address}</p>
    </div>
  );
}

// 실제 화면처럼 제목 줄 오른쪽에 '고치기 ▾'(제목과 메모 고치기, S9)를 붙인다.
function EditBadge() {
  return <span className={`${badge} ${badgeOpens}`}>고치기</span>;
}

// 주제 배지 · 상태 배지 · 담은 날
function Meta({
  topic,
  status,
  savedOn,
  className = "",
}: {
  topic: string;
  status: string;
  savedOn: string;
  className?: string;
}) {
  return (
    <span className={`flex flex-wrap items-center gap-2 ${className}`}>
      {/* 실제 화면처럼 주제 배지 끝에 ▾(눌러서 바꿀 수 있음, S8)를 붙인다. */}
      <span className={`${badge} ${badgeOpens}`}>{topic}</span>
      <span className={badge}>{status}</span>
      <span className={subText}>{savedOn}에 담음</span>
    </span>
  );
}

// 같은 자리에 겹쳐 두고 움직임으로 바꾸는 칸
function Stack({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`grid w-full min-w-0 grid-cols-1 *:[grid-area:1/1] ${className}`}>{children}</span>
  );
}

// 누르는 자리 표시: 글자색 원(44px)을 옅게 띄웠다 지운다.
function Tap({ className }: { className: string }) {
  return (
    <span
      className={`pointer-events-none absolute inset-0 m-auto size-11 rounded-full bg-ink ${styles.tap} ${className}`}
    />
  );
}
