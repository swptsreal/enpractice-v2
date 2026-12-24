import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { vocabCurriculumApi } from '../../api';
import { readPage } from '../../api/envelope';
import { useAuth } from '../../contexts/AuthContext';
import { useRealtimeStomp } from '../../contexts/RealtimeStompContextCore';

function useSafeAuth() {
    try {
        return useAuth();
    } catch {
        return null;
    }
}

function useSafeRealtimeStomp() {
    try {
        return useRealtimeStomp();
    } catch {
        return null;
    }
}

const IN_PROGRESS_STATUSES = new Set(['PENDING', 'GENERATING', 'QUEUED', 'RUNNING']);
const POLL_INTERVAL_MS = 3000;
const MAX_POLL_PASSES = 20;

export const isPendingReading = (status) =>
    IN_PROGRESS_STATUSES.has(String(status ?? '').toUpperCase());

export const isFailedReading = (status) =>
    String(status ?? '').toUpperCase() === 'FAILED';

/**
 * Loads saved vocabulary reading passages with realtime STOMP push refresh
 * and a bounded 3-second polling fallback while any passage is PENDING.
 *
 * Lazily activates when `enabled` is true so switching into the Reading mode
 * never incurs wasted requests while the learner stays on MCQ quizzes.
 */
export function useVocabReadingList({ enabled = true, onReadyPush, onFailedPush } = {}) {
    const auth = useSafeAuth();
    const stomp = useSafeRealtimeStomp();

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(enabled);
    const [error, setError] = useState(null);

    const timerRef = useRef(null);
    const chainRef = useRef(0);
    const passesRef = useRef(0);
    const pollRef = useRef(null);
    const visibleIdRef = useRef(0);
    const dataIdRef = useRef(0);
    const onReadyRef = useRef(onReadyPush);
    const onFailedRef = useRef(onFailedPush);

    useEffect(() => {
        onReadyRef.current = onReadyPush;
        onFailedRef.current = onFailedPush;
    }, [onFailedPush, onReadyPush]);

    const clearPollTimer = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const fetchReadings = useCallback(async ({ silent = false } = {}) => {
        if (typeof vocabCurriculumApi?.listReadings !== 'function') {
            setLoading(false);
            return [];
        }
        const myVisible = silent ? visibleIdRef.current : ++visibleIdRef.current;
        const myData = ++dataIdRef.current;
        if (!silent) setLoading(true);
        try {
            const response = await vocabCurriculumApi.listReadings({ page: 0, size: 24 });
            const paged = readPage(response);
            if (myData !== dataIdRef.current) return paged.items;
            setItems(paged.items);
            setError(null);
            return paged.items;
        } catch (err) {
            if (myData === dataIdRef.current) setError(err);
            return [];
        } finally {
            if (myVisible === visibleIdRef.current) setLoading(false);
        }
    }, []);

    const schedulePoll = useCallback(
        async (myChain, { silent = true } = {}) => {
            const next = await fetchReadings({ silent });
            if (myChain !== chainRef.current) return;

            passesRef.current += 1;
            if (passesRef.current >= MAX_POLL_PASSES) return;

            if (next.some((item) => isPendingReading(item.status))) {
                clearPollTimer();
                timerRef.current = setTimeout(
                    () => pollRef.current?.(myChain, { silent: true }),
                    POLL_INTERVAL_MS
                );
            }
        },
        [clearPollTimer, fetchReadings]
    );

    useEffect(() => {
        pollRef.current = schedulePoll;
    }, [schedulePoll]);

    useEffect(() => {
        if (!enabled) {
            chainRef.current += 1;
            clearPollTimer();
            return undefined;
        }
        chainRef.current += 1;
        passesRef.current = 0;
        const myChain = chainRef.current;
        schedulePoll(myChain, { silent: true });
        return () => {
            chainRef.current += 1;
            clearPollTimer();
        };
    }, [clearPollTimer, enabled, schedulePoll]);

    const pollNow = useCallback(() => {
        clearPollTimer();
        chainRef.current += 1;
        passesRef.current = 0;
        const myChain = chainRef.current;
        schedulePoll(myChain, { silent: true });
    }, [clearPollTimer, schedulePoll]);

    const reload = useCallback(() => {
        clearPollTimer();
        chainRef.current += 1;
        passesRef.current = 0;
        const myChain = chainRef.current;
        return schedulePoll(myChain, { silent: false });
    }, [clearPollTimer, schedulePoll]);

    const userId = auth?.user?.id ?? null;
    const subscribe = stomp?.subscribe ?? null;

    useEffect(() => {
        if (!enabled || !subscribe || !userId) return undefined;
        return subscribe(`/topic/notifications/${userId}/new`, (message) => {
            try {
                const payload = JSON.parse(message.body);
                if (payload?.type === 'VOCABULARY_READING_READY') {
                    onReadyRef.current?.(payload);
                    pollNow();
                } else if (payload?.type === 'VOCABULARY_READING_FAILED') {
                    onFailedRef.current?.(payload);
                    pollNow();
                }
            } catch {
                // Ignore malformed push payloads
            }
        });
    }, [enabled, pollNow, subscribe, userId]);

    const visibleItems = useMemo(
        () => items.filter((item) => !isFailedReading(item.status)),
        [items]
    );

    return {
        items: visibleItems,
        loading,
        error,
        reload,
        pollNow,
    };
}
