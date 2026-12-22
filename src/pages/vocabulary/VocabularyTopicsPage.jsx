import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Target } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { ButtonLink } from '../../components/ui/Button';
import { Chip, ProgressBar } from '../../components/ui/Primitives';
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
        return { tone: 'neutral', label: t('vocabCurriculum.statusNotStarted') };
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Track filter pills + quick jump to sequential path */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    className="flex flex-wrap items-center gap-2"
                    role="group"
                    aria-label={t('vocabCurriculum.allTracks')}
                >
                    <button
                        type="button"
                        aria-pressed={trackSlug === ''}
                        onClick={() => setTrackSlug('')}
                        className={cn(
                            'inline-flex min-h-[38px] cursor-pointer items-center rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold transition-colors',
                            trackSlug === ''
                                ? 'border-[var(--teal)] bg-[var(--teal)] text-[var(--on-teal)]'
                                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]'
                        )}
                    >
                        {t('vocabCurriculum.allTracks')}
                    </button>
                    {tracks.map((tr) => {
                        const active = trackSlug === tr.slug;
                        return (
                            <button
                                key={tr.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setTrackSlug(tr.slug)}
                                className={cn(
                                    'inline-flex min-h-[38px] cursor-pointer items-center rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold transition-colors',
                                    active
                                        ? 'border-[var(--teal)] bg-[var(--teal)] text-[var(--on-teal)]'
                                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]'
                                )}
                            >
                                {tr.title}
                            </button>
                        );
                    })}
                </div>

                <ButtonLink to="/path?tab=vocabulary" variant="ghost" size="sm">
                    <Target size={16} aria-hidden="true" />
                    {t('vocabCurriculum.pathTabVocab')}
                </ButtonLink>
            </div>

            {/* Search + CEFR + status toolbar */}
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
                                className="flex flex-col justify-between gap-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Chip tone="teal">{topic.cefrLevel}</Chip>
                                        <Chip tone={badge.tone}>{badge.label}</Chip>
                                    </div>
                                    {topic.trackTitle ? (
                                        <span className="t-micro muted">{topic.trackTitle}</span>
                                    ) : null}
                                </div>

                                <div className="flex-1">
                                    <h3 className="t-h3">{topic.title}</h3>
                                    {topic.subtitle ? (
                                        <p className="t-micro muted mt-1">{topic.subtitle}</p>
                                    ) : null}
                                </div>

                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="t-micro muted">
                                            {t('vocabCurriculum.topicCardMeta', {
                                                words: topic.totalWords,
                                                lessons: topic.lessonCount,
                                            })}
                                        </span>
                                        <span className="t-micro font-mono tabular-nums">
                                            {t('vocabCurriculum.topicCardLearned', {
                                                learned: topic.learnedWords,
                                                total: topic.totalWords,
                                            })}
                                        </span>
                                    </div>
                                    <ProgressBar
                                        value={pct}
                                        tone={pct === 100 ? 'teal' : 'amber'}
                                        className="mt-1.5"
                                        label={`${topic.title} ${pct}%`}
                                    />
                                </div>

                                <ButtonLink
                                    to={`/vocabulary/topics/${topic.slug}`}
                                    variant={topic.learnedWords > 0 ? 'primary' : 'ghost'}
                                    size="sm"
                                    block
                                >
                                    {t('vocabCurriculum.openTopicCta')}
                                    <ArrowRight size={16} aria-hidden="true" />
                                </ButtonLink>
                            </Card>
                        );
                    })}
                </div>
            </AsyncBoundary>
        </div>
    );
}
