'use client';

/**
 * 블로그 본문 상단 "이 글 핵심 요약 + 바로가기" 카드.
 *
 * 위치: 대가성 고지(AffiliateDisclosure) 아래, 본문 첫 문단보다 위.
 *  - 광고가 아니며 애드센스 슬롯을 이 카드 안/바로 앞에 끼우지 않는다(PR #16 배치 유지).
 *  - 상품 링크(쿠팡·아마존 제휴)는 넣지 않는다. 여기 링크는 모두 사이트 내부 페이지다.
 *  - 요약 문장은 src/lib/postSummary.ts 가 본문의 번호 소제목·가격대 줄에서 뽑은 사실만 쓴다.
 *  - /deals/ 는 한국어 단일 페이지라 ko 에서만 노출한다.
 */
import React from 'react';
import { Link } from '@/i18n/navigation';
import type { PostSummary } from '@/lib/postSummary';

interface PostSummaryCardProps {
    locale: string;
    summary: PostSummary;
    updated?: string;
    readTime?: string;
}

interface SummaryLink {
    href: string;
    label: string;
    primary?: boolean;
}

interface SummaryCopy {
    aria: string;
    heading: string;
    items: (count: number, names: string, rest: number) => string;
    price: (range: string) => string;
    meta: (parts: string[]) => string;
    links: SummaryLink[];
}

const COPY: Record<string, SummaryCopy> = {
    ko: {
        aria: '이 글 핵심 요약',
        heading: '이 글 핵심 요약',
        items: (count, names, rest) => `추천 아이템 ${count}가지 — ${names}${rest > 0 ? ` 외 ${rest}가지` : ''}`,
        price: (range) => `아이템별 가격대 ${range}`,
        meta: (parts) => parts.join(' · '),
        links: [
            { href: '/deals', label: '🔔 오늘의 최저가 픽 보기', primary: true },
            { href: '/gift', label: '💰 예산별 선물 찾기' },
            { href: '/', label: '🎁 AI 선물 추천' },
        ],
    },
    ja: {
        aria: 'この記事のポイント',
        heading: 'この記事のポイント',
        items: (count, names, rest) => `おすすめギフト${count}選 — ${names}${rest > 0 ? ` ほか${rest}点` : ''}`,
        price: (range) => `価格帯の目安 ${range}`,
        meta: (parts) => parts.join('・'),
        links: [
            { href: '/gift', label: '💰 予算別ギフトを探す', primary: true },
            { href: '/', label: '🎁 AIギフト診断' },
        ],
    },
    en: {
        aria: 'Key takeaways',
        heading: 'Key takeaways',
        items: (count, names, rest) => `Top ${count} picks — ${names}${rest > 0 ? ` + ${rest} more` : ''}`,
        price: (range) => `Typical price range: ${range}`,
        meta: (parts) => parts.join(' · '),
        links: [
            { href: '/gift', label: '💰 Gift guides by budget', primary: true },
            { href: '/', label: '🎁 Get AI gift picks' },
        ],
    },
};

export default function PostSummaryCard({ locale, summary, updated = '', readTime = '' }: PostSummaryCardProps) {
    const copy = COPY[locale];
    if (!copy) return null;

    const separator = locale === 'ja' ? '・' : locale === 'en' ? ', ' : ' · ';
    const names = summary.items.slice(0, 3).join(separator);
    const rest = Math.max(0, summary.itemCount - 3);

    const metaParts: string[] = [];
    if (updated) metaParts.push(locale === 'ja' ? `最終更新 ${updated}` : locale === 'en' ? `Updated ${updated}` : `최종 업데이트 ${updated}`);
    if (readTime) {
        if (locale === 'ja') metaParts.push(`読了目安 ${readTime}`);
        else if (locale === 'en') metaParts.push(/분$/.test(readTime) ? `${parseInt(readTime, 10)} min read` : `${readTime} read`);
        else metaParts.push(`읽는 시간 ${readTime}`);
    }

    return (
        <aside
            aria-label={copy.aria}
            className="mb-8 rounded-2xl border border-white/15 bg-white/10 px-5 py-5 text-left"
        >
            <p className="text-base font-bold text-[var(--text-main)]">📌 {copy.heading}</p>

            {(summary.itemCount > 0 || summary.priceRange) && (
                <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-[var(--text-main-90)]">
                    {summary.itemCount > 0 && names && (
                        <li>
                            <span aria-hidden="true">✅ </span>
                            {copy.items(summary.itemCount, names, rest)}
                        </li>
                    )}
                    {summary.priceRange && (
                        <li>
                            <span aria-hidden="true">💰 </span>
                            {copy.price(summary.priceRange)}
                        </li>
                    )}
                </ul>
            )}

            {metaParts.length > 0 && (
                <p className="mt-2 text-xs text-[var(--text-main-70)]">🗓️ {copy.meta(metaParts)}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
                {copy.links.map((link) =>
                    link.primary ? (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="btn-primary inline-block text-sm px-4 py-2"
                        >
                            {link.label}
                        </Link>
                    ) : (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="inline-block text-sm bg-white/20 hover:bg-white/30 text-[var(--text-main)] px-4 py-2 rounded-full transition-colors"
                        >
                            {link.label}
                        </Link>
                    ),
                )}
            </div>
        </aside>
    );
}
