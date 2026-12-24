import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentType } from "react";
import {
  asButton,
  badge,
  card,
  pageTitle,
  primaryButton,
  sectionTitle,
  subText,
} from "@/app/ui/classes";
import { FOR_WHOM, NAME, SHARE_DESCRIPTION, WHAT } from "./_landing/copy";
import { CollectMockup, NarrowMockup, OpenMockup } from "./_landing/mockups";
import { PlayWhenVisible } from "./_landing/play-when-visible";

// 처음 들어오는 사람을 위한 소개 화면. 로그인하지 않아도 보이고(proxy.ts), 로그인한 사람은 '내 자료'로 간다.
// 아무것도 입력받지 않는다. '시작하기'는 로그인 화면으로 가는 링크다.
// 기능 순서는 핵심 흐름(04_prd.md 3장, slices.md) 1 → 2 → 3이다.

// 링크를 공유할 때 보이는 제목·설명. 미리보기 이미지는 같은 폴더의 opengraph-image.png, twitter-image.png다
// (/drafts/og를 찍어 만든다).
export const metadata: Metadata = {
  title: NAME,
  description: SHARE_DESCRIPTION,
  openGraph: {
    title: NAME,
    description: SHARE_DESCRIPTION,
    siteName: NAME,
    locale: "ko_KR",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: NAME,
    description: SHARE_DESCRIPTION,
  },
};

type Feature = {
  id: string;
  who: string;
  title: string;
  lines: [string, string];
  Mockup: ComponentType;
};

const FEATURES: Feature[] = [
  {
    id: "collect",
    who: "자료를 모으는 사람",
    title: "링크를 붙여 넣으면 담겨요",
    lines: [
      "주소를 붙여 넣고 '담기'만 누르면 끝이에요.",
      "PC에서는 방문 기록에서 골라 한 번에 담아요.",
    ],
    Mockup: CollectMockup,
  },
  {
    id: "narrow",
    who: "자료를 다시 찾는 사람",
    title: "기억나는 단어로 좁혀요",
    lines: [
      "담은 링크는 주제별로 알아서 나뉘어요.",
      "주제를 고르고 떠오르는 단어를 쓰면 돼요.",
    ],
    Mockup: NarrowMockup,
  },
  {
    id: "open",
    who: "자료를 다시 찾는 사람",
    title: "찾던 자료를 바로 열어요",
    lines: [
      "제목을 누르면 원래 페이지가 새 탭에 열려요.",
      "목록은 그대로라 다음 자료도 이어서 찾아요.",
    ],
    Mockup: OpenMockup,
  },
];

const startButton = `${primaryButton} ${asButton} w-full md:w-auto`;

export default function LandingPage() {
  return (
    // data-landing: 이 화면만 본문 너비를 넓힌다(app/layout.tsx).
    <main data-landing className="space-y-6 pb-6">
      <section aria-labelledby="landing-title" className="space-y-3 py-6">
        <h1 id="landing-title" className={pageTitle}>
          {NAME}
        </h1>
        <p className={sectionTitle}>{FOR_WHOM}</p>
        <p>{WHAT}</p>
        <div className="pt-3">
          <Link href="/login" className={startButton}>
            시작하기
          </Link>
        </div>
      </section>

      {FEATURES.map(({ id, who, title, lines, Mockup }) => (
        <section
          key={id}
          aria-labelledby={`feature-${id}`}
          className="grid overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-2"
        >
          <div className="space-y-3 p-4 md:self-center md:p-6">
            <p>
              <span className={badge}>{who}</span>
            </p>
            <h2 id={`feature-${id}`} className={sectionTitle}>
              {title}
            </h2>
            <p>
              <span className="block">{lines[0]}</span>
              <span className="block">{lines[1]}</span>
            </p>
          </div>
          {/* 목업은 카드 아래 끝에 붙여, 잘린 아래 1/3이 카드 밖으로 이어지는 것처럼 보인다. */}
          <div className="flex justify-center px-4 pt-2 md:self-end md:pt-6">
            <PlayWhenVisible>
              <Mockup />
            </PlayWhenVisible>
          </div>
        </section>
      ))}

      <section aria-labelledby="landing-start" className={`${card} space-y-3 md:p-6`}>
        <h2 id="landing-start" className={sectionTitle}>
          모아 둔 링크, 이제 다시 찾아요
        </h2>
        <p className={subText}>이메일이나 Google 계정으로 로그인하면 바로 쓸 수 있어요.</p>
        <div className="pt-3">
          <Link href="/login" className={startButton}>
            시작하기
          </Link>
        </div>
      </section>
    </main>
  );
}
