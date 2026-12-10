'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 선물 리스트 공유 바 (결과 페이지 · /gift/[slug] 랜딩 공용)
 *
 * - 모바일에서는 Web Share API(navigator.share)로 카카오톡·메시지 등 네이티브 공유 시트를 연다.
 * - 지원하지 않는 브라우저에서는 링크를 클립보드에 복사하고 토스트로 알린다.
 * - 공유받은 사람이 링크를 열면 AI 선물 추천을 바로 받아볼 수 있다는 문구를 함께 보여 준다.
 */

type ShareLabels = {
  title: string;
  desc: string;
  share: string;
  copy: string;
  copied: string;
  shareFailed: string;
};

const LABELS: Record<'ko' | 'en' | 'ja', ShareLabels> = {
  ko: {
    title: '이 선물 리스트 공유하기',
    desc: '링크를 받은 친구는 CoupleGift에서 자기 선물 추천도 바로 받아볼 수 있어요.',
    share: '공유하기',
    copy: '링크 복사',
    copied: '링크를 복사했어요',
    shareFailed: '공유가 취소됐어요',
  },
  en: {
    title: 'Share this gift list',
    desc: 'Whoever opens the link can get their own AI gift recommendations on CoupleGift.',
    share: 'Share',
    copy: 'Copy link',
    copied: 'Link copied',
    shareFailed: 'Sharing was cancelled',
  },
  ja: {
    title: 'このギフトリストをシェア',
    desc: 'リンクを開いた人はCoupleGiftで自分のギフトのおすすめもすぐ受け取れます。',
    share: 'シェアする',
    copy: 'リンクをコピー',
    copied: 'リンクをコピーしました',
    shareFailed: 'シェアがキャンセルされました',
  },
};

interface ShareGiftListProps {
  locale: string;
  /** 공유 시트에 표시할 제목 (보통 페이지 제목) */
  title: string;
  /** 공유 문구 본문. 없으면 제목 + 기본 안내 문구로 만든다. */
  text?: string;
  /** 공유할 주소. 없으면 현재 페이지 주소. */
  url?: string;
  /** card: 제목+설명이 있는 카드형 / inline: 한 줄짜리 컴팩트 바 */
  variant?: 'card' | 'inline';
}

/** 클립보드 복사: navigator.clipboard → (구형·비보안 컨텍스트) textarea + execCommand 폴백 */
async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // 아래 폴백으로
  }
  try {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export default function ShareGiftList({ locale, title, text, url, variant = 'card' }: ShareGiftListProps) {
  const l = LABELS[(locale as 'ko' | 'en' | 'ja')] || LABELS.ko;
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [toast, setToast] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // navigator.share 는 브라우저에서만 알 수 있으므로 마운트 후에 확인한다 (하이드레이션 불일치 방지)
  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(''), 2600);
  }, []);

  const resolveUrl = () => url || (typeof window !== 'undefined' ? window.location.href : '');

  const shareText = () => text || title;

  const handleShare = async () => {
    const target = resolveUrl();
    if (canNativeShare) {
      try {
        await navigator.share({ title, text: shareText(), url: target });
        return;
      } catch (err) {
        // 사용자가 공유 시트를 닫은 경우(AbortError)는 조용히 넘어간다
        const name = (err as { name?: string })?.name;
        if (name === 'AbortError') return;
      }
    }
    const ok = await copyText(target);
    showToast(ok ? l.copied : l.shareFailed);
  };

  const handleCopy = async () => {
    const ok = await copyText(resolveUrl());
    showToast(ok ? l.copied : l.shareFailed);
  };

  const buttons = (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      {canNativeShare && (
        <button
          type="button"
          onClick={handleShare}
          className="btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold"
          aria-label={l.share}
        >
          <span aria-hidden="true">📤</span>
          {l.share}
        </button>
      )}
      <button
        type="button"
        onClick={handleCopy}
        className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl border border-white/25 bg-white/15 text-[var(--text-main)] hover:bg-white/25 transition-colors cursor-pointer ${canNativeShare ? '' : 'btn-primary border-0'}`}
        aria-label={l.copy}
      >
        <span aria-hidden="true">🔗</span>
        {l.copy}
      </button>
    </div>
  );

  const toastNode = toast ? (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 bottom-8 z-[60] -translate-x-1/2 glass-card px-5 py-3 text-sm font-semibold text-[var(--text-main)] shadow-xl"
    >
      ✅ {toast}
    </div>
  ) : null;

  if (variant === 'inline') {
    return (
      <>
        <div className="glass-card px-5 py-4 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-[var(--text-main-90)]">
            <span className="mr-1.5" aria-hidden="true">💌</span>
            {l.title}
          </p>
          {buttons}
        </div>
        {toastNode}
      </>
    );
  }

  return (
    <>
      <section className="glass-card px-6 py-6 text-center" aria-label={l.title}>
        <div className="text-2xl mb-2" aria-hidden="true">💌</div>
        <h2 className="text-lg font-bold text-[var(--text-main)] mb-1">{l.title}</h2>
        <p className="text-sm text-[var(--text-main-70)] max-w-md mx-auto mb-4 leading-relaxed">{l.desc}</p>
        <div className="flex justify-center">{buttons}</div>
      </section>
      {toastNode}
    </>
  );
}
