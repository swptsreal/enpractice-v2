import { useCallback, useEffect, useState } from 'react';
import { ieltsPathApi } from '../../api';
import { unwrapData } from '../../api/envelope';

export const IELTS_NODE_STATES = Object.freeze({
    DONE: 'DONE',
    CURRENT: 'CURRENT',
    OPEN: 'OPEN',
    LOCKED: 'LOCKED',
    MILESTONE: 'MILESTONE',
});

export function formatBandRange(min, max) {
    const a = Number(min);
    const b = Number(max);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return '';
    return `${a.toFixed(1)} → ${b.toFixed(1)}`;
}

export function formatBandRangeDash(min, max) {
    const a = Number(min);
    const b = Number(max);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return '';
    return `${a.toFixed(1)}–${b.toFixed(1)}`;
}

export function isIeltsNodeClickable(node) {
    if (!node) return false;
    return node.state !== IELTS_NODE_STATES.LOCKED;
}

export function useIeltsPathActive(initialTrackId = null) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activatingId, setActivatingId] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    useEffect(() => {
        let cancelled = false;
        async function run() {
            setLoading(true);
            setError(null);
            try {
                const res = await ieltsPathApi.getActivePath(initialTrackId || undefined);
                if (!cancelled) setData(unwrapData(res));
            } catch (err) {
                if (!cancelled) setError(err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        run();
        return () => {
            cancelled = true;
        };
    }, [initialTrackId, reloadTick]);

    const reload = useCallback(() => setReloadTick((n) => n + 1), []);

    const activateTrack = useCallback(async (trackId) => {
        setActivatingId(trackId);
        try {
            const res = await ieltsPathApi.activateTrack(trackId);
            const next = unwrapData(res);
            setData(next);
            return next;
        } finally {
            setActivatingId(null);
        }
    }, []);

    return {
        data,
        loading,
        error,
        reload,
        activateTrack,
        activatingId,
    };
}

export function useIeltsStrategyLesson(lessonId, nodeId = null) {
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(Boolean(lessonId));
    const [error, setError] = useState(null);
    const [completing, setCompleting] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);

    useEffect(() => {
        let cancelled = false;
        async function run() {
            if (!lessonId) {
                setLoading(false);
                return;
            }
            setLoading(true);
            setError(null);
            try {
                const res = await ieltsPathApi.getStrategyLesson(lessonId, nodeId || undefined);
                if (!cancelled) setLesson(unwrapData(res));
            } catch (err) {
                if (!cancelled) setError(err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        run();
        return () => {
            cancelled = true;
        };
    }, [lessonId, nodeId, reloadTick]);

    const reload = useCallback(() => setReloadTick((n) => n + 1), []);

    const complete = useCallback(
        async ({ quickCheckCorrect = 1, quickCheckTotal = 1, durationSeconds = 60 } = {}) => {
            setCompleting(true);
            try {
                const res = await ieltsPathApi.completeStrategyLesson(lessonId, {
                    nodeId: lesson?.nodeId ?? nodeId ?? null,
                    quickCheckCorrect,
                    quickCheckTotal,
                    durationSeconds,
                });
                const payload = unwrapData(res);
                setLesson((prev) =>
                    prev
                        ? {
                              ...prev,
                              completed: true,
                              nextNode: payload?.nextNode ?? prev.nextNode,
                          }
                        : prev
                );
                return payload;
            } finally {
                setCompleting(false);
            }
        },
        [lessonId, lesson?.nodeId, nodeId]
    );

    return {
        lesson,
        loading,
        error,
        reload,
        complete,
        completing,
    };
}

export function useIeltsDiagnosticResult(attemptId) {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(Boolean(attemptId));
    const [error, setError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    useEffect(() => {
        let cancelled = false;
        async function run() {
            if (!attemptId) {
                setLoading(false);
                return;
            }
            setLoading(true);
            setError(null);
            try {
                const res = await ieltsPathApi.getDiagnosticResult(attemptId);
                if (!cancelled) setResult(unwrapData(res));
            } catch (err) {
                if (!cancelled) setError(err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        run();
        return () => {
            cancelled = true;
        };
    }, [attemptId, reloadTick]);

    const reload = useCallback(() => setReloadTick((n) => n + 1), []);

    return { result, loading, error, reload };
}

export function useIeltsReadiness(trackId = null) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    useEffect(() => {
        let cancelled = false;
        async function run() {
            setLoading(true);
            setError(null);
            try {
                const res = await ieltsPathApi.getReadiness(trackId || undefined);
                if (!cancelled) setData(unwrapData(res));
            } catch (err) {
                if (!cancelled) setError(err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        run();
        return () => {
            cancelled = true;
        };
    }, [trackId, reloadTick]);

    const reload = useCallback(() => setReloadTick((n) => n + 1), []);

    return { data, loading, error, reload };
}
