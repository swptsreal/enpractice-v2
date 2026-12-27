import {
    INDEXABLE_ROUTES,
    ROBOTS_INDEX,
    ROBOTS_NOINDEX,
    SEO_DEFAULT_LANGUAGE,
    SITE_ORIGIN,
    getLocalizedRouteMeta,
    resolveRouteSeo,
} from '../seo/routeSeo';

export const SITE_URL = (
    import.meta.env.VITE_SITE_URL || SITE_ORIGIN
).replace(/\/+$/, '');

const ROUTE_JSONLD_ID = 'route-seo-jsonld';

const DEFAULT_APP_DESCRIPTION =
    'EN Practice – nền tảng luyện tiếng Anh và IELTS 4 kỹ năng với AI chấm theo tiêu chí thi.';

function normalizeCanonicalPath(pathname) {
    const path = pathname || '/';
    if (path.length > 1 && path.endsWith('/')) {
        return path.slice(0, -1);
    }
    return path;
}

export function getCanonicalUrl(pathname) {
    return `${SITE_URL}${normalizeCanonicalPath(pathname || '/')}`;
}

function upsertMeta(attribute, key, content) {
    if (!content) {
        return;
    }

    let element = document.head.querySelector(
        `meta[${attribute}="${key}"]`
    );

    if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
    }

    element.setAttribute('content', content);
}

function upsertCanonical(href) {
    let link = document.querySelector('link[rel="canonical"]');

    if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
    }

    link.setAttribute('href', href);
}

function syncRouteJsonLd({
    isIndexable,
    path,
    canonical,
    title,
    description,
    breadcrumb,
    language,
}) {
    const existing = document.getElementById(ROUTE_JSONLD_ID);

    if (!isIndexable || path === '/') {
        if (existing) {
            existing.remove();
        }
        return;
    }

    const lang = String(language || '').startsWith('en') ? 'en' : 'vi';
    const homeLabel =
        INDEXABLE_ROUTES['/']?.breadcrumb?.[lang] || 'Trang chủ';
    const homeUrl = `${SITE_URL}/`;
    const graph = [
        {
            '@type': 'WebPage',
            '@id': `${canonical}#webpage`,
            url: canonical,
            name: title,
            description,
            inLanguage: lang,
            isPartOf: {
                '@id': `${SITE_URL}/#website`,
            },
            breadcrumb: {
                '@id': `${canonical}#breadcrumb`,
            },
        },
        {
            '@type': 'BreadcrumbList',
            '@id': `${canonical}#breadcrumb`,
            itemListElement: [
                {
                    '@type': 'ListItem',
                    position: 1,
                    name: homeLabel,
                    item: homeUrl,
                },
                {
                    '@type': 'ListItem',
                    position: 2,
                    name: breadcrumb || title,
                    item: canonical,
                },
            ],
        },
    ];

    const script = existing || document.createElement('script');
    script.type = 'application/ld+json';
    script.id = ROUTE_JSONLD_ID;
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graph,
    });

    if (!existing) {
        document.head.appendChild(script);
    }
}

/**
 * Ghi metadata SEO của một route vào `<head>`.
 *
 * Dùng chung bảng dữ liệu với `public/_worker.js` nên title/description/canonical
 * mà client ghi khớp với HTML gốc do edge trả về.
 */
export function applySeoMeta(
    pathname,
    language = SEO_DEFAULT_LANGUAGE,
    options = {}
) {
    const shortLang = String(language || '').startsWith('en') ? 'en' : 'vi';
    const resolved = resolveRouteSeo(pathname);
    const canonical = getCanonicalUrl(resolved.path);
    const isIndexable = resolved.kind === 'indexable';
    const localized = isIndexable
        ? getLocalizedRouteMeta(resolved.route, shortLang)
        : null;
    const robots = isIndexable ? ROBOTS_INDEX : ROBOTS_NOINDEX;
    const description = localized?.description || DEFAULT_APP_DESCRIPTION;
    const title = localized?.title || options.fallbackTitle || null;

    if (typeof document === 'undefined') {
        return {
            handled: false,
            kind: resolved.kind,
            canonical,
            robots,
            title,
            description,
        };
    }

    if (title) {
        document.title = title;
    }

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);
    upsertCanonical(canonical);

    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta(
        'property',
        'og:locale',
        shortLang === 'vi' ? 'vi_VN' : 'en_US'
    );

    upsertMeta('name', 'twitter:url', canonical);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    if (document.documentElement) {
        document.documentElement.lang = shortLang;
    }

    syncRouteJsonLd({
        isIndexable,
        path: resolved.path,
        canonical,
        title,
        description,
        breadcrumb: localized?.breadcrumb,
        language: shortLang,
    });

    return {
        handled: Boolean(localized?.title),
        kind: resolved.kind,
        canonical,
        title,
        description,
        robots,
    };
}

/** Chỉ đồng bộ canonical + og:url + twitter:url. */
export function applySeoCanonical(pathname) {
    if (typeof document === 'undefined') {
        return;
    }

    const url = getCanonicalUrl(pathname);
    upsertCanonical(url);

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) {
        ogUrl.setAttribute('content', url);
    }

    const twitterUrl = document.querySelector('meta[name="twitter:url"]');
    if (twitterUrl) {
        twitterUrl.setAttribute('content', url);
    }
}
