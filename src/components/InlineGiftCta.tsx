/**
 * 본문 중간 내부 링크 CTA (ko·ja)
 *
 * 글을 읽다 "이 정도면 내 예산·관계에 맞는 후보를 바로 보고 싶다"는 지점에
 * /gift/... 가이드와 AI 추천 홈으로 한 번 더 이어 준다.
 * 내부 링크라 nofollow 를 붙이지 않고, 상품 링크(제휴)는 여기에 넣지 않는다.
 */
import React from 'react';
import { Link } from '@/i18n/navigation';

export interface InlineGiftCtaPage {
  slug: string;
  title: string;
}

interface InlineGiftCtaProps {
  locale: string;
  giftPages?: InlineGiftCtaPage[];
}

const COPY: Record<string, { heading: string; body: string; browse: string; ai: string }> = {
  ko: {
    heading: '예산과 대상이 정해졌다면',
    body: '같은 조건으로 고른 후보를 한 번에 비교해 보세요.',
    browse: '선물 가이드 보기',
    ai: '🎁 AI 선물 추천 받기',
  },
  ja: {
    heading: '予算と相手が決まったら',
    body: '同じ条件で選んだ候補をまとめて比較できます。',
    browse: 'ギフトガイドを見る',
    ai: '🎁 AIギフト診断をはじめる',
  },
};

export default function InlineGiftCta({ locale, giftPages = [] }: InlineGiftCtaProps) {
  const copy = COPY[locale];
  if (!copy) return null;

  const pages = (Array.isArray(giftPages) ? giftPages : []).slice(0, 2);

  return (
    <aside className="my-10 rounded-2xl border border-white/15 bg-white/10 px-5 py-5">
      <p className="font-semibold text-[var(--text-main)]">{copy.heading}</p>
      <p className="mt-1 text-sm text-[var(--text-main-70)]">{copy.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {pages.map((page) => (
          <Link
            key={page.slug}
            href={`/gift/${page.slug}`}
            className="inline-block text-sm bg-white/20 hover:bg-white/30 text-[var(--text-main)] px-4 py-2 rounded-full transition-colors"
          >
            {page.title}
          </Link>
        ))}
        <Link href="/" className="btn-primary inline-block text-sm px-4 py-2">
          {copy.ai}
        </Link>
      </div>
    </aside>
  );
}
