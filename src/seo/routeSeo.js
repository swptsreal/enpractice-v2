/**
 * Nguồn dữ liệu SEO duy nhất cho EN Practice v2 (https://enpractice.site).
 *
 * Module này KHÔNG được dùng API của browser (`window`, `document`) hay của Vite
 * (`import.meta.env`) để `public/_worker.js`, `scripts/generate-sitemap.mjs` và
 * `scripts/prerender.mjs` có thể đọc trực tiếp bằng Node thuần.
 *
 * `src/utils/__tests__/seoRoutes.test.js` kiểm tra độ khớp 100% giữa bảng dữ liệu
 * này, bảng mirror trong `public/_worker.js`, `public/sitemap.xml` và toàn bộ
 * route trong `src/App.jsx`.
 */

export const SITE_ORIGIN = 'https://enpractice.site';

/** Ngôn ngữ dùng cho metadata trong HTML gốc do edge trả về. */
export const SEO_DEFAULT_LANGUAGE = 'vi';

export const ROBOTS_INDEX = 'index, follow';
export const ROBOTS_NOINDEX = 'noindex, follow';

/**
 * Các route công khai thực sự index được (không bị RequireAuth redirect về /login).
 * `prerender: true` nghĩa là nội dung tĩnh an toàn để render sẵn ở build time.
 */
export const INDEXABLE_ROUTES = {
    '/': {
        slug: 'home',
        prerender: true,
        changefreq: 'weekly',
        priority: '1.0',
        breadcrumb: {
            vi: 'Trang chủ',
            en: 'Home',
        },
        title: {
            vi: 'EN Practice – Luyện IELTS & Từ Vựng Tiếng Anh Miễn Phí',
            en: 'EN Practice – Learn English & Prepare for IELTS with AI',
        },
        description: {
            vi: 'Luyện thi IELTS 4 kỹ năng Listening, Reading, Writing, Speaking với AI chấm theo tiêu chí thi, ôn từ vựng ngắt quãng và lộ trình học mỗi ngày. Phần học cốt lõi miễn phí.',
            en: 'Practice IELTS Listening, Reading, Writing and Speaking with criteria-based AI grading, spaced-repetition vocabulary and a daily learning path. Free to start.',
        },
    },
    '/vocabulary/check': {
        slug: 'vocabulary-check',
        prerender: true,
        changefreq: 'weekly',
        priority: '0.9',
        breadcrumb: {
            vi: 'Tra từ & Hỏi AI',
            en: 'Check a Word & Ask AI',
        },
        title: {
            vi: 'Tra Từ & Hỏi AI Nghĩa Của Từ Tiếng Anh | EN Practice',
            en: 'Check a Word & Ask AI | EN Practice',
        },
        description: {
            vi: 'Tra nghĩa, phiên âm, ví dụ và hỏi AI về bất kỳ từ tiếng Anh nào, dùng thử ngay không cần tài khoản. Lưu từ vào sổ tay cá nhân để ôn tập ngắt quãng.',
            en: 'Look up meaning, pronunciation and examples, and ask AI about any English word with no account required. Save words to your personal notebook for spaced review.',
        },
    },
};

/**
 * Prefix của mọi route thuộc app shell / auth / luồng học cần tài khoản.
 * Các route này trả `noindex, follow` (kèm header `X-Robots-Tag`) và đồng thời
 * làm whitelist chống soft 404 tại Cloudflare Pages worker.
 * So khớp theo segment: `/ielts` khớp `/ielts` và `/ielts/abc`, không khớp `/ielts-x`.
 */
export const APP_ROUTE_PREFIXES = [
    '/login',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/onboarding',
    '/home',
    '/path',
    '/ielts',
    '/vocabulary',
    '/dictionary',
    '/review',
    '/evaluation',
    '/writing',
    '/speaking',
    '/custom-speaking',
    '/ai-chat',
    '/leaderboard',
    '/rewards',
    '/challenges',
    '/weekly-report',
    '/credits',
    '/profile',
    '/notifications',
    '/settings',
];

/** Chuẩn hoá pathname: bỏ query/hash, bỏ dấu `/` cuối (trừ root). */
export function normalizeSeoPath(pathname) {
    const raw = String(pathname || '/')
        .split('?')[0]
        .split('#')[0];

    if (!raw || raw === '/') {
        return '/';
    }

    const trimmed = raw.replace(/\/+$/, '');

    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function isAppRoutePath(pathname) {
    const path = normalizeSeoPath(pathname);

    return APP_ROUTE_PREFIXES.some(
        (prefix) => path === prefix || path.startsWith(`${prefix}/`)
    );
}

/**
 * Phân loại một pathname thành:
 * - `indexable`: route công khai, được index và có thể có HTML prerender
 * - `app`: route hợp lệ thuộc app shell / yêu cầu đăng nhập → noindex
 * - `unknown`: không tồn tại → phải trả HTTP 404 thật
 */
export function resolveRouteSeo(pathname) {
    const path = normalizeSeoPath(pathname);
    const route = INDEXABLE_ROUTES[path];

    if (route) {
        return { path, kind: 'indexable', route };
    }

    if (isAppRoutePath(path)) {
        return { path, kind: 'app', route: null };
    }

    return { path, kind: 'unknown', route: null };
}

/** Metadata theo ngôn ngữ UI; fallback về ngôn ngữ mặc định của SEO. */
export function getLocalizedRouteMeta(route, language) {
    if (!route) {
        return { title: '', description: '', breadcrumb: '' };
    }

    const shortLang = String(language || '').slice(0, 2).toLowerCase();
    const lang = route.title?.[shortLang] ? shortLang : SEO_DEFAULT_LANGUAGE;

    return {
        title: route.title[lang],
        description: route.description[lang],
        breadcrumb:
            route.breadcrumb?.[lang] ||
            route.breadcrumb?.[SEO_DEFAULT_LANGUAGE] ||
            '',
    };
}

/** Danh sách URL cho sitemap.xml (chỉ route indexable). */
export function getSitemapEntries() {
    return Object.entries(INDEXABLE_ROUTES).map(([path, route]) => ({
        url: `${SITE_ORIGIN}${path === '/' ? '/' : path}`,
        changefreq: route.changefreq,
        priority: route.priority,
        prerender: Boolean(route.prerender),
    }));
}
