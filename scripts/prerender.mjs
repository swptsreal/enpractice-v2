/**
 * Prerender HTML cho các route public đã đánh dấu `prerender: true`.
 *
 * Vì sao cần: app là SPA thuần, HTML gốc chỉ có `<div id="root"></div>`. Google
 * phải chạy JS mới thấy nội dung (làn sóng index thứ hai, bị hoãn), còn crawler
 * không chạy JS thì không thấy gì. Prerender đưa nội dung thật vào HTML.
 *
 * Cách làm: build xong, dựng một static server tạm trên `dist/`, render từng
 * route bằng Chrome/Edge headless (`--dump-dom`), ghi kết quả vào
 * `dist/prerender/<slug>.html`. `public/_worker.js` sẽ phục vụ file này cho
 * route tương ứng.
 *
 * Biến môi trường:
 * - `PRERENDER=0`            bỏ qua hoàn toàn
 * - `PRERENDER_STRICT=1`     fail build khi prerender lỗi
 * - `PRERENDER_ROUTES=/a,/b` ép danh sách route (ghi đè `prerender: true`)
 * - `CHROME_PATH=...`        đường dẫn Chrome/Chromium/Edge
 */

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { INDEXABLE_ROUTES, SITE_ORIGIN } from '../src/seo/routeSeo.js';

const MODULE_PATH = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(MODULE_PATH), '..');
const DIST_DIR = path.join(ROOT, 'dist');
const PRERENDER_DIR = path.join(DIST_DIR, 'prerender');
const RENDER_TIMEOUT_MS = Number(process.env.PRERENDER_TIMEOUT_MS || 60000);
const VIRTUAL_TIME_BUDGET_MS = Number(
    process.env.PRERENDER_VIRTUAL_TIME_MS || 15000
);

const CONTENT_TYPES = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
    '.webp': 'image/webp',
    '.xml': 'application/xml; charset=utf-8',
};

const CHROME_CANDIDATES = [
    process.env.CHROME_PATH,
    process.env.CHROME_BIN,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
];

function findChrome() {
    return CHROME_CANDIDATES.find(
        (candidate) => candidate && fs.existsSync(candidate)
    );
}

function resolveRoutes() {
    const override = process.env.PRERENDER_ROUTES;

    if (override) {
        return override
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
            .map((routePath) => {
                const route = INDEXABLE_ROUTES[routePath];

                if (!route) {
                    throw new Error(
                        `PRERENDER_ROUTES chứa route không indexable: ${routePath}`
                    );
                }

                return { path: routePath, route };
            });
    }

    return Object.entries(INDEXABLE_ROUTES)
        .filter(([, route]) => route.prerender)
        .map(([routePath, route]) => ({ path: routePath, route }));
}

function createStaticServer(rootDir) {
    return http.createServer((request, response) => {
        let pathname;

        try {
            pathname = decodeURIComponent(
                new URL(request.url, SITE_ORIGIN).pathname
            );
        } catch {
            response.writeHead(400);
            response.end('bad request');
            return;
        }

        const resolved = path.resolve(rootDir, `.${pathname}`);
        const isInsideRoot =
            resolved === rootDir || resolved.startsWith(rootDir + path.sep);

        if (!isInsideRoot) {
            response.writeHead(403);
            response.end('forbidden');
            return;
        }

        let filePath = resolved;
        let stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;

        if (stat?.isDirectory()) {
            const indexPath = path.join(filePath, 'index.html');

            if (fs.existsSync(indexPath)) {
                filePath = indexPath;
                stat = fs.statSync(filePath);
            } else {
                stat = null;
            }
        }

        if (!stat?.isFile() && !path.extname(pathname)) {
            filePath = path.join(rootDir, 'index.html');
            stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
        }

        if (!stat?.isFile()) {
            response.writeHead(404, { 'Content-Type': 'text/plain' });
            response.end('not found');
            return;
        }

        response.writeHead(200, {
            'Content-Type':
                CONTENT_TYPES[path.extname(filePath).toLowerCase()] ||
                'application/octet-stream',
            'Content-Length': stat.size,
        });

        fs.createReadStream(filePath).pipe(response);
    });
}

function listen(server) {
    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => resolve(server.address().port));
    });
}

function runChrome(chromePath, args) {
    return new Promise((resolve) => {
        const child = spawn(chromePath, args, {
            stdio: ['ignore', 'pipe', 'pipe'],
        });

        let stdout = '';
        let stderr = '';
        let settled = false;

        const finish = (result) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(result);
        };

        const timer = setTimeout(() => {
            child.kill('SIGKILL');
            finish({ ok: false, reason: 'timeout', stdout, stderr });
        }, RENDER_TIMEOUT_MS);

        child.stdout.on('data', (chunk) => {
            stdout += chunk;
        });
        child.stderr.on('data', (chunk) => {
            stderr += chunk;
        });
        child.on('error', (error) => {
            finish({ ok: false, reason: error.message, stdout, stderr });
        });
        child.on('close', (code) => {
            finish({ ok: code === 0, reason: `exit ${code}`, stdout, stderr });
        });
    });
}

function findRootSubtreeEnd(html, rootStart) {
    const openTagEnd = html.indexOf('>', rootStart);

    if (openTagEnd === -1) {
        return -1;
    }

    const re = /<div\b|<\/div\s*>/gi;
    re.lastIndex = openTagEnd + 1;

    let depth = 1;
    let match;

    while ((match = re.exec(html)) !== null) {
        if (match[0].startsWith('</')) {
            depth -= 1;

            if (depth === 0) {
                return match.index;
            }
        } else {
            depth += 1;
        }
    }

    return -1;
}

/**
 * Sửa inline `opacity:0` bên trong `#root` thành `opacity:1` trong HTML prerender
 * để crawler không coi nội dung animation là hidden text.
 */
export function revealHiddenInitialState(html) {
    const rootMarker = html.indexOf('id="root"');

    if (rootMarker === -1) {
        return html;
    }

    const tagStart = html.lastIndexOf('<', rootMarker);
    const rootStart = tagStart === -1 ? rootMarker : tagStart;
    const rootEnd = findRootSubtreeEnd(html, rootStart);

    if (rootEnd === -1) {
        return html;
    }

    const subtree = html
        .slice(rootStart, rootEnd)
        .replace(/opacity:\s*0(?![.\d])/g, 'opacity:1');

    return html.slice(0, rootStart) + subtree + html.slice(rootEnd);
}

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function renderRoute({ chromePath, origin, routePath, route, userDataDir }) {
    const target = `${origin}${routePath === '/' ? '/' : routePath}`;
    const result = await runChrome(chromePath, [
        '--headless=new',
        '--window-size=1280,900',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--disable-extensions',
        '--no-first-run',
        '--no-default-browser-check',
        '--hide-scrollbars',
        '--lang=vi',
        '--accept-lang=vi',
        `--user-data-dir=${userDataDir}`,
        `--virtual-time-budget=${VIRTUAL_TIME_BUDGET_MS}`,
        '--dump-dom',
        target,
    ]);

    if (!result.ok) {
        return { ok: false, reason: result.reason, stderr: result.stderr };
    }

    const html = revealHiddenInitialState(result.stdout);
    const canonical = `${SITE_ORIGIN}${routePath === '/' ? '/' : routePath}`;

    if (!/<div id="root">/i.test(html)) {
        return { ok: false, reason: 'DOM không chứa #root' };
    }

    const canonicalRe = new RegExp(
        `<link rel="canonical" href="${escapeRegExp(canonical)}"`,
        'i'
    );

    if (!canonicalRe.test(html)) {
        return { ok: false, reason: `canonical không khớp ${canonical}` };
    }

    if (html.length < 4000) {
        return { ok: false, reason: `HTML quá ngắn (${html.length} bytes)` };
    }

    return { ok: true, html, bytes: html.length, slug: route.slug };
}

async function main() {
    if (process.env.PRERENDER === '0') {
        console.log('prerender: bỏ qua (PRERENDER=0)');
        return;
    }

    if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
        console.log('prerender: bỏ qua, chưa có dist/index.html');
        return;
    }

    const routes = resolveRoutes();

    if (routes.length === 0) {
        console.log('prerender: không có route nào được đánh dấu');
        return;
    }

    const chromePath = findChrome();

    if (!chromePath) {
        console.warn(
            'prerender: KHÔNG tìm thấy Chrome/Chromium — bỏ qua prerender. ' +
                'Worker sẽ fallback về /index.html. Đặt CHROME_PATH để chỉ định binary.'
        );
        return;
    }

    fs.rmSync(PRERENDER_DIR, { recursive: true, force: true });
    fs.mkdirSync(PRERENDER_DIR, { recursive: true });

    const server = createStaticServer(DIST_DIR);
    const port = await listen(server);
    const origin = `http://127.0.0.1:${port}`;
    const userDataDir = fs.mkdtempSync(
        path.join(os.tmpdir(), 'enpractice-v2-prerender-')
    );

    const failures = [];

    try {
        for (const { path: routePath, route } of routes) {
            const outcome = await renderRoute({
                chromePath,
                origin,
                routePath,
                route,
                userDataDir,
            });

            if (!outcome.ok) {
                failures.push(`${routePath} (${outcome.reason})`);
                console.warn(
                    `prerender: thất bại ${routePath} — ${outcome.reason}`
                );
                continue;
            }

            const outputPath = path.join(PRERENDER_DIR, `${outcome.slug}.html`);
            fs.writeFileSync(outputPath, outcome.html, 'utf8');
            console.log(
                `prerender: ${routePath} -> prerender/${outcome.slug}.html (${outcome.bytes} bytes)`
            );
        }
    } finally {
        server.close();
        fs.rmSync(userDataDir, { recursive: true, force: true });
    }

    if (failures.length > 0) {
        const message = `prerender: ${failures.length}/${routes.length} route thất bại: ${failures.join(', ')}`;

        if (process.env.PRERENDER_STRICT === '1') {
            throw new Error(message);
        }

        console.warn(message);
    }
}

if (path.resolve(process.argv[1] || '') === MODULE_PATH) {
    main().catch((error) => {
        if (process.env.PRERENDER_STRICT === '1') {
            console.error(error);
            process.exitCode = 1;
            return;
        }

        console.warn(`prerender: bỏ qua do lỗi — ${error.message}`);
    });
}
