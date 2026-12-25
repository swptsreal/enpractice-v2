import { useCallback, useEffect, useState } from 'react';
import { notificationApi } from '../../api';
import { unwrapData } from '../../api/envelope';
import { useAsyncData } from '../../hooks/useAsyncData';

/**
 * Settings: notification preferences (server) and interface preferences (local).
 *
 *   Server-backed:
 *   - `GET/PUT /user/profile` + `POST /files/avatar` — displayName, bio, avatarUrl,
 *     targetIeltsBand, dailyGoalMinutes, preferredSkill, weeklyWordGoal, targetExamDate,
 *     preferredLanguage.
 *   - `GET/PUT /notification-preferences` (13 booleans, partial merge verified) —
 *     2 delivery channels (`allowPush`, `allowEmail`) + 11 notification types.
 *
 *   Local-only (`localStorage` under `en-practice:prefs`):
 *   - `theme` (`light` | `dark` | `system`) -> `html[data-theme]`
 *   - `textSize` (`medium` | `large` | `xlarge`) -> `html[data-text-size]` (real CSS root scale)
 *   - `remindersPaused` + `pausedSnapshot` -> client undo snapshot for the 1-tap pause-all switch.
 */

const LOCAL_KEY = 'en-practice:prefs';

export const SETTINGS_TABS = ['profile', 'learning', 'notifications', 'appearance', 'security'];

const TAB_ALIASES = {
    profile: 'profile',
    learning: 'learning',
    notifications: 'notifications',
    reminders: 'notifications',
    appearance: 'appearance',
    security: 'security',
};

/** Resolve active Settings tab from `?tab=...`, falling back to `#hash` and defaulting to `profile`. */
export function resolveSettingsTab(search = '', hash = '') {
    const params = new URLSearchParams(search);
    const fromQuery = params.get('tab')?.toLowerCase().trim();
    if (fromQuery && TAB_ALIASES[fromQuery]) return TAB_ALIASES[fromQuery];

    const fromHash = hash.replace(/^#/, '').toLowerCase().trim();
    if (fromHash && TAB_ALIASES[fromHash]) return TAB_ALIASES[fromHash];

    return 'profile';
}

export const NOTIFICATION_CHANNELS = ['allowPush', 'allowEmail'];

export const NOTIFICATION_GROUPS = [
    {
        id: 'learning',
        labelKey: 'settings.notifyGroupLearning',
        keys: [
            'allowVocabularyReminder',
            'allowGradingResult',
            'allowProgressReminder',
            'allowReengagementNotification',
        ],
    },
    {
        id: 'progress',
        labelKey: 'settings.notifyGroupProgress',
        keys: [
            'allowWeeklySummary',
            'allowBandImprovementNotification',
            'allowXpRewardNotification',
            'allowLeaderboardNotification',
        ],
    },
    {
        id: 'system',
        labelKey: 'settings.notifyGroupSystem',
        keys: [
            'allowPersonalizedRecommendation',
            'allowNewContentNotification',
            'allowAdminBroadcast',
        ],
    },
];

export const NOTIFICATION_KEYS = [
    ...NOTIFICATION_GROUPS.flatMap((group) => group.keys),
    ...NOTIFICATION_CHANNELS,
];

const DEFAULT_LOCAL = {
    theme: 'system',
    textSize: 'medium',
    remindersPaused: false,
    /** The allow* values captured when reminders were paused, for the undo. */
    pausedSnapshot: null,
};

function readLocal() {
    try {
        const raw = window.localStorage.getItem(LOCAL_KEY);
        if (!raw) return { ...DEFAULT_LOCAL };
        return { ...DEFAULT_LOCAL, ...JSON.parse(raw) };
    } catch {
        return { ...DEFAULT_LOCAL };
    }
}

function writeLocal(value) {
    try {
        window.localStorage.setItem(LOCAL_KEY, JSON.stringify(value));
    } catch {
        /* a browser with storage disabled is not a reason to break Settings */
    }
}

/**
 * Interface preferences, stored locally.
 *
 * Theme is applied by writing `data-theme` on `<html>`, which the token layer's
 * `light-dark()` reads. `system` removes the attribute so the CSS media query wins.
 * Text size is applied by writing `data-text-size` on `<html>`, scaled in `index.css`.
 */
export function useLocalPreferences() {
    const [prefs, setPrefs] = useState(() => (typeof window === 'undefined' ? DEFAULT_LOCAL : readLocal()));

    useEffect(() => {
        const root = document.documentElement;
        if (prefs.theme === 'system') root.removeAttribute('data-theme');
        else root.setAttribute('data-theme', prefs.theme);

        root.setAttribute('data-text-size', prefs.textSize);
    }, [prefs.theme, prefs.textSize]);

    const update = useCallback((patch) => {
        setPrefs((current) => {
            const next = { ...current, ...patch };
            writeLocal(next);
            return next;
        });
    }, []);

    return { prefs, update };
}

/** Server notification preferences, with an atomic per-field save. */
export function useNotificationPreferences() {
    const loader = useCallback(() => notificationApi.getPreferences().then(unwrapData), []);
    const { data, loading, error, reload } = useAsyncData(loader, 'notification-preferences');

    const [local, setLocal] = useState(null);
    const [savingKey, setSavingKey] = useState(null);
    const [saveError, setSaveError] = useState(null);

    const values = local ?? data ?? null;

    /**
     * Save ONE field.
     *
     * The request body is `{ [key]: value }` only. Because the backend merges a partial
     * body, this cannot clobber a concurrent change to another field.
     */
    const setField = useCallback(
        async (key, value) => {
            const previous = values;
            setSavingKey(key);
            setSaveError(null);
            setLocal({ ...(values ?? {}), [key]: value });
            try {
                const response = await notificationApi.updatePreferences({ [key]: value });
                setLocal(unwrapData(response));
                return true;
            } catch (err) {
                setLocal(previous);
                setSaveError(err);
                return false;
            } finally {
                setSavingKey(null);
            }
        },
        [values]
    );

    /**
     * Pause every notification at once (all 13 flags -> false in one request),
     * or restore the captured snapshot (or re-enable all if no snapshot exists).
     */
    const pauseAll = useCallback(async () => {
        const body = {};
        for (const key of NOTIFICATION_KEYS) body[key] = false;
        setSavingKey('__all__');
        setSaveError(null);
        try {
            const response = await notificationApi.updatePreferences(body);
            setLocal(unwrapData(response));
            return true;
        } catch (err) {
            setSaveError(err);
            return false;
        } finally {
            setSavingKey(null);
        }
    }, []);

    const restoreAll = useCallback(async (snapshot) => {
        const hasEnabled = snapshot && NOTIFICATION_KEYS.some((key) => snapshot[key] === true);
        const body = {};
        for (const key of NOTIFICATION_KEYS) {
            body[key] = hasEnabled ? Boolean(snapshot[key]) : true;
        }
        setSavingKey('__all__');
        setSaveError(null);
        try {
            const response = await notificationApi.updatePreferences(body);
            setLocal(unwrapData(response));
            return true;
        } catch (err) {
            setSaveError(err);
            return false;
        } finally {
            setSavingKey(null);
        }
    }, []);

    return { values, loading, error, savingKey, saveError, setField, pauseAll, restoreAll, reload };
}
