import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    leaderboardApi,
    rewardMissionApi,
    challengeApi,
    xpMilestoneApi,
    inventoryApi,
    checkInApi,
} from '../../api';
import { unwrapData, readPage } from '../../api/envelope';
import { useAsyncData } from '../../hooks/useAsyncData';

/**
 * Leaderboard, check-in, reward missions, XP milestones, inventory and weekly challenges.
 *
 * Contracts CONFIRMED against `en-practice-be`:
 *
 *   GET  /leaderboard?period&page&size             -> { myRank, topUsers[], page }
 *   GET  /leaderboard/summary                      -> { period, myRank, topThree[] }
 *   GET  /xp/history?page&size                     -> { totalXP, weeklyXP, history[{ id, source, description, xp, earnedAt }], page }
 *   GET  /user/check-in/status                     -> { checkedInToday, currentStreak, todayXp, nextXp, week[{ date, checkedIn, today, streakDayIfClaimed, xpReward }] }
 *   POST /user/check-in/today                      -> { date, streakDay, xpAwarded, alreadyClaimed }
 *   GET  /user/reward-missions?trigger&status      -> ARRAY of UserRewardMissionResponse
 *        { code, name, active, trigger, repeatPolicy, conditions,
 *          rewardDefinitions[{ itemCode, quantity, type } | { amount, expiryDays, type }],
 *          rewardItemCodes[], rewardItems[], status, claimedAt, progress{current,target,label} }
 *   GET  /user/xp-milestones                       -> ARRAY of XpMilestoneResponse
 *        { code, requiredTotalXp, rewardItemCodes[], rewardItems[], eligible, claimed, grantedItems[] }
 *   POST /user/xp-milestones/{code}/claim          -> { code, grantedItems[] }
 *   GET  /user/inventory?inventoryItemType&used&name&page&size&sort -> PageResponse<UserInventoryItemResponse>
 *   POST /user/inventory/{id}/equip                -> UserInventoryItemResponse
 *   DELETE /user/inventory/equipped/{type}         -> Void
 *   POST /user/inventory/{id}/use                  -> UserInventoryItemResponse
 *   GET  /user/challenges/weekly/current           -> { weekStart, weekEnd, challenges[] }
 */

export const LEADERBOARD_PERIODS = ['WEEKLY', 'MONTHLY', 'ALL_TIME'];

/** Computes honest "Top X%" from real `rank` and `totalElements`; returns null if invalid. */
export function computeTopPercent(rank, total) {
    const r = Number(rank);
    const t = Number(total);
    if (!Number.isFinite(r) || !Number.isFinite(t) || r <= 0 || t <= 0) return null;
    return Math.max(1, Math.min(100, Math.ceil((r / t) * 100)));
}

/**
 * Normalizes `POST /api/users/equipped-items/batch` response (`[{ userId, equippedItems }]`)
 * into a lookup map keyed by `userId`: `{ frameUrl, titleName }`.
 */
export function parseEquippedBatch(rows) {
    const map = {};
    if (!Array.isArray(rows)) return map;
    for (const row of rows) {
        if (!row?.userId) continue;
        const list = Array.isArray(row.equippedItems)
            ? row.equippedItems
            : Array.isArray(row.items)
              ? row.items
              : [];
        let frameUrl = null;
        let titleName = null;
        for (const eq of list) {
            const type = eq?.type ?? eq?.itemType ?? eq?.item?.type;
            if (type === 'AVATAR_FRAME' && typeof eq?.item?.assetUrl === 'string' && eq.item.assetUrl.trim()) {
                frameUrl = eq.item.assetUrl.trim();
            }
            if (type === 'TITLE' && typeof eq?.item?.name === 'string' && eq.item.name.trim()) {
                titleName = eq.item.name.trim();
            }
        }
        map[row.userId] = { frameUrl, titleName };
    }
    return map;
}

export function useLeaderboard({ period = 'WEEKLY', page = 0, size = 20 } = {}) {
    const key = `leaderboard|${period}|${page}|${size}`;
    const loader = useCallback(
        () => leaderboardApi.getLeaderboard({ period, page, size }).then(unwrapData),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [key]
    );
    const { data, loading, error, reload } = useAsyncData(loader, key);

    return {
        myRank: data?.myRank ?? null,
        entries: data?.topUsers ?? [],
        totalPages: data?.page?.totalPages ?? 0,
        totalElements: data?.page?.totalElements ?? 0,
        loading,
        error,
        reload,
    };
}

/**
 * Append-style paginated leaderboard feed (`GET /api/leaderboard?period&page&size`).
 * Resets cleanly when `period` changes and appends deduplicated rows on `loadMore()`.
 */
export function useLeaderboardFeed({ period = 'WEEKLY', size = 20 } = {}) {
    const [myRank, setMyRank] = useState(null);
    const [entries, setEntries] = useState([]);
    const [totalElements, setTotalElements] = useState(0);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    const seqRef = useRef(0);

    const fetchPage = useCallback(
        async (targetPage, { append = false } = {}) => {
            const seq = ++seqRef.current;
            if (append) setLoadingMore(true);
            else setLoading(true);
            setError(null);

            try {
                const res = await leaderboardApi
                    .getLeaderboard({ period, page: targetPage, size })
                    .then(unwrapData);
                if (seq !== seqRef.current) return null;

                const nextEntries = Array.isArray(res?.topUsers) ? res.topUsers : [];
                const total = Number(res?.page?.totalElements ?? nextEntries.length);
                if (!append) setMyRank(res?.myRank ?? null);
                setTotalElements(total);
                setPage(targetPage);
                setEntries((prev) => {
                    if (!append) return nextEntries;
                    const seen = new Set(prev.map((e) => e.userId));
                    const merged = [...prev];
                    for (const entry of nextEntries) {
                        if (!seen.has(entry.userId)) {
                            seen.add(entry.userId);
                            merged.push(entry);
                        }
                    }
                    return merged;
                });
                return res;
            } catch (err) {
                if (seq === seqRef.current) setError(err);
                return null;
            } finally {
                if (seq === seqRef.current) {
                    setLoading(false);
                    setLoadingMore(false);
                }
            }
        },
        [period, size]
    );

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchPage(0, { append: false });
    }, [period, size, fetchPage]);

    const loadMore = useCallback(() => {
        if (loading || loadingMore) return;
        fetchPage(page + 1, { append: true });
    }, [fetchPage, loading, loadingMore, page]);

    const reload = useCallback(() => fetchPage(0, { append: false }), [fetchPage]);

    return {
        myRank,
        entries,
        totalElements,
        hasMore: entries.length < totalElements,
        loading,
        loadingMore,
        error,
        loadMore,
        reload,
    };
}

/**
 * Batch-fetches equipped avatar frames and titles for visible leaderboard users.
 * Fails silently: decorations must never block the leaderboard from rendering.
 */
export function useEquippedItemsBatch(userIds) {
    const [decorations, setDecorations] = useState({});
    const uniqueKey = useMemo(() => {
        const ids = [...new Set((Array.isArray(userIds) ? userIds : []).filter(Boolean))].sort();
        return ids.join(',');
    }, [userIds]);

    useEffect(() => {
        if (!uniqueKey || typeof inventoryApi.getEquippedItemsByUserIds !== 'function') return undefined;
        let cancelled = false;
        const ids = uniqueKey.split(',');
        inventoryApi
            .getEquippedItemsByUserIds(ids)
            .then(unwrapData)
            .then((rows) => {
                if (cancelled) return;
                const parsed = parseEquippedBatch(rows);
                setDecorations((prev) => ({ ...prev, ...parsed }));
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [uniqueKey]);

    return decorations;
}

export function useXpHistory({ page = 0, size = 10 } = {}) {
    const key = `xp-history|${page}|${size}`;
    const loader = useCallback(
        () => leaderboardApi.getXpHistory({ page, size }).then(unwrapData),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [key]
    );
    const { data, loading, error, reload } = useAsyncData(loader, key);

    return {
        totalXp: data?.totalXP ?? 0,
        weeklyXp: data?.weeklyXP ?? 0,
        history: Array.isArray(data?.history) ? data.history : [],
        totalElements: data?.page?.totalElements ?? (Array.isArray(data?.history) ? data.history.length : 0),
        totalPages: data?.page?.totalPages ?? 0,
        loading,
        error,
        reload,
    };
}

/* ---------------------------------------------------------------- check-in */

export function useCheckIn({ onClaimed } = {}) {
    const loader = useCallback(() => checkInApi.getStatus().then(unwrapData), []);
    const { data, loading, error, reload } = useAsyncData(loader, 'user-check-in-status');

    const [claiming, setClaiming] = useState(false);
    const [claimError, setClaimError] = useState(null);
    const [claimResult, setClaimResult] = useState(null);

    const claimToday = useCallback(async () => {
        setClaiming(true);
        setClaimError(null);
        try {
            const result = await checkInApi.claimToday().then(unwrapData);
            setClaimResult(result);
            reload();
            if (onClaimed) await onClaimed(result);
            return result;
        } catch (err) {
            setClaimError(err);
            return null;
        } finally {
            setClaiming(false);
        }
    }, [reload, onClaimed]);

    return {
        status: data ?? null,
        checkedInToday: Boolean(data?.checkedInToday),
        currentStreak: Number(data?.currentStreak ?? 0),
        todayXp: Number(data?.todayXp ?? 0),
        nextXp: Number(data?.nextXp ?? 0),
        week: Array.isArray(data?.week) ? data.week : [],
        claimToday,
        claiming,
        claimResult,
        claimError,
        loading,
        error,
        reload,
    };
}

/* ---------------------------------------------------------- reward missions */

export const MISSION_TRIGGER_LABEL_KEYS = {
    DAILY_TASK_PLAN_COMPLETED: 'rewards.missions.triggers.DAILY_TASK_PLAN_COMPLETED',
    WEEKLY_CHALLENGE_COMPLETED: 'rewards.missions.triggers.WEEKLY_CHALLENGE_COMPLETED',
    IELTS_SKILL_COMPLETED: 'rewards.missions.triggers.IELTS_SKILL_COMPLETED',
};

export const MISSION_REPEAT_LABEL_KEYS = {
    ONCE_PER_USER: 'rewards.missions.repeats.ONCE_PER_USER',
    ONCE_PER_DAY: 'rewards.missions.repeats.ONCE_PER_DAY',
    ONCE_PER_WEEK: 'rewards.missions.repeats.ONCE_PER_WEEK',
    ONCE_PER_TRIGGER: 'rewards.missions.repeats.ONCE_PER_TRIGGER',
};

export function missionTriggerLabelKey(trigger) {
    return MISSION_TRIGGER_LABEL_KEYS[trigger] ?? null;
}

export function missionRepeatLabelKey(repeatPolicy) {
    return MISSION_REPEAT_LABEL_KEYS[repeatPolicy] ?? null;
}

export function missionActionRoute(trigger) {
    if (trigger === 'WEEKLY_CHALLENGE_COMPLETED') return '/challenges';
    if (trigger === 'IELTS_SKILL_COMPLETED') return '/ielts';
    return '/home';
}

/**
 * Normalizes `rewardDefinitions` into valid CREDIT / INVENTORY_ITEM entries, falling back
 * to `rewardItemCodes` when `rewardDefinitions` is absent.
 */
export function missionRewardDefinitions(mission) {
    if (Array.isArray(mission?.rewardDefinitions)) {
        return mission.rewardDefinitions
            .map((reward) => {
                if (reward?.type === 'CREDIT') {
                    const amount = Number(reward.amount);
                    const expiryDays = Math.trunc(Number(reward.expiryDays ?? 0));
                    if (!Number.isFinite(amount) || amount <= 0) return null;
                    return {
                        type: 'CREDIT',
                        amount,
                        expiryDays: Number.isFinite(expiryDays) && expiryDays > 0 ? expiryDays : 0,
                    };
                }
                if (reward?.type === 'INVENTORY_ITEM') {
                    const itemCode = typeof reward.itemCode === 'string' ? reward.itemCode.trim() : '';
                    const quantity = Math.trunc(Number(reward.quantity ?? 1));
                    if (!itemCode || !Number.isFinite(quantity) || quantity <= 0) return null;
                    return {
                        type: 'INVENTORY_ITEM',
                        itemCode,
                        quantity,
                    };
                }
                return null;
            })
            .filter(Boolean);
    }

    const codes = Array.isArray(mission?.rewardItemCodes) ? mission.rewardItemCodes : [];
    return codes
        .filter((code) => typeof code === 'string' && code.trim())
        .map((code) => ({ type: 'INVENTORY_ITEM', itemCode: code.trim(), quantity: 1 }));
}

export function missionInventoryPreview(mission, rewardDef) {
    if (rewardDef?.type !== 'INVENTORY_ITEM') return null;
    const items = Array.isArray(mission?.rewardItems) ? mission.rewardItems : [];
    const match = items.find((item) => item?.code === rewardDef.itemCode);
    return {
        ...(match ?? {}),
        code: match?.code ?? rewardDef.itemCode,
        name: match?.name ?? rewardDef.itemCode,
        quantity: rewardDef.quantity,
    };
}

export function missionHasInventoryReward(mission) {
    return missionRewardDefinitions(mission).some((r) => r.type === 'INVENTORY_ITEM');
}

export function missionCondition(mission) {
    const conditions = mission?.conditions ?? {};
    if (mission?.trigger === 'IELTS_SKILL_COMPLETED') {
        const skill = typeof conditions.skill === 'string' && conditions.skill.trim() ? conditions.skill.trim() : 'IELTS';
        const minBandScore = conditions.minBandScore != null && conditions.minBandScore !== '' ? conditions.minBandScore : null;
        return { kind: 'ielts', skill, minBandScore };
    }
    if (mission?.trigger === 'WEEKLY_CHALLENGE_COMPLETED' && conditions.challengeCode) {
        return { kind: 'text', text: String(conditions.challengeCode) };
    }
    return null;
}

export function useRewardMissions({ status, trigger } = {}) {
    const params = useMemo(
        () => ({
            ...(status && status !== 'ALL' ? { status } : {}),
            ...(trigger && trigger !== 'ALL' ? { trigger } : {}),
        }),
        [status, trigger]
    );
    const key = `reward-missions|${status ?? 'ALL'}|${trigger ?? 'ALL'}`;
    const loader = useCallback(
        () => rewardMissionApi.getMine(params).then(unwrapData),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [key]
    );
    const { data, loading, error, reload } = useAsyncData(loader, key);

    const missions = useMemo(() => (Array.isArray(data) ? data : []), [data]);

    const { claimable, locked, claimed } = useMemo(() => {
        const inProgress = [];
        const done = [];
        for (const mission of missions) {
            if (mission.status === 'CLAIMED') done.push(mission);
            else inProgress.push(mission);
        }
        return { claimable: [], locked: inProgress, claimed: done };
    }, [missions]);

    return { missions, locked, claimed, claimable, loading, error, reload };
}

/**
 * The credit value of a mission's rewards.
 * Only CREDIT entries are summed — inventory items are rendered as item previews, never converted.
 */
export function creditValueOf(mission) {
    const defs = mission?.rewardDefinitions ?? [];
    const total = defs
        .filter((d) => d.type === 'CREDIT' && Number.isFinite(Number(d.amount)))
        .reduce((sum, d) => sum + Number(d.amount), 0);
    return total > 0 ? total : null;
}

export function xpValueOf(mission) {
    const defs = mission?.rewardDefinitions ?? [];
    const total = defs
        .filter((d) => d.type === 'XP' && Number.isFinite(Number(d.amount)))
        .reduce((sum, d) => sum + Number(d.amount), 0);
    return total > 0 ? total : null;
}

/* ------------------------------------------------------------ xp milestones */

export const MILESTONE_STATE_LABEL_KEYS = {
    claimed: 'rewards.milestones.states.claimed',
    claimable: 'rewards.milestones.states.claimable',
    active: 'rewards.milestones.states.active',
    locked: 'rewards.milestones.states.locked',
};

/** `claimed | claimable | locked` — `claimed` first because `eligible` stays true after claiming. */
export function milestoneState(milestone) {
    if (milestone?.claimed) return 'claimed';
    return milestone?.eligible ? 'claimable' : 'locked';
}

/**
 * Prepares the horizontal XP milestone track:
 *  - Sorted ascending by `requiredTotalXp`
 *  - Assigns 4 visual states (`claimed`, `claimable`, `active`, `locked`), where `active` is
 *    the nearest incomplete milestone
 *  - Picks `focusIndex`: first `claimable` node if any, else the `active` node, else last node
 */
export function buildMilestoneTrack(milestones, totalXp = 0) {
    const sorted = [...(Array.isArray(milestones) ? milestones : [])].sort(
        (a, b) => Number(a?.requiredTotalXp ?? 0) - Number(b?.requiredTotalXp ?? 0)
    );

    let assignedActive = false;
    const nodes = sorted.map((milestone) => {
        const base = milestoneState(milestone);
        let state = base;
        if (base === 'locked' && !assignedActive) {
            state = 'active';
            assignedActive = true;
        }
        const requiredXp = Number(milestone?.requiredTotalXp ?? 0);
        const safeTotalXp = Number(totalXp ?? 0);
        const currentXp = Math.min(safeTotalXp, requiredXp);
        const remainingXp = Math.max(0, requiredXp - safeTotalXp);
        const pct =
            state === 'claimed' || state === 'claimable'
                ? 100
                : requiredXp > 0
                  ? Math.min(100, Math.round((currentXp / requiredXp) * 100))
                  : 0;
        const rewardItems = Array.isArray(milestone?.rewardItems)
            ? milestone.rewardItems.filter(Boolean)
            : [];

        return {
            milestone,
            state,
            requiredXp,
            currentXp,
            remainingXp,
            pct,
            rewardItems,
        };
    });

    let focusIndex = nodes.findIndex((n) => n.state === 'claimable');
    if (focusIndex === -1) focusIndex = nodes.findIndex((n) => n.state === 'active');
    if (focusIndex === -1 && nodes.length > 0) focusIndex = nodes.length - 1;

    return {
        nodes: nodes.map((node, index) => ({ ...node, isFocus: index === focusIndex })),
        focusIndex,
    };
}

export function milestoneRewardNames(milestone) {
    const items = milestone?.rewardItems ?? [];
    return items.map((item) => item?.name).filter((name) => typeof name === 'string' && name !== '');
}

export function useXpMilestones() {
    const loader = useCallback(() => xpMilestoneApi.getAll().then(unwrapData), []);
    const { data, loading, error, reload } = useAsyncData(loader, 'xp-milestones');

    const [claiming, setClaiming] = useState(null);
    const [claimError, setClaimError] = useState(null);

    const milestones = useMemo(() => (Array.isArray(data) ? data : []), [data]);

    const { claimable, locked, claimed } = useMemo(() => {
        const open = [];
        const blocked = [];
        const done = [];
        for (const milestone of milestones) {
            const state = milestoneState(milestone);
            if (state === 'claimed') done.push(milestone);
            else if (state === 'claimable') open.push(milestone);
            else blocked.push(milestone);
        }
        return { claimable: open, locked: blocked, claimed: done };
    }, [milestones]);

    const claim = useCallback(
        async (code) => {
            setClaiming(code);
            setClaimError(null);
            try {
                const result = await xpMilestoneApi.claim(code).then(unwrapData);
                reload();
                return result;
            } catch (err) {
                setClaimError(err);
                return null;
            } finally {
                setClaiming(null);
            }
        },
        [reload]
    );

    return { milestones, claimable, locked, claimed, claim, claiming, claimError, loading, error, reload };
}

/* -------------------------------------------------------------- inventory */

export const INVENTORY_TYPE_LABEL_KEYS = {
    BADGE: 'rewards.inventory.types.BADGE',
    AVATAR_FRAME: 'rewards.inventory.types.AVATAR_FRAME',
    REWARD_CARD: 'rewards.inventory.types.REWARD_CARD',
    TITLE: 'rewards.inventory.types.TITLE',
    EMOTE: 'rewards.inventory.types.EMOTE',
    STICKER: 'rewards.inventory.types.STICKER',
    BACKGROUND: 'rewards.inventory.types.BACKGROUND',
    CREDIT_PACK: 'rewards.inventory.types.CREDIT_PACK',
    OTHER: 'rewards.inventory.types.OTHER',
};

export const INVENTORY_GRANT_SOURCE_LABEL_KEYS = {
    XP_MILESTONE: 'rewards.inventory.grantSources.XP_MILESTONE',
    REWARD_MISSION: 'rewards.inventory.grantSources.REWARD_MISSION',
    ADMIN_GRANT: 'rewards.inventory.grantSources.ADMIN_GRANT',
};

export const INVENTORY_RARITY_LABEL_KEYS = {
    COMMON: 'rewards.inventory.rarities.COMMON',
    UNCOMMON: 'rewards.inventory.rarities.UNCOMMON',
    RARE: 'rewards.inventory.rarities.RARE',
    EPIC: 'rewards.inventory.rarities.EPIC',
    LEGENDARY: 'rewards.inventory.rarities.LEGENDARY',
};

export const INVENTORY_SORT_PARAMS = {
    NEWEST: 'grantedAt,DESC',
    NAME: 'item.name,ASC',
};

export function inventoryTypeLabelKey(type) {
    return INVENTORY_TYPE_LABEL_KEYS[type] ?? null;
}

export function inventoryGrantSourceLabelKey(source) {
    return INVENTORY_GRANT_SOURCE_LABEL_KEYS[source] ?? null;
}

export function inventoryRarityLabelKey(rarity) {
    if (typeof rarity !== 'string') return null;
    return INVENTORY_RARITY_LABEL_KEYS[rarity.toUpperCase()] ?? null;
}

export function creditPackMetadata(item) {
    if (item?.type !== 'CREDIT_PACK') return null;
    const meta = item?.metadata;
    if (!meta || typeof meta !== 'object') return null;
    const creditAmount = Number(meta.creditAmount);
    const expiryDays = Math.trunc(Number(meta.expiryDays));
    if (!Number.isFinite(creditAmount) || creditAmount <= 0) return null;
    return {
        creditAmount,
        expiryDays: Number.isFinite(expiryDays) && expiryDays > 0 ? expiryDays : 0,
    };
}

export function inventoryUseEffect(entry) {
    const effect = entry?.item?.metadata?.useEffect;
    if (!effect || typeof effect !== 'object') return null;
    return effect;
}

/** Single-page inventory hook (kept exported for direct callers). */
export function useInventory({ page = 0, size = 8, inventoryItemType, used, name, sort = 'NEWEST' } = {}) {
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const sortParam = INVENTORY_SORT_PARAMS[sort] ?? INVENTORY_SORT_PARAMS.NEWEST;
    const key = `inventory|${page}|${size}|${inventoryItemType ?? 'ALL'}|${used ?? 'ALL'}|${normalizedName}|${sortParam}`;
    const loader = useCallback(
        () =>
            inventoryApi
                .getMine({
                    page,
                    size,
                    sort: sortParam,
                    ...(inventoryItemType ? { inventoryItemType } : {}),
                    ...(typeof used === 'boolean' ? { used } : {}),
                    ...(normalizedName ? { name: normalizedName } : {}),
                })
                .then(readPage),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [key]
    );
    const { data, loading, error, reload } = useAsyncData(loader, key);

    return {
        items: data?.items ?? [],
        totalElements: data?.totalElements ?? 0,
        totalPages: data?.totalPages ?? 0,
        loading,
        error,
        reload,
    };
}

/**
 * Append-style paginated inventory feed.
 *
 * Unlike `useInventory` (which replaces page 0 with page 1 on "Load more"), this hook
 * accumulates items across pages and resets cleanly whenever any filter/search/sort changes.
 */
export function useInventoryFeed({ size = 8, inventoryItemType, used, name, sort = 'NEWEST' } = {}) {
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const sortParam = INVENTORY_SORT_PARAMS[sort] ?? INVENTORY_SORT_PARAMS.NEWEST;
    const filterKey = `${size}|${inventoryItemType ?? 'ALL'}|${used ?? 'ALL'}|${normalizedName}|${sortParam}`;

    const [items, setItems] = useState([]);
    const [totalElements, setTotalElements] = useState(0);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    const requestSeqRef = useRef(0);

    const fetchPage = useCallback(
        async (targetPage, { append = false, customSize = size } = {}) => {
            const seq = ++requestSeqRef.current;
            if (append) setLoadingMore(true);
            else setLoading(true);
            setError(null);

            try {
                const res = await inventoryApi
                    .getMine({
                        page: targetPage,
                        size: customSize,
                        sort: sortParam,
                        ...(inventoryItemType ? { inventoryItemType } : {}),
                        ...(typeof used === 'boolean' ? { used } : {}),
                        ...(normalizedName ? { name: normalizedName } : {}),
                    })
                    .then(readPage);

                if (seq !== requestSeqRef.current) return null;

                const nextItems = Array.isArray(res?.items) ? res.items : [];
                setTotalElements(Number(res?.totalElements ?? nextItems.length));
                setPage(targetPage);
                setItems((prev) => {
                    if (!append) return nextItems;
                    const seen = new Set(prev.map((row) => row.id));
                    const merged = [...prev];
                    for (const row of nextItems) {
                        if (!seen.has(row.id)) {
                            seen.add(row.id);
                            merged.push(row);
                        }
                    }
                    return merged;
                });
                return res;
            } catch (err) {
                if (seq === requestSeqRef.current) setError(err);
                return null;
            } finally {
                if (seq === requestSeqRef.current) {
                    setLoading(false);
                    setLoadingMore(false);
                }
            }
        },
        [size, sortParam, inventoryItemType, used, normalizedName]
    );

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchPage(0, { append: false });
    }, [filterKey, fetchPage]);

    const loadMore = useCallback(() => {
        if (loading || loadingMore) return;
        fetchPage(page + 1, { append: true });
    }, [fetchPage, loading, loadingMore, page]);

    const reload = useCallback(() => {
        const keepCount = Math.max(size, (page + 1) * size);
        return fetchPage(0, { append: false, customSize: keepCount });
    }, [fetchPage, page, size]);

    return {
        items,
        totalElements,
        hasMore: items.length < totalElements,
        loading,
        loadingMore,
        error,
        loadMore,
        reload,
    };
}

/**
 * The three actions an inventory row offers (`equip`, `unequip`, `use`).
 * Returns the updated item entry on success (or `true` for unequip) and `null` on failure.
 */
export function useInventoryActions(reload, { onCreditPackUsed } = {}) {
    const [pendingId, setPendingId] = useState(null);
    const [actionError, setActionError] = useState(null);

    const run = useCallback(
        async (row, action) => {
            setPendingId(row.id);
            setActionError(null);
            try {
                const raw = await action(row);
                const result = raw ? unwrapData(raw) : true;
                if (reload) await reload();
                return result ?? true;
            } catch (error) {
                setActionError(error);
                return null;
            } finally {
                setPendingId(null);
            }
        },
        [reload]
    );

    const equip = useCallback((row) => run(row, (r) => inventoryApi.equip(r.id)), [run]);
    const use = useCallback(
        async (row) => {
            const res = await run(row, (r) => inventoryApi.useItem(r.id));
            if (res && row?.item?.type === 'CREDIT_PACK' && onCreditPackUsed) {
                await Promise.resolve(onCreditPackUsed(res)).catch(() => null);
            }
            return res;
        },
        [run, onCreditPackUsed]
    );
    const unequip = useCallback(
        (row) => run(row, (r) => inventoryApi.unequip(r.item?.type ?? r.type)),
        [run]
    );

    const toggleEquip = useCallback(
        (row) => (row.equipped ? unequip(row) : equip(row)),
        [equip, unequip]
    );

    return { equip, unequip, use, toggleEquip, pendingId, actionError };
}

const CHALLENGE_RULE_META_MAP = Object.freeze({
    SPEAKING_DAYS: {
        iconKey: 'mic',
        to: '/speaking',
        labelKey: 'challenges.ruleLabel.SPEAKING_DAYS',
        ctaKey: 'challenges.ruleCta.SPEAKING_DAYS',
    },
    VOCAB_REVIEWS: {
        iconKey: 'book',
        to: '/review',
        labelKey: 'challenges.ruleLabel.VOCAB_REVIEWS',
        ctaKey: 'challenges.ruleCta.VOCAB_REVIEWS',
    },
    STREAK_GOAL: {
        iconKey: 'flame',
        to: '/home',
        labelKey: 'challenges.ruleLabel.STREAK_GOAL',
        ctaKey: 'challenges.ruleCta.STREAK_GOAL',
    },
    LEARNING_COMPLETIONS: {
        iconKey: 'target',
        to: '/home',
        labelKey: 'challenges.ruleLabel.LEARNING_COMPLETIONS',
        ctaKey: 'challenges.ruleCta.LEARNING_COMPLETIONS',
    },
});

const CHALLENGE_RULE_FALLBACK = Object.freeze({
    iconKey: 'target',
    to: '/home',
    labelKey: 'challenges.ruleLabel.DEFAULT',
    ctaKey: 'challenges.ruleCta.DEFAULT',
});

export function getChallengeRuleMeta(ruleType) {
    return CHALLENGE_RULE_META_MAP[ruleType] ?? CHALLENGE_RULE_FALLBACK;
}

/** Incomplete challenges nearest completion lead; completed challenges settle calmly at the end. */
export function sortWeeklyChallenges(challenges) {
    if (!Array.isArray(challenges)) return [];
    return [...challenges].sort((a, b) => {
        const aDone = Boolean(a?.completed);
        const bDone = Boolean(b?.completed);
        if (aDone !== bDone) return aDone ? 1 : -1;
        const pctDiff = Number(b?.progressPercent ?? 0) - Number(a?.progressPercent ?? 0);
        if (pctDiff !== 0) return pctDiff;
        return Number(a?.remainingValue ?? 0) - Number(b?.remainingValue ?? 0);
    });
}

export function computeWeeklyChallengeSummary(challenges) {
    const ordered = sortWeeklyChallenges(challenges);
    let completedCount = 0;
    let earnedXp = 0;
    let totalXpAvailable = 0;
    for (const c of ordered) {
        const xp = Number(c?.rewardXp) || 0;
        totalXpAvailable += xp;
        if (c?.completed || c?.status === 'COMPLETED' || c?.status === 'REWARDED') {
            completedCount += 1;
            earnedXp += xp;
        }
    }
    const spotlight = ordered.find((c) => !c?.completed && c?.status !== 'COMPLETED' && c?.status !== 'REWARDED') ?? null;
    return {
        orderedChallenges: ordered,
        completedCount,
        earnedXp,
        totalXpAvailable,
        spotlight,
    };
}

export function useWeeklyChallenges() {
    const loader = useCallback(() => challengeApi.getCurrentWeekly().then(unwrapData), []);
    const { data, loading, error, reload } = useAsyncData(loader, 'weekly-challenges');

    const challenges = useMemo(() => data?.challenges ?? [], [data]);
    const summary = useMemo(() => computeWeeklyChallengeSummary(challenges), [challenges]);

    return {
        weekStart: data?.weekStart ?? null,
        weekEnd: data?.weekEnd ?? null,
        challenges,
        ...summary,
        loading,
        error,
        reload,
    };
}
