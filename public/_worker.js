/**
 * Cloudflare Pages worker cho EN Practice v2 (https://enpractice.site).
 *
 * Nhiệm vụ chính (SEO):
 * 1. Phân loại route: indexable / app shell (noindex) / không tồn tại.
 * 2. Gộp `www.enpractice.site` → `https://enpractice.site`, `/index.html` → `/`,
 *    và chuẩn hoá dấu `/` cuối URL bằng HTTP 301.
 * 3. Inject `<title>`, meta description, canonical, robots, `og:*`, `twitter:*`
 *    và `<html lang>` vào HTML **ngay tại edge**, để canonical & preview đúng cả
 *    khi crawler không thực thi JavaScript.
 * 4. Phục vụ HTML prerender (nếu có) cho route indexable, thay vì shell rỗng.
 * 5. Trả HTTP 404 thật (kèm `404.html` & `noindex`) cho path không tồn tại (chống soft 404).
 *
 * Bảng `INDEXABLE_ROUTES` và `APP_ROUTE_PREFIXES` bên dưới là bản mirror của
 * `src/seo/routeSeo.js` (chỉ phần tiếng Việt — ngôn ngữ của HTML gốc).
 * `src/utils/__tests__/seoRoutes.test.js` sẽ fail nếu hai bên lệch nhau.
 */

export const SEO_DEFAULT_LANGUAGE = 'vi';
export const SITE_ORIGIN = 'https://enpractice.site';
export const ROBOTS_INDEX = 'index, follow';
export const ROBOTS_NOINDEX = 'noindex, follow';

const PRERENDER_DIR = '/prerender';
const HTML_CACHE_CONTROL = 'public, max-age=0, must-revalidate';
const FAVICON_RE = /\/favicon\.[a-z0-9]+/;

/** Route được index. `slug` là tên file trong `/prerender` khi build có prerender. */
export const INDEXABLE_ROUTES = {
    '/': {
        slug: 'home',
        title: 'EN Practice – Luyện IELTS & Từ Vựng Tiếng Anh Miễn Phí',
        description:
            'Luyện thi IELTS 4 kỹ năng Listening, Reading, Writing, Speaking với AI chấm theo tiêu chí thi, ôn từ vựng ngắt quãng và lộ trình học mỗi ngày. Phần học cốt lõi miễn phí.',
    },
    '/vocabulary/check': {
        slug: 'vocabulary-check',
        title: 'Tra Từ & Hỏi AI Nghĩa Của Từ Tiếng Anh | EN Practice',
        description:
            'Tra nghĩa, phiên âm, ví dụ và hỏi AI về bất kỳ từ tiếng Anh nào, dùng thử ngay không cần tài khoản. Lưu từ vào sổ tay cá nhân để ôn tập ngắt quãng.',
    },
};

/** Mirror của `APP_ROUTE_PREFIXES` trong `src/seo/routeSeo.js`. */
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

export function normalizeWorkerPath(pathname) {
    const raw = String(pathname || '/');

    if (!raw || raw === '/') {
        return '/';
    }

    const trimmed = raw.replace(/\/+$/, '');

    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function isFileLikePath(pathname) {
    return pathname.startsWith('/assets/') || /\/[^/]+\.[^/]+$/.test(pathname);
}

function matchesPrefix(path, prefix) {
    return path === prefix || path.startsWith(`${prefix}/`);
}

export function classifyWorkerRoute(pathname) {
    const path = normalizeWorkerPath(pathname);

    if (path === PRERENDER_DIR || path.startsWith(`${PRERENDER_DIR}/`)) {
        return { path, kind: 'unknown' };
    }

    const route = INDEXABLE_ROUTES[path];

    if (route) {
        return { path, kind: 'indexable', route };
    }

    if (APP_ROUTE_PREFIXES.some((prefix) => matchesPrefix(path, prefix))) {
        return { path, kind: 'app' };
    }

    return { path, kind: 'unknown' };
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function insertInHead(html, tag) {
    if (/<\/head>/i.test(html)) {
        return html.replace(/<\/head>/i, `        ${tag}\n    </head>`);
    }

    return `${tag}\n${html}`;
}

function replaceOrInsertMeta(html, attr, key, content) {
    const pattern = new RegExp(
        `<meta\\b[^>]*\\b${attr}=["']${key}["'][^>]*>`,
        'i'
    );
    const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;

    if (pattern.test(html)) {
        return html.replace(pattern, tag);
    }

    return insertInHead(html, tag);
}

function replaceOrInsertLink(html, rel, href) {
    const pattern = new RegExp(
        `<link\\b[^>]*\\brel=["']${rel}["'][^>]*>`,
        'i'
    );
    const tag = `<link rel="${rel}" href="${escapeHtml(href)}" />`;

    if (pattern.test(html)) {
        return html.replace(pattern, tag);
    }

    return insertInHead(html, tag);
}

function replaceTitle(html, title) {
    const tag = `<title>${escapeHtml(title)}</title>`;

    if (/<title[^>]*>[\s\S]*?<\/title>/i.test(html)) {
        return html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, tag);
    }

    return insertInHead(html, tag);
}

function replaceHtmlLang(html, lang) {
    if (/<html\b[^>]*\blang=/i.test(html)) {
        return html.replace(
            /(<html\b[^>]*?)\blang=(["'])[^"']*\2/i,
            `$1lang="${lang}"`
        );
    }

    return html.replace(/<html\b/i, `<html lang="${lang}"`);
}

export function buildCanonicalUrl(path) {
    return `${SITE_ORIGIN}${path === '/' ? '/' : path}`;
}

/**
 * Ghi đè toàn bộ metadata SEO của một trang HTML.
 * `og:*` / `twitter:*` được đồng bộ để preview khi share khớp với bản được index.
 */
export function applySeoToHtml(html, { title, description, canonical, robots }) {
    let output = html;

    output = replaceTitle(output, title);
    output = replaceOrInsertMeta(output, 'name', 'description', description);
    output = replaceOrInsertMeta(output, 'name', 'robots', robots);
    output = replaceOrInsertLink(output, 'canonical', canonical);
    output = replaceOrInsertMeta(output, 'property', 'og:title', title);
    output = replaceOrInsertMeta(
        output,
        'property',
        'og:description',
        description
    );
    output = replaceOrInsertMeta(output, 'property', 'og:url', canonical);
    output = replaceOrInsertMeta(output, 'property', 'og:type', 'website');
    output = replaceOrInsertMeta(
        output,
        'property',
        'og:locale',
        SEO_DEFAULT_LANGUAGE === 'vi' ? 'vi_VN' : 'en_US'
    );
    output = replaceOrInsertMeta(output, 'name', 'twitter:title', title);
    output = replaceOrInsertMeta(
        output,
        'name',
        'twitter:description',
        description
    );
    output = replaceOrInsertMeta(output, 'name', 'twitter:url', canonical);
    output = replaceHtmlLang(output, SEO_DEFAULT_LANGUAGE);

    return output;
}

function notFoundResponse() {
    return new Response('Not Found', {
        status: 404,
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex',
        },
    });
}

async function fetchAssetText(env, url, assetPath) {
    const target = new URL(assetPath, url);
    const response = await env.ASSETS.fetch(
        new Request(target, { method: 'GET', headers: { Accept: 'text/html' } })
    );

    if (!response || response.status !== 200) {
        return null;
    }

    return response.text();
}

function htmlResponse(html, { status, robots, cacheControl, headOnly }) {
    const headers = new Headers({
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': cacheControl,
    });

    if (robots === ROBOTS_NOINDEX) {
        headers.set('X-Robots-Tag', ROBOTS_NOINDEX);
    }

    return new Response(headOnly ? null : html, { status, headers });
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = normalizeWorkerPath(url.pathname);

        // Gộp `www.enpractice.site` về domain apex bằng 301 (giữ nguyên path + query).
        if (url.hostname === 'www.enpractice.site') {
            const target = new URL(url.pathname + url.search, SITE_ORIGIN);
            return Response.redirect(target.toString(), 301);
        }

        // Artifact prerender là chi tiết nội bộ, không phục vụ trực tiếp.
        if (path === PRERENDER_DIR || path.startsWith(`${PRERENDER_DIR}/`)) {
            return notFoundResponse();
        }

        // `/index.html` là bản trùng của `/` — gộp về một URL duy nhất.
        if (path === '/index.html') {
            return Response.redirect(new URL('/', url).toString(), 301);
        }

        if (isFileLikePath(path)) {
            const asset = await env.ASSETS.fetch(request);

            if (asset.status === 404) {
                return notFoundResponse();
            }

            return FAVICON_RE.test(path) ? withRevalidate(asset) : asset;
        }

        if (request.method !== 'GET' && request.method !== 'HEAD') {
            return notFoundResponse();
        }

        // Chuẩn hoá dấu `/` cuối URL (trừ `/`) bằng 301 để tránh trùng lặp index.
        if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
            const normalizedUrl = new URL(path + url.search, url);
            return Response.redirect(normalizedUrl.toString(), 301);
        }

        const { kind, route } = classifyWorkerRoute(path);

        if (kind === 'unknown') {
            const notFoundHtml = await fetchAssetText(env, url, '/404.html');

            if (!notFoundHtml) {
                return notFoundResponse();
            }

            return htmlResponse(notFoundHtml, {
                status: 404,
                robots: ROBOTS_NOINDEX,
                cacheControl: 'no-store',
                headOnly: request.method === 'HEAD',
            });
        }

        let baseHtml = null;

        if (kind === 'indexable' && route) {
            baseHtml = await fetchAssetText(
                env,
                url,
                `${PRERENDER_DIR}/${route.slug}.html`
            );
        }

        if (!baseHtml) {
            baseHtml = await fetchAssetText(env, url, '/index.html');
        }

        if (!baseHtml) {
            return notFoundResponse();
        }

        const canonical = buildCanonicalUrl(path);
        const html =
            kind === 'indexable' && route
                ? applySeoToHtml(baseHtml, {
                      title: route.title,
                      description: route.description,
                      canonical,
                      robots: ROBOTS_INDEX,
                  })
                : applySeoToHtml(baseHtml, {
                      title: 'EN Practice',
                      description:
                          'EN Practice – nền tảng luyện tiếng Anh và IELTS 4 kỹ năng với AI chấm theo tiêu chí thi.',
                      canonical,
                      robots: ROBOTS_NOINDEX,
                  });

        return htmlResponse(html, {
            status: 200,
            robots: kind === 'app' ? ROBOTS_NOINDEX : ROBOTS_INDEX,
            cacheControl: HTML_CACHE_CONTROL,
            headOnly: request.method === 'HEAD',
        });
    },
};

function withRevalidate(response) {
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'no-cache');

    return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
    });
}
