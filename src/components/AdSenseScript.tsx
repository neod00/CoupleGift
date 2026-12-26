'use client';

import { useEffect } from 'react';
import { ADSENSE_SCRIPT_SRC, isAdSenseAllowedHost } from '@/config/adsense';

/** 중복 주입 방지용 마커. React StrictMode 의 effect 2회 실행에도 <script> 는 하나만 생긴다. */
const SCRIPT_MARKER = 'data-couplegift-adsense';

/**
 * 애드센스 스크립트 로더 (레이아웃 <head> 에 둔다).
 *
 * 예전에는 <head> 에 <script src="...adsbygoogle.js"> 가 무조건 박혀 있어
 * localhost · 127.0.0.1 · Netlify 프리뷰(deploy-preview-*, *--couplegift.netlify.app)에서도
 * 광고 요청이 나갔다. 이제 실제 스크립트 주입은 하이드레이션 뒤 운영 도메인에서만 일어난다.
 *
 * 서버 렌더 결과는 항상 null 이고 클라이언트도 같은 null 로 하이드레이션한 뒤 effect 에서 주입하므로
 * SSR/하이드레이션 미스매치가 없다.
 */
export default function AdSenseScript() {
  useEffect(() => {
    if (!isAdSenseAllowedHost()) return;
    if (document.querySelector(`script[${SCRIPT_MARKER}]`)) return;

    const script = document.createElement('script');
    script.async = true;
    script.src = ADSENSE_SCRIPT_SRC;
    script.crossOrigin = 'anonymous';
    script.setAttribute(SCRIPT_MARKER, 'true');
    document.head.appendChild(script);
  }, []);

  return null;
}
