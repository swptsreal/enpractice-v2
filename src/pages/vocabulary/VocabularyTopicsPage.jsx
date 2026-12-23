import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, BookOpen, ChevronDown, Layers } from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { ButtonLink } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { cn } from '../../lib/cn';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { useVocabTopics, useVocabTracks } from '../../features/vocabulary/useVocabCurriculum';

const CEFR_OPTIONS = ['', 'A2', 'B1', 'B2', 'C1'];
const STATUS_OPTIONS = [
    { id: '', labelKey: 'vocabCurriculum.statusAll' },
    { id: 'IN_PROGRESS', labelKey: 'vocabCurriculum.statusInProgress' },
    { id: 'NOT_STARTED', labelKey: 'vocabCurriculum.statusNotStarted' },
    { id: 'COMPLETED', labelKey: 'vocabCurriculum.statusCompleted' },
];

/**
 * Vocabulary Topics library — `/vocabulary/topics` (mockup `08b-vocabulary-topics.html`).
 *
 * Open-access counterpart to the strict sequential path (`06b`): learners can browse, filter,
 * and practise any topic regardless of their position on the learning path.
 */
export default function VocabularyTopicsPage() {
    const { t } = useTranslation();
    useSetPageHeaderSubtitle(t('vocabCurriculum.topicsSubtitle'));

    const [trackSlug, setTrackSlug] = useState('');
    const [cefrLevel, setCefrLevel] = useState('');
    const [status, setStatus] = useState('');
    const [keywordInput, setKeywordInput] = useState('');
    const [keyword, setKeyword] = useState('');

    const { tracks } = useVocabTracks();
    const { items, totalElements, loading, error, reload } = useVocabTopics({
        trackSlug,
        cefrLevel,
        status,
        keyword,
    });

    function onKeywordChange(value) {
        setKeywordInput(value);
        window.clearTimeout(onKeywordChange.timer);
        onKeywordChange.timer = window.setTimeout(() => setKeyword(value), 250);
    }

    function statusChip(topicStatus) {
        if (topicStatus === 'COMPLETED') {
            return { tone: 'correct', label: t('vocabCurriculum.statusCompleted') };
        }
        if (topicStatus === 'IN_PROGRESS') {
            return { tone: 'amber', label: t('vocabCurriculum.statusInProgress') };
        }
        return null;
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Search + Track select + CEFR + status toolbar */}
            <div className="flex flex-wrap items-center gap-3">
                <label className="min-w-[220px] flex-1 max-w-[340px]">
                    <span className="sr-only">{t('vocabCurriculum.searchTopicsLabel')}</span>
                    <input
                        type="search"
                        value={keywordInput}
                        onChange={(e) => onKeywordChange(e.target.value)}
                        placeholder={t('vocabCurriculum.searchTopicsPlaceholder')}
                        className="min-h-[44px] w-full rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--teal)] focus:outline-3 focus:outline-offset-2 focus:outline-[var(--teal)]"
                    />
                </label>

                <label className="relative min-w-[180px] shrink-0">
                    <span className="sr-only">{t('vocabCurriculum.allTracks')}</span>
                    <select
                        aria-label={t('vocabCurriculum.allTracks')}
                        value={trackSlug}
                        onChange={(e) => setTrackSlug(e.target.value)}
                        className="min-h-[44px] w-full cursor-pointer appearance-none rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] py-2 pl-3.5 pr-9 text-sm font-bold text-[var(--ink)] focus:border-[var(--teal)] focus:outline-3 focus:outline-offset-2 focus:outline-[var(--teal)]"
                    >
                        <option value="">{t('vocabCurriculum.allTracks')}</option>
                        {tracks.map((tr) => (
                            <option key={tr.id} value={tr.slug}>
                                {tr.title}
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[var(--ink-muted)]"
                    />
                </label>

                <div
                    className="inline-flex gap-1 rounded-[var(--r-chip)] bg-[var(--surface-alt)] p-1"
                    role="group"
                    aria-label="CEFR"
                >
                    {CEFR_OPTIONS.map((lvl) => {
                        const active = cefrLevel === lvl;
                        return (
                            <button
                                key={lvl || 'all'}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setCefrLevel(lvl)}
                                className={cn(
                                    'min-h-[34px] cursor-pointer rounded-[var(--r-chip)] px-3 text-xs font-bold transition-colors',
                                    active
                                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                        : 'text-[var(--ink-muted)]'
                                )}
                            >
                                {lvl || t('vocabCurriculum.cefrAll')}
                            </button>
                        );
                    })}
                </div>

                <div
                    className="inline-flex flex-wrap gap-1 rounded-[var(--r-chip)] bg-[var(--surface-alt)] p-1"
                    role="group"
                    aria-label={t('vocabCurriculum.statusAll')}
                >
                    {STATUS_OPTIONS.map((opt) => {
                        const active = status === opt.id;
                        return (
                            <button
                                key={opt.id || 'all'}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setStatus(opt.id)}
                                className={cn(
                                    'min-h-[34px] cursor-pointer rounded-[var(--r-chip)] px-3 text-xs font-bold transition-colors',
                                    active
                                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                        : 'text-[var(--ink-muted)]'
                                )}
                            >
                                {t(opt.labelKey)}
                            </button>
                        );
                    })}
                </div>
            </div>

            <AsyncBoundary
                loading={loading}
                error={error}
                onRetry={reload}
                isEmpty={!loading && !error && items.length === 0}
                emptyTitle={t('vocabCurriculum.emptyTopicsTitle')}
                emptyBody={t('vocabCurriculum.emptyTopicsBody')}
            >
                <h2 className="t-h2">
                    {t('vocabCurriculum.topicsCount', { count: totalElements || items.length })}
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {items.map((topic) => {
                        const pct =
                            topic.totalWords > 0
                                ? Math.round((topic.learnedWords / topic.totalWords) * 100)
                                : 0;
                        const badge = statusChip(topic.status);
                        return (
                            <Card
                                key={topic.id}
                                level="edge"
                                padding="lg"
                                className="flex h-full flex-col gap-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5">
                                        <Chip tone="teal">{topic.cefrLevel}</Chip>
                                        {badge ? <Chip tone={badge.tone}>{badge.label}</Chip> : null}
                                    </div>
                                    {topic.trackTitle ? (
                                        <span className="t-micro muted">{topic.trackTitle}</span>
                                    ) : null}
                                </div>

                                <div>
                                    <h3 title={topic.title} className="t-h3 truncate leading-snug">
                                        {topic.title}
                                    </h3>
                                    <p
                                        title={topic.subtitle || undefined}
                                        className="t-micro muted mt-1 line-clamp-2 min-h-[2.7em] leading-[1.35]"
                                    >
                                        {topic.subtitle || ''}
                                    </p>
                                </div>

                                <RowBox center wrap className="gap-x-4 gap-y-2 px-3 py-2.5">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                        <BookOpen
                                            size={15}
                                            className="shrink-0 text-[var(--teal)]"
                                            aria-hidden="true"
                                        />
                                        {t('vocabCurriculum.topicCardLearned', {
                                            learned: topic.learnedWords,
                                            total: topic.totalWords,
                                        })}
                                    </span>
                                    {topic.lessonCount ? (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                            <Layers
                                                size={15}
                                                className="shrink-0 text-[var(--info)]"
                                                aria-hidden="true"
                                            />
                                            {t('vocabCurriculum.topicCardLessons', {
                                                count: topic.lessonCount,
                                            })}
                                        </span>
                                    ) : null}
                                    {topic.learnedWords > 0 ? (
                                        <span
                                            className={cn(
                                                'ml-auto inline-flex h-[22px] shrink-0 items-center rounded-[var(--r-chip)] px-2 font-mono text-xs font-bold tabular-nums',
                                                pct >= 80
                                                    ? 'bg-[var(--teal-soft)] text-[var(--teal)]'
                                                    : 'bg-[var(--amber-soft)] text-[var(--attention)]'
                                            )}
                                        >
                                            {pct}%
                                        </span>
                                    ) : null}
                                </RowBox>

                                <div className="mt-auto pt-1">
                                    <ButtonLink
                                        to={`/vocabulary/topics/${topic.slug}`}
                                        variant="primary"
                                        size="sm"
                                        block
                                    >
                                        {t('vocabCurriculum.openTopicCta')}
                                        <ArrowRight size={15} aria-hidden="true" />
                                    </ButtonLink>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            </AsyncBoundary>
        </div>
    );
}
