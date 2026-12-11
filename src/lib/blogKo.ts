/**
 * 한국어(ko) 블로그 본문의 "이 섹션의 추천 상품" 카드에 쓸 상품을 고른다.
 *
 * 1순위: products.json (쿠팡 파트너스 API 로 받아둔 검색 결과) — 정확/부분 키워드 일치
 * 2순위: curated.json (사람이 고른 간편링크) — 소제목의 핵심 명사로 매칭
 * 둘 다 없으면 카드를 그리지 않는다 (products.json 이 비어 있어도 글마다 카드가 나오도록 한 보완책).
 */
import { getProductsForKeyword, getProductsForText } from '@/lib/coupang/catalog';
import {
  curatedToProducts,
  pickCuratedForHeading,
  type Audience,
  type BudgetRange,
} from '@/lib/coupang/curatedPicks';
import type { CoupangProduct } from '@/lib/coupang/types';

export interface SectionProductOptions {
  audience?: Audience;
  budget?: BudgetRange | null;
  limit?: number;
}

export function productsForSection(
  keyword: string,
  heading: string,
  options: SectionProductOptions = {},
): CoupangProduct[] {
  const limit = options.limit ?? 3;

  let products = keyword ? getProductsForKeyword(keyword, limit) : [];
  if (products.length === 0 && keyword) products = getProductsForText(keyword, limit);
  if (products.length === 0) {
    const picked = pickCuratedForHeading(heading || keyword, {
      audience: options.audience ?? null,
      budget: options.budget ?? null,
      limit,
    });
    products = curatedToProducts(picked);
  }
  return products.slice(0, limit);
}
