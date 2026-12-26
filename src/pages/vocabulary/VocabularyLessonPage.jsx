import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    Clock,
    Headphones,
    Sparkles,
    Star,
    X,
} from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { AnswerTile, Verdict } from '../../components/ui/AnswerTile';
import { Chip, ProgressBar } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Lexi } from '../../components/mascot/Lexi';
import { VocabDeepExplainDrawer } from '../../components/vocabulary/VocabDeepExplainDrawer';
import { vocabCurriculumApi } from '../../api';
import { unwrapData } from '../../api/envelope';
import { buildMicroLoopSteps } from '../../features/vocabulary/useVocabCurriculum';
import { speak as speakVocabularyTts, stopSpeaking } from '../../utils/ttsHelper';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

function speakText(text, { audioUrl = null, rate = 1 } = {}) {
    if (!text && !audioUrl) return;
    if (audioUrl && typeof Audio !== 'undefined') {
        try {
            stopSpeaking();
            const audio = new Audio(audioUrl);
            audio.defaultPlaybackRate = rate;
            audio.playbackRate = rate;
            audio.play().catch(() => {
                if (text) speakVocabularyTts(text, 'en', rate);
            });
            return;
        } catch {
            // Fall through to /api/tts/synthesize-vocabulary
        }
    }
    if (text) {
        speakVocabularyTts(text, 'en', rate);
    }
}

/**
 * Vocabulary Lesson (Micro-loop) & Topic Quick Practice — Take layout outside the shell.
 *
 *   /vocabulary/lessons/:lessonId           -> Curriculum lesson / Checkpoint (06c)
 *   /vocabulary/topics/:topicSlug/practice  -> Open Topic Quick Practice (0 credit)
 */
export default function VocabularyLessonPage({ mode = 'lesson' }) {
    const { lessonId, topicSlug } = useParams();
    const [searchParams] = useSearchParams();
    const { t } = useTranslation();
    const navigate = useNavigate();

    const isQuickPractice = mode === 'quick' || Boolean(topicSlug && !lessonId);
    const fromIeltsPath = searchParams.get('from') === 'ielts-path';
    const backHref = isQuickPractice
        ? `/vocabulary/topics/${topicSlug}`
        : fromIeltsPath
          ? '/path'
          : '/path?tab=vocabulary';

    const [payload, setPayload] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [stepIndex, setStepIndex] = useState(0);
    const [retryQueue, setRetryQueue] = useState([]);
    const [selectedOption, setSelectedOption] = useState(null);
    const [typedAnswer, setTypedAnswer] = useState('');
    const [orderedTokenIndices, setOrderedTokenIndices] = useState([]);
    const [selectedLeftPairId, setSelectedLeftPairId] = useState(null);
    const [matchedPairIds, setMatchedPairIds] = useState([]);
    const [matchError, setMatchError] = useState(false);
    const [hadMatchMistake, setHadMatchMistake] = useState(false);
    const [audioSwappedIds, setAudioSwappedIds] = useState({});
    const [verdict, setVerdict] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    const [quickResult, setQuickResult] = useState(null);
    const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
    const [sessionNonce, setSessionNonce] = useState(0);

    const wrongCountByWordRef = useRef({});
    const audioSkippedByWordRef = useRef({});
    const retryAttemptsByQuestionRef = useRef({});
    const startedAtRef = useRef(0);

    useEffect(() => () => stopSpeaking(), []);

    const reloadSession = useCallback(() => {
        setLoading(true);
        setError(null);
        setSubmitError(null);
        setQuickResult(null);
        setStepIndex(0);
        setRetryQueue([]);
        setSelectedOption(null);
        setTypedAnswer('');
        setOrderedTokenIndices([]);
        setSelectedLeftPairId(null);
        setMatchedPairIds([]);
        setMatchError(false);
        setHadMatchMistake(false);
        setAudioSwappedIds({});
        setVerdict(null);
        wrongCountByWordRef.current = {};
        audioSkippedByWordRef.current = {};
        retryAttemptsByQuestionRef.current = {};
        startedAtRef.current = Date.now();
        setSessionNonce((n) => n + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;
        startedAtRef.current = Date.now();
        const request = isQuickPractice
            ? vocabCurriculumApi.createQuickPractice(topicSlug, { filter: 'ALL', limit: 10 })
            : vocabCurriculumApi.startLesson(lessonId);
        request
            .then(unwrapData)
            .then((data) => {
                if (cancelled) return;
                setPayload(data);
                setError(null);
                setSubmitError(null);
                setQuickResult(null);
                setStepIndex(0);
                setRetryQueue([]);
                setSelectedOption(null);
                setTypedAnswer('');
                setOrderedTokenIndices([]);
                setSelectedLeftPairId(null);
                setMatchedPairIds([]);
                setMatchError(false);
                setHadMatchMistake(false);
                setAudioSwappedIds({});
                setVerdict(null);
                wrongCountByWordRef.current = {};
                audioSkippedByWordRef.current = {};
                retryAttemptsByQuestionRef.current = {};
            })
            .catch((err) => {
                if (!cancelled) setError(err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isQuickPractice, lessonId, topicSlug, sessionNonce]);

    const baseSteps = useMemo(
        () => buildMicroLoopSteps(payload?.words ?? [], payload?.questions ?? []),
        [payload]
    );
    const allSteps = useMemo(() => [...baseSteps, ...retryQueue], [baseSteps, retryQueue]);
    const currentStep = allSteps[stepIndex] ?? null;
    const totalSteps = Math.max(1, allSteps.length);
    const progressPct = Math.min(100, Math.round(((stepIndex + (verdict ? 1 : 0)) / totalSteps) * 100));

    const activeQuestion = useMemo(() => {
        if (!currentStep || currentStep.kind !== 'DRILL') return null;
        const q = currentStep.question;
        if (q.type === 'AUDIO_SPELLING' && audioSwappedIds[q.id]) {
            return {
                ...q,
                type: 'CLOZE',
                prompt: q.fallbackClozePrompt || q.prompt,
                options: q.fallbackOptions?.length ? q.fallbackOptions : q.options,
            };
        }
        return q;
    }, [currentStep, audioSwappedIds]);

    const isLastStep = stepIndex >= allSteps.length - 1;

    const rightMatchPairs = useMemo(() => {
        if (!activeQuestion || activeQuestion.type !== 'COLLOCATION_MATCH') return [];
        const pairs = activeQuestion.pairs ?? [];
        if (pairs.length <= 1) return pairs;
        // Deterministic rotation so right side doesn't align 1:1 with left side
        return [...pairs.slice(1), pairs[0]];
    }, [activeQuestion]);

    function resetStepInputs() {
        setSelectedOption(null);
        setTypedAnswer('');
        setOrderedTokenIndices([]);
        setSelectedLeftPairId(null);
        setMatchedPairIds([]);
        setMatchError(false);
        setHadMatchMistake(false);
        setVerdict(null);
        setAiDrawerOpen(false);
    }

    function handlePickRightPair(rightPair) {
        if (verdict || !selectedLeftPairId || matchedPairIds.includes(rightPair.id)) return;
        if (rightPair.id === selectedLeftPairId) {
            setMatchedPairIds((prev) => (prev.includes(rightPair.id) ? prev : [...prev, rightPair.id]));
            setSelectedLeftPairId(null);
            setMatchError(false);
        } else {
            setMatchError(true);
            setHadMatchMistake(true);
        }
    }

    function handleCheck() {
        if (!activeQuestion) return;
        let isCorrect = false;
        if (activeQuestion.type === 'COLLOCATION_MATCH') {
            const totalPairs = (activeQuestion.pairs ?? []).length;
            isCorrect = totalPairs > 0 && matchedPairIds.length === totalPairs && !hadMatchMistake;
        } else if (activeQuestion.type === 'SENTENCE_ORDER') {
            const tokens = activeQuestion.tokens ?? [];
            const built = orderedTokenIndices
                .map((idx) => tokens[idx])
                .join(' ')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase();
            const expected = String(activeQuestion.correctAnswer ?? '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase();
            isCorrect = Boolean(built) && built === expected;
        } else {
            const userVal =
                activeQuestion.type === 'AUDIO_SPELLING'
                    ? typedAnswer.trim().toLowerCase()
                    : String(selectedOption ?? '').trim().toLowerCase();
            const expected = String(activeQuestion.correctAnswer ?? '').trim().toLowerCase();
            isCorrect = Boolean(userVal) && userVal === expected;
        }

        if (!isCorrect) {
            const wid = activeQuestion.wordId;
            wrongCountByWordRef.current[wid] = (wrongCountByWordRef.current[wid] ?? 0) + 1;
            const retryCount = retryAttemptsByQuestionRef.current[activeQuestion.id] ?? 0;
            if (!isQuickPractice && payload?.lessonType !== 'CHECKPOINT' && retryCount < 2) {
                retryAttemptsByQuestionRef.current[activeQuestion.id] = retryCount + 1;
                setRetryQueue((prev) => [
                    ...prev,
                    { kind: 'DRILL', question: currentStep.question, isRetry: true },
                ]);
            }
        }

        setVerdict({
            correct: isCorrect,
            answer: activeQuestion.correctAnswer,
            explanation: activeQuestion.explanationVi,
        });
    }

    async function handleAdvance() {
        if (!currentStep) return;
        if (currentStep.kind === 'DRILL' && !verdict) {
            handleCheck();
            return;
        }
        if (!isLastStep) {
            setStepIndex((idx) => idx + 1);
            resetStepInputs();
            return;
        }

        const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        if (isQuickPractice) {
            const total = (payload?.questions ?? []).length;
            const missedWords = Object.values(wrongCountByWordRef.current).filter((c) => c > 0).length;
            const correct = Math.max(0, total - missedWords);
            setQuickResult({
                total,
                correct,
                accuracy: total > 0 ? Math.round((correct * 100) / total) : 100,
                durationSeconds,
            });
            return;
        }

        setSubmitting(true);
        setSubmitError(null);
        try {
            const seenWordIds = new Set();
            const wordResults = [];
            const sourceWords =
                payload?.words?.length > 0
                    ? payload.words.map((w) => w.id)
                    : (payload?.questions ?? []).map((q) => q.wordId);
            for (const wid of sourceWords) {
                if (!wid || seenWordIds.has(wid)) continue;
                seenWordIds.add(wid);
                wordResults.push({
                    wordId: wid,
                    wrongCount: wrongCountByWordRef.current[wid] ?? 0,
                    audioSkipped: Boolean(audioSkippedByWordRef.current[wid]),
                });
            }
            const res = await vocabCurriculumApi
                .completeLesson(lessonId, { wordResults, durationSeconds })
                .then(unwrapData);
            navigate(`/vocabulary/lessons/${lessonId}/result`, {
                replace: true,
                state: { result: res, fromIeltsPath },
            });
        } catch (err) {
            setSubmitError(err);
        } finally {
            setSubmitting(false);
        }
    }

    function handleSkipAudio() {
        if (!activeQuestion) return;
        audioSkippedByWordRef.current[activeQuestion.wordId] = true;
        setAudioSwappedIds((prev) => ({ ...prev, [activeQuestion.id]: true }));
        resetStepInputs();
    }

    const canSubmitCheck =
        currentStep?.kind === 'INTRO' ||
        Boolean(verdict) ||
        (activeQuestion?.type === 'AUDIO_SPELLING'
            ? typedAnswer.trim().length > 0
            : activeQuestion?.type === 'SENTENCE_ORDER'
              ? orderedTokenIndices.length > 0 &&
                orderedTokenIndices.length === (activeQuestion.tokens ?? []).length
              : activeQuestion?.type === 'COLLOCATION_MATCH'
                ? (activeQuestion.pairs ?? []).length > 0 &&
                  matchedPairIds.length === (activeQuestion.pairs ?? []).length
                : selectedOption !== null);

    if (quickResult) {
        return (
            <div className="mx-auto flex min-h-dvh w-full max-w-[600px] flex-col justify-center gap-4 px-4 py-10">
                <Card level="hero" padding="xl" className="flex flex-col items-center gap-4 text-center">
                    <Lexi mood="celebrate" size="lg" label={t('vocabCurriculum.quickDoneTitle')} />
                    <h1 className="t-h2">{t('vocabCurriculum.quickDoneTitle')}</h1>
                    <p className="t-body soft">
                        {t('vocabCurriculum.quickDoneBody', {
                            correct: quickResult.correct,
                            total: quickResult.total,
                            accuracy: quickResult.accuracy,
                        })}
                    </p>
                    <div className="flex w-full flex-wrap justify-center gap-2 pt-2">
                        <Button variant="primary" onClick={reloadSession}>
                            {t('vocabCurriculum.practiceAgain')}
                        </Button>
                        <ButtonLink to={backHref} variant="ghost">
                            {t('vocabCurriculum.backToTopic')}
                        </ButtonLink>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex min-h-dvh flex-col bg-[var(--canvas)]">
            <header className="sticky top-0 z-20 flex items-center gap-3 border-b-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <ButtonLink
                    to={backHref}
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label={t('vocabCurriculum.exitLesson')}
                >
                    <X size={18} aria-hidden="true" />
                </ButtonLink>
                <div className="max-w-[520px] flex-1">
                    <ProgressBar value={progressPct} label={`${progressPct}%`} />
                </div>
                <span className="t-micro muted font-mono tabular-nums">
                    {Math.min(stepIndex + 1, totalSteps)} / {totalSteps}
                </span>
                {payload?.xpReward ? (
                    <Chip tone="amber" icon={Star}>
                        +{payload.xpReward} XP
                    </Chip>
                ) : null}
            </header>

            <main id="main" className="mx-auto w-full max-w-[680px] flex-1 px-4 pt-6 pb-28">
                <AsyncBoundary
                    loading={loading}
                    error={error}
                    onRetry={reloadSession}
                    isEmpty={!loading && !error && !currentStep}
                    emptyTitle={t('vocabCurriculum.emptyPathTitle')}
                    emptyBody={t('vocabCurriculum.emptyPathBody')}
                >
                    {currentStep?.isRetry ? (
                        <div className="mb-4">
                            <Chip tone="amber">
                                {t('vocabCurriculum.retryBanner', {
                                    count: allSteps.length - stepIndex,
                                })}
                            </Chip>
                        </div>
                    ) : null}

                    {/* Word Intro Card */}
                    {currentStep?.kind === 'INTRO' ? (
                        <Card level="hero" padding="xl">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Chip tone="teal">
                                        {t('vocabCurriculum.newWordTag', {
                                            index: currentStep.wordInGroup,
                                            total: currentStep.groupSize,
                                        })}
                                    </Chip>
                                    {currentStep.word.partOfSpeech ? (
                                        <Chip tone="outline">{currentStep.word.partOfSpeech}</Chip>
                                    ) : null}
                                    <Chip tone="outline">{currentStep.word.cefrLevel}</Chip>
                                </div>
                                <span className="t-micro muted">{payload?.topicTitle}</span>
                            </div>

                            <h1 className="t-display mt-4 font-[var(--font-display)]">
                                {currentStep.word.word}
                            </h1>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                {currentStep.word.phonetic ? (
                                    <span className="font-mono text-sm font-semibold text-[var(--teal)]">
                                        {currentStep.word.phonetic}
                                    </span>
                                ) : null}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        speakText(currentStep.word.word, {
                                            audioUrl: currentStep.word.audioUrl,
                                        })
                                    }
                                >
                                    <Headphones size={16} aria-hidden="true" />
                                    {t('vocabCurriculum.listen')}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => speakText(currentStep.word.word, { rate: 0.75 })}
                                >
                                    <Clock size={16} aria-hidden="true" />
                                    {t('vocabCurriculum.listenSlow')}
                                </Button>
                            </div>

                            <div className="mt-5 flex flex-col gap-3">
                                <RowBox>
                                    <div className="min-w-0 flex-1">
                                        <span className="t-micro muted block">
                                            {t('vocabCurriculum.meaningLabel')}
                                        </span>
                                        <p className="t-body-lg mt-0.5 font-bold">
                                            {currentStep.word.meaningVi}
                                        </p>
                                    </div>
                                </RowBox>

                                {currentStep.word.exampleSentence ? (
                                    <RowBox>
                                        <div className="min-w-0 flex-1">
                                            <span className="t-micro muted block">
                                                {t('vocabCurriculum.exampleLabel')}
                                            </span>
                                            <p className="t-body mt-1">{currentStep.word.exampleSentence}</p>
                                            {currentStep.word.exampleVi ? (
                                                <p className="t-micro muted mt-1">
                                                    {currentStep.word.exampleVi}
                                                </p>
                                            ) : null}
                                        </div>
                                    </RowBox>
                                ) : null}

                                {Array.isArray(currentStep.word.collocations) &&
                                currentStep.word.collocations.length > 0 ? (
                                    <RowBox>
                                        <div className="min-w-0 flex-1">
                                            <span className="t-micro muted block">
                                                {t('vocabCurriculum.collocationsLabel')}
                                            </span>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {currentStep.word.collocations.slice(0, 3).map((col) => (
                                                    <Chip key={col} tone="teal">
                                                        {col}
                                                    </Chip>
                                                ))}
                                            </div>
                                        </div>
                                    </RowBox>
                                ) : null}
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--border)] pt-3.5">
                                <span className="t-micro muted">{t('vocabCurriculum.freeNote')}</span>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setAiDrawerOpen(true)}
                                >
                                    <Sparkles size={16} aria-hidden="true" />
                                    {t('vocabCurriculum.askAiDeep')}
                                </Button>
                            </div>
                        </Card>
                    ) : null}

                    {/* Drill Steps: MCQ_MEANING | CLOZE | AUDIO_SPELLING */}
                    {activeQuestion ? (
                        <div className="flex flex-col gap-4">
                            {activeQuestion.type === 'AUDIO_SPELLING' ? (
                                <Card level="edge" padding="xl">
                                    <Chip tone="teal">{t('vocabCurriculum.audioTag')}</Chip>
                                    <h1 className="t-h2 mt-3">{t('vocabCurriculum.audioTitle')}</h1>
                                    {activeQuestion.hint ? (
                                        <p className="t-micro muted mt-1">
                                            {t('vocabCurriculum.clozeHint', {
                                                meaning: activeQuestion.hint,
                                            })}
                                        </p>
                                    ) : null}

                                    <div className="mt-4 flex flex-wrap gap-2">
                                        <Button
                                            variant="primary"
                                            onClick={() =>
                                                speakText(activeQuestion.word, {
                                                    audioUrl: activeQuestion.audioUrl,
                                                })
                                            }
                                        >
                                            <Headphones size={18} aria-hidden="true" />
                                            {t('vocabCurriculum.listen')}
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            onClick={() => speakText(activeQuestion.word, { rate: 0.75 })}
                                        >
                                            <Clock size={18} aria-hidden="true" />
                                            {t('vocabCurriculum.listenSlow')}
                                        </Button>
                                    </div>

                                    <label className="mt-5 flex flex-col gap-1.5">
                                        <span className="t-label">
                                            {t('vocabCurriculum.audioInputLabel')}
                                        </span>
                                        <input
                                            type="text"
                                            value={typedAnswer}
                                            disabled={Boolean(verdict)}
                                            onChange={(e) => setTypedAnswer(e.target.value)}
                                            placeholder={t('vocabCurriculum.audioInputPlaceholder')}
                                            autoComplete="off"
                                            spellCheck={false}
                                            className="min-h-[48px] w-full rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-base text-[var(--ink)] focus:border-[var(--teal)] focus:outline-3 focus:outline-offset-2 focus:outline-[var(--teal)]"
                                        />
                                    </label>

                                    {!verdict ? (
                                        <RowBox center wrap className="mt-4 justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <strong className="t-micro block">
                                                    {t('vocabCurriculum.audioCantListenTitle')}
                                                </strong>
                                                <span className="t-micro muted block">
                                                    {t('vocabCurriculum.audioCantListenBody')}
                                                </span>
                                            </div>
                                            <Button variant="ghost" size="sm" onClick={handleSkipAudio}>
                                                {t('vocabCurriculum.skipAudio')}
                                            </Button>
                                        </RowBox>
                                    ) : null}
                                </Card>
                            ) : activeQuestion.type === 'COLLOCATION_MATCH' ? (
                                <div>
                                    <p className="t-micro muted">{t('vocabCurriculum.collocationPrompt')}</p>
                                    <h1 className="t-h2 mt-2">{t('vocabCurriculum.collocationTitle')}</h1>

                                    <div className="mt-4 grid grid-cols-2 gap-3">
                                        <div
                                            className="flex flex-col gap-2"
                                            aria-label={t('vocabCurriculum.collocationLeftLabel')}
                                        >
                                            {(activeQuestion.pairs ?? []).map((pair, idx) => {
                                                const matched = matchedPairIds.includes(pair.id);
                                                const selected = selectedLeftPairId === pair.id;
                                                return (
                                                    <AnswerTile
                                                        key={pair.id}
                                                        keyLabel={matched ? '✓' : String(idx + 1)}
                                                        state={
                                                            matched
                                                                ? 'correct'
                                                                : selected
                                                                  ? 'selected'
                                                                  : 'idle'
                                                        }
                                                        disabled={Boolean(verdict) || matched}
                                                        onClick={() => {
                                                            setSelectedLeftPairId(pair.id);
                                                            setMatchError(false);
                                                        }}
                                                    >
                                                        {pair.left}
                                                    </AnswerTile>
                                                );
                                            })}
                                        </div>

                                        <div
                                            className="flex flex-col gap-2"
                                            aria-label={t('vocabCurriculum.collocationRightLabel')}
                                        >
                                            {rightMatchPairs.map((pair, idx) => {
                                                const matched = matchedPairIds.includes(pair.id);
                                                return (
                                                    <AnswerTile
                                                        key={pair.id}
                                                        keyLabel={matched ? '✓' : OPTION_KEYS[idx] ?? String(idx + 1)}
                                                        state={matched ? 'correct' : 'idle'}
                                                        disabled={Boolean(verdict) || matched || !selectedLeftPairId}
                                                        onClick={() => handlePickRightPair(pair)}
                                                    >
                                                        {pair.right}
                                                    </AnswerTile>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {matchError && !verdict ? (
                                        <p role="status" className="t-micro mt-3 text-[var(--wrong)]">
                                            {t('vocabCurriculum.collocationMismatch')}
                                        </p>
                                    ) : null}
                                </div>
                            ) : activeQuestion.type === 'SENTENCE_ORDER' ? (
                                <div>
                                    <p className="t-micro muted">{t('vocabCurriculum.sentenceOrderPrompt')}</p>
                                    <h1 className="t-h2 mt-2">{t('vocabCurriculum.sentenceOrderTitle')}</h1>
                                    {activeQuestion.prompt ? (
                                        <p className="t-micro muted mt-1.5">{activeQuestion.prompt}</p>
                                    ) : null}

                                    <RowBox
                                        wrap
                                        center
                                        aria-label={t('vocabCurriculum.sentenceOrderTrayLabel')}
                                        className="mt-4 min-h-[64px] gap-2"
                                    >
                                        {orderedTokenIndices.length === 0 ? (
                                            <span className="t-micro muted">
                                                {t('vocabCurriculum.sentenceOrderEmpty')}
                                            </span>
                                        ) : (
                                            orderedTokenIndices.map((tokenIdx, pos) => (
                                                <Button
                                                    key={`${tokenIdx}-${pos}`}
                                                    variant="ghost"
                                                    size="sm"
                                                    disabled={Boolean(verdict)}
                                                    onClick={() =>
                                                        setOrderedTokenIndices((prev) =>
                                                            prev.filter((_, i) => i !== pos)
                                                        )
                                                    }
                                                >
                                                    {(activeQuestion.tokens ?? [])[tokenIdx]}
                                                </Button>
                                            ))
                                        )}
                                    </RowBox>

                                    <div
                                        aria-label={t('vocabCurriculum.sentenceOrderBankLabel')}
                                        className="mt-4 flex flex-wrap gap-2"
                                    >
                                        {(activeQuestion.tokens ?? []).map((tok, idx) => {
                                            const picked = orderedTokenIndices.includes(idx);
                                            return (
                                                <Button
                                                    key={`${tok}-${idx}`}
                                                    variant="secondary"
                                                    size="sm"
                                                    disabled={Boolean(verdict) || picked}
                                                    className={picked ? 'opacity-35' : ''}
                                                    onClick={() =>
                                                        setOrderedTokenIndices((prev) => [...prev, idx])
                                                    }
                                                >
                                                    {tok}
                                                </Button>
                                            );
                                        })}
                                        {orderedTokenIndices.length > 0 && !verdict ? (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setOrderedTokenIndices([])}
                                            >
                                                {t('vocabCurriculum.sentenceOrderClear')}
                                            </Button>
                                        ) : null}
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <p className="t-micro muted">
                                        {activeQuestion.type === 'WORD_FAMILY'
                                            ? t('vocabCurriculum.wordFamilyPrompt', {
                                                  root: activeQuestion.rootWord || activeQuestion.word,
                                              })
                                            : activeQuestion.type === 'CLOZE'
                                              ? t('vocabCurriculum.clozePrompt')
                                              : t('vocabCurriculum.mcqPrompt')}
                                    </p>
                                    <h1
                                        className={
                                            activeQuestion.type === 'CLOZE' || activeQuestion.type === 'WORD_FAMILY'
                                                ? 't-h2 mt-2'
                                                : 't-display mt-2 font-[var(--font-display)]'
                                        }
                                    >
                                        {activeQuestion.prompt}
                                    </h1>

                                    {activeQuestion.type === 'MCQ_MEANING' ? (
                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    speakText(activeQuestion.word, {
                                                        audioUrl: activeQuestion.audioUrl,
                                                    })
                                                }
                                            >
                                                <Headphones size={16} aria-hidden="true" />
                                                {t('vocabCurriculum.listen')}
                                            </Button>
                                            {activeQuestion.phonetic ? (
                                                <span className="muted font-mono text-sm">
                                                    {activeQuestion.phonetic}
                                                </span>
                                            ) : null}
                                        </div>
                                    ) : activeQuestion.hint ? (
                                        <p className="t-micro muted mt-1.5">
                                            {t('vocabCurriculum.clozeHint', {
                                                meaning: activeQuestion.hint,
                                            })}
                                        </p>
                                    ) : null}

                                    <div className="mt-5 flex flex-col gap-2.5" role="radiogroup">
                                        {(activeQuestion.options ?? []).map((opt, idx) => {
                                            const isChosen = selectedOption === opt;
                                            let tileState = 'idle';
                                            if (verdict) {
                                                if (opt === activeQuestion.correctAnswer) {
                                                    tileState = 'correct';
                                                } else if (isChosen) {
                                                    tileState = 'wrong';
                                                } else {
                                                    tileState = 'dim';
                                                }
                                            } else if (isChosen) {
                                                tileState = 'selected';
                                            }
                                            return (
                                                <AnswerTile
                                                    key={opt}
                                                    keyLabel={OPTION_KEYS[idx] ?? String(idx + 1)}
                                                    state={tileState}
                                                    disabled={Boolean(verdict)}
                                                    onClick={() => setSelectedOption(opt)}
                                                >
                                                    {opt}
                                                </AnswerTile>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {verdict ? (
                                <Verdict
                                    tone={verdict.correct ? 'correct' : 'wrong'}
                                    title={
                                        verdict.correct
                                            ? t('vocabCurriculum.verdictCorrect')
                                            : t('vocabCurriculum.verdictWrong', {
                                                  answer: verdict.answer,
                                              })
                                    }
                                    body={
                                        verdict.correct
                                            ? verdict.explanation
                                            : `${verdict.explanation ? `${verdict.explanation} ` : ''}${
                                                  !isQuickPractice && payload?.lessonType !== 'CHECKPOINT'
                                                      ? t('vocabCurriculum.verdictRetryNote')
                                                      : ''
                                              }`.trim()
                                    }
                                    trailing={<Lexi mood={verdict.correct ? 'happy' : 'sad'} size="xs" />}
                                />
                            ) : null}

                            {submitError ? (
                                <p role="alert" className="t-micro text-[var(--wrong)]">
                                    {t('common.error.generic')}
                                </p>
                            ) : null}
                        </div>
                    ) : null}
                </AsyncBoundary>
            </main>

            <footer className="sticky bottom-0 z-20 border-t-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
                <div className="mx-auto flex w-full max-w-[680px] items-center gap-3">
                    <ButtonLink
                        to={backHref}
                        variant="ghost"
                        className="max-[479px]:hidden"
                    >
                        <ArrowLeft size={16} aria-hidden="true" />
                        {t('vocabCurriculum.pauseBtn')}
                    </ButtonLink>
                    <div className="flex-1" />
                    <Button
                        variant="primary"
                        size="lg"
                        disabled={!canSubmitCheck || submitting || loading || !currentStep}
                        onClick={handleAdvance}
                        className="max-[479px]:w-full"
                    >
                        {currentStep?.kind === 'DRILL' && !verdict
                            ? t('vocabCurriculum.checkAnswer')
                            : isLastStep
                              ? t('vocabCurriculum.finishBtn')
                              : t('vocabCurriculum.continueBtn')}
                        {currentStep?.kind === 'DRILL' && !verdict ? (
                            <Check size={18} aria-hidden="true" />
                        ) : (
                            <ArrowRight size={18} aria-hidden="true" />
                        )}
                    </Button>
                </div>
            </footer>

            {aiDrawerOpen && currentStep?.kind === 'INTRO' && currentStep.word ? (
                <VocabDeepExplainDrawer
                    word={currentStep.word}
                    onSpeak={speakText}
                    onClose={() => setAiDrawerOpen(false)}
                />
            ) : null}
        </div>
    );
}
