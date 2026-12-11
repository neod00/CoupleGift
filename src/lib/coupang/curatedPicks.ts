/**
 * 쿠팡 파트너스 카탈로그(curated.json)에서 블로그 소제목에 맞는 상품을 골라주는 헬퍼 (한국어 전용)
 *
 * 왜 필요한가
 *   상품 그리드는 원래 products.json(파트너스 API 로 미리 받아둔 검색 결과)을 쓴다.
 *   그런데 products.json 이 비어 있어(파트너스 API 최종 승인 전) 그 경로로는 상품이 하나도 안 나오고,
 *   한국어 블로그에는 아마존 카드도 없어서 본문에 구매로 이어지는 링크가 전혀 없었다.
 *   curated.json 에는 사람이 직접 고른 쿠팡 간편링크 95개가 있으므로, 소제목에서 상품명을 뽑아
 *   그중 실제로 맞는 것만 골라 카드로 건다. (링크는 파트너스가 만든 주소를 그대로 쓴다)
 *
 * 원칙
 *   - 확실하지 않으면 아무것도 고르지 않는다. 소제목의 '핵심 명사'(마지막 단어)가 상품 이름에 있어야 후보로 삼는다.
 *     (그래서 "가죽 장갑" 처럼 목록에 없는 품목은 카드가 안 나온다 — 엉뚱한 상품보다 낫다)
 *   - 같은 입력이면 항상 같은 결과(정렬 고정) → 빌드 결과가 흔들리지 않는다.
 */
import { curatedToProduct, getCuratedItems, type CuratedItem } from './curated';
import type { CoupangProduct } from './types';

/** 의미가 없거나 너무 흔해서 매칭에 쓰면 안 되는 단어 */
const STOPWORDS = new Set<string>([
  // 일반어
  '선물', '세트', '추천', '아이템', '제품', '정품', '고급', '브랜드', '유명', '인기', '가벼운', '실용적',
  '기념일', '생일', '크리스마스', '연말', '명절', '부모님', '여성용', '남성용', '남녀공용', '위한', '그리고',
  '무료', '패션', '구성', '포함', '박스', '쇼핑백', '매일', '완벽', '센스', '만점', '실용', '감성', '특별한',
  '새로운', '작은', '좋은', '다양한', '여러', '정도', '하나', '둘', '최고', '프리미엄', '선물세트', '선물박스',
  '선물용', '선물포장', '가성비', '필수템', '스마트템', '데일리', '기본', '기본템', '한잔', '동반자', '대명사',
  '정성', '마음', '선택', '조합', '아이디어', '리스트', '가이드', '포인트', 'best', 'top',
]);

const BUDGET_PATTERNS: { re: RegExp; to: (m: RegExpMatchArray) => { min: number; max: number } }[] = [
  // "1만원부터 10만원까지"
  { re: /(\d+)\s*만\s*원?\s*(?:부터|에서)\s*(\d+)\s*만/, to: (m) => ({ min: +m[1] * 10000, max: +m[2] * 10000 }) },
  // "3/5/10만원대" (여러 예산을 나열한 글은 가장 넓은 구간으로)
  { re: /(\d+)\s*[/,]\s*(\d+)\s*[/,]\s*(\d+)\s*만/, to: (m) => ({ min: +m[1] * 10000, max: +m[3] * 10000 + 10000 }) },
  // "2만~3만원대"
  { re: /(\d+)\s*만\s*(?:~|-|–)\s*(\d+)\s*만\s*원?\s*대/, to: (m) => ({ min: +m[1] * 10000, max: +m[2] * 10000 + 10000 }) },
  // "10-20만원대"
  { re: /(\d+)\s*(?:~|-|–)\s*(\d+)\s*만\s*원?\s*대/, to: (m) => ({ min: +m[1] * 10000, max: +m[2] * 10000 + 10000 }) },
  // "3~5만원", "5~10만 원"
  { re: /(\d+)\s*(?:~|-|–)\s*(\d+)\s*만\s*원?/, to: (m) => ({ min: +m[1] * 10000, max: +m[2] * 10000 }) },
  // "5만원대", "10만원대"
  { re: /(\d+)\s*만\s*원대/, to: (m) => ({ min: +m[1] * 10000, max: +m[1] * 10000 + 10000 }) },
];

export interface BudgetRange {
  min: number;
  max: number;
}

export type Audience = 'female' | 'male' | null;

/** 제목/본문에서 예산대(원)를 읽는다. 못 읽으면 null */
export function parseBudgetFromText(text: string): BudgetRange | null {
  const target = String(text || '');
  for (const { re, to } of BUDGET_PATTERNS) {
    const m = target.match(re);
    if (m) {
      const range = to(m);
      if (range.max > range.min) return range;
    }
  }
  return null;
}

/** 제목에서 '누구를 위한 선물인지'를 읽는다 (성별 보정용) */
export function audienceFromText(text: string): Audience {
  const target = String(text || '');
  if (/여자|여친|여성|아내|엄마|어머니|며느리|할머니|누나|언니|신부/.test(target)) return 'female';
  if (/남자|남친|남편|아빠|아버지|사위|할아버지|오빠|신랑/.test(target)) return 'male';
  return null;
}

function normalize(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** 매칭에 쓸 단어 목록 (불용어·한 글자·숫자 제외) */
function tokenList(text: string): string[] {
  return normalize(text)
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

function tokenSet(text: string): Set<string> {
  return new Set(tokenList(text));
}

/** 두 단어가 같은 말로 볼 수 있는가 (한국어 합성어는 부분 포함도 같은 말로 본다) */
function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 3 || b.length < 3) return false;
  return a.includes(b) || b.includes(a);
}

function contains(set: Set<string>, word: string): boolean {
  for (const token of set) if (near(word, token)) return true;
  return false;
}

interface PreparedItem {
  item: CuratedItem;
  name: Set<string>;
  note: Set<string>;
  haystack: string;
  price: number;
}

let prepared: PreparedItem[] | null = null;

function getPrepared(): PreparedItem[] {
  if (prepared) return prepared;
  prepared = getCuratedItems().map((item) => ({
    item,
    name: tokenSet(item.name),
    note: tokenSet(item.note || ''),
    haystack: normalize(`${item.name} ${item.note || ''}`),
    price: typeof item.price === 'number' && item.price > 0 ? item.price : 0,
  }));
  return prepared;
}

function audienceAdjust(haystack: string, audience: Audience): number {
  if (!audience) return 0;
  const isFemale = /여성|여자|여친/.test(haystack);
  const isMale = /남성|남자|남친/.test(haystack);
  const unisex = /남녀공용|커플/.test(haystack);
  if (audience === 'female') {
    if (isFemale) return 1;
    if (isMale && !unisex) return -1;
    return 0;
  }
  if (isMale) return 1;
  if (isFemale && !unisex) return -1;
  return 0;
}

export interface PickOptions {
  audience?: Audience;
  budget?: BudgetRange | null;
  limit?: number;
}

/**
 * 소제목(또는 상품 소개 문장)에서 상품명을 뽑아 curated 상품을 고른다.
 * 핵심 명사(마지막 단어)가 상품 이름에 있으면 +2, 설명(note)에만 있으면 +1.
 * 점수가 2 미만이면 버린다 → 엉뚱한 상품이 붙지 않는다.
 */
export function pickCuratedForHeading(text: string, options: PickOptions = {}): CuratedItem[] {
  const { audience = null, budget = null, limit = 3 } = options;

  // "립밤 + 핸드크림 세트 — 겨울 사무실의 필수품" 처럼 부제가 붙은 경우 앞부분만 본다
  const head = tokenList(String(text || '').split(/\s*[—–:：]\s*/)[0]);
  if (head.length === 0) return [];

  const core = head[head.length - 1];
  const modifiers = head.slice(0, -1);

  const scored: { item: CuratedItem; score: number; price: number }[] = [];

  for (const entry of getPrepared()) {
    let score = 0;
    if (contains(entry.name, core)) score += 2;
    else if (contains(entry.note, core)) score += 1;
    else continue;

    let extra = 0;
    for (const word of modifiers) {
      if (contains(entry.name, word)) extra += 1;
    }
    score += Math.min(extra, 2);
    score += audienceAdjust(entry.haystack, audience);

    if (score < 2) continue;
    scored.push({ item: entry.item, score, price: entry.price });
  }

  const mid = budget ? (budget.min + budget.max) / 2 : 0;
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (budget) return Math.abs(a.price - mid) - Math.abs(b.price - mid);
    return a.price - b.price;
  });

  return scored.slice(0, limit).map((entry) => entry.item);
}

/** 카드 렌더에 쓰는 형태로 변환 */
export function curatedToProducts(items: CuratedItem[]): CoupangProduct[] {
  return items.map(curatedToProduct);
}
