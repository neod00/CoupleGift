import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import '../globals.css';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import VisitorCounter from '@/components/VisitorCounter';
import AmazonClickTracker from '@/components/AmazonClickTracker';
import { ThemeProvider } from '@/context/ThemeContext';
import ThemeWrapper from '@/components/ThemeWrapper';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import AdSenseScript from '@/components/AdSenseScript';
import { ADSENSE_PUBLISHER_ID } from '@/config/adsense';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: any): Promise<Metadata> {
    const { locale } = await params;
    const messages = await getMessages({ locale });
    const metadata = (messages as any).metadata;

    const titles: Record<string, string> = {
        ko: '선물지니 - AI 맞춤형 커플 선물 추천 | 기념일 선물 아이디어',
        en: 'GiftGenie - AI-Powered Gift Recommendations | Perfect Gift Ideas',
        ja: 'ギフトジニー - AIおすすめカップルプレゼント | 記念日ギフトアイデア'
    };

    const descriptions: Record<string, string> = {
        ko: 'AI 선물 추천 서비스 선물지니 - 커플 선물, 기념일 선물, 맞춤형 선물 아이디어를 예산별로 추천해드립니다.',
        en: 'AI Gift Recommendation Service GiftGenie - Get personalized couple gift, anniversary gift, and birthday gift ideas by budget.',
        ja: 'AIギフト推薦サービス ギフトジニー - カップルプレゼント、記念日ギフト、オーダーメイドギフトアイデアを予算別にご紹介。'
    };

    const alternateUrls: Record<string, string> = {
        ko: 'https://couplegift.netlify.app/',
        en: 'https://couplegift.netlify.app/en/',
        ja: 'https://couplegift.netlify.app/ja/'
    };

    return {
        metadataBase: new URL('https://couplegift.netlify.app'),
        title: {
            default: metadata?.title || titles[locale] || titles.ko,
            template: locale === 'ko' ? '%s | 선물지니' : locale === 'ja' ? '%s | ギフトジニー' : '%s | GiftGenie',
        },
        description: metadata?.description || descriptions[locale] || descriptions.ko,
        keywords: metadata?.keywords,
        authors: [{ name: locale === 'ko' ? '선물지니 GiftGenie' : 'GiftGenie' }],
        // canonical/hreflang은 페이지마다 다르므로 레이아웃에서 지정하지 않는다.
        // (레이아웃에서 홈 URL로 고정하면 모든 하위 페이지가 "나는 홈페이지의 복사본"이라고
        //  검색엔진에 알리게 되어 블로그/가이드 페이지가 색인에서 제외된다)
        openGraph: {
            type: 'website',
            url: alternateUrls[locale] || alternateUrls.ko,
            title: metadata?.ogTitle || titles[locale] || titles.ko,
            description: metadata?.ogDescription || descriptions[locale] || descriptions.ko,
            locale: locale === 'ko' ? 'ko_KR' : locale === 'ja' ? 'ja_JP' : 'en_US',
            // 이미지는 opengraph-image.tsx 파일 규칙으로 자동 생성됨
        },
        twitter: {
            card: 'summary_large_image',
            title: metadata?.ogTitle || titles[locale] || titles.ko,
            description: metadata?.ogDescription || descriptions[locale] || descriptions.ko,
        },
        // 애드센스 스크립트는 이제 운영 도메인에서만 JS 로 주입되므로(AdSenseScript),
        // 크롤러/사이트 확인이 HTML 만으로도 계정을 알아볼 수 있게 메타 태그를 함께 둔다.
        other: {
            'google-adsense-account': ADSENSE_PUBLISHER_ID,
        },
        verification: {
            google: 'P6X5BpKy6Tqy78Teu6aFK1jQB1ZyyxpP9tFKHa4OOgA',
            // naver-site-verification: 네이버 서치어드바이저(https://searchadvisor.naver.com) 사이트 인증 코드.
            // 한국 검색 트래픽의 절반 이상이 네이버에서 나오므로 반드시 등록 필요 (MONETIZATION.md 참고)
            // env 가 비어 있어도 운영 라이브 <head> 에서 확인한 기존 코드를 그대로 유지한다.
            // p:domain_verify: Pinterest 비즈니스(neod7305) 도메인 클레임 토큰 (2027-01-01 클레임 모달 확인값)
            other: {
                'naver-site-verification':
                    process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION ||
                    '28b4ccc0ab4c89947235407cfe40145a64f0a85c',
                'p:domain_verify': 'ab056a3579b3fa1b750ccc3151fced01',
            },
        },
    };
}

export const viewport = {
    width: 'device-width',
    initialScale: 1,
    themeColor: '#ef4444',
};

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
    const { locale } = await params;

    // Validate locale
    if (!routing.locales.includes(locale as any)) {
        notFound();
    }

    // Enable static rendering
    setRequestLocale(locale);

    // Get messages for the locale
    const messages = await getMessages();
    const header = (messages as any).header;

    return (
        <html lang={locale}>
            <head>
                {/* 애드센스 스크립트: 운영 도메인(couplegift.netlify.app)에서만 주입된다.
                    localhost·127.0.0.1·Netlify 프리뷰 호스트에서는 로드 자체가 막힌다. */}
                <AdSenseScript />
                {/* Google Analytics 4 — NEXT_PUBLIC_GA_ID 환경변수 설정 시에만 로드 */}
                {process.env.NEXT_PUBLIC_GA_ID && (
                    <>
                        <script async src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}></script>
                        <script
                            dangerouslySetInnerHTML={{
                                __html: `window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}');`,
                            }}
                        />
                    </>
                )}
                {/* JSON-LD Structured Data */}
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "WebApplication",
                            "name": locale === 'ko' ? "선물지니 GiftGenie" : locale === 'ja' ? "ギフトジニー GiftGenie" : "GiftGenie",
                            "alternateName": locale === 'ko' ? "AI 맞춤형 커플 선물 추천 서비스" : locale === 'ja' ? "AIおすすめカップルプレゼントサービス" : "AI-Powered Personalized Gift Recommendation Service",
                            "description": locale === 'ko'
                                ? "AI 맞춤형 커플 선물 추천 서비스 - 기념일 선물, 생일 선물, 연인 선물 아이디어를 예산별로 추천"
                                : locale === 'ja'
                                    ? "AIおすすめカップルギフトサービス - 記念日ギフト、誕生日プレゼント、恋人へのギフトアイデアを予算別に推薦"
                                    : "AI-Powered Personalized Gift Recommendation Service - Anniversary gifts, birthday gifts, and romantic gift ideas by budget",
                            "url": `https://couplegift.netlify.app/${locale === 'ko' ? '' : locale + '/'}`,
                            "applicationCategory": "LifestyleApplication",
                            "operatingSystem": locale === 'ko' ? "웹 브라우저" : "Web Browser",
                            "inLanguage": locale,
                            "offers": {
                                "@type": "Offer",
                                "price": "0",
                                "priceCurrency": locale === 'ko' ? "KRW" : locale === 'ja' ? "JPY" : "USD"
                            },
                            "publisher": {
                                "@type": "Organization",
                                "name": locale === 'ko' ? "선물지니 GiftGenie" : "GiftGenie",
                                "url": "https://couplegift.netlify.app/"
                            }
                        })
                    }}
                />
            </head>
            <body className={inter.className}>
                <NextIntlClientProvider messages={messages}>
                    <ThemeProvider>
                        <ThemeWrapper>
                            <VisitorCounter />
                            {/* Amazon 링크 클릭 집계 (Amazon 어소시에이트 가입 시점 판단: scripts/check-amazon-readiness.ts) */}
                            {locale !== 'ko' && <AmazonClickTracker />}
                            <div className="container mx-auto px-4 py-8 relative z-10">
                                <header className="text-center mb-12 fade-in">
                                    <div className="mb-6">
                                        {/* 사이트명은 h1 이 아님 — 페이지마다 본문 제목이 유일한 h1 이 되도록 한다 */}
                                        <p className="text-5xl md:text-6xl font-bold gradient-text mb-4">
                                            ✨ {header?.title || 'GiftGenie'}
                                        </p>
                                        <div className="text-2xl md:text-3xl font-semibold text-[var(--text-main)] mb-2" style={{ textShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
                                            {header?.subtitle || 'GiftGenie'}
                                        </div>
                                    </div>
                                    <p className="text-xl md:text-2xl text-[var(--text-main-90)] font-medium mb-4" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.1)" }}>
                                        {header?.tagline || 'AI-Powered Gift Recommendations'}
                                    </p>
                                    <div className="max-w-3xl mx-auto">
                                        <p className="text-lg text-[var(--text-main-70)] leading-relaxed">
                                            {header?.categories || '💑 Couple Gifts • 🎂 Birthday Gifts • 💒 Anniversary Gifts'}
                                            <br />
                                            <span className="text-base">{header?.description || 'AI-powered personalized gift recommendations'}</span>
                                        </p>
                                    </div>
                                </header>

                                <Navigation />

                                <main>{children}</main>

                                <Footer />
                            </div>
                            <LanguageSwitcher />
                            <ThemeSwitcher />
                        </ThemeWrapper>
                    </ThemeProvider>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
