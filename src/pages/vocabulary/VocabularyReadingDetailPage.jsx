import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, Headphones, Loader2, RefreshCw, RotateCcw, X } from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { AnswerTile } from '../../components/ui/AnswerTile';
import { Chip } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Lexi } from '../../components/mascot/Lexi';
import { cn } from '../../lib/cn';
import { vocabCurriculumApi } from '../../api';
import { unwrapData } from '../../api/envelope';
import { useAsyncData } from '../../hooks/useAsyncData';
import { speak as speakVocabularyTts, stopSpeaking } from '../../utils/ttsHelper';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripInlineMarkdown(text) {
    return String(text ?? '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/\*([^*\n]+)\*/g, '$1')
        .replace(/`([^`\n]+)`/g, '$1')
        .replace(/\*\*/g, '');
}

function buildTargetWordRegex(targetWords = []) {
    const cleaned = targetWords
        .map((tw) => String(tw?.word ?? '').trim())
        .filter(Boolean)
        .sort((a, b) => b.length - a.length);
    if (!cleaned.length) return null;
    const patterns = cleaned.map((w) => {
        const escaped = escapeRegex(w);
        if (/\s/.test(w)) {
            return `\\b${escaped}\\b`;
        }
        return `\\b${escaped}(?:s|es|ed|d|ing|er|est|ly)?\\b`;
    });
    return new RegExp(`(${patterns.join('|')})`, 'gi');
}

function findMatchingTargetWord(token, targetWords = []) {
    const lower = String(token ?? '').trim().toLowerCase();
    if (!lower) return null;
    const exact = targetWords.find((tw) => tw.word.trim().toLowerCase() === lower);
    if (exact) return exact;
    return (
        targetWords.find((tw) => {
            const base = tw.word.trim().toLowerCase();
            return base.length >= 3 && lower.startsWith(base);
        }) ?? null
    );
}

/**
 * Vocabulary AI Reading Passage — Focused Take Mode outside the app shell
 * (`/vocabulary/reading/:readingId`, mockup `08e-vocabulary-reading-detail.html`).
 *
 * No sidebar, no mobile tab bar, no floating Lexi:
 *   - Sticky top bar with exit button, passage title, CEFR/source meta, and progress/score chip.
 *   - Desktop 2-column split (`1.2fr 0.8fr`), mobile 2-tab switch (`Bài đọc` / `Câu hỏi`).
 *   - Sticky bottom footer with exit link and Submit / Retry action.
 */
export default function VocabularyReadingDetailPage() {
    const { readingId } = useParams();
    const { state } = useLocation();
    const { t } = useTranslation();

    const preloaded = state?.detail ?? null;
    const loader = useCallback(
        () =>
            preloaded && String(preloaded.id) === String(readingId)
                ? Promise.resolve(preloaded)
                : vocabCurriculumApi.getReadingDetail(readingId).then(unwrapData),
        [preloaded, readingId]
    );
    const { data, loading, error, reload } = useAsyncData(
        loader,
        `vocab-reading:${readingId}`
    );

    const detail = preloaded && String(preloaded.id) === String(readingId) ? preloaded : data;

    const [mobileTab, setMobileTab] = useState('passage');
    const [selectedWordKey, setSelectedWordKey] = useState(null);
    const [answers, setAnswers] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    const [graded, setGraded] = useState(null);

    useEffect(() => () => stopSpeaking(), []);

    const targetWords = useMemo(() => detail?.targetWords ?? [], [detail]);
    const questions = useMemo(() => detail?.questions ?? [], [detail]);
    const isReady = Boolean(detail && detail.status !== 'PENDING' && detail.status !== 'FAILED');

    const activeWord = useMemo(() => {
        if (!targetWords.length) return null;
        if (selectedWordKey) {
            const hit = targetWords.find(
                (tw) => tw.word.trim().toLowerCase() === selectedWordKey
            );
            if (hit) return hit;
        }
        return targetWords[0];
    }, [selectedWordKey, targetWords]);

    const highlightRegex = useMemo(() => buildTargetWordRegex(targetWords), [targetWords]);

    const paragraphs = useMemo(() => {
        const raw = stripInlineMarkdown(detail?.passage ?? '').trim();
        if (!raw) return [];
        return raw.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    }, [detail?.passage]);

    const answeredCount = useMemo(
        () => questions.filter((q) => answers[q.id] !== undefined).length,
        [questions, answers]
    );
    const allAnswered = questions.length > 0 && answeredCount === questions.length;

    const resultsByQuestionId = useMemo(() => {
        const map = {};
        for (const item of graded?.results ?? []) {
            map[item.questionId] = item;
        }
        return map;
    }, [graded]);

    function renderParagraph(text, pIdx) {
        if (!highlightRegex) return text;
        const segments = text.split(highlightRegex);
        return segments.map((seg, idx) => {
            if (idx % 2 === 0) return seg;
            const matched = findMatchingTargetWord(seg, targetWords);
            if (!matched) return seg;
            const norm = matched.word.trim().toLowerCase();
            const isActive = activeWord?.word?.trim().toLowerCase() === norm;
            return (
                <button
                    key={`${pIdx}-${idx}`}
                    type="button"
                    onClick={() => setSelectedWordKey(norm)}
                    aria-pressed={isActive}
                    className={cn(
                        'mx-0.5 inline cursor-pointer rounded-[var(--r-sm)] border-b-2 px-1.5 py-0.5 font-bold transition-colors',
                        isActive
                            ? 'border-[var(--teal-strong)] bg-[var(--teal)] text-[var(--on-teal)]'
                            : 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)] hover:brightness-95'
                    )}
                >
                    {seg}
                </button>
            );
        });
    }

    async function handleSubmit() {
        if (!detail?.id || !allAnswered || submitting) return;
        setSubmitting(true);
        setSubmitError(null);
        try {
            const payload = {
                answers: questions.map((q) => ({
                    questionId: q.id,
                    selectedIndex: answers[q.id],
                })),
            };
            const res = await vocabCurriculumApi.submitReading(detail.id, payload).then(unwrapData);
            setGraded(res);
        } catch (err) {
            setSubmitError(
                err?.response?.data?.message || err?.message || t('common.error.generic')
            );
        } finally {
            setSubmitting(false);
        }
    }

    function handleRetry() {
        setAnswers({});
        setGraded(null);
        setSubmitError(null);
    }

    return (
        <div className="flex min-h-dvh flex-col bg-[var(--canvas)]">
            {/* Sticky Take Bar */}
            <header className="sticky top-0 z-20 border-b-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div className="mx-auto flex w-full max-w-[1200px] items-center gap-3">
                    <ButtonLink
                        to="/vocabulary?tab=test&type=reading"
                        variant="ghost"
                        size="sm"
                        iconOnly
                        aria-label={t('vocabCurriculum.readingBackToList')}
                    >
                        <X size={18} aria-hidden="true" />
                    </ButtonLink>
                    <div className="min-w-0 flex-1">
                        <h1 className="t-h3 truncate">
                            {detail?.title ?? t('vocabCurriculum.vocabTabReading')}
                        </h1>
                        {detail ? (
                            <span className="t-micro muted block truncate">
                                {t('vocabCurriculum.readingDetailSubtitle', {
                                    cefr: detail.cefrLevel,
                                    source: detail.sourceLabel,
                                    words: targetWords.length,
                                })}
                            </span>
                        ) : null}
                    </div>
                    {isReady ? (
                        graded ? (
                            <Chip
                                tone={graded.scorePercent >= 75 ? 'correct' : 'amber'}
                                icon={Check}
                                className="shrink-0"
                            >
                                {graded.correctCount}/{graded.totalQuestions} ({graded.scorePercent}%)
                            </Chip>
                        ) : (
                            <Chip tone="teal" className="shrink-0">
                                {t('vocabCurriculum.readingQuizProgress', {
                                    answered: answeredCount,
                                    total: questions.length,
                                })}
                            </Chip>
                        )
                    ) : null}
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 py-5">
                <AsyncBoundary
                    loading={!detail && loading}
                    error={!detail ? error : null}
                    onRetry={reload}
                    isEmpty={!loading && !detail}
                    emptyTitle={t('vocabCurriculum.readingEmptyTitle')}
                    emptyBody={t('vocabCurriculum.readingEmptyBody')}
                >
                    {detail && detail.status === 'PENDING' ? (
                        <Card
                            level="edge"
                            padding="xl"
                            className="mx-auto my-auto flex w-full max-w-[560px] flex-col items-center gap-3 text-center"
                        >
                            <Lexi mood="explain" size="md" />
                            <Chip tone="amber" icon={Loader2}>
                                {t('vocabCurriculum.readingStatusGenerating')}
                            </Chip>
                            <h2 className="t-h3">{t('vocabCurriculum.readingPendingDetailTitle')}</h2>
                            <p className="t-micro muted">
                                {t('vocabCurriculum.readingPendingDetailBody')}
                            </p>
                            <div className="mt-2 flex flex-wrap justify-center gap-2">
                                <Button variant="primary" size="sm" onClick={reload}>
                                    <RefreshCw size={15} aria-hidden="true" />
                                    {t('vocabCurriculum.readingRefreshCta')}
                                </Button>
                                <ButtonLink to="/vocabulary?tab=test&type=reading" variant="ghost" size="sm">
                                    {t('vocabCurriculum.readingBackToList')}
                                </ButtonLink>
                            </div>
                        </Card>
                    ) : detail && detail.status === 'FAILED' ? (
                        <Card
                            level="edge"
                            padding="xl"
                            className="mx-auto my-auto flex w-full max-w-[560px] flex-col items-center gap-3 text-center"
                        >
                            <Lexi mood="sad" size="md" />
                            <Chip tone="wrong">{t('vocabCurriculum.readingStatusFailed')}</Chip>
                            <h2 className="t-h3">{t('vocabCurriculum.readingFailedDetailTitle')}</h2>
                            <p className="t-micro muted">
                                {detail.errorMessage || t('vocabCurriculum.readingCreditRefunded')}
                            </p>
                            <ButtonLink
                                to="/vocabulary?tab=test&type=reading"
                                variant="primary"
                                size="sm"
                                className="mt-2"
                            >
                                {t('vocabCurriculum.readingBackToList')}
                            </ButtonLink>
                        </Card>
                    ) : detail ? (
                        <>
                            {/* Mobile 2-tab switch */}
                            <div
                                className="mb-4 flex border-b-2 border-[var(--border)] lg:hidden"
                                role="tablist"
                                aria-label={t('vocabCurriculum.readingMobileTabsAria')}
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={mobileTab === 'passage'}
                                    onClick={() => setMobileTab('passage')}
                                    className={cn(
                                        '-mb-0.5 flex-1 cursor-pointer border-b-2 px-4 py-2.5 text-sm font-bold',
                                        mobileTab === 'passage'
                                            ? 'border-[var(--teal)] text-[var(--teal)]'
                                            : 'border-transparent text-[var(--ink-muted)]'
                                    )}
                                >
                                    {t('vocabCurriculum.readingTabPassage')}
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={mobileTab === 'quiz'}
                                    onClick={() => setMobileTab('quiz')}
                                    className={cn(
                                        '-mb-0.5 flex-1 cursor-pointer border-b-2 px-4 py-2.5 text-sm font-bold',
                                        mobileTab === 'quiz'
                                            ? 'border-[var(--teal)] text-[var(--teal)]'
                                            : 'border-transparent text-[var(--ink-muted)]'
                                    )}
                                >
                                    {t('vocabCurriculum.readingTabQuestions', {
                                        count: questions.length,
                                    })}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
                                {/* Left: Sticky reading passage + inline target-word box */}
                                <Card
                                    level="edge"
                                    padding="xl"
                                    className={cn(
                                        'flex flex-col gap-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100dvh-168px)] lg:overflow-y-auto',
                                        mobileTab !== 'passage' && 'hidden lg:flex'
                                    )}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Chip tone="teal">{detail.cefrLevel}</Chip>
                                            <Chip>
                                                {t('vocabCurriculum.readingTargetWordsMetric', {
                                                    count: targetWords.length,
                                                })}
                                            </Chip>
                                        </div>
                                        <span className="t-micro muted">
                                            {t('vocabCurriculum.readingTapWordHint')}
                                        </span>
                                    </div>

                                    <div className="t-body max-w-[68ch] space-y-3 leading-[1.75]">
                                        {paragraphs.map((para, pIdx) => (
                                            <p key={pIdx}>{renderParagraph(para, pIdx)}</p>
                                        ))}
                                    </div>

                                    {activeWord ? (
                                        <RowBox
                                            center
                                            wrap
                                            role="region"
                                            aria-label={t('vocabCurriculum.readingWordBoxAria', {
                                                word: activeWord.word,
                                            })}
                                            className="justify-between gap-3 border-[var(--teal)] bg-[var(--teal-soft)]"
                                        >
                                            <div className="min-w-[180px] flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <strong className="t-label">{activeWord.word}</strong>
                                                    {activeWord.ipa ? (
                                                        <span className="t-micro font-mono text-[var(--teal)]">
                                                            {activeWord.ipa}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                <span className="t-micro soft mt-0.5 block">
                                                    {activeWord.meaningVi}
                                                </span>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                aria-label={t('vocabCurriculum.listenWord', {
                                                    word: activeWord.word,
                                                })}
                                                onClick={() => speakVocabularyTts(activeWord.word, 'en', 1.0)}
                                            >
                                                <Headphones size={15} aria-hidden="true" />
                                                {t('vocabCurriculum.listen')}
                                            </Button>
                                        </RowBox>
                                    ) : null}
                                </Card>

                                {/* Right: Comprehension Questions */}
                                <Card
                                    level="edge"
                                    padding="xl"
                                    className={cn(
                                        'flex flex-col gap-4',
                                        mobileTab !== 'quiz' && 'hidden lg:flex'
                                    )}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <h2 className="t-h3">{t('vocabCurriculum.readingQuizTitle')}</h2>
                                    </div>

                                    <div className="flex flex-col gap-3">
                                        {questions.map((q, qIdx) => {
                                            const selectedIdx = answers[q.id];
                                            const qResult = resultsByQuestionId[q.id] ?? null;
                                            return (
                                                <RowBox
                                                    key={q.id}
                                                    className="flex-col items-stretch gap-2.5"
                                                >
                                                    <strong className="t-label">
                                                        {qIdx + 1}. {q.question}
                                                    </strong>

                                                    <div className="flex flex-col gap-2">
                                                        {(q.options ?? []).map((opt, optIdx) => {
                                                            let tileState = 'idle';
                                                            if (qResult) {
                                                                if (optIdx === qResult.correctIndex) {
                                                                    tileState = 'correct';
                                                                } else if (
                                                                    optIdx === qResult.selectedIndex &&
                                                                    !qResult.correct
                                                                ) {
                                                                    tileState = 'wrong';
                                                                }
                                                            } else if (selectedIdx === optIdx) {
                                                                tileState = 'selected';
                                                            }

                                                            return (
                                                                <AnswerTile
                                                                    key={`${q.id}-${optIdx}`}
                                                                    keyLabel={
                                                                        OPTION_KEYS[optIdx] ?? String(optIdx + 1)
                                                                    }
                                                                    state={tileState}
                                                                    disabled={Boolean(qResult) || submitting}
                                                                    className="min-h-12 py-2.5 text-sm"
                                                                    onClick={() =>
                                                                        setAnswers((prev) => ({
                                                                            ...prev,
                                                                            [q.id]: optIdx,
                                                                        }))
                                                                    }
                                                                >
                                                                    {opt}
                                                                </AnswerTile>
                                                            );
                                                        })}
                                                    </div>

                                                    {qResult?.explanationVi ? (
                                                        <p className="t-micro soft rounded-[var(--r-sm)] bg-[var(--surface)] px-3 py-2">
                                                            {qResult.explanationVi}
                                                        </p>
                                                    ) : null}
                                                </RowBox>
                                            );
                                        })}
                                    </div>

                                    {submitError ? (
                                        <p role="alert" className="t-micro font-semibold text-[var(--wrong)]">
                                            {submitError}
                                        </p>
                                    ) : null}
                                </Card>
                            </div>
                        </>
                    ) : null}
                </AsyncBoundary>
            </main>

            {/* Sticky Take Footer */}
            {isReady ? (
                <footer className="sticky bottom-0 z-20 border-t-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
                    <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-3">
                        <ButtonLink to="/vocabulary?tab=test&type=reading" variant="ghost">
                            <ArrowLeft size={18} aria-hidden="true" />
                            {t('vocabCurriculum.readingBackToList')}
                        </ButtonLink>
                        <div className="flex-1 text-right">
                            {!graded && !allAnswered ? (
                                <span className="t-micro muted">
                                    {t('vocabCurriculum.readingAnswerAllHint')}
                                </span>
                            ) : null}
                        </div>
                        {graded ? (
                            <Button variant="primary" size="lg" onClick={handleRetry}>
                                <RotateCcw size={16} aria-hidden="true" />
                                {t('vocabCurriculum.readingRetryQuiz')}
                            </Button>
                        ) : (
                            <Button
                                variant="primary"
                                size="lg"
                                disabled={!allAnswered || submitting}
                                onClick={handleSubmit}
                            >
                                {submitting
                                    ? t('vocabCurriculum.placementSubmitting')
                                    : t('vocabCurriculum.placementSubmit')}
                            </Button>
                        )}
                    </div>
                </footer>
            ) : null}
        </div>
    );
}
