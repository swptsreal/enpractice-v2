import { useCallback, useMemo } from 'react';
import { achievementApi, inventoryApi } from '../../api';
import { unwrapData } from '../../api/envelope';
import { useAsyncData } from '../../hooks/useAsyncData';

/**
 * The two blocks the profile shows that `/user/profile` does not carry.
 *
 *   GET /user/achievements            -> [{ definitionId, code, title, description, icon, unlocked, unlockedAt }]
 *        EVERY definition, locked ones included — so a badge count is the UNLOCKED subset, and "recent" is
 *        the unlocked ones by `unlockedAt` descending.
 *   GET /users/{userId}/equipped-items -> [{ type | item.type, name | item.name, assetUrl, ... }]
 *
 * BOTH ARE DECORATION, so a failure must never take the screen down: each hook reports `failed` and the
 * page renders the empty state instead of an error card over a profile that otherwise loaded.
 */

export const RECENT_BADGE_LIMIT = 4;

/** Unlocked badges, newest first. A locked definition is not a badge the learner has. */
export function readUnlockedBadges(list) {
    if (!Array.isArray(list)) return [];
    return list
        .filter((entry) => entry && entry.unlocked === true)
        .sort((a, b) => String(b.unlockedAt ?? '').localeCompare(String(a.unlockedAt ?? '')));
}

/** The name of the equipped item of one inventory type, or null when the slot is empty. */
export function readEquippedName(items, type) {
    if (!Array.isArray(items)) return null;
    const entry = items.find((it) => (it?.type ?? it?.item?.type) === type);
    const name = entry?.name ?? entry?.item?.name;
    return typeof name === 'string' && name.trim() !== '' ? name.trim() : null;
}

export function useAchievements() {
    const loader = useCallback(() => achievementApi.getAchievements().then(unwrapData), []);
    const { data, loading, error } = useAsyncData(loader, 'user-achievements');
    const unlocked = useMemo(() => readUnlockedBadges(data), [data]);

    return {
        count: error || loading ? null : unlocked.length,
        recent: unlocked.slice(0, RECENT_BADGE_LIMIT),
        loading,
        failed: Boolean(error),
    };
}

export function useEquippedItems(userId) {
    const loader = useCallback(
        () => (userId ? inventoryApi.getEquippedItems(userId).then(unwrapData) : Promise.resolve([])),
        [userId]
    );
    const { data, loading, error } = useAsyncData(loader, `equipped-items|${userId ?? 'none'}`);

    return {
        frameName: readEquippedName(data, 'AVATAR_FRAME'),
        titleName: readEquippedName(data, 'TITLE'),
        loading,
        failed: Boolean(error),
    };
}
