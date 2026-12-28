import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { pageAlternates, localeUrl } from '@/lib/seo';
import dealsData from '@/data/deals.json';
import DealsClient, { type Deal } from './DealsClient';

const TITLE = '로우핑 · 오늘의 최저가 픽';
const DESCRIPTION =
    '스레드 최저가 알림 계정 로우핑(@lowping.kr)이 고른 오늘의 최저가 픽을 한곳에서 확인하세요. 쿠팡 인기 상품의 확인 기준가와 짧은 선정 이유를 모았습니다.';

export async function generateMetadata({ params }: any): Promise<Metadata> {
    const { locale } = await params;
    const isKo = locale === 'ko';

    return {
        title: TITLE,
        description: DESCRIPTION,
        keywords: ['최저가', '핫딜', '쿠팡 최저가', '로우핑', 'lowping', '오늘의 최저가'],
        // 한국어 단일 페이지: 다른 로케일 경로는 색인하지 않고 canonical 을 /deals/ 로 모은다.
        alternates: pageAlternates('ko', '/deals', ['ko']),
        openGraph: {
            title: `${TITLE} | 선물지니`,
            description: DESCRIPTION,
            type: 'website',
            url: localeUrl('ko', '/deals'),
            locale: 'ko_KR',
        },
        twitter: {
            card: 'summary_large_image',
            title: `${TITLE} | 선물지니`,
            description: DESCRIPTION,
        },
        ...(isKo ? {} : { robots: { index: false, follow: true } }),
    };
}

export default async function DealsPage({ params }: any) {
    const { locale } = await params;
    setRequestLocale(locale);

    return <DealsClient items={dealsData.items as Deal[]} updatedAt={dealsData.updatedAt} />;
}
