import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    Check,
    ChevronDown,
    Lock,
    RotateCcw,
    Search,
    Sparkles,
    Trophy,
} from 'lucide-react';
import { vocabCurriculumApi } from '../../api';
import { unwrapData } from '../../api/envelope';
import { Card } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, ProgressBar } from '../../components/ui/Primitives';
import { PathNode } from '../../components/ui/PathNode';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Lexi } from '../../components/mascot/Lexi';
import { cn } from '../../lib/cn';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import {
    toPathNodeState,
    useVocabPath,
    VOCAB_NODE_STATES,
    VOCAB_PATH_BATCH_SIZE,
} from '../../features/vocabulary/useVocabCurriculum';

/**
 * Vocabulary Path tab inside `/path?tab=vocabulary` (mockup `06b-vocabulary-path.html`).
 *
 * Continuous alternating 2-sided lesson chain spanning ALL topics in the active Track:
 *   - Loads 5 lessons per batch, auto-loading the next 5 on scroll (IntersectionObserver)
 *     plus an explicit fallback button.
 *   - Lessons inside a topic connect via a simple vertical bar; topic transitions are
 *     marked by a clean 2px horizontal divider with the clickable topic tag beside it.
 *   - Tapping any node opens the inline contextual action card directly beneath it.
 */
export function VocabularyPathPanel({ switcher }) {
    const { t } = useTranslation();
    const {
        path,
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
    } = useVocabPath();
    const [pickerOpen, setPickerOpen] = useState(false);
    const [selectedLessonId, setSelectedLessonId] = useState(null);
    const [placementStatus, setPlacementStatus] = useState(() =>
        typeof vocabCurriculumApi.getLatestPlacement === 'function' ? 'loading' : 'done'
    );
    const sentinelRef = useRef(null);

    useEffect(() => {
        let cancelled = false;
        if (typeof vocabCurriculumApi.getLatestPlacement !== 'function') {
            return undefined;
        }
        vocabCurriculumApi
            .getLatestPlacement()
            .then((res) => {
                if (cancelled) return;
                const latest = unwrapData(res);
                setPlacementStatus(latest ? 'done' : 'none');
            })
            .catch(() => {
                if (!cancelled) setPlacementStatus('done');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const track = path?.track ?? null;
    const tracks = path?.tracks ?? [];

    const currentLesson =
        lessons.find((lesson) => lesson.state === VOCAB_NODE_STATES.CURRENT) ?? lessons[0] ?? null;
    const selectedLesson =
        lessons.find((lesson) => lesson.id === selectedLessonId) ?? currentLesson;

    const headerSubtitle = track
        ? `${track.title} · ${t('vocabCurriculum.trackProgressMeta', {
              done: track.completedLessons,
              total: track.totalLessons,
          })}`
        : null;
    useSetPageHeaderSubtitle(headerSubtitle);

    useEffect(() => {
        const node = sentinelRef.current;
        if (!node || !hasMore || loadingMore || typeof IntersectionObserver === 'undefined') {
            return undefined;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    loadMore();
                }
            },
            { rootMargin: '180px 0px' }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [hasMore, loadingMore, loadMore]);

    async function handleSelectTrack(nextTrackId) {
        if (nextTrackId === track?.id) {
            setPickerOpen(false);
            return;
        }
        await activateTrack(nextTrackId);
        setSelectedLessonId(null);
        setPickerOpen(false);
    }

    function renderActionCard(lesson) {
        const topicHref = lesson.topicSlug ? `/vocabulary/topics/${lesson.topicSlug}` : '/vocabulary/topics';
        const topicPrefix = lesson.topicTitle ? `${lesson.topicTitle} · ` : '';

        return (
            <div className="mt-3.5 w-full max-w-[480px]">
                <Card
                    level="raised"
                    padding="md"
                    className="border-[var(--teal)]"
                    aria-live="polite"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <strong className="t-h3 block">{lesson.title}</strong>
                            <span className="t-micro muted block">
                                {lesson.state === VOCAB_NODE_STATES.LOCKED
                                    ? lesson.lessonType === 'CHECKPOINT'
                                        ? t('vocabCurriculum.checkpointRule', { threshold: 80 })
                                        : `${topicPrefix}${t('vocabCurriculum.lockedHint')}`
                                    : lesson.state === VOCAB_NODE_STATES.DONE
                                      ? `${topicPrefix}${t('vocabCurriculum.doneShort', {
                                            accuracy: lesson.bestAccuracy ?? 100,
                                        })}`
                                      : `${topicPrefix}${t('vocabCurriculum.lessonMetaXp', {
                                            words: lesson.wordCount,
                                            minutes: lesson.estimatedMinutes,
                                            xp: lesson.xpReward,
                                        })}`}
                            </span>
                        </div>
                        {lesson.state === VOCAB_NODE_STATES.DONE ? (
                            <Chip tone="correct" icon={Check}>
                                {t('vocabCurriculum.doneChip')}
                            </Chip>
                        ) : lesson.state === VOCAB_NODE_STATES.LOCKED ? (
                            lesson.lessonType === 'CHECKPOINT' ? (
                                <Chip tone="amber" icon={Trophy}>
                                    {t('vocabCurriculum.milestoneChip')}
                                </Chip>
                            ) : (
                                <Chip tone="neutral" icon={Lock}>
                                    {t('vocabCurriculum.lockedChip')}
                                </Chip>
                            )
                        ) : (
                            <Chip tone="teal">{t('vocabCurriculum.freeBadge')}</Chip>
                        )}
                    </div>

                    <div className="mt-3">
                        {lesson.state === VOCAB_NODE_STATES.CURRENT ? (
                            <ButtonLink
                                to={`/vocabulary/lessons/${lesson.id}`}
                                variant="primary"
                                size="lg"
                                block
                            >
                                {t('vocabCurriculum.startLesson')}
                                <ArrowRight size={18} aria-hidden="true" />
                            </ButtonLink>
                        ) : lesson.state === VOCAB_NODE_STATES.DONE ? (
                            <ButtonLink
                                to={`/vocabulary/lessons/${lesson.id}`}
                                variant="ghost"
                                block
                            >
                                <RotateCcw size={16} aria-hidden="true" />
                                {t('vocabCurriculum.replayLesson')}
                            </ButtonLink>
                        ) : lesson.lessonType === 'CHECKPOINT' ? (
                            <ButtonLink
                                to={topicHref}
                                variant="ghost"
                                size="sm"
                                block
                            >
                                {t('vocabCurriculum.previewTopicWords')}
                            </ButtonLink>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {currentLesson && currentLesson.state === VOCAB_NODE_STATES.CURRENT ? (
                                    <ButtonLink
                                        to={`/vocabulary/lessons/${currentLesson.id}`}
                                        variant="primary"
                                        size="sm"
                                        className="flex-1"
                                    >
                                        {t('vocabCurriculum.doCurrentLesson')}
                                    </ButtonLink>
                                ) : null}
                                <ButtonLink to={topicHref} variant="ghost" size="sm">
                                    {t('vocabCurriculum.viewWords')}
                                </ButtonLink>
                            </div>
                        )}
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <AsyncBoundary
            loading={loading}
            error={error}
            onRetry={reload}
            isEmpty={!loading && !error && (!track || lessons.length === 0)}
            emptyTitle={t('vocabCurriculum.emptyPathTitle')}
            emptyBody={t('vocabCurriculum.emptyPathBody')}
        >
            {track && lessons.length > 0 ? (
                <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
                    {/* Compact top bar: Multi-Path pills + collapsible Track picker + Topics shortcut */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        {switcher}
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                aria-expanded={pickerOpen}
                                onClick={() => setPickerOpen((open) => !open)}
                            >
                                <span>{track.title}</span>
                                <ChevronDown size={14} aria-hidden="true" />
                            </Button>
                            <ButtonLink
                                to="/vocabulary/topics"
                                variant="ghost"
                                size="sm"
                                aria-label={t('vocabCurriculum.topicsShortcut')}
                            >
                                <Search size={16} aria-hidden="true" />
                                <span className="hidden lg:inline">{t('vocabCurriculum.topicsShortcut')}</span>
                            </ButtonLink>
                        </div>
                    </div>

                    {pickerOpen ? (
                        <Card level="raised" padding="md" aria-label={t('vocabCurriculum.tracksTitle')}>
                            <div className="mb-2.5 flex items-center justify-between gap-2">
                                <strong className="t-label">{t('vocabCurriculum.tracksTitle')}</strong>
                                <span className="t-micro muted">{t('vocabCurriculum.tracksKeepProgress')}</span>
                            </div>
                            <div className="flex flex-col gap-2">
                                {tracks.map((item) => {
                                    const pct =
                                        item.totalLessons > 0
                                            ? Math.round((item.completedLessons / item.totalLessons) * 100)
                                            : 0;
                                    const isCurrent = item.id === track.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            disabled={activatingId === item.id}
                                            onClick={() => handleSelectTrack(item.id)}
                                            className={cn(
                                                'flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--r-control)] border-2 px-3.5 py-3 text-left transition-colors',
                                                isCurrent
                                                    ? 'border-[var(--teal)] bg-[var(--teal-soft)]'
                                                    : 'border-transparent bg-[var(--surface-alt)] hover:border-[var(--border-strong)]'
                                            )}
                                        >
                                            <span className="min-w-0 flex-1">
                                                <span className="flex flex-wrap items-center gap-2">
                                                    <strong className="t-label">{item.title}</strong>
                                                    <Chip tone="teal">
                                                        {item.cefrMin}–{item.cefrMax}
                                                    </Chip>
                                                </span>
                                                <span className="mt-1.5 block max-w-[140px]">
                                                    <ProgressBar
                                                        value={pct}
                                                        tone={isCurrent ? 'amber' : 'teal'}
                                                        thin
                                                        label={`${item.title} ${pct}%`}
                                                    />
                                                </span>
                                            </span>
                                            <span className="t-micro muted font-mono tabular-nums">
                                                {item.completedLessons}/{item.totalLessons}
                                            </span>
                                            {isCurrent ? (
                                                <Check size={18} className="text-[var(--teal)]" aria-hidden="true" />
                                            ) : null}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="mt-2.5 border-t-2 border-[var(--border)] pt-2.5">
                                <ButtonLink to="/vocabulary/placement" variant="ghost" size="sm" block>
                                    <Sparkles size={15} aria-hidden="true" />
                                    {t('vocabCurriculum.placementRetakeInPicker')}
                                </ButtonLink>
                            </div>
                        </Card>
                    ) : null}

                    {placementStatus === 'none' ? (
                        <Card
                            level="flat"
                            journal
                            padding="md"
                            aria-label={t('vocabCurriculum.placementBannerAria')}
                        >
                            <div className="flex flex-wrap items-center gap-3">
                                <Lexi mood="reading" size="xs" />
                                <div className="min-w-[180px] flex-1">
                                    <strong className="t-label block">
                                        {t('vocabCurriculum.placementBannerTitle')}
                                    </strong>
                                    <span className="t-micro muted block">
                                        {t('vocabCurriculum.placementBannerSubtitle')}
                                    </span>
                                </div>
                                <ButtonLink to="/vocabulary/placement" variant="primary" size="sm">
                                    {t('vocabCurriculum.placementBannerCta')}
                                    <ArrowRight size={15} aria-hidden="true" />
                                </ButtonLink>
                            </div>
                        </Card>
                    ) : null}

                    {/* Continuous alternating 2-sided node chain across all topics in the Track */}
                    <ol className="mt-2 flex list-none flex-col items-center">
                        {lessons.map((lesson, index) => {
                            const prev = index > 0 ? lessons[index - 1] : null;
                            const isTopicBoundary =
                                index === 0 ||
                                Boolean(lesson.firstInTopic) ||
                                (prev && prev.topicId && lesson.topicId && prev.topicId !== lesson.topicId);
                            const toRight = index % 2 === 1;
                            const isCurrent = lesson.state === VOCAB_NODE_STATES.CURRENT;
                            const isSelected = selectedLesson?.id === lesson.id;
                            const metaText =
                                lesson.state === VOCAB_NODE_STATES.DONE
                                    ? t('vocabCurriculum.doneShort', { accuracy: lesson.bestAccuracy ?? 100 })
                                    : lesson.lessonType === 'CHECKPOINT'
                                      ? t('vocabCurriculum.checkpointShort', { threshold: 80 })
                                      : lesson.state === VOCAB_NODE_STATES.LOCKED
                                        ? t('vocabCurriculum.lockedHint')
                                        : t('vocabCurriculum.lessonMetaShort', {
                                              words: lesson.wordCount,
                                              minutes: lesson.estimatedMinutes,
                                          });

                            return (
                                <li key={lesson.id} className="flex w-full flex-col items-center">
                                    {isTopicBoundary && lesson.topicTitle ? (
                                        <div
                                            className={cn(
                                                'flex w-full max-w-[520px] items-center gap-3',
                                                index === 0 ? 'mb-4 mt-1' : 'mb-4 mt-6'
                                            )}
                                            aria-label={t('vocabCurriculum.pathTopicDividerAria', {
                                                title: lesson.topicTitle,
                                                cefr: lesson.topicCefrLevel ?? '',
                                            })}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="h-0.5 flex-1 rounded-[var(--r-chip)] bg-[var(--border-strong)]"
                                            />
                                            <Link
                                                to={
                                                    lesson.topicSlug
                                                        ? `/vocabulary/topics/${lesson.topicSlug}`
                                                        : '/vocabulary/topics'
                                                }
                                                className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--r-chip)] bg-[var(--skill-vocab-soft)] px-3 py-1 text-[var(--skill-vocab)] no-underline hover:brightness-[0.97]"
                                            >
                                                <span className="t-micro font-extrabold">{lesson.topicTitle}</span>
                                                {lesson.topicCefrLevel ? (
                                                    <span className="font-mono text-[0.72rem] font-bold opacity-85">
                                                        {lesson.topicCefrLevel}
                                                    </span>
                                                ) : null}
                                            </Link>
                                        </div>
                                    ) : index > 0 ? (
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'flight-trail h-[34px]',
                                                prev?.state === VOCAB_NODE_STATES.DONE && 'flight-trail--done'
                                            )}
                                        />
                                    ) : null}

                                    <div
                                        className={cn(
                                            'flex w-full max-w-[480px] items-center gap-4 max-[479px]:gap-3',
                                            toRight && 'flex-row-reverse text-right'
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                'rounded-full',
                                                isSelected &&
                                                    !isCurrent &&
                                                    'outline-3 outline-offset-4 outline-[var(--teal)]'
                                            )}
                                        >
                                            <PathNode
                                                state={toPathNodeState(lesson)}
                                                disabled={false}
                                                onClick={() => setSelectedLessonId(lesson.id)}
                                                label={`${lesson.title} — ${metaText}`}
                                            />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <strong className="t-label block">{lesson.title}</strong>
                                            <span className="t-micro muted block">{metaText}</span>
                                        </div>

                                        {isCurrent ? (
                                            <span className="shrink-0 max-[479px]:hidden">
                                                <Lexi mood="studyChill" size="sm" interactive />
                                            </span>
                                        ) : null}
                                    </div>

                                    {isSelected ? renderActionCard(lesson) : null}
                                </li>
                            );
                        })}
                    </ol>

                    {/* Incremental load-more trigger + IntersectionObserver sentinel */}
                    {hasMore ? (
                        <div
                            ref={sentinelRef}
                            className="mx-auto mt-3 flex w-full max-w-[480px] flex-col items-center gap-2.5 pt-3"
                        >
                            <span className="t-micro muted">
                                {t('vocabCurriculum.pathShowingCount', {
                                    loaded: lessons.length,
                                    total: totalLessons,
                                })}
                            </span>
                            <Button
                                variant="ghost"
                                size="sm"
                                disabled={loadingMore}
                                onClick={loadMore}
                            >
                                {loadingMore
                                    ? t('vocabCurriculum.loadingMoreLessons')
                                    : t('vocabCurriculum.loadMoreLessons', {
                                          count: Math.min(VOCAB_PATH_BATCH_SIZE, totalLessons - lessons.length),
                                      })}
                                <ChevronDown size={14} aria-hidden="true" />
                            </Button>
                        </div>
                    ) : null}
                </div>
            ) : null}
        </AsyncBoundary>
    );
}

export default VocabularyPathPanel;
