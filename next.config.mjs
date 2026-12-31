import { readFileSync } from 'node:fs';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// 통합·삭제된 블로그 글 옛 slug → 대표 글 slug.
// 같은 목록을 src/middleware.ts 도 읽는다(기본 로케일 ko 경로는 next-intl 미들웨어의 내부 rewrite 뒤
// 이 파일의 redirects() 가 실행되지 않아, 운영 확인 결과 미들웨어에서 직접 리다이렉트한다).
const CHUSEOK_REDIRECTS = JSON.parse(
    readFileSync(new URL('./src/data/legacy-blog-redirects.json', import.meta.url), 'utf8'),
);

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
            },
            {
                protocol: 'https',
                hostname: 'contents.coupangcdn.com',
            },
            {
                protocol: 'https',
                hostname: 'amazon.com',
            },
            {
                protocol: 'https',
                hostname: 'm.media-amazon.com',
            },
        ],
    },
    trailingSlash: true,
    async redirects() {
        // 자동 발행 파이프라인이 만들어낸 중복 주제 블로그 글들을 대표 글 하나로 통합하면서 삭제된 slug.
        // 이미 공유되었거나 색인된 링크가 죽지 않도록 대표 글로 리다이렉트한다.
        // (목록은 src/data/legacy-blog-redirects.json — src/middleware.ts 와 공유)

        const blogRedirects = Object.entries(CHUSEOK_REDIRECTS).flatMap(([oldSlug, newSlug]) => [
            {
                source: `/blog/${oldSlug}`,
                destination: `/blog/${newSlug}/`,
                permanent: true,
            },
            {
                source: `/:locale(en|ja)/blog/${oldSlug}`,
                destination: `/:locale/blog/${newSlug}/`,
                permanent: true,
            },
        ]);

        return [
            {
                source: '/category/:path*',
                destination: '/gift/',
                permanent: true, // 301 리다이렉트 (검색엔진에 영구 이동 알림)
            },
            ...blogRedirects,
        ]
    },
}

export default withNextIntl(nextConfig);
