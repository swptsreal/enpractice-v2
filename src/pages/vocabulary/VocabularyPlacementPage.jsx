import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Button, ButtonLink } from '../../components/ui/Button';
import { AnswerTile } from '../../components/ui/AnswerTile';
import { Chip, ProgressBar } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { vocabCurriculumApi } from '../../api';
import { unwrapData } from '../../api/envelope';

const KEY_LABELS = ['1', '2', '3', '4'];

function renderPromptWithBlank(prompt) {
    const raw = String(prompt ?? '');
    if (!raw.includes('______')) return raw;
    const parts = raw.split('______');
    return parts.map((segment, idx) => (
        <span key={idx}>
            {segment}
            {idx < parts.length - 1 ? (
                <span className="inline-block border-b-[3px] border-[var(--teal)] px-2.5 font-mono text-[var(--teal)]">
                    ______
                </span>
            ) : null}
        </span>
    ));
}

/**
 * Vocabulary Placement Test — `/vocabulary/placement` (mockup `06e-vocabulary-placement.html`).
 *
 * Take layout outside the app shell:
 *   - 16 deterministic CEFR-tiered questions (A2, B1, B2, C1 × 4), 1 question per screen.
 *   - Free (0 credit), no mid-test verdict so level estimation stays objective.
 *   - Keyboard shortcuts 1–4 select an answer; server grades all answers on submit.
 */
export default function VocabularyPlacementPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    const [attemptNonce, setAttemptNonce] = useState(0);
    const startedAtRef = useRef(0);

    const reload = useCallback(() => {
        setLoading(true);
        setError(null);
        setSubmitError(null);
        setIndex(0);
        setAnswers({});
        startedAtRef.current = Date.now();
        setAttemptNonce((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        startedAtRef.current = Date.now();
        vocabCurriculumApi
            .startPlacement()
            .then((res) => {
                if (cancelled) return;
                setSession(unwrapData(res));
                setLoading(false);
            })
            .catch((err) => {
                if (cancelled) return;
                setError(err);
                setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [attemptNonce]);

    const questions = useMemo(() => session?.questions ?? [], [session]);
    const total = questions.length;
    const current = questions[index] ?? null;
    const selectedOption = current ? answers[current.id] ?? null : null;
    const isLast = total > 0 && index === total - 1;
    const answeredCount = useMemo(
        () => questions.filter((q) => Boolean(answers[q.id])).length,
        [questions, answers]
    );
    const progressPct = total > 0 ? Math.round(((index + 1) / total) * 100) : 0;

    const selectOption = useCallback(
        (opt) => {
            if (!current || submitting) return;
            setSubmitError(null);
            setAnswers((prev) => ({ ...prev, [current.id]: opt }));
        },
        [current, submitting]
    );

    const handleSubmit = useCallback(async () => {
        if (!session?.attemptId || submitting) return;
        setSubmitting(true);
        setSubmitError(null);
        const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        const payload = {
            durationSeconds,
            answers: questions.map((q) => ({
                questionId: q.id,
                selectedOption: answers[q.id] ?? '',
            })),
        };
        try {
            const res = await vocabCurriculumApi.submitPlacement(session.attemptId, payload);
            const result = unwrapData(res);
            navigate(`/vocabulary/placement/result/${result.attemptId ?? session.attemptId}`, {
                replace: true,
                state: { result },
            });
        } catch (err) {
            setSubmitError(err?.response?.data?.message || err?.message || t('common.error.generic'));
            setSubmitting(false);
        }
    }, [answers, navigate, questions, session, submitting, t]);

    const handleNext = useCallback(() => {
        if (!current || !selectedOption || submitting) return;
        if (isLast) {
            handleSubmit();
        } else {
            setIndex((i) => Math.min(total - 1, i + 1));
        }
    }, [current, handleSubmit, isLast, selectedOption, submitting, total]);

    useEffect(() => {
        if (!current || submitting) return undefined;
        function onKeyDown(e) {
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            const num = Number(e.key);
            if (num >= 1 && num <= 4) {
                const opt = current.options?.[num - 1];
                if (opt) {
                    e.preventDefault();
                    selectOption(opt);
                }
            } else if (e.key === 'Enter' && selectedOption) {
                e.preventDefault();
                handleNext();
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [current, handleNext, selectOption, selectedOption, submitting]);

    return (
        <div className="flex min-h-dvh flex-col bg-[var(--canvas)]">
            <header className="sticky top-0 z-20 border-b-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div className="mx-auto flex w-full max-w-[720px] items-center gap-3">
                    <ButtonLink
                        to="/path?tab=vocabulary"
                        variant="ghost"
                        size="sm"
                        iconOnly
                        aria-label={t('vocabCurriculum.placementExitAria')}
                    >
                        <X size={18} aria-hidden="true" />
                    </ButtonLink>
                    <div className="min-w-0 flex-1">
                        <ProgressBar
                            value={progressPct}
                            tone="teal"
                            label={t('vocabCurriculum.placementProgressLabel', {
                                current: Math.min(index + 1, total || 1),
                                total: total || 16,
                            })}
                        />
                    </div>
                    <span className="t-label shrink-0 font-mono tabular-nums">
                        {total > 0 ? `${index + 1} / ${total}` : '—'}
                    </span>
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-4 py-8">
                <AsyncBoundary
                    loading={loading}
                    error={error}
                    onRetry={reload}
                    isEmpty={!loading && !error && !current}
                    emptyTitle={t('vocabCurriculum.placementEmptyTitle')}
                    emptyBody={t('vocabCurriculum.placementEmptyBody')}
                >
                    {current ? (
                        <div>
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                                <Chip tone="teal">
                                    {t('vocabCurriculum.placementTierBadge', { level: current.cefrLevel })}
                                </Chip>
                                <Chip>
                                    {current.type === 'CLOZE_MCQ'
                                        ? t('vocabCurriculum.placementTypeCloze')
                                        : t('vocabCurriculum.placementTypeMeaning')}
                                </Chip>
                                <span className="t-micro muted ml-auto">{t('vocabCurriculum.freeBadge')}</span>
                            </div>

                            <h1 className="t-h2 leading-snug">{renderPromptWithBlank(current.prompt)}</h1>
                            <p className="t-micro muted mt-1.5">
                                {current.hint
                                    ? `${current.hint} · ${t('vocabCurriculum.placementShortcutHint')}`
                                    : t('vocabCurriculum.placementShortcutHint')}
                            </p>

                            <div className="mt-5 flex flex-col gap-2.5" role="group" aria-label={t('vocabCurriculum.placementOptionsAria')}>
                                {(current.options ?? []).map((opt, idx) => {
                                    const isSelected = selectedOption === opt;
                                    return (
                                        <AnswerTile
                                            key={`${current.id}-${idx}`}
                                            keyLabel={KEY_LABELS[idx] ?? String(idx + 1)}
                                            state={isSelected ? 'selected' : 'idle'}
                                            onClick={() => selectOption(opt)}
                                        >
                                            {opt}
                                        </AnswerTile>
                                    );
                                })}
                            </div>

                            {submitError ? (
                                <p role="alert" className="t-micro mt-3 font-semibold text-[var(--wrong)]">
                                    {submitError}
                                </p>
                            ) : null}
                        </div>
                    ) : null}
                </AsyncBoundary>
            </main>

            {current ? (
                <footer className="sticky bottom-0 z-20 border-t-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
                    <div className="mx-auto flex w-full max-w-[720px] items-center gap-3">
                        {index > 0 ? (
                            <Button
                                variant="ghost"
                                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                                disabled={submitting}
                            >
                                <ArrowLeft size={18} aria-hidden="true" />
                                {t('vocabCurriculum.placementPrev')}
                            </Button>
                        ) : null}
                        <div className="flex-1 text-right">
                            {!selectedOption ? (
                                <span id="placement-pick-hint" className="t-micro muted">
                                    {t('vocabCurriculum.placementPickHint')}
                                </span>
                            ) : isLast && answeredCount < total ? (
                                <span className="t-micro muted">
                                    {t('vocabCurriculum.placementAnsweredCount', {
                                        answered: answeredCount,
                                        total,
                                    })}
                                </span>
                            ) : null}
                        </div>
                        <Button
                            variant="primary"
                            size="lg"
                            disabled={!selectedOption || submitting}
                            aria-describedby={!selectedOption ? 'placement-pick-hint' : undefined}
                            onClick={handleNext}
                        >
                            {submitting
                                ? t('vocabCurriculum.placementSubmitting')
                                : isLast
                                  ? t('vocabCurriculum.placementSubmit')
                                  : t('vocabCurriculum.placementNext')}
                            <ArrowRight size={18} aria-hidden="true" />
                        </Button>
                    </div>
                </footer>
            ) : null}
        </div>
    );
}
