import { beforeEach, describe, expect, it } from 'vitest';
import { applySeoMeta } from './seo';
import { INDEXABLE_ROUTES, SITE_ORIGIN } from '../seo/routeSeo';

function resetHead() {
    document.head.innerHTML = [
        '<title>shell</title>',
        '<meta name="description" content="shell" />',
        '<meta name="robots" content="index, follow" />',
        `<link rel="canonical" href="${SITE_ORIGIN}/" />`,
        '<meta property="og:title" content="shell" />',
        '<meta property="og:description" content="shell" />',
        `<meta property="og:url" content="${SITE_ORIGIN}/" />`,
        '<meta property="og:locale" content="vi_VN" />',
    ].join('');
    document.title = 'shell';
}

function meta(attribute, key) {
    return document.head
        .querySelector(`meta[${attribute}="${key}"]`)
        ?.getAttribute('content');
}

function canonical() {
    return document.head
        .querySelector('link[rel="canonical"]')
        ?.getAttribute('href');
}

describe('applySeoMeta', () => {
    beforeEach(resetHead);

    it('ghi title, description, canonical và JSON-LD riêng cho /vocabulary/check', () => {
        const result = applySeoMeta('/vocabulary/check', 'vi');

        expect(result.kind).toBe('indexable');
        expect(document.title).toBe(INDEXABLE_ROUTES['/vocabulary/check'].title.vi);
        expect(meta('name', 'description')).toBe(
            INDEXABLE_ROUTES['/vocabulary/check'].description.vi
        );
        expect(meta('name', 'robots')).toBe('index, follow');
        expect(meta('property', 'og:url')).toBe(`${SITE_ORIGIN}/vocabulary/check`);
        expect(meta('property', 'og:title')).toBe(
            INDEXABLE_ROUTES['/vocabulary/check'].title.vi
        );
        expect(meta('property', 'og:locale')).toBe('vi_VN');
        expect(canonical()).toBe(`${SITE_ORIGIN}/vocabulary/check`);
        expect(document.documentElement.lang).toBe('vi');

        const jsonLd = document.getElementById('route-seo-jsonld');
        expect(jsonLd).not.toBeNull();
        const parsed = JSON.parse(jsonLd.textContent);
        expect(parsed['@graph'][0]['@type']).toBe('WebPage');
        expect(parsed['@graph'][1]['@type']).toBe('BreadcrumbList');
        expect(parsed['@graph'][1].itemListElement).toHaveLength(2);
    });

    it('đổi metadata theo ngôn ngữ UI (en) và chuẩn hoá trailing slash', () => {
        applySeoMeta('/vocabulary/check/', 'en-US');

        expect(document.title).toBe(INDEXABLE_ROUTES['/vocabulary/check'].title.en);
        expect(meta('property', 'og:locale')).toBe('en_US');
        expect(canonical()).toBe(`${SITE_ORIGIN}/vocabulary/check`);
        expect(document.documentElement.lang).toBe('en');
    });

    it('route app shell bị noindex và gỡ route JSON-LD', () => {
        applySeoMeta('/vocabulary/check', 'vi');
        expect(document.getElementById('route-seo-jsonld')).not.toBeNull();

        const result = applySeoMeta('/path', 'vi', {
            fallbackTitle: 'Lộ trình học | EN Practice',
        });

        expect(result.kind).toBe('app');
        expect(document.title).toBe('Lộ trình học | EN Practice');
        expect(meta('name', 'robots')).toBe('noindex, follow');
        expect(meta('property', 'og:title')).toBe('Lộ trình học | EN Practice');
        expect(canonical()).toBe(`${SITE_ORIGIN}/path`);
        expect(document.getElementById('route-seo-jsonld')).toBeNull();
    });

    it('không tạo trùng thẻ meta hay canonical khi điều hướng liên tiếp', () => {
        applySeoMeta('/', 'vi');
        applySeoMeta('/vocabulary/check', 'vi');
        applySeoMeta('/vocabulary/check', 'en');

        expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
        expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
        expect(document.head.querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
        expect(document.head.querySelectorAll('#route-seo-jsonld')).toHaveLength(1);
    });
});
