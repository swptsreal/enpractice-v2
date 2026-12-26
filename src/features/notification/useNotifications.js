import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { notificationApi } from '../../api';
import { unwrapData, readPage } from '../../api/envelope';
import { useAsyncData } from '../../hooks/useAsyncData';
import {
    mergeNotificationItem,
    countUnread,
    matchesNotificationCategory,
} from './notificationFormatters';
import { NOTIFICATION_PAGE_SIZE } from './notificationConstants';

function readUnreadNumber(raw) {
    if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, raw);
    const val = raw?.unreadCount ?? raw?.count;
    return typeof val === 'number' && Number.isFinite(val) ? Math.max(0, val) : 0;
}

/**
 * Append-style paginated notification inbox feed (`GET /notifications?page&size&isRead`).
 *
 * - Supports the 4-pill filter (`ALL` | `UNREAD` | `LEARNING` | `SYSTEM`); `UNREAD` passes
 *   `isRead: false` directly to the server so unread items beyond page 0 still surface.
 * - Read and delete mutations are optimistic and revert cleanly on failure.
 * - Tracks both the server's total unread count and optimistic deltas so the header
 *   subtitle and "Chưa đọc (N)" pill stay accurate across pagination.
 */
export function useNotifications({ size = NOTIFICATION_PAGE_SIZE, filter = 'ALL' } = {}) {
    const [rawItems, setRawItems] = useState([]);
    const [page, setPage] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [serverUnreadCount, setServerUnreadCount] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    const [overrides, setOverrides] = useState({});
    const [pushed, setPushed] = useState([]);
    const [busyId, setBusyId] = useState(null);
    const [actionError, setActionError] = useState(null);
    const seqRef = useRef(0);

    const isReadParam = filter === 'UNREAD' ? false : undefined;

    useEffect(() => {
        const seq = ++seqRef.current;
        let cancelled = false;

        const listPromise = notificationApi
            .getNotifications(isReadParam === false ? { page: 0, size, isRead: false } : { page: 0, size })
            .then(readPage);
        const unreadPromise = notificationApi
            .getUnreadCount()
            .then(unwrapData)
            .then(readUnreadNumber)
            .catch(() => null);

        Promise.all([listPromise, unreadPromise])
            .then(([pageData, unreadVal]) => {
                if (cancelled || seq !== seqRef.current) return;
                const nextItems = pageData.items ?? [];
                setRawItems(nextItems);
                setPage(pageData.page ?? 0);
                setTotalElements(pageData.totalElements ?? nextItems.length);
                setTotalPages(pageData.totalPages ?? (nextItems.length > 0 ? 1 : 0));
                if (unreadVal !== null) setServerUnreadCount(unreadVal);
                setOverrides({});
                setError(null);
            })
            .catch((err) => {
                if (cancelled || seq !== seqRef.current) return;
                setError(err);
            })
            .finally(() => {
                if (!cancelled && seq === seqRef.current) {
                    setLoading(false);
                    setLoadingMore(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [isReadParam, reloadTick, size]);

    const mergedItems = useMemo(() => {
        const applied = rawItems.map((item) =>
            overrides[item.id] ? { ...item, ...overrides[item.id] } : item
        );
        const withPushed = pushed.reduce(
            (acc, item) => mergeNotificationItem(acc, item, Math.max(acc.length, size)),
            applied
        );
        return withPushed.filter((item) => !item.__hidden);
    }, [overrides, pushed, rawItems, size]);

    const items = useMemo(
        () => mergedItems.filter((item) => matchesNotificationCategory(item, filter)),
        [filter, mergedItems]
    );

    const visibleUnreadCount = useMemo(() => countUnread(mergedItems), [mergedItems]);
    const unreadCount = Math.max(serverUnreadCount ?? 0, visibleUnreadCount);

    const reload = useCallback(() => {
        setLoading(true);
        setError(null);
        setReloadTick((n) => n + 1);
    }, []);

    const loadMore = useCallback(async () => {
        if (loading || loadingMore) return;
        const seq = ++seqRef.current;
        const nextPage = page + 1;
        setLoadingMore(true);
        setError(null);
        try {
            const params =
                isReadParam === false
                    ? { page: nextPage, size, isRead: false }
                    : { page: nextPage, size };
            const res = await notificationApi.getNotifications(params).then(readPage);
            if (seq !== seqRef.current) return;
            const nextItems = res.items ?? [];
            setRawItems((prev) => {
                const seen = new Set(prev.map((entry) => entry.id));
                return [...prev, ...nextItems.filter((entry) => !seen.has(entry.id))];
            });
            setPage(res.page ?? nextPage);
            setTotalElements(res.totalElements ?? nextItems.length);
            setTotalPages(res.totalPages ?? (nextItems.length > 0 ? 1 : 0));
        } catch (err) {
            if (seq !== seqRef.current) return;
            setError(err);
        } finally {
            if (seq === seqRef.current) {
                setLoadingMore(false);
            }
        }
    }, [isReadParam, loading, loadingMore, page, size]);

    const markRead = useCallback(
        async (id) => {
            const target = mergedItems.find((item) => item.id === id);
            const wasUnread = Boolean(target && !target.isRead);
            setBusyId(id);
            setActionError(null);
            setOverrides((current) => ({ ...current, [id]: { isRead: true } }));
            if (wasUnread) {
                setServerUnreadCount((c) => (c != null ? Math.max(0, c - 1) : c));
            }
            try {
                await notificationApi.markAsRead(id);
                return true;
            } catch (err) {
                setOverrides((current) => {
                    const next = { ...current };
                    delete next[id];
                    return next;
                });
                if (wasUnread) {
                    setServerUnreadCount((c) => (c != null ? c + 1 : c));
                }
                setActionError(err);
                return false;
            } finally {
                setBusyId(null);
            }
        },
        [mergedItems]
    );

    const markAllRead = useCallback(async () => {
        setBusyId('__all__');
        setActionError(null);
        const snapshot = overrides;
        const prevUnread = serverUnreadCount;
        const optimistic = {};
        for (const item of rawItems) optimistic[item.id] = { isRead: true };
        setOverrides(optimistic);
        setServerUnreadCount(0);
        try {
            await notificationApi.markAllAsRead();
            setReloadTick((n) => n + 1);
            return true;
        } catch (err) {
            setOverrides(snapshot);
            setServerUnreadCount(prevUnread);
            setActionError(err);
            return false;
        } finally {
            setBusyId(null);
        }
    }, [overrides, rawItems, serverUnreadCount]);

    const remove = useCallback(
        async (id) => {
            const target = mergedItems.find((item) => item.id === id);
            const wasUnread = Boolean(target && !target.isRead);
            setBusyId(id);
            setActionError(null);

            const fromPush = pushed.find((item) => item.id === id) ?? null;

            setOverrides((current) => ({ ...current, [id]: { __hidden: true } }));
            setPushed((current) => current.filter((item) => item.id !== id));
            if (wasUnread) {
                setServerUnreadCount((c) => (c != null ? Math.max(0, c - 1) : c));
            }

            try {
                await notificationApi.deleteNotification(id);
                setTotalElements((n) => Math.max(0, n - 1));
                return true;
            } catch (err) {
                setOverrides((current) => {
                    const next = { ...current };
                    delete next[id];
                    return next;
                });
                if (fromPush) setPushed((current) => mergeNotificationItem(current, fromPush));
                if (wasUnread) {
                    setServerUnreadCount((c) => (c != null ? c + 1 : c));
                }
                setActionError(err);
                return false;
            } finally {
                setBusyId(null);
            }
        },
        [mergedItems, pushed]
    );

    const hasMore = rawItems.length < totalElements && page + 1 < Math.max(totalPages, 1);

    return {
        items,
        loadedCount: rawItems.length,
        totalElements,
        unreadCount,
        loading,
        loadingMore,
        hasMore,
        error,
        busyId,
        actionError,
        markRead,
        markAllRead,
        remove,
        loadMore,
        push: (item) => {
            setPushed((current) => mergeNotificationItem(current, item));
            if (item && !item.isRead) {
                setServerUnreadCount((c) => (c != null ? c + 1 : 1));
            }
        },
        reload,
    };
}

/**
 * The unread badge count for the shell bell.
 */
export function useUnreadCount() {
    const loader = useCallback(() => notificationApi.getUnreadCount().then(unwrapData), []);
    const { data, loading, error, reload } = useAsyncData(loader, 'notifications-unread-count');
    return {
        count: readUnreadNumber(data),
        loading,
        error,
        reload,
    };
}
