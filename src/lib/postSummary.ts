/**
 * 블로그 글 상단 "이 글 핵심 요약" 카드에 넣을 사실 요약 (순수 함수 — 서버·클라이언트 공용).
 *
 * 본문 데이터에서 그대로 뽑을 수 있는 것만 쓴다(추측 문구를 만들지 않는다).
 *  - 번호 소제목("## 1. 자석 블록 — ...") → 추천 아이템 개수와 이름
 *  - "**가격대:** ..." / "**Price range:** ..." / "**価格帯:** ..." 줄 → 아이템별 가격대 범위
 *
 * 둘 다 없는 가이드형 글(예: 예산별 가이드)은 items 가 비고 priceRange 가 null 이 되어
 * 카드에는 날짜·읽는 시간만 남는다.
 */

export interface PostSummary {
    /** 번호 소제목에서 뽑은 아이템 이름 (본문 순서) */
    items: string[];
    itemCount: number;
    /** 로케일별 표기로 만든 가격대 범위 (예: "약 2만~15만원"), 없으면 null */
    priceRange: string | null;
}

const NUMBERED_HEADING = /^##\s*(?:\d+\s*[.)]|[①-⑳])/;

const PRICE_LINE = {
    ko: /^\*\*가격대\s*:?\*\*/,
    ja: /^\*\*価格帯\s*:?\*\*/,
    en: /^\*\*Price range\s*:?\*\*/i,
} as const;

/** "## 1. 자석 블록 — 상상력을 현실로 만드는 도구" → "자석 블록" */
function itemNameFromHeading(raw: string): string {
    let text = raw.trim().replace(/^##\s*/, '');
    text = text.replace(/^(?:\d+\s*[.)]|[①-⑳])\s*/, '').trim();
    text = text.replace(/^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]|\s)+/u, '').trim();
    // 부제("— 설명", ": 가격", "(...)" )는 이름에서 뺀다
    text = text.split(/\s+[—–-]\s+|[:：|｜]\s*|\s+\(/)[0].trim();
    return text;
}

export function extractItemNames(content: string[]): string[] {
    const names: string[] = [];
    for (const paragraph of content) {
        if (typeof paragraph !== 'string' || !NUMBERED_HEADING.test(paragraph.trim())) continue;
        const name = itemNameFromHeading(paragraph);
        if (name) names.push(name);
    }
    return names;
}

/** 본문의 가격대 줄들에서 최소~최대를 모아 로케일 표기로 만든다 */
export function extractPriceRange(content: string[], locale: string): string | null {
    const key: keyof typeof PRICE_LINE = locale === 'ja' ? 'ja' : locale === 'en' ? 'en' : 'ko';
    const re = PRICE_LINE[key];
    const lines = content.filter((p) => typeof p === 'string' && re.test(p.trim()));
    if (lines.length === 0) return null;

    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    const add = (value: number) => {
        if (Number.isFinite(value) && value > 0) {
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
    };
    const toInt = (s: string) => parseInt(s.replace(/,/g, ''), 10);

    for (const line of lines) {
        const text = line.trim().replace(re, '');
        if (locale === 'ja') {
            const man = [...text.matchAll(/(\d+(?:\.\d+)?)\s*万(?:\s*([\d,]+))?/g)];
            if (man.length > 0) {
                man.forEach((m) => add(Math.round(parseFloat(m[1]) * 10000 + (m[2] ? toInt(m[2]) : 0))));
            } else {
                [...text.matchAll(/([\d,]+)\s*円/g)].forEach((m) => add(toInt(m[1])));
            }
        } else if (locale === 'en') {
            [...text.matchAll(/\$\s*([\d,]+(?:\.\d+)?)/g)].forEach((m) => add(parseFloat(m[1].replace(/,/g, ''))));
        } else {
            const man = [...text.matchAll(/(\d+(?:\.\d+)?)\s*만/g)];
            if (man.length > 0) {
                man.forEach((m) => add(Math.round(parseFloat(m[1]) * 10000)));
            } else {
                [...text.matchAll(/([\d,]+)\s*원/g)].forEach((m) => add(toInt(m[1])));
            }
        }
    }

    if (!Number.isFinite(min) || !Number.isFinite(max)) return null;

    if (locale === 'ja') {
        const fmt = (n: number) => (n % 10000 === 0 ? `${n / 10000}万円` : `${n.toLocaleString('en-US')}円`);
        return min === max ? `約${fmt(min)}` : `約${fmt(min)}〜${fmt(max)}`;
    }
    if (locale === 'en') {
        return min === max ? `$${min}` : `$${min}–$${max}`;
    }
    if (min % 10000 === 0 && max % 10000 === 0) {
        return `약 ${min / 10000}만~${max / 10000}만원`;
    }
    return `약 ${min.toLocaleString()}~${max.toLocaleString()}원`;
}

export function getPostSummary(content: string[], locale: string): PostSummary {
    const list = Array.isArray(content) ? content : [];
    const items = extractItemNames(list);
    return {
        items,
        itemCount: items.length,
        priceRange: extractPriceRange(list, locale),
    };
}
