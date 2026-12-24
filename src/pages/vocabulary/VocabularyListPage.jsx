import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    AlertTriangle,
    ArrowRight,
    BookOpen,
    Check,
    Clock,
    Coins,
    ListChecks,
    Loader2,
    RefreshCw,
    RotateCcw,
    Sparkles,
} from 'lucide-react';
import { Lexi } from '../../components/mascot/Lexi';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, SkeletonCard } from '../../components/ui/Primitives';
import { Select } from '../../components/ui/Select';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { cn } from '../../lib/cn';
import { isCreatedWithinLastDay } from '../../utils/date';
import { vocabCurriculumApi } from '../../api';
import { readPage } from '../../api/envelope';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useCredit } from '../../contexts/CreditContextCore';

function useSafeCredit() {
    try {
        return useCredit();
    } catch {
        return null;
    }
}
import { CREDIT_ACTIONS } from '../../features/credits/creditConstants';
import { getCreditCostDisplay } from '../../features/credits/creditPolicy';
import {
    useVocabularyTestList,
    useGenerateVocabularyTest,
    isGenerating,
    isFailed,
    isNotEnoughDataError,
} from '../../features/vocabulary/useVocabularyTest';
import {
    useVocabReadingList,
    isPendingReading,
} from '../../features/vocabulary/useVocabReadingList';

const MODE_OPTIONS = [
    { id: 'quiz', labelKey: 'vocabCurriculum.vocabTestModeQuiz' },
    { id: 'reading', labelKey: 'vocabCurriculum.vocabTestModeReading' },
];

const QUIZ_COUNTS = [5, 10, 20];

const READING_SOURCES = [
    { id: 'RECENT_LEARNED', labelKey: 'vocabCurriculum.readingSourceRecent' },
    { id: 'TOPIC', labelKey: 'vocabCurriculum.readingSourceTopic' },
    { id: 'FORGETFUL', labelKey: 'vocabCurriculum.readingSourceForgetful' },
];

const READING_LENGTHS = [
    { id: 'SHORT', labelKey: 'vocabCurriculum.readingLengthShort' },
    { id: 'MEDIUM', labelKey: 'vocabCurriculum.readingLengthMedium' },
];

function normalizeTestMode(raw) {
    return String(raw ?? '').trim().toLowerCase() === 'reading' ? 'reading' : 'quiz';
}

/**
 * Unified Vocabulary Test & Reading hub tab — `/vocabulary?tab=test&type=quiz|reading`
 * (mockup `08-vocabulary-list.html`).
 *
 * Combines Vocabulary MCQ Tests (`Trắc nghiệm`, default) and Reading Passages (`Đọc hiểu`):
 *   - Switching `Trắc nghiệm` / `Đọc hiểu` in the generator card automatically switches
 *     the list filter below (and vice versa) — no `"Tất cả"` option.
 *   - Both modes enqueue asynchronously (HTTP 202), keep the learner on the list, show
 *     a `Đang tạo` card, omit failed generations, and update via STOMP push + bounded polling.
 *   - Credit cost renders ONLY as an inline coin icon + number inside the generate button
 *     when paid; when free, no credit badge or balance text is displayed.
 */
export default function VocabularyListPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const credit = useSafeCredit();

    const mode = normalizeTestMode(searchParams.get('type'));

    const [quizCount, setQuizCount] = useState(10);
    const [quizPending, setQuizPending] = useState(false);
    const [quizError, setQuizError] = useState(null);
    const [queuedNotice, setQueuedNotice] = useState(false);

    const [sourceType, setSourceType] = useState('RECENT_LEARNED');
    const [topicSlug, setTopicSlug] = useState('');
    const [lengthMode, setLengthMode] = useState('SHORT');
    const [readingSubmitting, setReadingSubmitting] = useState(false);
    const [readingError, setReadingError] = useState(null);

    const quizList = useVocabularyTestList({ page: 0, size: 12 });
    const { generate: generateQuiz, generating: quizGenerating } = useGenerateVocabularyTest();

    const handleReadingReadyPush = useCallback(() => {
        setQueuedNotice(false);
        credit?.refreshBalance?.();
    }, [credit]);

    const handleReadingFailedPush = useCallback(() => {
        setQueuedNotice(false);
        setReadingError(t('vocabCurriculum.readingCreditRefunded'));
        credit?.refreshBalance?.();
    }, [credit, t]);

    const readingList = useVocabReadingList({
        enabled: mode === 'reading',
        onReadyPush: handleReadingReadyPush,
        onFailedPush: handleReadingFailedPush,
    });

    const topicsLoader = useCallback(() => {
        if (mode !== 'reading' || typeof vocabCurriculumApi?.listTopics !== 'function') {
            return Promise.resolve({ items: [] });
        }
        return vocabCurriculumApi.listTopics({ page: 0, size: 60 }).then(readPage);
    }, [mode]);
    const { data: topicsData } = useAsyncData(
        topicsLoader,
        mode === 'reading' ? 'vocab-readings:topics' : 'vocab-readings:topics:idle'
    );

    const topics = useMemo(() => topicsData?.items ?? [], [topicsData]);
    const topicSelectOptions = useMemo(
        () =>
            topics.map((tp) => ({
                value: tp.slug,
                label: `${tp.title} (${tp.cefrLevel})`,
            })),
        [topics]
    );
    const effectiveTopicSlug = topicSlug || topicSelectOptions[0]?.value || '';

    const balance = credit?.availableBalance;
    const balanceKnown = balance !== null && balance !== undefined;

    const quizCostEntry = credit?.getCost?.(CREDIT_ACTIONS.VOCABULARY_TEST_GENERATE) ?? null;
    const quizCostDisplay = getCreditCostDisplay(quizCostEntry);
    const quizRequiredCost = Number(quizCostEntry?.cost ?? 0);
    const showQuizPaidBadge = Boolean(quizCostDisplay) && quizRequiredCost > 0;
    const quizInsufficient = showQuizPaidBadge && balanceKnown && balance < quizRequiredCost;
    const quizBusy = quizGenerating || quizPending;
    const canGenerateQuiz = !quizBusy && !quizInsufficient;

    const readingCostEntry = credit?.getCost?.(CREDIT_ACTIONS.VOCABULARY_READING_GENERATE) ?? null;
    const readingCostDisplay = getCreditCostDisplay(readingCostEntry);
    const readingRequiredCost = Number(readingCostEntry?.cost ?? 0);
    const showReadingPaidBadge = Boolean(readingCostDisplay) && readingRequiredCost > 0;
    const readingInsufficient =
        showReadingPaidBadge && balanceKnown && balance < readingRequiredCost;
    const missingTopic = sourceType === 'TOPIC' && !effectiveTopicSlug;
    const canGenerateReading = !readingSubmitting && !readingInsufficient && !missingTopic;

    const visibleQuizzes = useMemo(
        () => quizList.items.filter((item) => !isFailed(item.status)),
        [quizList.items]
    );

    function handleSelectMode(nextMode) {
        if (nextMode === mode) return;
        setQueuedNotice(false);
        setQuizError(null);
        setReadingError(null);
        const next = new URLSearchParams(searchParams);
        next.set('type', nextMode);
        setSearchParams(next, { replace: true });
    }

    async function handleGenerateQuiz(countOverride) {
        const countToUse = typeof countOverride === 'number' ? countOverride : quizCount;
        if (!canGenerateQuiz) return;
        setQuizError(null);
        setQueuedNotice(false);
        setQuizPending(true);
        try {
            await generateQuiz({ questionCount: countToUse, sources: [] });
            credit?.refreshBalance?.();
            setQueuedNotice(true);
            quizList.pollNow();
        } catch (err) {
            setQuizError(err);
        } finally {
            setQuizPending(false);
        }
    }

    async function handleGenerateReading() {
        if (!canGenerateReading) return;
        setReadingSubmitting(true);
        setReadingError(null);
        setQueuedNotice(false);
        try {
            const payload = {
                sourceType,
                length: lengthMode,
                ...(sourceType === 'TOPIC' ? { topicSlug: effectiveTopicSlug } : {}),
            };
            await vocabCurriculumApi.generateReading(payload);
            credit?.refreshBalance?.();
            setQueuedNotice(true);
            readingList.pollNow();
        } catch (err) {
            setReadingError(
                err?.response?.data?.message || err?.message || t('vocabCurriculum.readingGenerateFailed')
            );
        } finally {
            setReadingSubmitting(false);
        }
    }

    const notEnoughQuizData = isNotEnoughDataError(quizError);

    return (
        <div className="flex flex-col gap-5">
            {/* --- Unified Generator Card ---------------------------------- */}
            <Card level="edge" padding="lg" className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Lexi mood="explain" size="sm" />
                        <div className="min-w-[180px] flex-1">
                            <h2 className="t-h3">{t('vocabCurriculum.vocabTestGeneratorTitle')}</h2>
                            <p className="t-micro muted mt-0.5">
                                {t('vocabCurriculum.vocabTestGeneratorSubtitle')}
                            </p>
                        </div>
                    </div>

                    <div
                        className="inline-flex rounded-[var(--r-control)] border-2 border-[var(--border)] bg-[var(--surface-alt)] p-1"
                        role="tablist"
                        aria-label={t('vocabCurriculum.vocabTestModeAria')}
                    >
                        {MODE_OPTIONS.map((opt) => {
                            const active = mode === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => handleSelectMode(opt.id)}
                                    className={cn(
                                        'min-h-9 cursor-pointer rounded-[var(--r-sm)] px-3.5 text-sm font-bold transition-colors',
                                        active
                                            ? 'bg-[var(--surface)] text-[var(--teal)] shadow-xs'
                                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                                    )}
                                >
                                    {t(opt.labelKey)}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {mode === 'quiz' ? (
                    <div className="flex flex-wrap items-center gap-3">
                        <div
                            className="inline-flex flex-wrap rounded-[var(--r-control)] border-2 border-[var(--border)] bg-[var(--surface-alt)] p-1"
                            role="group"
                            aria-label={t('vocabCurriculum.vocabTestCountAria')}
                        >
                            {QUIZ_COUNTS.map((n) => {
                                const active = quizCount === n;
                                return (
                                    <button
                                        key={n}
                                        type="button"
                                        aria-pressed={active}
                                        disabled={quizBusy}
                                        onClick={() => {
                                            setQuizCount(n);
                                            setQuizError(null);
                                        }}
                                        className={cn(
                                            'min-h-9 cursor-pointer rounded-[var(--r-sm)] px-3 text-sm font-bold transition-colors',
                                            active
                                                ? 'bg-[var(--surface)] text-[var(--teal)] shadow-xs'
                                                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                                        )}
                                    >
                                        {t('vocabTest.questionCount', { count: n })}
                                    </button>
                                );
                            })}
                        </div>

                        <Button
                            variant="primary"
                            size="sm"
                            className="ml-auto shrink-0"
                            disabled={!canGenerateQuiz}
                            onClick={() => handleGenerateQuiz()}
                        >
                            {quizBusy ? (
                                <>
                                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                                    {t('vocabTest.generatingNow')}
                                </>
                            ) : (
                                <>
                                    <Sparkles size={15} aria-hidden="true" />
                                    {t('vocabCurriculum.vocabTestCreateQuizBtn')}
                                    {showQuizPaidBadge ? (
                                        <span
                                            className="ml-1 inline-flex items-center gap-1 font-mono text-xs opacity-90"
                                            aria-label={`${quizRequiredCost} credit`}
                                        >
                                            <Coins size={14} aria-hidden="true" />
                                            {quizRequiredCost}
                                        </span>
                                    ) : null}
                                </>
                            )}
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center gap-3">
                        <div
                            className="inline-flex flex-wrap rounded-[var(--r-control)] border-2 border-[var(--border)] bg-[var(--surface-alt)] p-1"
                            role="group"
                            aria-label={t('vocabCurriculum.readingSourceAria')}
                        >
                            {READING_SOURCES.map((opt) => {
                                const active = sourceType === opt.id;
                                return (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        aria-pressed={active}
                                        disabled={readingSubmitting}
                                        onClick={() => {
                                            setSourceType(opt.id);
                                            setReadingError(null);
                                        }}
                                        className={cn(
                                            'min-h-9 cursor-pointer rounded-[var(--r-sm)] px-3 text-sm font-bold transition-colors',
                                            active
                                                ? 'bg-[var(--surface)] text-[var(--teal)] shadow-xs'
                                                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                                        )}
                                    >
                                        {t(opt.labelKey)}
                                    </button>
                                );
                            })}
                        </div>

                        {sourceType === 'TOPIC' ? (
                            <div className="min-w-[200px]">
                                <Select
                                    size="sm"
                                    ariaLabel={t('vocabCurriculum.readingTopicSelectAria')}
                                    options={topicSelectOptions}
                                    value={effectiveTopicSlug}
                                    onChange={(val) => {
                                        setTopicSlug(val);
                                        setReadingError(null);
                                    }}
                                    placeholder={t('vocabCurriculum.readingTopicPlaceholder')}
                                    disabled={readingSubmitting || topicSelectOptions.length === 0}
                                    disabledReason={
                                        topicSelectOptions.length === 0
                                            ? t('vocabCurriculum.readingNoTopicsYet')
                                            : undefined
                                    }
                                />
                            </div>
                        ) : null}

                        <div
                            className="inline-flex flex-wrap rounded-[var(--r-control)] border-2 border-[var(--border)] bg-[var(--surface-alt)] p-1"
                            role="group"
                            aria-label={t('vocabCurriculum.readingLengthAria')}
                        >
                            {READING_LENGTHS.map((opt) => {
                                const active = lengthMode === opt.id;
                                return (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        aria-pressed={active}
                                        disabled={readingSubmitting}
                                        onClick={() => setLengthMode(opt.id)}
                                        className={cn(
                                            'min-h-9 cursor-pointer rounded-[var(--r-sm)] px-3 text-sm font-bold transition-colors',
                                            active
                                                ? 'bg-[var(--surface)] text-[var(--teal)] shadow-xs'
                                                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                                        )}
                                    >
                                        {t(opt.labelKey)}
                                    </button>
                                );
                            })}
                        </div>

                        <Button
                            variant="primary"
                            size="sm"
                            className="ml-auto shrink-0"
                            disabled={!canGenerateReading}
                            onClick={handleGenerateReading}
                        >
                            {readingSubmitting ? (
                                <>
                                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                                    {t('vocabCurriculum.readingGenerating')}
                                </>
                            ) : (
                                <>
                                    <Sparkles size={15} aria-hidden="true" />
                                    {t('vocabCurriculum.readingGenerateBtn')}
                                    {showReadingPaidBadge ? (
                                        <span
                                            className="ml-1 inline-flex items-center gap-1 font-mono text-xs opacity-90"
                                            aria-label={`${readingRequiredCost} credit`}
                                        >
                                            <Coins size={14} aria-hidden="true" />
                                            {readingRequiredCost}
                                        </span>
                                    ) : null}
                                </>
                            )}
                        </Button>
                    </div>
                )}

                {mode === 'quiz' && quizInsufficient ? (
                    <p role="alert" className="t-micro font-semibold text-[var(--wrong)]">
                        {t('vocabCurriculum.readingInsufficientCredit', {
                            cost: quizRequiredCost,
                            balance: balance ?? 0,
                        })}
                    </p>
                ) : null}

                {mode === 'reading' && readingInsufficient ? (
                    <p role="alert" className="t-micro font-semibold text-[var(--wrong)]">
                        {t('vocabCurriculum.readingInsufficientCredit', {
                            cost: readingRequiredCost,
                            balance: balance ?? 0,
                        })}
                    </p>
                ) : mode === 'reading' && missingTopic ? (
                    <p className="t-micro muted">{t('vocabCurriculum.readingNoTopicsYet')}</p>
                ) : null}

                {mode === 'quiz' && quizError ? (
                    <div
                        role="alert"
                        className="flex gap-3 rounded-[var(--r-card)] border-2 border-[var(--border-strong)] p-3.5"
                    >
                        <span aria-hidden="true" className="text-[var(--wrong)]">
                            <AlertTriangle size={20} />
                        </span>
                        <div className="min-w-0 flex-1">
                            <strong className="t-label block">
                                {notEnoughQuizData
                                    ? t('vocabTest.notEnoughDataTitle')
                                    : t('common.error.generic')}
                            </strong>
                            <p className="t-micro muted mt-1">
                                {notEnoughQuizData
                                    ? t('vocabTest.notEnoughDataBody')
                                    : t('vocabTest.generateFailedBody')}
                            </p>
                            {notEnoughQuizData ? (
                                <ButtonLink
                                    to="/dictionary"
                                    size="sm"
                                    variant="primary"
                                    className="mt-2"
                                >
                                    {t('vocabTest.openDictionary')}
                                </ButtonLink>
                            ) : null}
                        </div>
                    </div>
                ) : null}

                {mode === 'reading' && readingError ? (
                    <p role="alert" className="t-micro font-semibold text-[var(--wrong)]">
                        {readingError}
                    </p>
                ) : null}

                {queuedNotice ? (
                    <p role="status" className="t-micro muted flex items-center gap-2">
                        <Loader2
                            size={14}
                            className="animate-spin text-[var(--teal)]"
                            aria-hidden="true"
                        />
                        {t('vocabCurriculum.vocabTestQueuedNotice')}
                    </p>
                ) : null}
            </Card>

            {/* --- Saved Assessments List + Synced 2-Option Filter --------- */}
            <section className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="t-h2">{t('vocabCurriculum.vocabTestListHeading')}</h2>
                    <div
                        className="inline-flex rounded-[var(--r-control)] border-2 border-[var(--border)] bg-[var(--surface-alt)] p-1"
                        role="tablist"
                        aria-label={t('vocabCurriculum.vocabTestFilterAria')}
                    >
                        {MODE_OPTIONS.map((opt) => {
                            const active = mode === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => handleSelectMode(opt.id)}
                                    className={cn(
                                        'min-h-9 cursor-pointer rounded-[var(--r-sm)] px-3.5 text-sm font-bold transition-colors',
                                        active
                                            ? 'bg-[var(--surface)] text-[var(--teal)] shadow-xs'
                                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                                    )}
                                >
                                    {t(opt.labelKey)}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {mode === 'quiz' ? (
                    <>
                        <AsyncBoundary
                            loading={quizList.loading}
                            error={quizList.error}
                            isEmpty={
                                !quizList.loading &&
                                !quizList.error &&
                                visibleQuizzes.length === 0
                            }
                            onRetry={quizList.reload}
                            skeleton={
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {Array.from({ length: 3 }, (_, i) => (
                                        <SkeletonCard key={i} lines={3} />
                                    ))}
                                </div>
                            }
                            emptyTitle={t('vocabTest.emptyTitle')}
                            emptyBody={t('vocabTest.emptyBody')}
                            emptyAction={
                                <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={() => handleGenerateQuiz(10)}
                                    disabled={!canGenerateQuiz}
                                >
                                    {t('vocabCurriculum.vocabTestCreateQuizBtn')}
                                </Button>
                            }
                        >
                            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {visibleQuizzes.map((test) => {
                                    const generatingThis = isGenerating(test.status);
                                    const accuracy =
                                        test.latestAccuracyPercent != null
                                            ? Math.round(test.latestAccuracyPercent)
                                            : null;
                                    const isCompleted =
                                        test.latestAttemptStatus === 'COMPLETED' ||
                                        (test.attemptCount > 0 && accuracy != null);
                                    const isNew =
                                        !generatingThis &&
                                        !isCompleted &&
                                        isCreatedWithinLastDay(test.createdAt);
                                    const title = test.title ?? t('vocabTest.untitled');
                                    const hasHeaderRow = generatingThis || isNew;
                                    const actionVerb = isCompleted
                                        ? t('vocabTest.retake')
                                        : t('vocabTest.start');

                                    return (
                                        <li key={test.testId}>
                                            <Card
                                                level="edge"
                                                padding="lg"
                                                className="flex h-full flex-col gap-3"
                                            >
                                                {hasHeaderRow ? (
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        {generatingThis ? (
                                                            <Chip tone="amber" icon={Loader2}>
                                                                {t('vocabTest.statusGenerating')}
                                                            </Chip>
                                                        ) : null}
                                                        {isNew ? (
                                                            <Chip tone="amber">
                                                                {t('vocabTest.tagNew')}
                                                            </Chip>
                                                        ) : null}
                                                    </div>
                                                ) : null}

                                                <h3
                                                    title={title}
                                                    className="t-h3 line-clamp-2 min-h-[2.75em] leading-snug"
                                                >
                                                    {title}
                                                </h3>

                                                <RowBox
                                                    center
                                                    wrap
                                                    className="gap-x-4 gap-y-2 px-3 py-2.5"
                                                >
                                                    {test.questionCount ? (
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                                            <ListChecks
                                                                size={15}
                                                                className="shrink-0 text-[var(--teal)]"
                                                                aria-hidden="true"
                                                            />
                                                            {t('vocabTest.questionCount', {
                                                                count: test.questionCount,
                                                            })}
                                                        </span>
                                                    ) : null}
                                                    {test.estimatedMinutes ? (
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                                            <Clock
                                                                size={15}
                                                                className="shrink-0 text-[var(--info)]"
                                                                aria-hidden="true"
                                                            />
                                                            {t('home.minutes', {
                                                                count: test.estimatedMinutes,
                                                            })}
                                                        </span>
                                                    ) : null}
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                                        <RotateCcw
                                                            size={15}
                                                            className="shrink-0 text-[var(--attention)]"
                                                            aria-hidden="true"
                                                        />
                                                        {test.attemptCount > 0
                                                            ? t('vocabTest.attemptCount', {
                                                                  count: test.attemptCount,
                                                              })
                                                            : t('vocabTest.notAttempted')}
                                                    </span>
                                                    {accuracy != null ? (
                                                        <span
                                                            className={
                                                                'ml-auto inline-flex h-[22px] shrink-0 items-center rounded-[var(--r-chip)] px-2 font-mono text-xs font-bold tabular-nums ' +
                                                                (accuracy >= 80
                                                                    ? 'bg-[var(--teal-soft)] text-[var(--teal)]'
                                                                    : 'bg-[var(--amber-soft)] text-[var(--attention)]')
                                                            }
                                                        >
                                                            {accuracy}%
                                                        </span>
                                                    ) : null}
                                                </RowBox>

                                                <div className="mt-auto pt-1">
                                                    <Button
                                                        variant={
                                                            generatingThis ? 'ghost' : 'primary'
                                                        }
                                                        size="sm"
                                                        block
                                                        disabled={generatingThis}
                                                        aria-label={`${actionVerb}: ${title}`}
                                                        onClick={() =>
                                                            navigate(
                                                                `/vocabulary/test?testId=${encodeURIComponent(test.testId)}`
                                                            )
                                                        }
                                                    >
                                                        {generatingThis ? (
                                                            t('vocabTest.waitForReady')
                                                        ) : isCompleted ? (
                                                            <>
                                                                <RotateCcw
                                                                    size={15}
                                                                    aria-hidden="true"
                                                                />
                                                                {t('vocabTest.retake')}
                                                            </>
                                                        ) : (
                                                            <>
                                                                {t('vocabTest.start')}
                                                                <ArrowRight
                                                                    size={15}
                                                                    aria-hidden="true"
                                                                />
                                                            </>
                                                        )}
                                                    </Button>
                                                </div>
                                            </Card>
                                        </li>
                                    );
                                })}
                            </ul>
                        </AsyncBoundary>

                        <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                            <Link to="/vocabulary/history" className="t-label text-[var(--teal)]">
                                <span className="inline-flex items-center gap-2">
                                    <Clock size={16} aria-hidden="true" />
                                    {t('vocabTest.historyLink')}
                                </span>
                            </Link>
                            {visibleQuizzes.some((item) => isGenerating(item.status)) ? (
                                <Button size="sm" variant="ghost" onClick={quizList.reload}>
                                    <RefreshCw size={15} aria-hidden="true" />
                                    {t('common.retry')}
                                </Button>
                            ) : null}
                        </div>
                    </>
                ) : (
                    <AsyncBoundary
                        loading={readingList.loading}
                        error={readingList.error}
                        onRetry={readingList.reload}
                        isEmpty={
                            !readingList.loading &&
                            !readingList.error &&
                            readingList.items.length === 0
                        }
                        skeleton={
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {Array.from({ length: 3 }, (_, i) => (
                                    <SkeletonCard key={i} lines={3} />
                                ))}
                            </div>
                        }
                        emptyTitle={t('vocabCurriculum.readingEmptyTitle')}
                        emptyBody={t('vocabCurriculum.readingEmptyBody')}
                    >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {readingList.items.map((item) => {
                                const pendingThis = isPendingReading(item.status);
                                const hasAttempts = (item.attemptCount ?? 0) > 0;
                                const score = item.bestScorePercent;

                                return (
                                    <Card
                                        key={item.id}
                                        level="edge"
                                        padding="lg"
                                        className="flex flex-col gap-3"
                                    >
                                        <div className="flex flex-wrap items-center gap-2">
                                            {pendingThis ? (
                                                <Chip tone="amber" icon={Loader2}>
                                                    {t('vocabCurriculum.readingStatusGenerating')}
                                                </Chip>
                                            ) : null}
                                            <Chip tone="teal">{item.cefrLevel}</Chip>
                                            <Chip>{item.sourceLabel}</Chip>
                                        </div>

                                        <h3 className="t-h3 line-clamp-2 min-h-[2.75em] leading-[1.375]">
                                            {item.title}
                                        </h3>

                                        {pendingThis ? (
                                            <RowBox wrap className="gap-x-3 gap-y-2 px-3 py-2.5">
                                                <span className="t-micro inline-flex items-center gap-1.5 font-bold text-[var(--ink-soft)]">
                                                    <BookOpen
                                                        size={15}
                                                        className="text-[var(--teal)]"
                                                        aria-hidden="true"
                                                    />
                                                    {t('vocabCurriculum.readingTargetWordsMetric', {
                                                        count: item.targetWordCount,
                                                    })}
                                                </span>
                                                <span className="t-micro muted">
                                                    {t('vocabCurriculum.readingWillNotifyHint')}
                                                </span>
                                            </RowBox>
                                        ) : (
                                            <RowBox wrap className="gap-x-3 gap-y-2 px-3 py-2.5">
                                                <span className="t-micro inline-flex items-center gap-1.5 font-bold text-[var(--ink-soft)]">
                                                    <BookOpen
                                                        size={15}
                                                        className="text-[var(--teal)]"
                                                        aria-hidden="true"
                                                    />
                                                    {t('vocabCurriculum.readingTargetWordsMetric', {
                                                        count: item.targetWordCount,
                                                    })}
                                                </span>
                                                <span className="t-micro inline-flex items-center gap-1.5 font-bold text-[var(--ink-soft)]">
                                                    <Check
                                                        size={15}
                                                        className="text-[var(--info)]"
                                                        aria-hidden="true"
                                                    />
                                                    {t('vocabCurriculum.readingQuestionsMetric', {
                                                        count: item.questionCount,
                                                    })}
                                                </span>
                                                <span className="t-micro inline-flex items-center gap-1.5 font-bold text-[var(--ink-soft)]">
                                                    <RotateCcw
                                                        size={15}
                                                        className="text-[var(--attention)]"
                                                        aria-hidden="true"
                                                    />
                                                    {hasAttempts
                                                        ? t('vocabCurriculum.readingAttemptsMetric', {
                                                              count: item.attemptCount,
                                                          })
                                                        : t('vocabCurriculum.readingNotAttempted')}
                                                </span>
                                                {score !== null && score !== undefined ? (
                                                    <Chip
                                                        tone={score >= 80 ? 'teal' : 'amber'}
                                                        className="ml-auto h-[22px] px-2 font-mono text-xs tabular-nums"
                                                    >
                                                        {score}%
                                                    </Chip>
                                                ) : null}
                                            </RowBox>
                                        )}

                                        <div className="flex-1" />

                                        {pendingThis ? (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                block
                                                onClick={readingList.reload}
                                            >
                                                <RefreshCw size={15} aria-hidden="true" />
                                                {t('vocabCurriculum.readingRefreshCta')}
                                            </Button>
                                        ) : (
                                            <ButtonLink
                                                to={`/vocabulary/reading/${item.id}`}
                                                variant="primary"
                                                size="sm"
                                                block
                                            >
                                                {hasAttempts ? (
                                                    <>
                                                        <RotateCcw size={15} aria-hidden="true" />
                                                        {t('vocabCurriculum.readingReadAgainCta')}
                                                    </>
                                                ) : (
                                                    <>
                                                        {t('vocabCurriculum.readingReadNowCta')}
                                                        <ArrowRight size={15} aria-hidden="true" />
                                                    </>
                                                )}
                                            </ButtonLink>
                                        )}
                                    </Card>
                                );
                            })}
                        </div>
                    </AsyncBoundary>
                )}
            </section>
        </div>
    );
}
