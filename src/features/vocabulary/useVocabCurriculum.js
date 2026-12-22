import { useCallback, useEffect, useMemo, useState } from 'react';
import { vocabCurriculumApi } from '../../api';
import { readPage, unwrapData } from '../../api/envelope';
import { useAsyncData } from '../../hooks/useAsyncData';

export const VOCAB_NODE_STATES = {
    DONE: 'DONE',
    CURRENT: 'CURRENT',
    LOCKED: 'LOCKED',
};

export function toPathNodeState(lesson) {
    if (!lesson) return 'LOCKED';
    if (lesson.lessonType === 'CHECKPOINT' && lesson.state !== 'DONE') {
        return 'MILESTONE';
    }
    return lesson.state ?? 'LOCKED';
}

export const VOCAB_PATH_BATCH_SIZE = 5;

export function flattenTopicsToStream(topics = [], fallbackActiveTopic = null) {
    const sourceTopics =
        Array.isArray(topics) && topics.length > 0
            ? topics
            : fallbackActiveTopic
              ? [fallbackActiveTopic]
              : [];
    const out = [];
    for (const topic of sourceTopics) {
        const topicLessons = Array.isArray(topic?.lessons) ? topic.lessons : [];
        topicLessons.forEach((lesson, idx) => {
            out.push({
                ...lesson,
                globalIndex: out.length,
                topicId: topic.id,
                topicSlug: topic.slug,
                topicTitle: topic.title,
                topicCefrLevel: topic.cefrLevel,
                topicOrderIndex: topic.orderIndex,
                firstInTopic: idx === 0,
            });
        });
    }
    return out;
}

export function useVocabPath(trackId = null) {
    const key = trackId ? `vocab-path:${trackId}` : 'vocab-path:active';
    const loader = useCallback(
        () => vocabCurriculumApi.getPath(trackId, { offset: 0, limit: VOCAB_PATH_BATCH_SIZE }).then(unwrapData),
        [trackId]
    );
    const { data, loading, error, reload } = useAsyncData(loader, key);
    const [activatingId, setActivatingId] = useState(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [extraState, setExtraState] = useState({ trackKey: null, items: [], hasMore: null });
    const [localLimitState, setLocalLimitState] = useState({ trackKey: null, limit: VOCAB_PATH_BATCH_SIZE });

    const currentTrackKey = `${data?.track?.id ?? trackId ?? 'active'}:${data?.totalLessons ?? 0}`;
    const serverLessons = data?.lessons;
    const hasServerStream = Array.isArray(serverLessons);

    const legacyFlattened = useMemo(
        () => (hasServerStream ? [] : flattenTopicsToStream(data?.topics, data?.activeTopic)),
        [data?.activeTopic, data?.topics, hasServerStream]
    );

    const lessons = useMemo(() => {
        if (hasServerStream) {
            const base = serverLessons ?? [];
            const extras = extraState.trackKey === currentTrackKey ? extraState.items : [];
            if (!extras.length) return base;
            const seen = new Set(base.map((l) => l.id));
            return [...base, ...extras.filter((l) => !seen.has(l.id))];
        }
        const visibleLimit =
            localLimitState.trackKey === currentTrackKey ? localLimitState.limit : VOCAB_PATH_BATCH_SIZE;
        return legacyFlattened.slice(0, visibleLimit);
    }, [currentTrackKey, serverLessons, extraState, hasServerStream, legacyFlattened, localLimitState]);

    const totalLessons = hasServerStream
        ? Number(data?.totalLessons ?? lessons.length)
        : legacyFlattened.length;

    const hasMore = hasServerStream
        ? extraState.trackKey === currentTrackKey && extraState.hasMore !== null
            ? extraState.hasMore
            : Boolean(data?.hasMore) && lessons.length < totalLessons
        : lessons.length < legacyFlattened.length;

    const loadMore = useCallback(async () => {
        if (loadingMore || !hasMore) return;
        if (!hasServerStream) {
            setLocalLimitState((prev) => ({
                trackKey: currentTrackKey,
                limit:
                    (prev.trackKey === currentTrackKey ? prev.limit : VOCAB_PATH_BATCH_SIZE) +
                    VOCAB_PATH_BATCH_SIZE,
            }));
            return;
        }
        setLoadingMore(true);
        try {
            const nextRes = await vocabCurriculumApi
                .getPath(trackId ?? data?.track?.id ?? null, {
                    offset: lessons.length,
                    limit: VOCAB_PATH_BATCH_SIZE,
                })
                .then(unwrapData);
            const incoming = Array.isArray(nextRes?.lessons) ? nextRes.lessons : [];
            setExtraState((prev) => {
                const existing = prev.trackKey === currentTrackKey ? prev.items : [];
                const seen = new Set(existing.map((l) => l.id));
                return {
                    trackKey: currentTrackKey,
                    items: [...existing, ...incoming.filter((l) => !seen.has(l.id))],
                    hasMore: Boolean(nextRes?.hasMore) && incoming.length > 0,
                };
            });
        } finally {
            setLoadingMore(false);
        }
    }, [currentTrackKey, data?.track?.id, hasMore, hasServerStream, lessons.length, loadingMore, trackId]);

    const activateTrack = useCallback(
        async (nextTrackId) => {
            setActivatingId(nextTrackId);
            try {
                await vocabCurriculumApi.activateTrack(nextTrackId);
                setExtraState({ trackKey: null, items: [], hasMore: null });
                setLocalLimitState({ trackKey: null, limit: VOCAB_PATH_BATCH_SIZE });
                reload();
            } finally {
                setActivatingId(null);
            }
        },
        [reload]
    );

    return {
        path: data ?? null,
        lessons,
        totalLessons,
        hasMore,
        loadingMore,
        loadMore,
        loading,
        error,
        reload,
        activateTrack,
        activatingId,
    };
}

export function useVocabTopics(query = {}) {
    const params = useMemo(
        () => ({
            page: query.page ?? 0,
            size: query.size ?? 60,
            ...(query.trackSlug ? { trackSlug: query.trackSlug } : {}),
            ...(query.cefrLevel ? { cefrLevel: query.cefrLevel } : {}),
            ...(query.status ? { status: query.status } : {}),
            ...(query.keyword ? { keyword: query.keyword } : {}),
        }),
        [query.page, query.size, query.trackSlug, query.cefrLevel, query.status, query.keyword]
    );
    const key = JSON.stringify(params);
    const loader = useCallback(
        () => vocabCurriculumApi.listTopics(params).then(readPage),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [key]
    );
    const { data, loading, error, reload } = useAsyncData(loader, key);

    return {
        items: data?.items ?? [],
        totalElements: data?.totalElements ?? 0,
        totalPages: data?.totalPages ?? 0,
        page: data?.page ?? 0,
        loading,
        error,
        reload,
    };
}

export function useVocabTracks() {
    const loader = useCallback(() => vocabCurriculumApi.getTracks().then(unwrapData), []);
    const { data, loading, error, reload } = useAsyncData(loader, 'vocab-tracks');
    return {
        tracks: Array.isArray(data) ? data : [],
        loading,
        error,
        reload,
    };
}

export function useVocabTopicDetail(slug) {
    const key = `vocab-topic:${slug ?? ''}`;
    const loader = useCallback(
        () => vocabCurriculumApi.getTopicDetail(slug).then(unwrapData),
        [slug]
    );
    const { data, loading, error, reload } = useAsyncData(loader, key);
    const [savingWordId, setSavingWordId] = useState(null);
    const [savedMap, setSavedMap] = useState({});

    const saveWord = useCallback(
        async (wordId) => {
            setSavingWordId(wordId);
            try {
                const res = await vocabCurriculumApi.saveTopicWord(slug, wordId).then(unwrapData);
                setSavedMap((prev) => ({ ...prev, [wordId]: res?.id ?? true }));
                return res;
            } finally {
                setSavingWordId(null);
            }
        },
        [slug]
    );

    const topic = useMemo(() => {
        if (!data) return null;
        return {
            ...data,
            words: (data.words ?? []).map((w) =>
                savedMap[w.id]
                    ? {
                          ...w,
                          savedInDictionary: true,
                          masteryStatus: w.masteryStatus === 'NEW' ? 'LEARNING' : w.masteryStatus,
                      }
                    : w
            ),
        };
    }, [data, savedMap]);

    return {
        topic,
        loading,
        error,
        reload,
        saveWord,
        savingWordId,
    };
}

/**
 * Fetches 3-4 recently learned curriculum words to suggest during Writing/Speaking practice.
 * Fails silently to [] so an optional hint strip can never block a timed practice screen.
 */
export function useVocabUsageHints(topicHint = '', limit = 3) {
    const [hints, setHints] = useState([]);

    useEffect(() => {
        let cancelled = false;
        let request;
        try {
            request = vocabCurriculumApi?.getWritingSpeakingHints?.({
                topic: topicHint || undefined,
                limit,
            });
        } catch {
            return undefined;
        }
        if (!request || typeof request.then !== 'function') return undefined;
        request
            .then(unwrapData)
            .then((res) => {
                if (!cancelled && Array.isArray(res)) {
                    setHints(res);
                }
            })
            .catch(() => {
                if (!cancelled) setHints([]);
            });
        return () => {
            cancelled = true;
        };
    }, [topicHint, limit]);

    return hints;
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks whether a target vocabulary word (or its regular inflection/plural) appears in the
 * learner's written essay or live spoken transcript.
 */
export function isWordUsedInText(word, text) {
    if (!word || !text) return false;
    const clean = String(word).trim();
    if (!clean) return false;
    const pattern = new RegExp(`\\b${escapeRegex(clean)}(?:s|es|ed|d|ing)?\\b`, 'i');
    return pattern.test(text);
}

/**
 * Builds the flat ordered micro-loop step sequence for a vocabulary lesson:
 *   Group 0 intro cards (3 words) -> Group 0 drills -> Group 1 intro cards -> Group 1 drills ...
 * For CHECKPOINT (or quick practice with no intro cards), returns the drill steps directly.
 */
export function buildMicroLoopSteps(words = [], questions = []) {
    if (!words.length) {
        return questions.map((q) => ({ kind: 'DRILL', question: q }));
    }
    const GROUP_SIZE = 3;
    const steps = [];
    const totalGroups = Math.ceil(words.length / GROUP_SIZE);
    for (let g = 0; g < totalGroups; g += 1) {
        const groupWords = words.slice(g * GROUP_SIZE, (g + 1) * GROUP_SIZE);
        groupWords.forEach((word, idx) => {
            steps.push({
                kind: 'INTRO',
                word,
                groupIndex: g,
                wordInGroup: idx + 1,
                groupSize: groupWords.length,
                totalGroups,
            });
        });
        const groupQuestions = questions.filter((q) => (q.groupIndex ?? 0) === g);
        groupQuestions.forEach((question) => {
            steps.push({
                kind: 'DRILL',
                question,
                groupIndex: g,
                totalGroups,
            });
        });
    }
    return steps;
}
