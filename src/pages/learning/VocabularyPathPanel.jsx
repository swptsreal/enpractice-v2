import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    BookOpen,
    Check,
    ChevronDown,
    Lock,
    RotateCcw,
    Search,
    Trophy,
} from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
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
} from '../../features/vocabulary/useVocabCurriculum';

/**
 * Vocabulary Path tab inside `/path?tab=vocabulary` (mockup `06b-vocabulary-path.html`).
 *
 * Keeps the exact alternating 2-sided visual language of `06-path` with a compact collapsible
 * track picker, minimal copy, and an inline contextual action card that updates when any node
 * is tapped.
 */
export function VocabularyPathPanel({ switcher }) {
    const { t } = useTranslation();
    const { path, loading, error, reload, activateTrack, activatingId } = useVocabPath();
    const [pickerOpen, setPickerOpen] = useState(false);
    const [selectedLessonId, setSelectedLessonId] = useState(null);

    const track = path?.track ?? null;
    const tracks = path?.tracks ?? [];
    const activeTopic = path?.activeTopic ?? null;
    const lessons = activeTopic?.lessons ?? [];
    const nextTopic = path?.nextTopic ?? null;

    const currentLesson =
        lessons.find((lesson) => lesson.state === VOCAB_NODE_STATES.CURRENT) ?? lessons[0] ?? null;
    const selectedLesson =
        lessons.find((lesson) => lesson.id === selectedLessonId) ?? currentLesson;

    useEffect(() => {
        if (!selectedLessonId && currentLesson?.id) {
            setSelectedLessonId(currentLesson.id);
        }
    }, [currentLesson?.id, selectedLessonId]);

    const headerSubtitle = track
        ? `${track.title} · ${t('vocabCurriculum.trackProgressMeta', {
              done: track.completedLessons,
              total: track.totalLessons,
          })}`
        : null;
    useSetPageHeaderSubtitle(headerSubtitle);

    const activeIndex = lessons.findIndex((l) => l.id === (currentLesson?.id ?? ''));
    const upperLessons = activeIndex >= 0 ? lessons.slice(0, activeIndex + 1) : lessons;
    const lowerLessons = activeIndex >= 0 ? lessons.slice(activeIndex + 1) : [];

    async function handleSelectTrack(nextTrackId) {
        if (nextTrackId === track?.id) {
            setPickerOpen(false);
            return;
        }
        await activateTrack(nextTrackId);
        setSelectedLessonId(null);
        setPickerOpen(false);
    }

    function renderNodeRow(lesson, index) {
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
                {index > 0 ? (
                    <span
                        aria-hidden="true"
                        className="h-[34px] w-1.5 rounded-full bg-[var(--border)]"
                    />
                ) : null}

                <div
                    className={cn(
                        'flex w-full max-w-[460px] items-center gap-4 max-[479px]:gap-3',
                        toRight && 'flex-row-reverse text-right'
                    )}
                >
                    <div
                        className={cn(
                            'rounded-full',
                            isSelected && !isCurrent && 'outline-3 outline-offset-4 outline-[var(--teal)]'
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
                            <Lexi mood="excited" size="sm" />
                        </span>
                    ) : null}
                </div>
            </li>
        );
    }

    return (
        <AsyncBoundary
            loading={loading}
            error={error}
            onRetry={reload}
            isEmpty={!loading && !error && (!track || !activeTopic)}
            emptyTitle={t('vocabCurriculum.emptyPathTitle')}
            emptyBody={t('vocabCurriculum.emptyPathBody')}
        >
            {track && activeTopic ? (
                <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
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
                        </Card>
                    ) : null}

                    {/* Current Topic Unit card: clean 06-path system surface */}
                    <Card level="edge" radius="hero" padding="xl">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Chip tone="amber">
                                        {t('vocabCurriculum.topicLabel', { index: activeTopic.orderIndex })}
                                    </Chip>
                                    <Chip tone="teal">{activeTopic.cefrLevel}</Chip>
                                </div>
                                <h2 className="t-display mt-2.5 text-[1.75rem]">{activeTopic.title}</h2>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="min-w-[140px]">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="t-micro muted">{t('vocabCurriculum.progressLabel')}</span>
                                        <span className="t-micro font-mono tabular-nums">
                                            {activeTopic.completedLessons}/{activeTopic.totalLessons}
                                        </span>
                                    </div>
                                    <ProgressBar
                                        value={
                                            activeTopic.totalLessons > 0
                                                ? Math.round(
                                                      (activeTopic.completedLessons / activeTopic.totalLessons) * 100
                                                  )
                                                : 0
                                        }
                                        tone="amber"
                                        className="mt-1.5"
                                        label={`${activeTopic.completedLessons}/${activeTopic.totalLessons}`}
                                    />
                                </div>
                                <ButtonLink
                                    to={`/vocabulary/topics/${activeTopic.slug}`}
                                    variant="ghost"
                                    size="sm"
                                >
                                    <BookOpen size={16} aria-hidden="true" />
                                    {t('vocabCurriculum.viewWords')}
                                </ButtonLink>
                            </div>
                        </div>
                    </Card>

                    {/* Alternating 2-sided node chain + inline contextual action card */}
                    <ol className="flex list-none flex-col items-center">
                        {upperLessons.map((lesson, idx) => renderNodeRow(lesson, idx))}

                        {selectedLesson ? (
                            <li className="mt-3.5 w-full max-w-[460px]">
                                <Card
                                    level="raised"
                                    padding="md"
                                    className="border-[var(--teal)]"
                                    aria-live="polite"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <strong className="t-h3 block">{selectedLesson.title}</strong>
                                            <span className="t-micro muted block">
                                                {selectedLesson.state === VOCAB_NODE_STATES.LOCKED
                                                    ? selectedLesson.lessonType === 'CHECKPOINT'
                                                        ? t('vocabCurriculum.checkpointRule', { threshold: 80 })
                                                        : t('vocabCurriculum.lockedHint')
                                                    : selectedLesson.state === VOCAB_NODE_STATES.DONE
                                                      ? `${t('vocabCurriculum.doneShort', {
                                                            accuracy: selectedLesson.bestAccuracy ?? 100,
                                                        })} · ${t('vocabCurriculum.lessonMetaShort', {
                                                            words: selectedLesson.wordCount,
                                                            minutes: selectedLesson.estimatedMinutes,
                                                        })}`
                                                      : t('vocabCurriculum.lessonMetaXp', {
                                                            words: selectedLesson.wordCount,
                                                            minutes: selectedLesson.estimatedMinutes,
                                                            xp: selectedLesson.xpReward,
                                                        })}
                                            </span>
                                        </div>
                                        {selectedLesson.state === VOCAB_NODE_STATES.DONE ? (
                                            <Chip tone="correct" icon={Check}>
                                                {t('vocabCurriculum.doneChip')}
                                            </Chip>
                                        ) : selectedLesson.state === VOCAB_NODE_STATES.LOCKED ? (
                                            selectedLesson.lessonType === 'CHECKPOINT' ? (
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
                                        {selectedLesson.state === VOCAB_NODE_STATES.CURRENT ? (
                                            <ButtonLink
                                                to={`/vocabulary/lessons/${selectedLesson.id}`}
                                                variant="primary"
                                                size="lg"
                                                block
                                            >
                                                {t('vocabCurriculum.startLesson')}
                                                <ArrowRight size={18} aria-hidden="true" />
                                            </ButtonLink>
                                        ) : selectedLesson.state === VOCAB_NODE_STATES.DONE ? (
                                            <ButtonLink
                                                to={`/vocabulary/lessons/${selectedLesson.id}`}
                                                variant="ghost"
                                                block
                                            >
                                                <RotateCcw size={16} aria-hidden="true" />
                                                {t('vocabCurriculum.replayLesson')}
                                            </ButtonLink>
                                        ) : selectedLesson.lessonType === 'CHECKPOINT' ? (
                                            <ButtonLink
                                                to={`/vocabulary/topics/${activeTopic.slug}`}
                                                variant="ghost"
                                                size="sm"
                                                block
                                            >
                                                {t('vocabCurriculum.previewTopicWords')}
                                            </ButtonLink>
                                        ) : (
                                            <div className="flex flex-wrap gap-2">
                                                {currentLesson ? (
                                                    <ButtonLink
                                                        to={`/vocabulary/lessons/${currentLesson.id}`}
                                                        variant="primary"
                                                        size="sm"
                                                        className="flex-1"
                                                    >
                                                        {t('vocabCurriculum.doCurrentLesson')}
                                                    </ButtonLink>
                                                ) : null}
                                                <ButtonLink
                                                    to={`/vocabulary/topics/${activeTopic.slug}`}
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    {t('vocabCurriculum.viewWords')}
                                                </ButtonLink>
                                            </div>
                                        )}
                                    </div>
                                </Card>
                            </li>
                        ) : null}

                        {lowerLessons.map((lesson, idx) => renderNodeRow(lesson, upperLessons.length + idx))}
                    </ol>

                    {/* Compact horizontal next-topic card matching 06-path */}
                    {nextTopic ? (
                        <Card level="edge" padding="md" className="flex flex-wrap items-center gap-3">
                            <Lexi mood="idle" size="xs" />
                            <div className="min-w-[180px] flex-1">
                                <h3 className="t-label">
                                    {t('vocabCurriculum.nextTopicTitle', {
                                        index: nextTopic.orderIndex,
                                        title: nextTopic.title,
                                        cefr: nextTopic.cefrLevel,
                                    })}
                                </h3>
                                <p className="t-micro muted mt-0.5">
                                    {t('vocabCurriculum.nextTopicHint', {
                                        words: nextTopic.totalWords,
                                        index: activeTopic.orderIndex,
                                    })}
                                </p>
                            </div>
                            <ButtonLink to="/vocabulary/topics" variant="ghost" size="sm">
                                {t('vocabCurriculum.browseOtherTopics')}
                                <ArrowRight size={16} aria-hidden="true" />
                            </ButtonLink>
                        </Card>
                    ) : (
                        <RowBox center wrap className="justify-between">
                            <span className="t-micro soft">{t('vocabCurriculum.topicsSubtitle')}</span>
                            <Link to="/vocabulary/topics" className="t-micro font-bold text-[var(--teal)]">
                                {t('vocabCurriculum.browseOtherTopics')} →
                            </Link>
                        </RowBox>
                    )}
                </div>
            ) : null}
        </AsyncBoundary>
    );
}

export default VocabularyPathPanel;
