import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, BookOpen, Headphones, Mic, PenLine, X } from 'lucide-react';
import { ieltsPathApi } from '../../api';
import { unwrapData } from '../../api/envelope';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, ProgressBar, SkeletonCard } from '../../components/ui/Primitives';
import { AnswerTile } from '../../components/ui/AnswerTile';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Markdown } from '../../components/ui/Markdown';
import { Lexi } from '../../components/mascot/Lexi';
import { cn } from '../../lib/cn';
import { normalizeExamMarkdown } from '../../utils/ielts';

const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

function isCompletionType(questionType) {
    const t = String(questionType || '').toUpperCase();
    return (
        t === 'PASSAGE_COMPLETION' ||
        t === 'FORM_COMPLETION' ||
        t === 'SUMMARY_COMPLETION' ||
        t === 'SENTENCE_COMPLETION'
    );
}

function defaultOptionsForType(questionType) {
    const t = String(questionType || '').toUpperCase();
    if (t === 'TRUE_FALSE_NOT_GIVEN') return ['TRUE', 'FALSE', 'NOT GIVEN'];
    if (t === 'YES_NO_NOT_GIVEN') return ['YES', 'NO', 'NOT GIVEN'];
    return [];
}

export default function IeltsDiagnosticPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const [step, setStep] = useState('reading'); // 'reading' | 'listening' | 'optional'
    const [qIndex, setQIndex] = useState(0);
    const [readingAnswers, setReadingAnswers] = useState({});
    const [listeningAnswers, setListeningAnswers] = useState({});
    const startedAtRef = useRef(0);
    const initStartedRef = useRef(false);

    async function loadSession() {
        setLoading(true);
        setError(null);
        try {
            const res = await ieltsPathApi.startDiagnostic();
            setSession(unwrapData(res));
            startedAtRef.current = Date.now();
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (initStartedRef.current) return;
        initStartedRef.current = true;
        async function boot() {
            setLoading(true);
            setError(null);
            try {
                const res = await ieltsPathApi.startDiagnostic();
                setSession(unwrapData(res));
                startedAtRef.current = Date.now();
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        }
        boot();
    }, []);

    const readingQuestions = session?.reading?.questions ?? [];
    const listeningQuestions = session?.listening?.questions ?? [];

    const activeQuestions = step === 'reading' ? readingQuestions : step === 'listening' ? listeningQuestions : [];
    const currentQuestion = activeQuestions[qIndex] ?? null;
    const activeAnswers = step === 'reading' ? readingAnswers : listeningAnswers;

    const totalCore = readingQuestions.length + listeningQuestions.length;
    const answeredCore =
        Object.values(readingAnswers).filter((v) => String(v ?? '').trim() !== '').length +
        Object.values(listeningAnswers).filter((v) => String(v ?? '').trim() !== '').length;
    const progressPct =
        step === 'optional' ? 95 : totalCore > 0 ? Math.max(10, Math.round((answeredCore / totalCore) * 90)) : 20;

    function setAnswer(questionId, value) {
        if (step === 'reading') {
            setReadingAnswers((prev) => ({ ...prev, [questionId]: value }));
        } else if (step === 'listening') {
            setListeningAnswers((prev) => ({ ...prev, [questionId]: value }));
        }
    }

    function handleStepTab(nextStep) {
        setStep(nextStep);
        setQIndex(0);
    }

    function handlePrev() {
        if (step === 'optional') {
            setStep('listening');
            setQIndex(Math.max(0, listeningQuestions.length - 1));
            return;
        }
        if (qIndex > 0) {
            setQIndex((prev) => prev - 1);
            return;
        }
        if (step === 'listening') {
            setStep('reading');
            setQIndex(Math.max(0, readingQuestions.length - 1));
        }
    }

    function handleNext() {
        if (step === 'reading') {
            if (qIndex < readingQuestions.length - 1) {
                setQIndex((prev) => prev + 1);
            } else {
                setStep('listening');
                setQIndex(0);
            }
            return;
        }
        if (step === 'listening') {
            if (qIndex < listeningQuestions.length - 1) {
                setQIndex((prev) => prev + 1);
            } else {
                setStep('optional');
                setQIndex(0);
            }
            return;
        }
        handleComplete(true);
    }

    async function handleComplete(skippedOptional = true) {
        if (!session?.attemptId || submitting) return;
        setSubmitting(true);
        setError(null);
        try {
            const started = startedAtRef.current || Date.now();
            const durationSeconds = Math.max(10, Math.floor((Date.now() - started) / 1000));
            const payload = {
                readingAnswers: readingQuestions.map((q) => ({
                    questionId: q.id,
                    userAnswer: readingAnswers[q.id] ? [String(readingAnswers[q.id]).trim()] : [],
                })),
                listeningAnswers: listeningQuestions.map((q) => ({
                    questionId: q.id,
                    userAnswer: listeningAnswers[q.id] ? [String(listeningAnswers[q.id]).trim()] : [],
                })),
                skippedOptional,
                durationSeconds,
            };
            const res = await ieltsPathApi.completeDiagnostic(session.attemptId, payload);
            const result = unwrapData(res);
            navigate(`/path/ielts/diagnostic/result/${result?.attemptId || session.attemptId}`, { replace: true });
        } catch (err) {
            setError(err);
        } finally {
            setSubmitting(false);
        }
    }

    function renderQuestionInput(question) {
        if (!question) return null;
        const currentVal = activeAnswers[question.id] ?? '';
        const explicitOptions = Array.isArray(question.options) && question.options.length > 0
            ? question.options
            : defaultOptionsForType(question.questionType);

        if (isCompletionType(question.questionType) || explicitOptions.length === 0) {
            return (
                <label className="mt-4 block">
                    <span className="t-label block">{t('ieltsPath.diagInputLabel')}</span>
                    <input
                        type="text"
                        value={currentVal}
                        onChange={(e) => setAnswer(question.id, e.target.value)}
                        placeholder={t('ieltsPath.diagInputPlaceholder')}
                        className="mt-2 w-full rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-base text-[var(--ink)] focus:border-[var(--teal)] focus:outline-none"
                    />
                </label>
            );
        }

        return (
            <div className="mt-3.5 flex flex-col gap-2.5">
                {explicitOptions.map((opt, idx) => (
                    <AnswerTile
                        key={idx}
                        state={currentVal === opt ? 'selected' : 'idle'}
                        keyLabel={OPTION_KEYS[idx] ?? String(idx + 1)}
                        onClick={() => setAnswer(question.id, opt)}
                    >
                        {opt}
                    </AnswerTile>
                ))}
            </div>
        );
    }

    return (
        <div className="flex min-h-dvh flex-col bg-[var(--canvas)]">
            <header className="sticky top-0 z-20 flex items-center gap-3 border-b-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <ButtonLink
                    to="/path"
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label={t('ieltsPath.diagExitAria')}
                >
                    <X size={18} aria-hidden="true" />
                </ButtonLink>
                <div className="max-w-[520px] flex-1">
                    <ProgressBar value={progressPct} label={t('ieltsPath.diagProgressAria')} />
                </div>
                <Chip tone="teal">{t('ieltsPath.zeroCredit')}</Chip>
                <span className="t-micro muted hidden font-mono sm:inline">
                    {t('ieltsPath.diagEstimatedTime', { minutes: session?.estimatedMinutes ?? 10 })}
                </span>
            </header>

            <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-5 px-4 py-6">
                <AsyncBoundary
                    loading={loading}
                    error={error}
                    onRetry={loadSession}
                    isEmpty={!loading && !error && !session}
                    skeleton={<SkeletonCard lines={6} />}
                    emptyTitle={t('learningPath.emptyTitle')}
                    emptyBody={t('learningPath.emptyBody')}
                >
                    {session ? (
                        <>
                            {/* 3-section segmented tab bar */}
                            <div className="flex justify-center">
                                <div
                                    role="tablist"
                                    aria-label={t('ieltsPath.diagTabsAria')}
                                    className="inline-flex flex-wrap gap-1 rounded-[var(--r-control)] border-2 border-[var(--border)] bg-[var(--surface-alt)] p-1"
                                >
                                    {[
                                        ['reading', t('ieltsPath.diagTabReading', { count: readingQuestions.length })],
                                        [
                                            'listening',
                                            t('ieltsPath.diagTabListening', { count: listeningQuestions.length }),
                                        ],
                                        ['optional', t('ieltsPath.diagTabOptional')],
                                    ].map(([id, label]) => {
                                        const selected = step === id;
                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                role="tab"
                                                id={`dg-${id}-tab`}
                                                aria-controls={`dg-${id}`}
                                                aria-selected={selected}
                                                onClick={() => handleStepTab(id)}
                                                className={cn(
                                                    'cursor-pointer rounded-[var(--r-sm)] px-3 py-1.5 text-sm font-bold transition-colors',
                                                    selected
                                                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                                                )}
                                            >
                                                {label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Step 1: Mini Reading */}
                            {step === 'reading' ? (
                                <section id="dg-reading" role="tabpanel" aria-labelledby="dg-reading-tab">
                                    <Card level="edge" padding="xl">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Chip tone="teal" icon={BookOpen}>
                                                {t('ieltsPath.diagReadingChip')}
                                            </Chip>
                                            <span className="t-micro muted font-mono tabular-nums">
                                                {t('ieltsPath.diagQuestionCount', {
                                                    current: qIndex + 1,
                                                    total: Math.max(1, readingQuestions.length),
                                                })}
                                            </span>
                                        </div>

                                        {session.reading?.passageContent ? (
                                            <RowBox className="mt-3.5 max-h-[260px] flex-col overflow-y-auto">
                                                {session.reading.passageTitle ? (
                                                    <strong className="t-label">{session.reading.passageTitle}</strong>
                                                ) : null}
                                                <Markdown
                                                    content={normalizeExamMarkdown(session.reading.passageContent)}
                                                />
                                            </RowBox>
                                        ) : null}

                                        {currentQuestion ? (
                                            <div className="mt-4">
                                                <Markdown
                                                    content={normalizeExamMarkdown(currentQuestion.questionText)}
                                                />
                                                {renderQuestionInput(currentQuestion)}
                                            </div>
                                        ) : null}
                                    </Card>
                                </section>
                            ) : null}

                            {/* Step 2: Mini Listening */}
                            {step === 'listening' ? (
                                <section id="dg-listening" role="tabpanel" aria-labelledby="dg-listening-tab">
                                    <Card level="edge" padding="xl">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Chip tone="teal" icon={Headphones}>
                                                {t('ieltsPath.diagListeningChip')}
                                            </Chip>
                                            <span className="t-micro muted font-mono tabular-nums">
                                                {t('ieltsPath.diagQuestionCount', {
                                                    current: qIndex + 1,
                                                    total: Math.max(1, listeningQuestions.length),
                                                })}
                                            </span>
                                        </div>

                                        {session.listening?.audioUrl ? (
                                            <RowBox center className="mt-3.5">
                                                <audio
                                                    controls
                                                    preload="none"
                                                    src={session.listening.audioUrl}
                                                    className="w-full"
                                                    aria-label={t('ieltsPath.diagAudioAria')}
                                                />
                                            </RowBox>
                                        ) : null}

                                        {session.listening?.passageContent ? (
                                            <RowBox className="mt-3 max-h-[200px] flex-col overflow-y-auto">
                                                <Markdown
                                                    content={normalizeExamMarkdown(session.listening.passageContent)}
                                                />
                                            </RowBox>
                                        ) : null}

                                        {currentQuestion ? (
                                            <div className="mt-4">
                                                <Markdown
                                                    content={normalizeExamMarkdown(currentQuestion.questionText)}
                                                />
                                                {renderQuestionInput(currentQuestion)}
                                            </div>
                                        ) : null}
                                    </Card>
                                </section>
                            ) : null}

                            {/* Step 3: Optional Writing / Speaking */}
                            {step === 'optional' ? (
                                <section id="dg-optional" role="tabpanel" aria-labelledby="dg-optional-tab">
                                    <Card level="edge" radius="hero" padding="xl">
                                        <div className="flex items-start gap-3">
                                            <Lexi mood="thinking" size="sm" />
                                            <div className="min-w-0 flex-1">
                                                <Chip tone="amber">{t('ieltsPath.diagOptionalChip')}</Chip>
                                                <h1 className="t-h2 mt-1.5">{t('ieltsPath.diagOptionalTitle')}</h1>
                                                <p className="t-micro muted mt-1">{t('ieltsPath.diagOptionalHint')}</p>
                                            </div>
                                        </div>

                                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                            {session.optionalWriting ? (
                                                <RowBox className="flex-col gap-2">
                                                    <strong className="t-label flex items-center gap-1.5">
                                                        <PenLine size={16} aria-hidden="true" />
                                                        <span>{t('ieltsPath.diagOptionalWritingTitle')}</span>
                                                    </strong>
                                                    <span className="t-micro muted">
                                                        {t('ieltsPath.diagOptionalWritingMeta')}
                                                    </span>
                                                    <ButtonLink
                                                        to={session.optionalWriting.actionUrl}
                                                        variant="secondary"
                                                        size="sm"
                                                    >
                                                        {t('ieltsPath.diagOptionalWritingCta')}
                                                    </ButtonLink>
                                                </RowBox>
                                            ) : null}

                                            {session.optionalSpeaking ? (
                                                <RowBox className="flex-col gap-2">
                                                    <strong className="t-label flex items-center gap-1.5">
                                                        <Mic size={16} aria-hidden="true" />
                                                        <span>{t('ieltsPath.diagOptionalSpeakingTitle')}</span>
                                                    </strong>
                                                    <span className="t-micro muted">
                                                        {t('ieltsPath.diagOptionalSpeakingMeta')}
                                                    </span>
                                                    <ButtonLink
                                                        to={session.optionalSpeaking.actionUrl}
                                                        variant="secondary"
                                                        size="sm"
                                                    >
                                                        {t('ieltsPath.diagOptionalSpeakingCta')}
                                                    </ButtonLink>
                                                </RowBox>
                                            ) : null}
                                        </div>

                                        <div className="mt-4 border-t-2 border-[var(--border)] pt-4">
                                            <Button
                                                variant="primary"
                                                size="lg"
                                                block
                                                disabled={submitting}
                                                onClick={() => handleComplete(true)}
                                            >
                                                {t('ieltsPath.diagSkipAndViewResult')}
                                                <ArrowRight size={18} aria-hidden="true" />
                                            </Button>
                                        </div>
                                    </Card>
                                </section>
                            ) : null}
                        </>
                    ) : null}
                </AsyncBoundary>
            </div>

            <footer className="sticky bottom-0 z-20 border-t-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div className="mx-auto flex w-full max-w-[760px] flex-wrap items-center gap-3">
                    <Button
                        variant="ghost"
                        disabled={step === 'reading' && qIndex === 0}
                        onClick={handlePrev}
                    >
                        <ArrowLeft size={18} aria-hidden="true" />
                        {t('ieltsPath.prevQuestion')}
                    </Button>
                    <div className="flex-1" />
                    <Button variant="primary" size="lg" disabled={submitting || !session} onClick={handleNext}>
                        {step === 'optional' ? t('ieltsPath.diagSkipAndViewResult') : t('ieltsPath.continue')}
                        <ArrowRight size={18} aria-hidden="true" />
                    </Button>
                </div>
            </footer>
        </div>
    );
}
