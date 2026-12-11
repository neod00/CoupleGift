/**
 * 영문(en) 블로그 본문에 붙이는 아마존 상품 검색 링크의 키워드 도우미.
 *
 * 블로그 글의 소제목은 "## 1. Cashmere-Blend Scarf: about $35-$45" 처럼
 * 번호 + 상품명 + (부제/가격) 구조라서, 소제목에서 상품명만 뽑아
 * amazonSearchUrl('en', keyword) 의 검색어로 쓴다(태그 couplegiftgen-20 자동 포함).
 *
 * 규칙으로 상품명을 뽑기 어려운 소제목(추상적인 제목 + 뒤에 실제 상품이 오는 경우 등)은
 * 아래 OVERRIDES 에 검색어를 직접 적어 둔다. 키는 소제목에서 번호·"## "를 뗀 원문(소문자).
 *
 * 한국어(ko)·일본어(ja) 블로그는 이 파일을 쓰지 않는다(ko 는 쿠팡, ja 는 현행 유지).
 */

/** 규칙만으로는 검색어가 어색해지는 소제목 → 아마존 검색어 */
const OVERRIDES: Record<string, string> = {
  'a first grown-up touch': 'fragrance gift set',
  'a fresh start every morning': 'electric shaver',
  'a gift that cares for their health': 'tea gift set',
  'a keepsake for a career well lived': 'engraved watch',
  'a message of growth': 'book and pen gift set',
  'a personal touch': 'desk stationery organizer',
  'a premium getaway or hotel stay just for them': 'travel accessories',
  'a quiet moment to savor': 'whiskey',
  'a relaxing gift for a busy teacher': 'aroma diffuser hand cream set',
  'a trip or hotel staycation for rest': 'travel accessories',
  'a wallet he will actually carry': 'leather wallet',
  'a warm gesture to share': 'coffee snack gift basket',
  'an invitation to see the world': 'travel luggage',
  'an upgrade to the shaver or trimmer he already uses': 'shaver and trimmer',
  'bedroom items for better rest': 'bedroom accessories',
  'comfort after long days': 'massager',
  'comfort for a tired body': 'massage chair',
  'cozy comforts': 'cozy throw blanket',
  'culture and experience gifts': 'experience gift card',
  'desk & organization delights': 'desk organizer',
  'desk comfort': 'monitor light bar wrist rest',
  'everyday comforts and small appliances': 'small kitchen appliances',
  'everyday convenience': 'kitchen appliances',
  'everyday essentials': 'everyday essentials gift set',
  'experience gifts': 'experience gift card',
  'experience gifts to share together': 'experience gift card',
  'experiences that become lasting memories': 'experience gift card',
  'experiences that become memories': 'experience gift card',
  'experiences they will never forget': 'experience gift card',
  'experiences to share and remember': 'experience gift card',
  'fashion items and accessories with style': 'fashion accessories',
  'fashion pieces that make them feel special': 'fashion accessories',
  'for youthful energy': 'hobby gift',
  'from the heart': 'personalized gift',
  'fuel for a second act': 'golf accessories',
  'getting ready for the future': 'leather wallet card holder',
  'gift cards': 'gift card',
  'gift rest for tired bodies and minds': 'massager',
  'gifts for growth and inspiration': 'inspirational books',
  'gifts for health and rest': 'wellness gift set',
  'gifts for special experiences and hobbies': 'experience gift card',
  'gifts for their health': 'health and wellness gifts',
  'gifts that match their hobbies and lifestyle': 'hobby gift',
  'gifts that support their hobbies': 'hobby gift',
  'gifts that support their passions and hobbies': 'hobby gift',
  'gourmet cooking class experience': 'cooking class gift card',
  'gourmet goodies': 'gourmet food gift',
  'hanbok for kids': 'kids hanbok',
  'handmade gifts and heartfelt letters': 'handmade gift',
  'heartfelt cash or a gift card with a personal touch': 'gift card',
  'health and relaxation gifts to recharge a busy life': 'wellness gift set',
  'health first': 'health and wellness gifts',
  'health is the best gift': 'wellness gift set',
  'healthy steps in the great outdoors': 'hiking boots',
  'healing and wellness gifts for tired bodies and minds': 'wellness gift set',
  'hobbies & playtime picks': 'hobby gift',
  'hobbies and leisure': 'hobby gift',
  'hobby and leisure support': 'hobby gift',
  'hobby gifts that cheer them on': 'hobby gift',
  'home appliances that are practical and touching': 'home appliances',
  'home decor that freshens the space': 'home decor',
  'items that support focus': 'study essentials',
  'items to keep their body feeling good': 'massager',
  'little comforts for a pick-me-up': 'small gift set',
  'luxury spa weekend': 'spa gift set',
  'make life easier': 'smart home devices',
  'make new memories': 'travel accessories',
  'memory gifts you create together': 'photo book',
  'one experience you share': 'experience gift card',
  'one small experience': 'experience gift card',
  'our connection, couple keyrings': 'couple keyrings',
  'personalized and sentimental gifts': 'personalized gift',
  'personalized health solutions for an active life': 'fitness tracker',
  'personalized touchpoints': 'personalized gifts',
  'personalized wellness gifts and experiences': 'personalized gift',
  'personalized, heartfelt gifts': 'personalized gift',
  'practical items for the classroom and beyond': 'stationery set',
  'practical luxury for everyday satisfaction': 'everyday luxury gift',
  'premium beef and seafood sets': 'beef seafood gift set',
  'premium foods for wellness (premium beef, seasonal fruit, fermented foods)': 'premium food gift',
  'premium health and wellness gadgets': 'health gadgets',
  'premium items for healthy eating and home life': 'healthy eating gift set',
  'premium kitchenware for making memories together': 'kitchenware set',
  'premium relaxation': 'relaxation gift set',
  'premium weekend weekender bag': 'weekender bag',
  'premium wellness gear for health and energy': 'wellness gear',
  'premium wellness gift sets': 'wellness gift set',
  'premium wellness gifts for health and comfort': 'wellness gift set',
  'premium wellness gifts for their health': 'wellness gift set',
  'premium wellness items for health and energy': 'wellness gift set',
  'quality hobby and leisure gear to enrich their days': 'hobby gear',
  'quality home goods for comfort and hobbies': 'home goods gift',
  'quality, personalized lifestyle items': 'personalized gift',
  'recharge their energy': 'vitamins and supplements',
  'relaxing items for calm and better sleep': 'relaxation gift set',
  'seasonal fruit and regional specialties': 'fruit gift basket',
  'self-care & wellness wonders': 'self care gift set',
  'smart and convenient home appliances': 'home appliances',
  'smart appliances that give the gift of time': 'smart home appliances',
  'smart gifts for productivity and self-improvement': 'productivity gadgets',
  'smart helpers for a new start': 'wireless earbuds smartwatch',
  'smart home appliances that make life easier': 'smart home appliances',
  'smart tech and lifestyle gadgets': 'tech gadgets',
  'support for a hobby or a new experience': 'hobby gift',
  'sustainable and values-based gifts': 'eco friendly gift',
  'the adult\'s delight, whiskey chocolates': 'whiskey chocolates',
  'the cozy companion': 'throw blanket',
  'the gourmet upgrade': 'coffee tea gift set',
  'the handy helper': 'multi tool keychain',
  'the portable fun': 'card game',
  'the self-care treat': 'hand cream lip balm set',
  'the universal tech savior': 'charging hub cable organizer',
  'the witty workspace wonder': 'funny mug coaster set',
  'custom and personalized items': 'personalized gift',
  'wellness and self-care items': 'wellness gift set',
  'cash or a gift card with a handwritten letter': 'gift card',
  'cash or a gift card, given with warmth': 'gift card',
  'personalized lucky charms and jewelry': 'personalized charm jewelry',
};

/** "## 1. ..." 처럼 번호가 붙은 소제목 = 상품 소개 섹션 (본문 상품 링크를 붙일 위치) */
export function isGiftItemHeading(rawHeading: string): boolean {
  return /^##\s*(?:\d+\s*[.)]|[①-⑳])/.test(rawHeading.trim());
}

/**
 * 상품 소개 섹션(번호 소제목)이 없는 가이드형 글에서 마지막에 붙일 검색어.
 * (예: 예산별·MBTI별 구성이라 항목별 상품이 없는 글)
 */
export const AMAZON_FALLBACK_KEYWORDS: Record<string, string> = {
  'boyfriend-birthday-gifts': 'gifts for boyfriend',
  'budget-gift-guide': 'gifts under $25',
  'housewarming-gifts': 'housewarming gifts',
  'mbti-gift-guide': 'personalized gifts',
  'valentine-day-guide': 'valentine gifts',
};

/**
 * 소제목 → 아마존 검색어.
 * "## 1. Cashmere-Blend Scarf: about $35-$45" → "cashmere-blend scarf"
 */
export function amazonKeywordFromHeading(rawHeading: string): string {
  let text = rawHeading.replace(/^##\s*/, '').trim();
  text = text.replace(/^(?:\d+\s*[.)]|[①-⑳])\s*/, '').trim();

  // 부제(": about $35-$45", "— A Timeless Keepsake")는 검색어에서 뺀다
  const sep = text.match(/^(.+?)\s*(?::|—|–|\s-\s)\s*(.+)$/);
  const head = (sep ? sep[1] : text).trim();

  const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  const override = OVERRIDES[normalize(head)] ?? OVERRIDES[normalize(text)];
  if (override) return override;

  // 꼬리 수식: 괄호 설명, "that/which/who ...", "to ...", "for ..."
  const stripped = head
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/\s+(?:that|which|who)\s+.*$/i, '')
    .replace(/\s+to\s+[A-Za-z].*$/i, '')
    .replace(/\s+for\s+[A-Za-z].*$/i, '')
    .replace(/^(?:a|an|the)\s+/i, '')
    .replace(/[\s.,;:!?]+$/, '')
    .trim();

  // 수식어를 걷어내고 "Items" 같은 포괄어만 남으면 원래 제목을 쓴다
  const TOO_GENERIC = new Set(['item', 'items', 'gift', 'gifts', 'thing', 'things', 'idea', 'ideas', 'option', 'options', 'more']);
  const final = TOO_GENERIC.has(stripped.toLowerCase()) ? head : stripped;
  return final.toLowerCase();
}
