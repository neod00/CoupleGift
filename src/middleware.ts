import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';
import LEGACY_BLOG_REDIRECTS from './data/legacy-blog-redirects.json';

const handleI18nRouting = createMiddleware(routing);

/**
 * next.config.mjs 의 redirects() 는 기본 로케일(ko) 경로에서 실행되지 않는다.
 * next-intl 미들웨어가 `/blog/...` 를 내부적으로 `/ko/blog/...` 로 rewrite 한 뒤에는
 * Next 의 redirect 매칭이 그 rewrite 된 경로에 대해 돌지 않기 때문이다.
 * (운영 확인 2027-01-01: `/blog/chuseok-gifts-for-parents/` → 200 soft-404 "Post Not Found",
 *  `/category/test/` → 404. 같은 규칙이 /ja/blog/... 에서는 308 로 동작했다.)
 *
 * 그래서 옛 블로그 slug 와 /category 경로는 next-intl 미들웨어보다 먼저 여기서 리다이렉트한다.
 * 블로그 옛 slug 목록은 next.config.mjs 와 같은 JSON(src/data/legacy-blog-redirects.json)을 쓴다.
 */

/** `/category`, `/category/...`, `/en/category/...`, `/ko/category/...` */
const CATEGORY_PATH = /^\/(?:(en|ja|ko)\/)?category(?:\/.*)?$/;

/** `/blog/<slug>`, `/blog/<slug>/`, `/en/blog/<slug>/`, `/ko/blog/<slug>/` */
const BLOG_PATH = /^\/(?:(en|ja|ko)\/)?blog\/([^/]+)\/?$/;

/** 경로의 로케일이 기본 로케일(ko)이면 접두어 없이, en/ja 면 `/<locale>` 접두어로 돌려준다 */
function localePrefix(locale: string | undefined): string {
  return locale && locale !== routing.defaultLocale ? `/${locale}` : '';
}

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 1) /category/... → /gift/ (옛 카테고리 메뉴 주소)
  const category = pathname.match(CATEGORY_PATH);
  if (category) {
    const destination = new URL(`${localePrefix(category[1])}/gift/`, request.url);
    return NextResponse.redirect(destination, 308);
  }

  // 2) 통합·삭제된 블로그 글의 옛 slug → 대표 글 (예: /blog/chuseok-gifts-for-parents/)
  const blog = pathname.match(BLOG_PATH);
  if (blog) {
    const map = LEGACY_BLOG_REDIRECTS as Record<string, string>;
    const target = map[blog[2]];
    if (target) {
      const prefix = localePrefix(blog[1]);
      const destination = new URL(`${prefix}/blog/${target}/${search}`, request.url);
      return NextResponse.redirect(destination, 308);
    }
  }

  return handleI18nRouting(request);
}

export const config = {
    // Match only internationalized pathnames
    matcher: [
        // Enable a redirect to a matching locale at the root
        '/',

        // Set a cookie to remember the previous locale for
        // all requests that have a locale prefix
        '/(ko|en|ja)/:path*',

        // Enable redirects that add missing locales
        // (e.g. `/pathnames` -> `/en/pathnames`)
        '/((?!api|_next|_vercel|.*\\..*).*)'
    ]
};
