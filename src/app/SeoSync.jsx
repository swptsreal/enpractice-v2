import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { pageTitleKey } from './pageTitles';
import { applySeoMeta } from '../utils/seo';

/**
 * Synchronises document `<title>`, canonical, robots, OG/Twitter tags and
 * route-level JSON-LD on every navigation and UI language switch.
 *
 * Mounted once at the router root (`App.jsx`) so public pages (`/`,
 * `/vocabulary/check`), auth screens (`/login`, recovery), timed surfaces, and
 * shell screens all stay in lockstep with `public/_worker.js`.
 */
export default function SeoSync() {
    const { pathname } = useLocation();
    const { t, i18n } = useTranslation();
    const language = i18n.resolvedLanguage || i18n.language || 'vi';

    useEffect(() => {
        const key = pageTitleKey(pathname);
        const appName = t('common.appName');
        const pageLabel = key !== 'common.appName' ? t(key) : '';
        const fallbackTitle = pageLabel ? `${pageLabel} | ${appName}` : appName;

        applySeoMeta(pathname, language, { fallbackTitle });
    }, [pathname, language, t]);

    return null;
}
