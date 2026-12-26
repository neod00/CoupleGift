'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ADSENSE_PUBLISHER_ID, AD_SLOTS, isAdSenseAllowedHost } from '@/config/adsense';

// Window 객체에 adsbygoogle 속성 타입 정의
declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

interface AdSenseProps {
  adSlot?: string;
  adFormat?: 'auto' | 'rectangle' | 'banner' | 'vertical' | 'horizontal' | 'fluid';
  adStyle?: React.CSSProperties;
  className?: string;
  displayAd?: boolean;
  adLayout?: string;
  adLayoutKey?: string;
  /**
   * true 면 모바일(768px 미만)에서는 슬롯을 아예 렌더링하지 않는다.
   * 화면 밖 구석(푸터·페이지 최하단)처럼 Active View 가 낮은 display 배치에 쓴다.
   * CSS 로 숨기지 않고 렌더/푸시 자체를 막아 빈 공간이나 미노출 슬롯이 남지 않게 한다.
   */
  hideOnMobile?: boolean;
}

/** Tailwind `md` 브레이크포인트(768px) 기준 모바일 판별 */
const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

const AdSense: React.FC<AdSenseProps> = ({
  adSlot,
  adFormat = 'auto',
  adStyle,
  className = '',
  displayAd = true,
  adLayout,
  adLayoutKey,
  hideOnMobile = false,
}) => {
  const publisherId = ADSENSE_PUBLISHER_ID;

  // 슬롯 결정: 명시적 prop > 포맷별 기본 슬롯 (config/adsense.ts)
  const isInArticle = adFormat === 'fluid' || adLayout === 'in-article';
  const defaultSlot = isInArticle ? AD_SLOTS.inArticle : AD_SLOTS.display;
  const explicitSlot = adSlot && !adSlot.includes('SLOT') && adSlot !== '1234567890' ? adSlot : '';
  const resolvedSlot = explicitSlot || defaultSlot;

  const adRef = useRef<HTMLDivElement>(null);
  const pushed = useRef(false);

  // 호스트(운영 도메인) 판별은 하이드레이션 뒤에만 한다.
  // SSR 과 첫 클라이언트 렌더에서는 둘 다 null 을 렌더하므로 하이드레이션 미스매치가 없다.
  const [canLoadAds, setCanLoadAds] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setCanLoadAds(isAdSenseAllowedHost());
    if (!hideOnMobile) return;
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [hideOnMobile]);

  // 운영 도메인이 아니거나(localhost·프리뷰), 슬롯 ID 가 없거나, 모바일 숨김 배치면 렌더하지 않는다.
  const shouldRender =
    canLoadAds && displayAd && !!publisherId && !!resolvedSlot && !(hideOnMobile && isMobile);

  useEffect(() => {
    if (!shouldRender) {
      // 모바일↔데스크톱 전환 등으로 슬롯이 사라졌다 다시 생길 때 새 <ins> 에 다시 push 하도록 초기화
      pushed.current = false;
      return;
    }
    if (pushed.current) {
      return;
    }
    try {
      // 표준 AdSense 큐 패턴: 스크립트가 아직 로드되지 않았어도 큐에 쌓아두면
      // adsbygoogle.js 로드 시점에 자동으로 처리된다 (타이밍 레이스 없음)
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('AdSense push warning:', err);
      }
    }
  }, [shouldRender]);

  // 슬롯 ID 가 없거나 운영 호스트가 아니면 아무것도 렌더링하지 않는다
  // (data-ad-slot 없는 <ins>나 숨겨진 슬롯은 빈 공간/미노출만 남긴다)
  if (!shouldRender) {
    return null;
  }

  const insProps: Record<string, any> = {
    className: 'adsbygoogle',
    style: {
      display: 'block',
      textAlign: 'center' as const,
      minHeight: isInArticle ? undefined : adFormat === 'rectangle' ? '250px' : '90px',
      ...adStyle
    },
    'data-ad-client': publisherId,
    'data-ad-slot': resolvedSlot,
  };

  // In-article(fluid) 광고와 일반 디스플레이 광고의 포맷 속성 분리
  if (isInArticle) {
    insProps['data-ad-format'] = 'fluid';
    insProps['data-ad-layout'] = adLayout || 'in-article';
  } else {
    // 'banner'는 유효한 data-ad-format 값이 아니므로 반응형 'auto'로 매핑
    insProps['data-ad-format'] = adFormat === 'banner' ? 'auto' : adFormat;
    insProps['data-full-width-responsive'] = 'true';
  }

  if (adLayoutKey) {
    insProps['data-ad-layout-key'] = adLayoutKey;
  }

  return (
    <div className={`adsense-container ${className}`} ref={adRef}>
      <ins {...insProps} />
    </div>
  );
};

export default AdSense;
