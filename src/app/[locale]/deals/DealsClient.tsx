'use client';

/**
 * 로우핑(@lowping.kr) · 오늘의 최저가 픽 — /deals/ 랜딩 페이지
 *
 * - 상품 데이터는 src/data/deals.json (curated.json 의 검증된 항목에서 추린 샘플).
 * - 대가성 고지는 PR #17 의 AffiliateDisclosure 배너를 상품 목록·필터보다 위에 둔다.
 * - 카테고리 필터는 클라이언트 상태만 쓰는 가벼운 필터.
 * - 광고는 PR #16 규칙대로 운영 도메인(couplegift.netlify.app)에서만 로드되고
 *   모바일 친화적인 in-article 슬롯 1개만 둔다.
 */
import React, { useMemo, useState } from 'react';
import AffiliateDisclosure from '@/components/AffiliateDisclosure';
import AdSense from '@/components/AdSense';
import { formatKrw } from '@/components/ProductCard';

export interface Deal {
  id: string;
  name: string;
  category: string;
  sourceCategory: string;
  price: number;
  link: string;
  image: string;
  reason: string;
  checkedAt: string;
}

interface DealsClientProps {
  items: Deal[];
  updatedAt: string;
}

const ALL = '전체';
const CATEGORY_ORDER = ['디지털·가젯', '생활·주방', '뷰티·리빙', '패션·액세서리'];

export default function DealsClient({ items, updatedAt }: DealsClientProps) {
  const [selected, setSelected] = useState<string>(ALL);

  const categories = useMemo(() => {
    const present = new Set(items.map((item) => item.category));
    const known = CATEGORY_ORDER.filter((cat) => present.has(cat));
    const extra = Array.from(present).filter((cat) => !CATEGORY_ORDER.includes(cat));
    return [ALL, ...known, ...extra];
  }, [items]);

  const visible = selected === ALL ? items : items.filter((item) => item.category === selected);

  return (
    <div className="max-w-5xl mx-auto fade-in">
      <header className="text-center mb-6">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 mb-3 text-xs md:text-sm font-semibold text-[var(--text-main)]">
          <span aria-hidden="true">🔔</span>
          <span>스레드 @lowping.kr · 로우핑</span>
        </p>
        <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-3">
          로우핑 · 오늘의 최저가 픽
        </h1>
        <p className="text-sm md:text-base text-[var(--text-main-90)]">
          실시간 가격·재고는 수시로 바뀔 수 있어요. 표시 가격은 확인 시점 기준가예요.
        </p>
      </header>

      <AffiliateDisclosure className="mb-5" />

      <div
        role="group"
        aria-label="카테고리 필터"
        className="flex flex-wrap justify-center gap-2 mb-3"
      >
        {categories.map((cat) => {
          const active = selected === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(cat)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition-all duration-200 ${
                active
                  ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-lg'
                  : 'bg-white/20 text-[var(--text-main)] hover:bg-white/30'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-center text-[var(--text-main-70)] mb-5">
        확인 기준일 {updatedAt} · {visible.length}개 상품
      </p>

      {visible.length === 0 ? (
        <div className="glass-card text-center py-10 mb-8">
          <p className="text-[var(--text-main-70)]">이 카테고리의 상품이 아직 없어요.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {visible.map((deal) => (
            <li key={deal.id} className="glass-card !p-4 md:!p-5 flex flex-col h-full">
              <div className="relative w-full aspect-square overflow-hidden rounded-xl bg-white mb-3">
                <img
                  src={deal.image}
                  alt={deal.name}
                  loading="lazy"
                  decoding="async"
                  width={212}
                  height={212}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-[var(--text-main)]">
                  {deal.category}
                </span>
                <span className="text-[11px] text-[var(--text-main-70)] whitespace-nowrap">
                  확인 {deal.checkedAt}
                </span>
              </div>

              <h2 className="text-sm md:text-base font-semibold leading-snug text-[var(--text-main)] line-clamp-2 mb-1.5">
                {deal.name}
              </h2>
              <p className="text-xs md:text-sm text-[var(--text-main-70)] leading-relaxed mb-3 flex-1">
                {deal.reason}
              </p>

              <div className="mb-3">
                <span className="block text-[11px] text-[var(--text-main-70)]">확인 기준가</span>
                <span className="block text-lg font-bold text-[var(--text-main)]">
                  {formatKrw(deal.price)}
                </span>
              </div>

              <a
                href={deal.link}
                target="_blank"
                rel="sponsored nofollow noopener"
                aria-label={`${deal.name} 쿠팡에서 최저가 확인`}
                className="btn-primary block w-full text-center text-sm md:text-base"
              >
                쿠팡에서 최저가 확인
              </a>
            </li>
          ))}
        </ul>
      )}

      {/* 광고: 운영 도메인에서만 로드(PR #16) · in-article 1개만 */}
      <AdSense adFormat="fluid" adLayout="in-article" className="my-6" />

      <section className="glass-card text-center !p-6 md:!p-8">
        <h2 className="text-xl md:text-2xl font-bold text-[var(--text-main)] mb-2">
          🔔 새 핫딜, 놓치지 마세요
        </h2>
        <p className="text-sm md:text-base text-[var(--text-main-90)] mb-5">
          스레드 <strong>@lowping.kr</strong>(로우핑)을 팔로우하면 새 최저가 핑을 받아볼 수 있어요.
        </p>
        <a
          href="https://www.threads.com/@lowping.kr"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary inline-block text-sm md:text-base"
        >
          스레드에서 @lowping.kr 보기
        </a>
        <p className="mt-5 text-xs text-[var(--text-main-70)]">
          가격·재고·구성은 판매처 사정에 따라 수시로 변동될 수 있어요. 표시된 가격은 확인 시점 기준가입니다.
        </p>
      </section>
    </div>
  );
}
