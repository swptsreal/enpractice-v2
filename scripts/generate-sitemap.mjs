/**
 * Sinh `public/sitemap.xml` từ `src/seo/routeSeo.js`.
 *
 * Chỉ chứa route thật sự index được. Các route thuộc app shell (yêu cầu đăng
 * nhập, redirect về `/login`) bị loại khỏi sitemap để tránh lỗi trùng lặp và
 * giảm độ tin cậy trên Google Search Console.
 *
 * `lastmod` được cố ý bỏ trống: nếu luôn ghi ngày build, Google sẽ bỏ qua giá
 * trị này. Khi cần, truyền `SITEMAP_LASTMOD=YYYY-MM-DD`.
 *
 * Chạy tự động qua `npm run prebuild`; chạy tay: `npm run seo:sitemap`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSitemapEntries } from '../src/seo/routeSeo.js';

const EOL = '\r\n';
const MODULE_PATH = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(MODULE_PATH), '..');
export const SITEMAP_PATH = path.join(ROOT, 'public', 'sitemap.xml');

export function buildSitemapXml(lastmod) {
    const entries = getSitemapEntries();
    const lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ];

    for (const entry of entries) {
        lines.push('    <url>');
        lines.push(`        <loc>${entry.url}</loc>`);

        if (lastmod) {
            lines.push(`        <lastmod>${lastmod}</lastmod>`);
        }

        if (entry.changefreq) {
            lines.push(`        <changefreq>${entry.changefreq}</changefreq>`);
        }

        if (entry.priority) {
            lines.push(`        <priority>${entry.priority}</priority>`);
        }

        lines.push('    </url>');
    }

    lines.push('</urlset>', '');

    return lines.join(EOL);
}

export function writeSitemap(lastmod) {
    const xml = buildSitemapXml(lastmod);

    fs.writeFileSync(SITEMAP_PATH, xml, 'utf8');

    return { path: SITEMAP_PATH, xml };
}

if (process.argv[1] && path.resolve(process.argv[1]) === MODULE_PATH) {
    const lastmod = process.env.SITEMAP_LASTMOD || '';
    const { path: written, xml } = writeSitemap(lastmod);
    const count = (xml.match(/<loc>/g) || []).length;

    console.log(
        `sitemap: ${count} URL -> ${path.relative(ROOT, written).replace(/\\/g, '/')}`
    );
}
