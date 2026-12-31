'use client';

import React from 'react';
import { Link } from '@/i18n/navigation';
import AdSense from '@/components/AdSense';
import CoupangDynamicBanner from '@/components/CoupangDynamicBanner';
import CoupangSearchWidget from '@/components/CoupangSearchWidget';
import { ProductGrid, COUPANG_DISCLOSURE } from '@/components/ProductCard';
import AffiliateDisclosure from '@/components/AffiliateDisclosure';
import InlineGiftCta from '@/components/InlineGiftCta';
import PostSummaryCard from '@/components/PostSummaryCard';
import RelatedPosts, { type RelatedPostItem, type RelatedGiftPageItem } from '@/components/RelatedPosts';
import { getPostSummary } from '@/lib/postSummary';
import { amazonDisclosure, amazonSearchUrl, isAmazonAffiliate } from '@/lib/amazon';
import { AMAZON_FALLBACK_KEYWORDS, amazonKeywordFromHeading, isGiftItemHeading } from '@/lib/blogAmazon';
import { JA_AMAZON_FALLBACK_KEYWORDS, jaAmazonKeywordFromHeading } from '@/lib/blogAmazonJa';
import { productsForSection } from '@/lib/blogKo';
import { audienceFromText, parseBudgetFromText } from '@/lib/coupang/curatedPicks';

/**
 * 본문 문단 흐름 안에 In-article 광고를 끼워 넣을 위치(문단 index)를 고른다.
 * - 소제목 바로 앞/뒤가 아닌 "문단과 문단 사이" 에만 넣는다.
 *   (예전 midPoint+2 방식은 절반 가량이 소제목에 걸려 직전 섹션의 상품 카드 묶음 바로 밑에 광고가 붙었다)
 * - 글 길이에 따라 1~3개: 짧은 글 1개, 보통 2개, 긴 글(36문단 이상) 3개
 * - 위치는 앞(약 14%) · 중간(50%) · 뒤(80%) 지점에 가장 가까운 문단 사이
 */
function pickInArticleAdIndices(content: string[]): number[] {
    const n = content.length;
    if (n < 6) return [];
    const isHeading = (paragraph: string) => paragraph.startsWith('## ');
    const count = n >= 36 ? 3 : n >= 14 ? 2 : 1;
    const targets = count === 1 ? [0.5] : count === 2 ? [0.15, 0.55] : [0.14, 0.5, 0.8];
    const positions: number[] = [];

    for (const ratio of targets) {
        const target = Math.round(n * ratio);
        let best = -1;
        let bestDistance = Number.POSITIVE_INFINITY;
        for (let i = 1; i < n; i += 1) {
            if (isHeading(content[i]) || isHeading(content[i - 1])) continue;
            const distance = Math.abs(i - target);
            if (distance < bestDistance) {
                bestDistance = distance;
                best = i;
            }
        }
        if (best < 0) continue;
        // 두 광고가 너무 붙지 않도록 (최소 4문단 간격)
        if (positions.some((pos) => Math.abs(pos - best) < 4)) continue;
        positions.push(best);
    }

    return positions.sort((a, b) => a - b);
}

interface BlogFaqItem {
    q: string;
    a: string;
}

interface BlogPostFull {
    id: string;
    title: string;
    excerpt: string;
    date: string;
    category: string;
    readTime: string;
    image: string;
    content: string[];
    /** 섹션(## 소제목) 순서대로 대응하는 쿠팡 검색 키워드 (선택) */
    productKeywords: string[];
    faq: BlogFaqItem[];
}

interface BlogPostClientProps {
    locale: string;
    post: any;
    relatedPosts?: RelatedPostItem[];
    relatedGiftPages?: RelatedGiftPageItem[];
}

/**
 * "## 1. 무선 이어폰 추천" / "## 💻 실용성 1위! 전자기기" → "무선 이어폰 추천" / "실용성 1위! 전자기기"
 * 앞쪽의 번호(1. / 1) / ① 등)와 이모지를 걷어낸다. "1만원 이하"처럼 숫자로 시작하는 본문 단어는 유지.
 */
function cleanHeading(raw: string): string {
    let text = raw.replace(/^##\s*/, '').trim();
    const leadingNumber = /^(?:\d+\s*[.)]|[①-⑳]|[-–—•·])\s*/;
    const leadingEmoji = /^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]|\s)+/u;
    // 번호 → 이모지 → 번호 순으로 최대 두 바퀴 (예: "1. 💻 제목", "💻 1. 제목")
    for (let i = 0; i < 2; i += 1) {
        text = text.replace(leadingNumber, '').replace(leadingEmoji, '').trim();
    }
    return text;
}

/**
 * 영문(en)·일문(ja) 본문에 붙는 아마존 상품 링크 카드.
 * amazonSearchUrl() 을 거치므로 en 은 tag=couplegiftgen-20 이 자동으로 붙고,
 * ja 는 일본 어소시에이트 승인 전이라 태그 없이 amazon.co.jp 검색으로 간다
 * (승인 후 NEXT_PUBLIC_AMAZON_TAG_JP 만 넣으면 같은 카드가 제휴 링크가 된다).
 */
function AmazonPickCard({ locale, keyword, className = '' }: { locale: string; keyword: string; className?: string }) {
    const href = amazonSearchUrl(locale, keyword, { giftSuffix: false });
    const isJa = locale === 'ja';
    const label = isJa ? `「${keyword}」をAmazonで探す` : `Shop “${keyword}” on Amazon`;
    const sub = isJa ? '価格・在庫はAmazon.co.jpで確認できます' : 'Prices and availability on Amazon.com';
    // 제휴 태그가 없으면 sponsored 를 붙이지 않는다 (수수료를 받지 않는 링크)
    const rel = isAmazonAffiliate(locale) ? 'nofollow sponsored noopener' : 'nofollow noopener';
    return (
        <a
            href={href}
            target="_blank"
            rel={rel}
            aria-label={label}
            className={`flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-5 py-4 hover:bg-white/20 hover:border-white/25 transition-colors group ${className}`}
        >
            <span className="text-2xl flex-shrink-0" aria-hidden="true">🛒</span>
            <span className="flex-1 min-w-0">
                <span className="block font-semibold text-[var(--text-main)]">
                    {label}
                </span>
                <span className="block text-xs text-[var(--text-main-70)] mt-0.5">
                    {sub}
                </span>
            </span>
            <span className="text-[var(--text-main-70)] group-hover:translate-x-1 transition-transform" aria-hidden="true">→</span>
        </a>
    );
}

export default function BlogPostClient({ locale, post: rawPost, relatedPosts = [], relatedGiftPages = [] }: BlogPostClientProps) {
    const backText = locale === 'ko' ? '← 블로그로 돌아가기' : locale === 'ja' ? '← ブログに戻る' : '← Back to Blog';
    const tryAiText = locale === 'ko' ? '🎁 AI 선물 추천 받기' : locale === 'ja' ? '🎁 AIギフト推薦を受ける' : '🎁 Get AI Gift Recommendations';
    const faqTitle = locale === 'ko' ? '자주 묻는 질문' : locale === 'ja' ? 'よくある質問' : 'Frequently Asked Questions';
    const productsTitle = '이 섹션의 추천 상품';

    if (!rawPost) {
        return (
            <div className="max-w-4xl mx-auto text-center py-20">
                <div className="text-6xl mb-6">📝</div>
                <h1 className="text-3xl font-bold text-[var(--text-main)] mb-4">
                    {locale === 'ko' ? '포스트를 찾을 수 없습니다' : locale === 'ja' ? '記事が見つかりません' : 'Post Not Found'}
                </h1>
                <Link href="/blog" className="btn-primary inline-block mt-4">
                    {backText}
                </Link>
            </div>
        );
    }

    const localData = typeof rawPost[locale] === 'object' && rawPost[locale] !== null ? rawPost[locale] : rawPost.ko;

    const rawFaq = Array.isArray(localData?.faq) ? localData.faq : Array.isArray(rawPost.faq) ? rawPost.faq : [];
    // productKeywords 는 한국어(쿠팡) 키워드다. 최상위 값은 ko 판 전용이므로
    // en/ja 에서 끌어다 쓰면 "와인 선물세트" 같은 한국어로 아마존을 검색하게 된다.
    const rawKeywords = Array.isArray(localData?.productKeywords)
        ? localData.productKeywords
        : locale === 'ko' && Array.isArray(rawPost.productKeywords) ? rawPost.productKeywords : [];

    const post: BlogPostFull = {
        id: rawPost.id,
        date: rawPost.date,
        image: rawPost.image,
        title: localData?.title || '',
        excerpt: localData?.excerpt || '',
        category: localData?.category || '',
        readTime: localData?.readTime || '',
        content: localData?.content || [],
        productKeywords: rawKeywords.filter((k: unknown) => typeof k === 'string'),
        faq: rawFaq.filter((item: any) => item && typeof item.q === 'string' && typeof item.a === 'string'),
    };

    // 상품 카드는 한국어(쿠팡 카탈로그) 전용
    const showProducts = locale === 'ko';

    // 본문 상단 "이 글 핵심 요약" 카드용 사실 요약 (번호 소제목 아이템 수·가격대)
    const postSummary = getPostSummary(post.content, locale);

    // 아마존 상품 링크 카드는 영문(en)·일문(ja)
    //   en: tag=couplegiftgen-20 (제휴) / ja: 일본 어소시에이트 승인 전이라 태그 없는 amazon.co.jp 검색 링크
    const showAmazonPicks = locale === 'en' || locale === 'ja';
    const hasItemSections = post.content.some((paragraph) => isGiftItemHeading(paragraph));
    const fallbackAmazonKeyword =
        (locale === 'ja' ? JA_AMAZON_FALLBACK_KEYWORDS[post.id] : AMAZON_FALLBACK_KEYWORDS[post.id]) || '';
    // en 은 제휴 고지, ja 는 승인 전이라 "링크는 Amazon 검색 결과로 간다"는 안내만 나간다 (src/lib/amazon.ts)
    const showAmazonDisclosure = showAmazonPicks && (hasItemSections || fallbackAmazonKeyword !== '');

    // 한국어: 제목의 예산대·대상으로 curated 상품 매칭을 보정한다
    const koAudience = showProducts ? audienceFromText(post.title) : null;
    const koBudget = showProducts ? parseBudgetFromText(post.title) : null;
    const koSectionOptions = { audience: koAudience, budget: koBudget };

    // "## " 소제목 섹션이 끝나는 지점(다음 소제목 앞 / 본문 끝)에 상품 그리드를 넣기 위한 상태
    let sectionIndex = -1;
    let currentHeading = '';
    let currentIsGiftItem = false;

    // 본문 중간 In-article 광고 위치: 문단 사이(소제목 바로 앞·뒤 제외)에 고르게 배치
    const inArticleAdIndices = pickInArticleAdIndices(post.content);

    // 본문 중간 내부 링크 CTA (ko·ja)는 소제목이 3개 이상인 글에서 2번째 섹션 뒤에 놓는다
    const showInlineCta = locale === 'ko' || locale === 'ja';
    const headingCount = post.content.filter((paragraph) => paragraph.startsWith('## ')).length;
    const ctaAfterSecondSection = headingCount >= 3;

    const renderSectionProducts = (index: number, heading: string) => {
        if (!showProducts || index < 0 || !heading) return null;
        const keyword = post.productKeywords[index] ?? heading;
        const products = productsForSection(keyword, heading, { ...koSectionOptions, limit: 3 });
        if (products.length === 0) return null;
        // 제휴 고지는 본문 최상단 배너(+ 글 하단)에서 한 번 노출하므로 그리드마다 반복하지 않는다
        return (
            <ProductGrid
                key={`products-${index}`}
                products={products}
                title={productsTitle}
                disclosure={false}
            />
        );
    };

    // 영문·일문: 상품 소개 섹션 끝에 아마존 검색 링크 카드 (ko 쿠팡 그리드와 같은 위치)
    const renderSectionAmazon = (index: number, heading: string, isGiftItem: boolean) => {
        if (!showAmazonPicks || !isGiftItem || index < 0 || !heading) return null;
        const keyword = post.productKeywords[index] || (locale === 'ja' ? jaAmazonKeywordFromHeading(heading) : amazonKeywordFromHeading(heading));
        if (!keyword) return null;
        return <AmazonPickCard key={`amazon-${index}`} locale={locale} keyword={keyword} className="mt-5" />;
    };

    return (
        <div className="max-w-4xl mx-auto">
            <div className="mb-8 fade-in">
                <Link href="/blog" className="text-[var(--text-main-70)] hover:text-[var(--text-main)] transition-colors">
                    {backText}
                </Link>
            </div>

            <article className="glass-card fade-in">
                <div className="text-center mb-8">
                    {post.image.startsWith('http') ? (
                        <img src={post.image} alt={post.title} className="w-full max-h-[400px] object-cover rounded-2xl shadow-xl mx-auto" />
                    ) : (
                        <span className="text-8xl">{post.image}</span>
                    )}
                </div>

                <div className="flex items-center justify-center gap-4 mb-6 text-sm text-[var(--text-main-70)]">
                    <span className="bg-white/20 px-3 py-1 rounded-full text-[var(--text-main)] font-medium">
                        {post.category}
                    </span>
                    <span>{post.date}</span>
                    <span>•</span>
                    <span>{post.readTime}</span>
                </div>

                <h1 className="text-3xl md:text-4xl font-bold text-[var(--text-main)] mb-8 text-center leading-tight">
                    {post.title}
                </h1>

                {/* 쿠팡 파트너스 대가성 고지 (ko): 본문·비교표·첫 상품 섹션보다 위에 명확히 */}
                {locale === 'ko' && (
                    <AffiliateDisclosure className="mb-6">{COUPANG_DISCLOSURE}</AffiliateDisclosure>
                )}

                {/* 아마존 어소시에이트 고지 (en/ja 전용·상품 링크가 있는 글에서만) */}
                {showAmazonDisclosure && (
                    <AffiliateDisclosure className="mb-6">{amazonDisclosure(locale)}</AffiliateDisclosure>
                )}

                {/* 이 글 핵심 요약 + /deals/·/gift 바로가기 — 대가성 고지 아래, 본문 시작 전.
                    광고 슬롯이 아니고 제휴 링크가 아니라 내부 링크만 담는다. */}
                <PostSummaryCard
                    locale={locale}
                    summary={postSummary}
                    updated={rawPost.updated || rawPost.date}
                    readTime={post.readTime}
                />

                <div className="space-y-6 text-[var(--text-main-90)] leading-relaxed">
                    {post.content.map((paragraph, idx) => {
                        // 본문 중간 In-article 광고: 도입부 뒤 · 본문 중간 · 긴 글은 후반부에 문단 사이로 삽입
                        const showAd = inArticleAdIndices.includes(idx);

                        // 새 소제목을 만나면 직전 섹션의 상품 그리드를 먼저 닫아준다
                        let previousSectionProducts: React.ReactNode = null;
                        const isHeading = paragraph.startsWith('## ');
                        if (isHeading) {
                            previousSectionProducts = (
                                <>
                                    {renderSectionProducts(sectionIndex, currentHeading)}
                                    {renderSectionAmazon(sectionIndex, currentHeading, currentIsGiftItem)}
                                    {showInlineCta && ctaAfterSecondSection && sectionIndex === 1 && (
                                        <InlineGiftCta locale={locale} giftPages={relatedGiftPages} />
                                    )}
                                </>
                            );
                            sectionIndex += 1;
                            currentHeading = cleanHeading(paragraph);
                            currentIsGiftItem = isGiftItemHeading(paragraph);
                        }

                        let node: React.ReactNode;
                        // Support for standard HTML inside string parsing
                        if (paragraph.startsWith('<p') || paragraph.startsWith('<div')) {
                            node = <div dangerouslySetInnerHTML={{ __html: paragraph }} className="mt-4" />;
                        } else if (isHeading) {
                            node = (
                                <h2 className="text-2xl font-bold text-[var(--text-main)] mt-10 mb-4">
                                    {paragraph.replace('## ', '')}
                                </h2>
                            );
                        } else if (paragraph.startsWith('**') && paragraph.endsWith('**')) {
                            node = (
                                <p className="font-semibold text-[var(--text-main)]">
                                    {paragraph.replace(/\*\*/g, '')}
                                </p>
                            );
                        } else if (paragraph.startsWith('**')) {
                            const parts = paragraph.split('**');
                            node = (
                                <p>
                                    {parts.map((part, i) => (
                                        i % 2 === 1
                                            ? <strong key={i} className="text-[var(--text-main)]">{part}</strong>
                                            : <span key={i} dangerouslySetInnerHTML={{ __html: part }} />
                                    ))}
                                </p>
                            );
                        } else {
                            node = <p dangerouslySetInnerHTML={{ __html: paragraph }} />;
                        }

                        return (
                            <React.Fragment key={idx}>
                                {previousSectionProducts}
                                {showAd && <AdSense adFormat="fluid" adLayout="in-article" className="my-8" />}
                                {node}
                            </React.Fragment>
                        );
                    })}
                    {/* 마지막 섹션의 상품 그리드 */}
                    {renderSectionProducts(sectionIndex, currentHeading)}
                    {renderSectionAmazon(sectionIndex, currentHeading, currentIsGiftItem)}
                    {/* 상품 소개 섹션이 없는 가이드형 영문·일문 글: 마지막에 아마존 검색 카드 1개 */}
                    {showAmazonPicks && !hasItemSections && fallbackAmazonKeyword !== '' && (
                        <AmazonPickCard locale={locale} keyword={fallbackAmazonKeyword} className="mt-8" />
                    )}
                </div>

                {/* 소제목이 적은 글은 본문 끝에서 내부 링크 CTA 한 번 */}
                {showInlineCta && !ctaAfterSecondSection && (
                    <InlineGiftCta locale={locale} giftPages={relatedGiftPages} />
                )}

                {/* 선택적 FAQ (포스트 JSON 의 faq: [{ q, a }]) */}
                {post.faq.length > 0 && (
                    <section className="mt-12" aria-labelledby="blog-faq-heading">
                        <h2 id="blog-faq-heading" className="text-2xl font-bold text-[var(--text-main)] mb-4">
                            ❓ {faqTitle}
                        </h2>
                        <div className="space-y-3">
                            {post.faq.map((item, i) => (
                                <details key={i} className="group bg-white/10 rounded-xl px-5 py-4">
                                    <summary className="cursor-pointer font-semibold text-[var(--text-main)] list-none flex items-start justify-between gap-3">
                                        <span>{item.q}</span>
                                        <span className="text-[var(--text-main-70)] transition-transform group-open:rotate-180" aria-hidden="true">▾</span>
                                    </summary>
                                    <div
                                        className="mt-3 text-[var(--text-main-90)] leading-relaxed"
                                        dangerouslySetInnerHTML={{ __html: item.a }}
                                    />
                                </details>
                            ))}
                        </div>
                    </section>
                )}

                {/* 본문 하단 디스플레이 광고: 모바일은 본문 중간 in-article 로 집중하고 여기서는 숨긴다 */}
                <AdSense adFormat="auto" className="mt-10" hideOnMobile />

                {/* 내부 링크: 관련 글 + 관련 선물 가이드 */}
                <RelatedPosts locale={locale} posts={relatedPosts} giftPages={relatedGiftPages} />

                <div className="mt-12 pt-8 border-t border-white/10 text-center">
                    {/* 상품 카드(쿠팡)는 ko 에만 있으므로 제휴 고지도 ko 에만. en 블로그는 본문 상단 아마존 고지로 대신한다 */}
                    {locale === 'ko' && (
                      <AffiliateDisclosure className="mb-6">{COUPANG_DISCLOSURE}</AffiliateDisclosure>
                    )}
                    {locale === 'ko' && <CoupangDynamicBanner />}
                    
                    <div className="my-8">
                        <Link href="/" className="btn-primary inline-block text-lg px-8 py-3 w-full sm:w-auto">
                            {tryAiText}
                        </Link>
                    </div>
                    
                    {locale === 'ko' && (
                        <div className="mt-8">
                            <CoupangSearchWidget />
                        </div>
                    )}
                </div>
            </article>
        </div>
    );
}
