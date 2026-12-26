import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, ProgressBar, SkeletonCard } from '../../components/ui/Primitives';
import { AnswerTile, Verdict } from '../../components/ui/AnswerTile';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Lexi } from '../../components/mascot/Lexi';
import { cn } from '../../lib/cn';
import { useIeltsStrategyLesson } from '../../features/learning/useIeltsPath';

const STEP_IDS = [1, 2, 3];
const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export default function IeltsStrategyLessonPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { lessonId } = useParams();
    const [searchParams] = useSearchParams();
    const nodeId = searchParams.get('nodeId');

    const { lesson, loading, error, reload, complete, completing } = useIeltsStrategyLesson(lessonId, nodeId);

    const [step, setStep] = useState(1);
    const [selectedOption, setSelectedOption] = useState(null);
    const [completionResult, setCompletionResult] = useState(null);
    const startedAtRef = useRef(0);

    useEffect(() => {
        startedAtRef.current = Date.now();
    }, [lessonId]);

    const cards = lesson?.cards ?? {};
    const rules = Array.isArray(cards.rules) ? cards.rules : [];
    const quickCheck = cards.quickCheck ?? null;
    const quickOptions = Array.isArray(quickCheck?.options) ? quickCheck.options : [];
    const correctIndex = typeof quickCheck?.correctIndex === 'number' ? quickCheck.correctIndex : 0;
    const isAnswered = selectedOption !== null;
    const isCorrect = isAnswered && selectedOption === correctIndex;

    const progressPercent = step === 1 ? 33 : step === 2 ? 67 : 100;

    async function handleFinish() {
        const started = startedAtRef.current || Date.now();
        const durationSeconds = Math.max(5, Math.floor((Date.now() - started) / 1000));
        const res = await complete({
            quickCheckCorrect: isCorrect ? 1 : 0,
            quickCheckTotal: quickOptions.length > 0 ? 1 : 0,
            durationSeconds,
        });
        setCompletionResult(res);
        const nextUrl = res?.nextNode?.actionUrl || lesson?.nextNode?.actionUrl || '/path';
        navigate(nextUrl, { replace: true });
    }

    return (
        <div className="flex min-h-dvh flex-col bg-[var(--canvas)]">
            <header className="sticky top-0 z-20 flex items-center gap-3 border-b-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <ButtonLink
                    to="/path"
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label={t('ieltsPath.strategyExitAria')}
                >
                    <X size={18} aria-hidden="true" />
                </ButtonLink>
                <div className="max-w-[520px] flex-1">
                    <ProgressBar
                        value={progressPercent}
                        label={t('ieltsPath.strategyProgressAria', { step, total: 3 })}
                    />
                </div>
                {lesson ? (
                    <Chip tone="teal" className="hidden sm:inline-flex">
                        {`${lesson.skill} · ${lesson.focusCode}`}
                    </Chip>
                ) : null}
                <span className="t-micro muted shrink-0 font-bold">{t('ieltsPath.zeroCredit')}</span>
            </header>

            <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-5 px-4 py-6">
                <AsyncBoundary
                    loading={loading}
                    error={error}
                    onRetry={reload}
                    isEmpty={!loading && !error && !lesson}
                    skeleton={<SkeletonCard lines={5} />}
                    emptyTitle={t('learningPath.emptyTitle')}
                    emptyBody={t('learningPath.emptyBody')}
                >
                    {lesson ? (
                        <>
                            <div className="flex justify-center">
                                <div
                                    role="tablist"
                                    aria-label={t('ieltsPath.strategyStepsAria')}
                                    className="inline-flex flex-wrap gap-1 rounded-[var(--r-control)] border-2 border-[var(--border)] bg-[var(--surface-alt)] p-1"
                                >
                                    {STEP_IDS.map((id) => {
                                        const active = step === id;
                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                role="tab"
                                                id={`sl-${id}-tab`}
                                                aria-controls={`sl-${id}`}
                                                aria-selected={active}
                                                onClick={() => setStep(id)}
                                                className={cn(
                                                    'cursor-pointer rounded-[var(--r-sm)] px-3 py-1.5 text-sm font-bold transition-colors',
                                                    active
                                                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                                                )}
                                            >
                                                {t(`ieltsPath.strategyTab${id}`)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {step === 1 ? (
                                <section id="sl-1" role="tabpanel" aria-labelledby="sl-1-tab">
                                    <Card level="edge" radius="hero" padding="xl">
                                        <Chip tone="teal">{t('ieltsPath.strategyStep1Chip')}</Chip>
                                        <h1 className="t-h2 mt-3">{cards.ruleTitle || lesson.title}</h1>
                                        <div className="mt-4 flex flex-col gap-3">
                                            {rules.map((rule, idx) => (
                                                <RowBox key={idx} center>
                                                    <span
                                                        aria-hidden="true"
                                                        className="grid size-8 shrink-0 place-items-center rounded-[var(--r-chip)] bg-[var(--teal)] font-mono text-sm font-extrabold text-[var(--on-teal)]"
                                                    >
                                                        {idx + 1}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <strong className="t-label block">{rule.title}</strong>
                                                        <span className="t-micro muted block">{rule.body}</span>
                                                    </div>
                                                </RowBox>
                                            ))}
                                        </div>
                                    </Card>
                                </section>
                            ) : null}

                            {step === 2 ? (
                                <section id="sl-2" role="tabpanel" aria-labelledby="sl-2-tab">
                                    <Card level="edge" radius="hero" padding="xl">
                                        <Chip tone="amber">{t('ieltsPath.strategyStep2Chip')}</Chip>
                                        <h1 className="t-h2 mt-3">{cards.exampleTitle || lesson.title}</h1>

                                        {cards.exampleExcerpt ? (
                                            <RowBox className="mt-4 flex-col gap-1">
                                                <span className="t-micro muted">{t('ieltsPath.strategyExcerptLabel')}</span>
                                                <p className="t-body">{cards.exampleExcerpt}</p>
                                            </RowBox>
                                        ) : null}

                                        {cards.exampleStatement ? (
                                            <RowBox className="mt-2.5 flex-col gap-1">
                                                <span className="t-micro muted">
                                                    {t('ieltsPath.strategyStatementLabel')}
                                                </span>
                                                <p className="t-body font-bold">{cards.exampleStatement}</p>
                                            </RowBox>
                                        ) : null}

                                        <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                                            <RowBox className="flex-col gap-1 border-l-4 border-[var(--wrong)] bg-[var(--wrong-soft)]">
                                                <strong className="t-label flex items-center gap-1.5 text-[var(--wrong)]">
                                                    <X size={15} aria-hidden="true" />
                                                    <span>{cards.trapWrongLabel}</span>
                                                </strong>
                                                <span className="t-micro soft">{cards.trapWrongBody}</span>
                                            </RowBox>
                                            <RowBox className="flex-col gap-1 border-l-4 border-[var(--correct)] bg-[var(--correct-soft)]">
                                                <strong className="t-label flex items-center gap-1.5 text-[var(--correct)]">
                                                    <Check size={15} aria-hidden="true" />
                                                    <span>{cards.trapRightLabel}</span>
                                                </strong>
                                                <span className="t-micro soft">{cards.trapRightBody}</span>
                                            </RowBox>
                                        </div>
                                    </Card>
                                </section>
                            ) : null}

                            {step === 3 && quickCheck ? (
                                <section id="sl-3" role="tabpanel" aria-labelledby="sl-3-tab">
                                    <Card level="edge" radius="hero" padding="xl">
                                        <Chip tone="teal">{t('ieltsPath.strategyStep3Chip')}</Chip>
                                        {quickCheck.passage ? (
                                            <RowBox className="mt-3.5">
                                                <p className="t-body">{quickCheck.passage}</p>
                                            </RowBox>
                                        ) : null}
                                        <h1 className="t-body-lg mt-3.5 font-bold">{quickCheck.question}</h1>

                                        <div className="mt-3.5 flex flex-col gap-2.5">
                                            {quickOptions.map((option, idx) => {
                                                let tileState = 'idle';
                                                if (isAnswered) {
                                                    if (idx === correctIndex) tileState = 'correct';
                                                    else if (idx === selectedOption) tileState = 'wrong';
                                                    else tileState = 'dim';
                                                }
                                                return (
                                                    <AnswerTile
                                                        key={idx}
                                                        state={tileState}
                                                        keyLabel={OPTION_KEYS[idx] ?? String(idx + 1)}
                                                        onClick={() => setSelectedOption(idx)}
                                                    >
                                                        {option}
                                                    </AnswerTile>
                                                );
                                            })}
                                        </div>

                                        {isAnswered ? (
                                            <div className="mt-4">
                                                <Verdict
                                                    state={isCorrect ? 'correct' : 'wrong'}
                                                    title={
                                                        isCorrect
                                                            ? t('ieltsPath.quickCheckCorrect')
                                                            : t('ieltsPath.quickCheckWrong', {
                                                                  answer: quickOptions[correctIndex] ?? '',
                                                              })
                                                    }
                                                    lexi={
                                                        <Lexi
                                                            mood={isCorrect ? 'approve' : 'encourage'}
                                                            size="xs"
                                                        />
                                                    }
                                                >
                                                    {quickCheck.explanation}
                                                </Verdict>
                                            </div>
                                        ) : null}
                                    </Card>
                                </section>
                            ) : null}
                        </>
                    ) : null}
                </AsyncBoundary>
            </div>

            <footer className="sticky bottom-0 z-20 border-t-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div className="mx-auto flex w-full max-w-[760px] flex-wrap items-center gap-3">
                    {step > 1 ? (
                        <Button variant="ghost" onClick={() => setStep((prev) => Math.max(1, prev - 1))}>
                            <ArrowLeft size={16} aria-hidden="true" />
                            {t('ieltsPath.prevStep')}
                        </Button>
                    ) : (
                        <ButtonLink to="/path" variant="ghost">
                            {t('ieltsPath.backToPath')}
                        </ButtonLink>
                    )}

                    <div className="flex-1" />

                    {step < 3 ? (
                        <Button variant="primary" size="lg" onClick={() => setStep((prev) => Math.min(3, prev + 1))}>
                            {t('ieltsPath.nextStep')}
                            <ArrowRight size={18} aria-hidden="true" />
                        </Button>
                    ) : (
                        <Button
                            variant="primary"
                            size="lg"
                            disabled={completing || (quickOptions.length > 0 && !isAnswered)}
                            onClick={handleFinish}
                        >
                            {completionResult
                                ? t('ieltsPath.strategyContinue')
                                : t('ieltsPath.strategyCompleteCta', { xp: lesson?.xpReward ?? 15 })}
                            <ArrowRight size={18} aria-hidden="true" />
                        </Button>
                    )}
                </div>
            </footer>
        </div>
    );
}
