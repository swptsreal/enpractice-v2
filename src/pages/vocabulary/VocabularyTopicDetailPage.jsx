import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, Headphones, Play, Plus, Sparkles, Target } from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, ProgressBar } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { cn } from '../../lib/cn';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { useVocabTopicDetail } from '../../features/vocabulary/useVocabCurriculum';
import { speak as speakVocabularyTts, stopSpeaking } from '../../utils/ttsHelper';

const WORD_FILTERS = [
    { id: 'ALL', labelKey: 'vocabCurriculum.statusAll' },
    { id: 'NEW', labelKey: 'vocabCurriculum.wordStateNew' },
    { id: 'LEARNING', labelKey: 'vocabCurriculum.wordStateLearning' },
    { id: 'MASTERED', labelKey: 'vocabCurriculum.wordStateMastered' },
];

function speakWord(word, audioUrl) {
    if (!word && !audioUrl) return;
    if (audioUrl && typeof Audio !== 'undefined') {
        try {
            stopSpeaking();
            const audio = new Audio(audioUrl);
            audio.play().catch(() => {
                if (word) speakVocabularyTts(word, 'en', 1.0);
            });
            return;
        } catch {
            // Fall through to /api/tts/synthesize-vocabulary
        }
    }
    if (word) {
        speakVocabularyTts(word, 'en', 1.0);
    }
}

/**
 * Vocabulary Topic Detail — `/vocabulary/topics/:topicSlug` (mockup `08c-vocabulary-topic-detail.html`).
 *
 * Compact header rhythm matching `06b`: CEFR + track chips, inline progress bar with 1-line
 * mastery breakdown, 3 concise actions, and a scannable mobile-first word list.
 */
export default function VocabularyTopicDetailPage() {
    const { topicSlug } = useParams();
    const { t } = useTranslation();
    const { topic, loading, error, reload, saveWord, savingWordId } = useVocabTopicDetail(topicSlug);
    const [wordFilter, setWordFilter] = useState('ALL');

    useEffect(() => () => stopSpeaking(), []);

    const subtitle = topic
        ? `${topic.cefrLevel}${topic.trackTitle ? ` · ${topic.trackTitle}` : ''} · ${topic.totalWords} ${t('vocabCurriculum.wordListTitle').toLowerCase()}`
        : null;
    useSetPageHeaderSubtitle(subtitle);

    const visibleWords = useMemo(() => {
        const list = topic?.words ?? [];
        if (wordFilter === 'ALL') return list;
        return list.filter((w) => w.masteryStatus === wordFilter);
    }, [topic?.words, wordFilter]);

    const learnedCount = (topic?.learningCount ?? 0) + (topic?.masteredCount ?? 0);
    const learnedPct =
        topic?.totalWords > 0 ? Math.round((learnedCount / topic.totalWords) * 100) : 0;

    function wordStateBadge(masteryStatus) {
        if (masteryStatus === 'MASTERED') {
            return { tone: 'correct', label: t('vocabCurriculum.wordStateMastered') };
        }
        if (masteryStatus === 'LEARNING') {
            return { tone: 'amber', label: t('vocabCurriculum.wordStateLearning') };
        }
        return { tone: 'neutral', label: t('vocabCurriculum.wordStateNew') };
    }

    return (
        <AsyncBoundary
            loading={loading}
            error={error}
            onRetry={reload}
            isEmpty={!loading && !error && !topic}
            emptyTitle={t('vocabCurriculum.emptyTopicsTitle')}
            emptyBody={t('vocabCurriculum.emptyTopicsBody')}
        >
            {topic ? (
                <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
                    <div>
                        <ButtonLink to="/vocabulary?tab=topics" variant="ghost" size="sm">
                            <ArrowLeft size={16} aria-hidden="true" />
                            {t('vocabCurriculum.topicsTitle')}
                        </ButtonLink>
                    </div>

                    {/* Compact Topic Hero + 3 concise actions */}
                    <Card level="edge" radius="hero" padding="lg" className="border-[var(--border-strong)]">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Chip tone="teal">{topic.cefrLevel}</Chip>
                                    {topic.trackTitle ? (
                                        <Chip tone="outline">{topic.trackTitle}</Chip>
                                    ) : null}
                                </div>
                                <h2 className="t-display mt-2 text-[1.75rem]">{topic.title}</h2>
                            </div>
                            <div className="min-w-[170px]">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="t-micro muted">
                                        {t('vocabCurriculum.detailLearnedLabel')}
                                    </span>
                                    <span className="t-micro font-mono tabular-nums">
                                        {t('vocabCurriculum.topicCardLearned', {
                                            learned: learnedCount,
                                            total: topic.totalWords,
                                        })}
                                    </span>
                                </div>
                                <ProgressBar
                                    value={learnedPct}
                                    tone="amber"
                                    className="mt-1.5"
                                    label={`${learnedPct}%`}
                                />
                            </div>
                        </div>

                        <div className="mt-4 flex flex-col gap-2">
                            <ButtonLink
                                to={`/vocabulary/topics/${topic.slug}/practice`}
                                variant="primary"
                                size="lg"
                                block
                            >
                                <Play size={18} aria-hidden="true" />
                                {t('vocabCurriculum.quickPracticeCta')}
                            </ButtonLink>
                            <div className="flex flex-wrap gap-2">
                                <ButtonLink
                                    to={`/dictionary/review?mode=quick&topicId=${encodeURIComponent(topic.id)}`}
                                    variant="ghost"
                                    size="sm"
                                    className="flex-1"
                                >
                                    <Sparkles size={16} aria-hidden="true" />
                                    {t('vocabCurriculum.flashcardTopicCta', { count: learnedCount })}
                                </ButtonLink>
                                <ButtonLink
                                    to="/vocabulary?tab=test"
                                    variant="ghost"
                                    size="sm"
                                    className="flex-1"
                                >
                                    <Target size={16} aria-hidden="true" />
                                    {t('vocabCurriculum.createTopicTestCta')}
                                </ButtonLink>
                            </div>
                        </div>
                    </Card>

                    {/* Compact scannable word list */}
                    <Card level="edge" padding="md">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="t-h3">
                                {t('vocabCurriculum.wordListTitle')}{' '}
                                <span className="muted font-mono text-sm">({topic.totalWords})</span>
                            </h3>
                            <div
                                className="inline-flex flex-wrap gap-1 rounded-[var(--r-chip)] bg-[var(--surface-alt)] p-1"
                                role="group"
                                aria-label={t('vocabCurriculum.wordListTitle')}
                            >
                                {WORD_FILTERS.map((opt) => {
                                    const active = wordFilter === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => setWordFilter(opt.id)}
                                            className={cn(
                                                'min-h-[32px] cursor-pointer rounded-[var(--r-chip)] px-3 text-xs font-bold transition-colors',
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

                        <ul className="grid list-none grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {visibleWords.map((w) => {
                                const state = wordStateBadge(w.masteryStatus);
                                return (
                                    <li key={w.id}>
                                        <RowBox className="h-full flex-col justify-between gap-2.5">
                                            <div className="flex w-full items-start justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                                        <strong className="t-label">{w.word}</strong>
                                                        {w.phonetic ? (
                                                            <span className="t-micro muted font-mono">
                                                                {w.phonetic}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </div>
                                                <Chip tone={state.tone} className="shrink-0">
                                                    {state.label}
                                                </Chip>
                                            </div>
                                            <div className="flex w-full items-end justify-between gap-2">
                                                <span
                                                    title={w.meaningVi}
                                                    className="t-micro soft line-clamp-2 min-w-0 flex-1"
                                                >
                                                    {w.meaningVi}
                                                </span>
                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        iconOnly
                                                        aria-label={t('vocabCurriculum.listenWord', {
                                                            word: w.word,
                                                        })}
                                                        onClick={() => speakWord(w.word, w.audioUrl)}
                                                    >
                                                        <Headphones size={16} aria-hidden="true" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        iconOnly
                                                        disabled={
                                                            w.savedInDictionary ||
                                                            savingWordId === w.id
                                                        }
                                                        aria-pressed={w.savedInDictionary}
                                                        aria-label={
                                                            w.savedInDictionary
                                                                ? t(
                                                                      'vocabCurriculum.savedInNotebook',
                                                                      {
                                                                          word: w.word,
                                                                      }
                                                                  )
                                                                : t(
                                                                      'vocabCurriculum.saveToNotebook',
                                                                      {
                                                                          word: w.word,
                                                                      }
                                                                  )
                                                        }
                                                        className={cn(
                                                            w.savedInDictionary &&
                                                                '!border-[var(--teal)] !bg-[var(--teal-soft)] !text-[var(--teal)]'
                                                        )}
                                                        onClick={() => saveWord(w.id)}
                                                    >
                                                        {w.savedInDictionary ? (
                                                            <Check size={16} aria-hidden="true" />
                                                        ) : (
                                                            <Plus size={16} aria-hidden="true" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </div>
                                        </RowBox>
                                    </li>
                                );
                            })}
                        </ul>
                    </Card>
                </div>
            ) : null}
        </AsyncBoundary>
    );
}
