/**
 * Preflight SEO & bundle trước khi deploy lên Cloudflare Pages (`enpractice.site`).
 *
 * Chạy: `npm run verify:deploy` (được gọi tự động trong `npm run deploy`).
 *
 * Kiểm tra:
 * 1. `dist/` có đủ artifact bắt buộc (`index.html`, `_worker.js`, `404.html`,
 *    `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `og-image.png`).
 * 2. Mọi route đánh dấu `prerender: true` đều có HTML prerender hợp lệ
 *    (có `#root`, `<title>`, `<h1>`, canonical khớp `https://enpractice.site`,
 *    JSON-LD structured data, và `FAQPage` + `<main>` trên `/`).
 * 3. Bundle JS không trỏ về API dev (`localhost` / `127.0.0.1`).
 * 4. `sitemap.xml` chỉ chứa đúng các route indexable.
 *
 * Thoát code 1 nếu có lỗi. Bỏ qua kiểm tra #3 bằng `ALLOW_LOCAL_API=1`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEXABLE_ROUTES, SITE_ORIGIN } from '../src/seo/routeSeo.js';

const MODULE_PATH = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(MODULE_PATH), '..');
const DIST_DIR = path.join(ROOT, 'dist');
const PRERENDER_DIR = path.join(DIST_DIR, 'prerender');
const MIN_PRERENDER_BYTES = 4000;

const DEV_API_PATTERN = /https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/api/;

const problems = [];
const notes = [];

function relative(target) {
    return path.relative(ROOT, target).replace(/\\/g, '/');
}

function checkRequiredArtifacts() {
    for (const required of [
        'index.html',
        '_worker.js',
        '404.html',
        'robots.txt',
        'sitemap.xml',
        'manifest.webmanifest',
        'og-image.png',
        'favicon.ico',
    ]) {
        const target = path.join(DIST_DIR, required);

        if (!fs.existsSync(target)) {
            problems.push(`thiếu ${relative(target)} — chạy \`npm run build\` trước`);
        }
    }
}

function checkPrerenderArtifacts() {
    const expected = Object.entries(INDEXABLE_ROUTES).filter(
        ([, route]) => route.prerender
    );

    for (const [routePath, route] of expected) {
        const target = path.join(PRERENDER_DIR, `${route.slug}.html`);

        if (!fs.existsSync(target)) {
            problems.push(
                `thiếu ${relative(target)} cho route ${routePath} — prerender đã bị bỏ qua ` +
                    '(kiểm tra Chrome/Edge hoặc CHROME_PATH, rồi chạy `npm run seo:prerender`)'
            );
            continue;
        }

        const html = fs.readFileSync(target, 'utf8');

        if (html.length < MIN_PRERENDER_BYTES) {
            problems.push(
                `${relative(target)} chỉ ${html.length} bytes (< ${MIN_PRERENDER_BYTES}) — ` +
                    'nhiều khả năng render hụt'
            );
        }

        if (!/<div id="root">/i.test(html)) {
            problems.push(`${relative(target)} không chứa #root`);
        }

        if (!/<title>[^<]+<\/title>/i.test(html)) {
            problems.push(`${relative(target)} thiếu <title>`);
        }

        if (!/<h1\b/i.test(html)) {
            problems.push(`${relative(target)} thiếu thẻ <h1>`);
        }

        const expectedCanonical = `${SITE_ORIGIN}${routePath === '/' ? '/' : routePath}`;
        if (
            !new RegExp(
                `<link\\s+rel="canonical"\\s+href="${expectedCanonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`,
                'i'
            ).test(html)
        ) {
            problems.push(
                `${relative(target)} canonical không khớp ${expectedCanonical}`
            );
        }

        if (!/<script[^>]+type="application\/ld\+json"/i.test(html)) {
            problems.push(`${relative(target)} thiếu JSON-LD structured data`);
        }

        if (routePath === '/') {
            if (!/<main\b/i.test(html)) {
                problems.push(`${relative(target)} thiếu landmark <main>`);
            }
            if (!/"@type"\s*:\s*"FAQPage"/i.test(html)) {
                problems.push(`${relative(target)} thiếu FAQPage JSON-LD`);
            }
        }
    }

    if (expected.length > 0) {
        notes.push(
            `prerender: ${expected.map(([routePath]) => routePath).join(', ')}`
        );
    }
}

function checkNoDevApi() {
    if (process.env.ALLOW_LOCAL_API === '1') {
        notes.push('bỏ qua kiểm tra API dev (ALLOW_LOCAL_API=1)');
        return;
    }

    const assetsDir = path.join(DIST_DIR, 'assets');

    if (!fs.existsSync(assetsDir)) {
        problems.push('thiếu dist/assets — chạy `npm run build` trước');
        return;
    }

    const found = [];

    for (const name of fs.readdirSync(assetsDir)) {
        if (!name.endsWith('.js')) {
            continue;
        }

        const content = fs.readFileSync(path.join(assetsDir, name), 'utf8');
        const match = content.match(DEV_API_PATTERN);

        if (match) {
            found.push(`${name}: ${match[0]}`);
        }
    }

    if (found.length > 0) {
        problems.push(
            `bundle trỏ về API dev (${found.join(', ')}). ` +
                'Đặt VITE_API_URL của production trước khi build (xem .env.example).'
        );
    }
}

function checkSitemap() {
    const target = path.join(DIST_DIR, 'sitemap.xml');

    if (!fs.existsSync(target)) {
        return;
    }

    const xml = fs.readFileSync(target, 'utf8');
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expected = Object.keys(INDEXABLE_ROUTES);
    const allowed = new Set(
        expected.map(
            (routePath) =>
                `${SITE_ORIGIN}${routePath === '/' ? '/' : routePath}`
        )
    );

    for (const loc of locs) {
        if (!allowed.has(loc)) {
            problems.push(`sitemap chứa URL không indexable: ${loc}`);
        }
    }

    if (locs.length !== expected.length) {
        problems.push(
            `sitemap có ${locs.length} URL nhưng bảng route có ${expected.length} route indexable ` +
                '— chạy `npm run seo:sitemap`'
        );
    }
}

function main() {
    if (!fs.existsSync(DIST_DIR)) {
        console.error('verify:deploy: chưa có dist/ — chạy `npm run build` trước');
        process.exit(1);
    }

    checkRequiredArtifacts();
    checkPrerenderArtifacts();
    checkNoDevApi();
    checkSitemap();

    for (const note of notes) {
        console.log(`verify:deploy: ${note}`);
    }

    if (problems.length > 0) {
        console.error('\nverify:deploy: KHÔNG đủ điều kiện deploy:');

        for (const problem of problems) {
            console.error(`  ✖ ${problem}`);
        }

        process.exit(1);
    }

    console.log('verify:deploy: OK — dist/ sẵn sàng để `wrangler pages deploy dist`');
}

main();
