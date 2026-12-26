/**
 * 제휴(쿠팡 파트너스 · Amazon Associates) 대가성 고지 배너.
 *
 * - 공정위 추천·보증 심사지침 개정(2024-12) 및 쿠팡 파트너스 가이드에 맞춰
 *   상품 링크 목록보다 위(첫 상품 앞)에 명확히 노출한다.
 * - 색상은 테마별 CSS 변수(--notice-bg · --notice-border · --notice-text, globals.css)를
 *   쓰므로 라이트·다크 테마 모두에서 배경과 또렷하게 구분된다.
 * - 예전 text-xs text-[var(--text-main-70)] bg-[var(--surface-mixed)] 스타일은
 *   --surface-mixed 가 정의되지 않아 배경 없이 흐린 글자만 보였다.
 */
import React from 'react';
import { COUPANG_DISCLOSURE } from './ProductCard';

export { COUPANG_DISCLOSURE };

interface AffiliateDisclosureProps {
  /** 노출할 고지 문구 (기본값: 쿠팡 파트너스 표준 문구) */
  children?: React.ReactNode;
  className?: string;
}

export default function AffiliateDisclosure({ children, className = '' }: AffiliateDisclosureProps) {
  return (
    <p
      role="note"
      className={`flex items-start gap-2 rounded-xl border border-[color:var(--notice-border)] bg-[var(--notice-bg)] px-4 py-3 text-left text-sm font-medium leading-relaxed text-[var(--notice-text)] ${className}`}
    >
      <span aria-hidden="true" className="flex-shrink-0">
        💡
      </span>
      <span>{children ?? COUPANG_DISCLOSURE}</span>
    </p>
  );
}
