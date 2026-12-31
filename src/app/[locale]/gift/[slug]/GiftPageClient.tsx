'use client';

import React from 'react';
import { Link } from '@/i18n/navigation';
import AdSense from '@/components/AdSense';
import CoupangDynamicBanner from '@/components/CoupangDynamicBanner';
import CoupangSearchWidget from '@/components/CoupangSearchWidget';
import { ProductGrid, COUPANG_DISCLOSURE } from '@/components/ProductCard';
import AffiliateDisclosure from '@/components/AffiliateDisclosure';
import RelatedPosts, { type RelatedPostItem } from '@/components/RelatedPosts';
import ShareGiftList from '@/components/ShareGiftList';
import { getProductsForKeyword, getProductsForText } from '@/lib/coupang/catalog';
import { curatedToProduct, pickClosestCurated } from '@/lib/coupang/curated';
import type { CoupangProduct } from '@/lib/coupang/types';
import { amazonDisclosure, amazonSearchUrl } from '@/lib/amazon';
import { GiftPageData, findRelatedPages, genders, ageGroups, occasions, budgets } from '@/data/giftPages';

interface GiftPageClientProps {
  page: GiftPageData;
  locale: string;
  /** 서버(page.tsx)에서 계산한 관련 블로그 글 */
  relatedPosts?: RelatedPostItem[];
}

export default function GiftPageClient({ page, locale, relatedPosts = [] }: GiftPageClientProps) {
  const gender = genders.find(g => g.id === page.gender);
  const age = ageGroups.find(a => a.id === page.ageGroup);
  const occasion = occasions.find(o => o.id === page.occasion);
  const budget = budgets.find(b => b.id === page.budget);
  const relatedPages = findRelatedPages(page, 6);

  const suggestions = page.suggestions[locale] || page.suggestions.ko;
  const tips = page.tips[locale] || page.tips.ko;

  const labels = {
    ko: {
      breadHome: '홈',
      breadGift: '선물 추천',
      budgetLabel: '예산',
      suggestionsTitle: '추천 선물 아이디어',
      tipsTitle: '선물 선택 팁',
      ctaTitle: 'AI로 더 정확한 추천을 받아보세요!',
      ctaDesc: '위 추천이 마음에 들지 않나요? AI가 당신만을 위한 맞춤형 선물을 찾아드립니다.',
      ctaButton: '🎁 AI 맞춤 추천 받기',
      relatedTitle: '관련 선물 가이드',
      viewMore: '자세히 보기 →',
      coupangSearch: '쿠팡에서 검색',
      moreIdeas: '다른 추천 아이템',
      curatedTitle: '이 예산에 맞춰 고른 상품',
    },
    en: {
      breadHome: 'Home',
      breadGift: 'Gift Guide',
      budgetLabel: 'Budget',
      suggestionsTitle: 'Recommended Gift Ideas',
      tipsTitle: 'Gift Selection Tips',
      ctaTitle: 'Get More Accurate Recommendations with AI!',
      ctaDesc: "Not satisfied with these suggestions? Let our AI find personalized gifts just for you.",
      ctaButton: '🎁 Get AI Recommendations',
      relatedTitle: 'Related Gift Guides',
      viewMore: 'View Details →',
      coupangSearch: 'Search on Amazon',
      moreIdeas: 'More gift ideas',
      curatedTitle: 'Picked for this budget',
    },
    ja: {
      breadHome: 'ホーム',
      breadGift: 'ギフト推薦',
      budgetLabel: '予算',
      suggestionsTitle: 'おすすめギフトアイデア',
      tipsTitle: 'ギフト選びのヒント',
      ctaTitle: 'AIでより正確なおすすめを受けましょう！',
      ctaDesc: '上記のおすすめが気に入りませんか？AIがあなただけのカスタムギフトを見つけます。',
      ctaButton: '🎁 AIおすすめを受ける',
      relatedTitle: '関連ギフトガイド',
      viewMore: '詳しく見る →',
      coupangSearch: 'Amazonで検索',
      moreIdeas: 'その他のおすすめ',
      curatedTitle: 'この予算に合わせた商品',
    },
  };

  const l = labels[locale as keyof typeof labels] || labels.ko;

  // 공유: 이 랜딩 페이지 자체가 공유 가능한 주소라 현재 주소를 그대로 쓴다 (ShareGiftList 기본 동작).
  const pageTitle = page.h1[locale] || page.h1.ko;
  const shareText =
    locale === 'ja'
      ? `${pageTitle} — CoupleGiftでAIが選んだギフトリストです。リンクを開けばAIのおすすめもすぐ受け取れます。`
      : locale === 'ko'
      ? `${pageTitle} — CoupleGift에서 AI가 골라 준 선물 리스트예요. 링크를 열면 AI 선물 추천도 바로 받아볼 수 있어요.`
      : `${pageTitle} — gift ideas picked by AI on CoupleGift. Open the link to get your own AI gift recommendations.`;

  // Amazon 검색 URL (en → amazon.com, ja → amazon.co.jp). 제휴 태그는 src/lib/amazon.ts 에서 환경변수로
  const getSearchUrl = (item: string) => amazonSearchUrl(locale, item);

  // 추천 아이템별 쿠팡 파트너스 카탈로그 매칭 (한국어 전용). 매칭되면 추적 링크가 담긴 상품 그리드,
  // 아니면 쿠팡/Amazon 검색으로 바로 가는 일반 링크로 렌더링한다.
  const suggestionProducts: { item: string; products: CoupangProduct[] }[] = suggestions.map((item) => {
    if (locale !== 'ko') return { item, products: [] };
    let products = getProductsForKeyword(item, 3);
    if (products.length === 0) products = getProductsForText(item, 3);
    return { item, products };
  });
  const withProducts = suggestionProducts.filter((s) => s.products.length > 0);
  const plainSuggestions = suggestionProducts.filter((s) => s.products.length === 0).map((s) => s.item);

  // ko: 카탈로그에 없는 아이템마다 예산·내용에 가장 가까운 등록 상품(파트너스 간편링크)을 하나씩 (최대 6개, 중복 없음)
  const curatedProducts: CoupangProduct[] = [];
  if (locale === 'ko') {
    const used = new Set<string>();
    for (const item of plainSuggestions.slice(0, 6)) {
      const picked = pickClosestCurated({
        minBudget: budget?.minKrw ?? 0,
        maxBudget: budget?.maxKrw ?? 0,
        text: item,
        exclude: used,
      });
      if (!picked || used.has(picked.id)) break;
      used.add(picked.id);
      curatedProducts.push(curatedToProduct(picked));
    }
  }

  return (
    <div className="max-w-4xl mx-auto fade-in">
      {/* 브레드크럼 */}
      <nav className="text-sm text-[var(--text-main-70)] mb-6 flex items-center gap-2 flex-wrap">
        <Link href="/" className="hover:text-[var(--text-main)] transition-colors">{l.breadHome}</Link>
        <span>›</span>
        <span>{l.breadGift}</span>
        <span>›</span>
        <span className="text-[var(--text-main)]">{page.h1[locale] || page.h1.ko}</span>
      </nav>

      {/* 메인 콘텐츠 */}
      <article className="glass-card p-6 md:p-10 mb-8">
        {/* 헤더 */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-3 mb-4 flex-wrap">
            <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium text-[var(--text-main)]">
              {gender?.[locale as 'ko' | 'en' | 'ja'] || gender?.ko}
            </span>
            <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium text-[var(--text-main)]">
              {age?.[locale as 'ko' | 'en' | 'ja'] || age?.ko}
            </span>
            <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium text-[var(--text-main)]">
              {occasion?.[locale as 'ko' | 'en' | 'ja'] || occasion?.ko}
            </span>
            <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium text-[var(--text-main)]">
              💰 {budget?.[locale as 'ko' | 'en' | 'ja'] || budget?.ko}
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-4 leading-tight">
            {page.h1[locale] || page.h1.ko}
          </h1>
          <p className="text-lg text-[var(--text-main-70)] max-w-2xl mx-auto">
            {page.description[locale] || page.description.ko}
          </p>
        </div>

        {/* ko: 상단 빠른 이동 칩 — 오늘의 최저가(/deals/)·AI 추천.
            제휴 상품 링크가 아니라 내부 페이지 링크라 대가성 고지 위치(첫 상품 목록 위)는 그대로 둔다. */}
        {locale === 'ko' && (
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            <Link
              href="/deals"
              className="inline-block text-sm bg-white/20 hover:bg-white/30 text-[var(--text-main)] px-4 py-2 rounded-full transition-colors"
            >
              🔔 오늘의 최저가 픽 보기
            </Link>
            <Link
              href="/"
              className="inline-block text-sm bg-white/20 hover:bg-white/30 text-[var(--text-main)] px-4 py-2 rounded-full transition-colors"
            >
              🎁 AI 선물 추천 받기
            </Link>
          </div>
        )}

        {/* 선물 리스트 공유 (받은 사람 → AI 추천으로 이어지는 바이럴 동선) */}
        <ShareGiftList locale={locale} title={pageTitle} text={shareText} variant="inline" />

        {/* ko: 이 예산에 맞춰 고른 등록 상품 (파트너스 간편링크).
            스레드 등 외부에서 유입된 사용자가 스크롤 없이 바로 상품 카드를 보고 클릭할 수 있도록
            클릭 링크가 없는 아이디어 텍스트 카드보다 위, 광고보다 위에 둔다. */}
        {curatedProducts.length > 0 && (
          <section className="mb-8" aria-label={l.curatedTitle}>
            <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6 text-center">
              🛒 {l.curatedTitle}
            </h2>
            {/* 제휴 대가성 고지: 상품 카드 목록 위(첫 상품 앞)에 명확히 노출 */}
            <AffiliateDisclosure className="mb-6">
              {locale === 'ko' ? COUPANG_DISCLOSURE : amazonDisclosure(locale)}
            </AffiliateDisclosure>
            <ProductGrid products={curatedProducts} disclosure={false} />
          </section>
        )}

        {/* en/ja: 아마존 검색 링크가 있는 언어는 추천 목록 위에 아마존 고지 문구를 노출 */}
        {locale !== 'ko' && (
          <AffiliateDisclosure className="mb-8">{amazonDisclosure(locale)}</AffiliateDisclosure>
        )}

        {/* 상단 광고 */}
        <AdSense adFormat="banner" className="mb-8" />

        {/* 추천 선물 그리드 */}
        <section className="mb-10">
          <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6 text-center">
            🎁 {l.suggestionsTitle}
          </h2>
          {/* 카탈로그에 상품이 있는 추천 아이템: 실제 상품 카드 (파트너스 추적 링크) */}
          {withProducts.map(({ item, products }) => (
            <ProductGrid key={item} products={products} title={item} disclosure={false} />
          ))}

          {/* 나머지 추천 아이템: 검색 결과로 바로 연결되는 일반 링크 */}
          {plainSuggestions.length > 0 && (
            <>
              {withProducts.length > 0 && (
                <h3 className="text-lg font-bold text-[var(--text-main)] mb-4 mt-8">
                  ✨ {l.moreIdeas}
                </h3>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {plainSuggestions.map((item, idx) => {
                  const inner = (
                    <div className="text-center">
                      <div className="text-4xl mb-3">
                        {['🎁', '💝', '✨', '🛍️', '💎', '🎀', '🌟'][idx % 7]}
                      </div>
                      <h3 className="text-lg font-semibold text-[var(--text-main)] mb-2 group-hover:text-purple-500 transition-colors">
                        {item}
                      </h3>
                      {locale !== 'ko' && (
                        <div className="text-xs text-[var(--text-main-70)] mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          {l.coupangSearch} →
                        </div>
                      )}
                    </div>
                  );
                  // ko: 아이디어만 보여 주고 링크는 섹션 최상단 등록 상품 카드(파트너스 간편링크)로
                  return locale === 'ko' ? (
                    <div key={item} className="glass-card p-5 block w-full">
                      {inner}
                    </div>
                  ) : (
                    <a
                      key={item}
                      href={getSearchUrl(item)}
                      target="_blank"
                      rel="nofollow noopener"
                      className="glass-card p-5 hover:scale-105 transition-all duration-300 cursor-pointer group block w-full"
                    >
                      {inner}
                    </a>
                  );
                })}
              </div>
            </>
          )}

          <CoupangDynamicBanner />
        </section>

        {/* 중간 광고 */}
        <AdSense adFormat="auto" className="my-8" />

        {/* 선물 선택 팁 */}
        <section className="mb-10">
          <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6 text-center">
            💡 {l.tipsTitle}
          </h2>
          <div className="space-y-4">
            {tips.map((tip, idx) => (
              <div key={idx} className="flex items-start gap-4 p-4 bg-white/10 rounded-xl">
                <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-pink-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {idx + 1}
                </div>
                <p className="text-[var(--text-main-90)] leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 자주 묻는 질문 (FAQPage 구조화 데이터와 같은 내용) */}
        {(page.faq?.[locale] || page.faq?.ko || []).length > 0 && (
          <section className="mb-10" aria-labelledby="gift-faq-heading">
            <h2 id="gift-faq-heading" className="text-2xl font-bold text-[var(--text-main)] mb-6 text-center">
              ❓ {locale === 'ko' ? '자주 묻는 질문' : locale === 'ja' ? 'よくある質問' : 'FAQ'}
            </h2>
            <div className="space-y-3">
              {(page.faq[locale] || page.faq.ko).map((item, idx) => (
                <details key={idx} className="group bg-white/10 rounded-xl px-5 py-4" open={idx === 0}>
                  <summary className="cursor-pointer font-semibold text-[var(--text-main)] list-none flex items-start justify-between gap-3">
                    <span>{item.q}</span>
                    <span className="text-[var(--text-main-70)] transition-transform group-open:rotate-180" aria-hidden="true">▾</span>
                  </summary>
                  <p className="mt-3 text-[var(--text-main-90)] leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* CTA 섹션 */}
        <section className="text-center bg-gradient-to-br from-pink-50/50 to-purple-50/50 p-8 rounded-2xl border border-pink-100/30">
          <h2 className="text-2xl font-bold text-[var(--text-main)] mb-4">
            ✨ {l.ctaTitle}
          </h2>
          <p className="text-[var(--text-main-70)] mb-6 max-w-lg mx-auto">
            {l.ctaDesc}
          </p>
          <Link
            href="/"
            className="btn-primary inline-block text-lg px-8 py-4 font-semibold"
          >
            {l.ctaButton}
          </Link>
          
          <div className="mt-8">
            <CoupangSearchWidget />
          </div>
        </section>
      </article>

      {/* 관련 선물 가이드 */}
      {relatedPages.length > 0 && (
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6 text-center">
            📚 {l.relatedTitle}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedPages.map((related) => {
              const rGender = genders.find(g => g.id === related.gender);
              const rAge = ageGroups.find(a => a.id === related.ageGroup);
              const rOccasion = occasions.find(o => o.id === related.occasion);
              const rBudget = budgets.find(b => b.id === related.budget);

              return (
                <Link
                  key={related.slug}
                  href={`/gift/${related.slug}`}
                  className="glass-card p-4 hover:scale-105 transition-all duration-300 block"
                >
                  <div className="flex flex-wrap gap-1 mb-2">
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
                      {rGender?.[locale as 'ko' | 'en' | 'ja'] || rGender?.ko}
                    </span>
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
                      {rAge?.[locale as 'ko' | 'en' | 'ja'] || rAge?.ko}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-main)] mb-1 line-clamp-2">
                    {rOccasion?.[locale as 'ko' | 'en' | 'ja'] || rOccasion?.ko} • {rBudget?.[locale as 'ko' | 'en' | 'ja'] || rBudget?.ko}
                  </h3>
                  <span className="text-xs text-[var(--text-main-70)]">{l.viewMore}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 내부 링크: 관련 블로그 글 */}
      {relatedPosts.length > 0 && (
        <section className="mb-8">
          <RelatedPosts locale={locale} posts={relatedPosts} />
        </section>
      )}

      {/* 하단 광고: 관련 글 아래 최하단 구석이라 모바일에서는 숨긴다 */}
      <AdSense adFormat="rectangle" className="mb-8" hideOnMobile />
    </div>
  );
}
