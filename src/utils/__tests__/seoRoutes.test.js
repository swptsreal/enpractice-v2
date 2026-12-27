import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import worker, {
    APP_ROUTE_PREFIXES as WORKER_APP_ROUTE_PREFIXES,
    INDEXABLE_ROUTES as WORKER_INDEXABLE_ROUTES,
    ROBOTS_INDEX,
    ROBOTS_NOINDEX,
    applySeoToHtml,
    buildCanonicalUrl,
    classifyWorkerRoute,
} from '../../../public/_worker.js';
import {
    APP_ROUTE_PREFIXES,
    INDEXABLE_ROUTES,
    ROBOTS_INDEX as SRC_ROBOTS_INDEX,
    ROBOTS_NOINDEX as SRC_ROBOTS_NOINDEX,
    getSitemapEntries,
    resolveRouteSeo,
} from '../../seo/routeSeo.js';
import { buildSitemapXml } from '../../../scripts/generate-sitemap.mjs';
import { revealHiddenInitialState } from '../../../scripts/prerender.mjs';

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SITE = 'https://enpractice.site';

const SHELL_HTML = [
    '<!doctype html>',
    '<html lang="vi">',
    '    <head>',
    '        <title>Shell title</title>',
    '        <meta name="description" content="shell description" />',
    '        <meta name="robots" content="index, follow" />',
    '        <link rel="canonical" href="https://enpractice.site/" />',
    '        <meta property="og:title" content="shell og title" />',
    '        <meta property="og:description" content="shell og description" />',
    '        <meta property="og:url" content="https://enpractice.site/" />',
    '    </head>',
    '    <body>',
    '        <div id="root"></div>',
    '    </body>',
    '</html>',
].join('\n');

const PRERENDER_HTML = SHELL_HTML.replace(
    '<div id="root"></div>',
    '<div id="root"><main><h1>Prerendered landing</h1></main></div>'
);

const NOT_FOUND_HTML =
    '<!doctype html><html lang="vi"><head><title>404</title>' +
    '<meta name="robots" content="noindex, follow" /></head>' +
    '<body><h1>Không tìm thấy trang này</h1></body></html>';

function createEnv(assets) {
    const requested = [];

    return {
        requested,
        env: {
            ASSETS: {
                async fetch(request) {
                    const pathname = new URL(request.url).pathname;
                    requested.push(pathname);

                    const asset = Object.prototype.hasOwnProperty.call(
                        assets,
                        pathname
                    )
                        ? assets[pathname]
                        : null;

                    if (asset === null) {
                        return new Response('missing', { status: 404 });
                    }

                    return new Response(asset, {
                        status: 200,
                        headers: {
                            'Content-Type': 'text/html; charset=utf-8',
                        },
                    });
                },
            },
        },
    };
}

function defaultAssets(overrides = {}) {
    return {
        '/index.html': SHELL_HTML,
        '/404.html': NOT_FOUND_HTML,
        ...overrides,
    };
}

async function fetchHtml(pathname, assets = defaultAssets()) {
    const { env, requested } = createEnv(assets);
    const response = await worker.fetch(
        new Request(`${SITE}${pathname}`),
        env
    );

    return {
        response,
        html: await response.text(),
        requested,
    };
}

function decodeHtmlEntities(value) {
    return value
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

function metaContent(html, attribute, key) {
    const pattern = new RegExp(
        `<meta\\s+${attribute}="${key}"\\s+content="([^"]*)"`,
        'i'
    );
    const match = html.match(pattern);

    return match ? decodeHtmlEntities(match[1]) : null;
}

// ---------------------------------------------------------------------------
// Parity: worker mirror, sitemap.xml, and every route in App.jsx
// ---------------------------------------------------------------------------

test('worker mirror khớp src/seo/routeSeo.js', () => {
    const expected = Object.fromEntries(
        Object.entries(INDEXABLE_ROUTES).map(([routePath, route]) => [
            routePath,
            {
                slug: route.slug,
                title: route.title.vi,
                description: route.description.vi,
            },
        ])
    );

    assert.deepEqual(WORKER_INDEXABLE_ROUTES, expected);
    assert.deepEqual(WORKER_APP_ROUTE_PREFIXES, APP_ROUTE_PREFIXES);
    assert.equal(ROBOTS_INDEX, SRC_ROBOTS_INDEX);
    assert.equal(ROBOTS_NOINDEX, SRC_ROBOTS_NOINDEX);
});

test('sitemap.xml khớp buildSitemapXml() và chỉ chứa route public indexable', () => {
    const current = fs.readFileSync(
        path.join(ROOT, 'public', 'sitemap.xml'),
        'utf8'
    );

    assert.equal(current, buildSitemapXml());

    const entries = getSitemapEntries();
    assert.equal(entries.length, Object.keys(INDEXABLE_ROUTES).length);
    assert.ok(entries.every((entry) => !entry.url.includes('/login')));

    for (const gated of ['/home', '/path', '/ielts', '/vocabulary', '/dictionary', '/settings']) {
        assert.ok(
            entries.every((entry) => !entry.url.endsWith(gated)),
            `${gated} không được nằm trong sitemap vì yêu cầu đăng nhập`
        );
    }
});

test('mọi route trong src/App.jsx đều được phân loại hợp lệ (không bị worker trả 404)', () => {
    const source = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8');
    const routePaths = [...source.matchAll(/path="([^"]+)"/g)]
        .map((match) => match[1])
        .filter((routePath) => routePath !== '*' && routePath !== '/*');

    assert.ok(routePaths.length > 30);

    for (const rawPath of routePaths) {
        const concretePath = rawPath.replace(/:[^/]+/g, 'sample-id');
        const resolved = resolveRouteSeo(concretePath);
        const workerResolved = classifyWorkerRoute(concretePath);

        assert.notEqual(
            resolved.kind,
            'unknown',
            `Route ${rawPath} (${concretePath}) chưa có trong routeSeo.js`
        );
        assert.equal(
            workerResolved.kind,
            resolved.kind,
            `Worker và routeSeo lệch phân loại ở ${rawPath}`
        );
    }
});

// ---------------------------------------------------------------------------
// Phân loại route & Edge HTML injection
// ---------------------------------------------------------------------------

test('phân loại route indexable / app / unknown', () => {
    assert.equal(classifyWorkerRoute('/').kind, 'indexable');
    assert.equal(classifyWorkerRoute('/vocabulary/check').kind, 'indexable');
    assert.equal(classifyWorkerRoute('/vocabulary/check/').kind, 'indexable');
    assert.equal(classifyWorkerRoute('/vocabulary').kind, 'app');
    assert.equal(classifyWorkerRoute('/path').kind, 'app');
    assert.equal(classifyWorkerRoute('/path/ielts/readiness').kind, 'app');
    assert.equal(classifyWorkerRoute('/onboarding').kind, 'app');
    assert.equal(classifyWorkerRoute('/forgot-password').kind, 'app');
    assert.equal(classifyWorkerRoute('/reset-password').kind, 'app');
    assert.equal(classifyWorkerRoute('/verify-email').kind, 'app');
    assert.equal(classifyWorkerRoute('/ielts/test/12').kind, 'app');
    assert.equal(classifyWorkerRoute('/prerender/home.html').kind, 'unknown');
    assert.equal(classifyWorkerRoute('/zzz-not-real-123').kind, 'unknown');
});

test('canonical, title, description và robots trong HTML gốc đúng cho từng URL indexable', async () => {
    for (const routePath of Object.keys(INDEXABLE_ROUTES)) {
        const { response, html } = await fetchHtml(routePath);

        assert.equal(response.status, 200, routePath);
        assert.equal(response.headers.get('X-Robots-Tag'), null, routePath);
        assert.equal(metaContent(html, 'name', 'robots'), SRC_ROBOTS_INDEX, routePath);

        const expectedCanonical = buildCanonicalUrl(routePath);
        const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];

        assert.equal(canonical, expectedCanonical, routePath);
        assert.equal(metaContent(html, 'property', 'og:url'), expectedCanonical);
        assert.equal(
            metaContent(html, 'name', 'description'),
            INDEXABLE_ROUTES[routePath].description.vi
        );
        assert.equal(
            metaContent(html, 'property', 'og:title'),
            INDEXABLE_ROUTES[routePath].title.vi
        );
    }
});

test('app shell routes trả 200 + noindex + X-Robots-Tag', async () => {
    for (const pathname of ['/home', '/path', '/ielts', '/onboarding', '/forgot-password']) {
        const { response, html } = await fetchHtml(pathname);

        assert.equal(response.status, 200, pathname);
        assert.equal(metaContent(html, 'name', 'robots'), SRC_ROBOTS_NOINDEX, pathname);
        assert.equal(response.headers.get('X-Robots-Tag'), SRC_ROBOTS_NOINDEX, pathname);
        assert.match(response.headers.get('Cache-Control'), /public/);
    }
});

test('301 redirect cho www, /index.html và trailing slash', async () => {
    const { env } = createEnv(defaultAssets());

    const wwwRes = await worker.fetch(
        new Request('https://www.enpractice.site/vocabulary/check?w=test'),
        env
    );
    assert.equal(wwwRes.status, 301);
    assert.equal(wwwRes.headers.get('Location'), `${SITE}/vocabulary/check?w=test`);

    const indexRes = await fetchHtml('/index.html');
    assert.equal(indexRes.response.status, 301);
    assert.equal(indexRes.response.headers.get('Location'), `${SITE}/`);

    const slashRes = await fetchHtml('/vocabulary/check/?ref=seo');
    assert.equal(slashRes.response.status, 301);
    assert.equal(slashRes.response.headers.get('Location'), `${SITE}/vocabulary/check?ref=seo`);
});

test('dùng HTML prerender khi có sẵn và chặn truy cập trực tiếp /prerender/*', async () => {
    const { html, requested } = await fetchHtml('/', {
        ...defaultAssets(),
        '/prerender/home.html': PRERENDER_HTML,
    });

    assert.deepEqual(requested, ['/prerender/home.html']);
    assert.match(html, /Prerendered landing/);

    const direct = await fetchHtml('/prerender/home.html');
    assert.equal(direct.response.status, 404);
});

test('path không tồn tại và asset thiếu trả HTTP 404 thật (chống soft 404)', async () => {
    const unknown = await fetchHtml('/zzz-not-real-123');
    assert.equal(unknown.response.status, 404);
    assert.match(unknown.html, /Không tìm thấy trang này/);
    assert.equal(metaContent(unknown.html, 'name', 'robots'), SRC_ROBOTS_NOINDEX);
    assert.equal(unknown.response.headers.get('Cache-Control'), 'no-store');

    const missingAsset = await fetchHtml('/assets/missing.css');
    assert.equal(missingAsset.response.status, 404);
});

test('favicon revalidates và HEAD không trả body', async () => {
    const { env } = createEnv(defaultAssets({ '/favicon.ico': 'ico' }));
    const fav = await worker.fetch(new Request(`${SITE}/favicon.ico`), env);
    assert.equal(fav.status, 200);
    assert.equal(fav.headers.get('Cache-Control'), 'no-cache');

    const head = await worker.fetch(new Request(`${SITE}/`, { method: 'HEAD' }), env);
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
});

test('applySeoToHtml escape HTML và revealHiddenInitialState chỉ sửa trong #root', () => {
    const escaped = applySeoToHtml('<html><head></head><body></body></html>', {
        title: 'A & B "quoted"',
        description: '<script>',
        canonical: `${SITE}/`,
        robots: SRC_ROBOTS_INDEX,
    });
    assert.match(escaped, /A &amp; B &quot;quoted&quot;/);
    assert.doesNotMatch(escaped, /<title>A & B/);

    const revealed = revealHiddenInitialState(
        '<html><head><style>.ghost{opacity:0}</style></head><body>' +
            '<div id="root"><div style="opacity:0">visible</div></div>' +
            '<div style="opacity:0">outside</div></body></html>'
    );
    assert.match(revealed, /<div id="root"><div style="opacity:1">visible<\/div><\/div>/);
    assert.match(revealed, /\.ghost\{opacity:0\}/);
    assert.match(revealed, /<div style="opacity:0">outside<\/div>/);
});
