import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, Clock, RotateCcw, Sparkles } from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, ProgressBar } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Lexi } from '../../components/mascot/Lexi';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { vocabCurriculumApi } from '../../api';
import { unwrapData } from '../../api/envelope';
import { useAsyncData } from '../../hooks/useAsyncData';

function formatMinutesSeconds(seconds = 0, t) {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    if (mins === 0) return t('vocabCurriculum.placementDurationSec', { secs });
    return t('vocabCurriculum.placementDurationMinSec', { mins, secs });
}

function summaryKeyForCefr(cefr) {
    switch (String(cefr || '').toUpperCase()) {
        case 'C1':
            return 'vocabCurriculum.placementSummaryC1';
        case 'B2':
            return 'vocabCurriculum.placementSummaryB2';
        case 'B1':
            return 'vocabCurriculum.placementSummaryB1';
        default:
            return 'vocabCurriculum.placementSummaryA2';
    }
}

/**
 * Vocabulary Placement Result — `/vocabulary/placement/result/:attemptId`
 * (mockup `06f-vocabulary-placement-result.html`).
 *
 * Inside the app shell: shows estimated CEFR level, 4-tier breakdown (A2–C1),
 * and a Recommended Track card that activates the track from Lesson 1 (no skipping).
 */
export default function VocabularyPlacementResultPage() {
    const { attemptId } = useParams();
    const { state } = useLocation();
    const navigate = useNavigate();
    const { t } = useTranslation();

    const preloaded = state?.result ?? null;
    const loader = useCallback(
        () =>
            preloaded
                ? Promise.resolve(preloaded)
                : vocabCurriculumApi.getPlacementResult(attemptId).then(unwrapData),
        [attemptId, preloaded]
    );
    const { data, loading, error, reload } = useAsyncData(
        loader,
        preloaded ? `placement-preloaded:${attemptId}` : `placement-result:${attemptId}`
    );

    const [activating, setActivating] = useState(false);
    const [activateError, setActivateError] = useState(null);

    const result = preloaded ?? data;
    useSetPageHeaderSubtitle(
        result
            ? t('vocabCurriculum.placementResultSubtitle', { total: result.totalQuestions || 16 })
            : null
    );

    async function handleStartRecommended() {
        const trackId = result?.recommendedTrack?.id;
        if (!trackId) {
            navigate('/path?tab=vocabulary');
            return;
        }
        setActivating(true);
        setActivateError(null);
        try {
            await vocabCurriculumApi.activateTrack(trackId);
            navigate('/path?tab=vocabulary');
        } catch (err) {
            setActivateError(err?.response?.data?.message || err?.message || t('common.error.generic'));
            setActivating(false);
        }
    }

    return (
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
            <AsyncBoundary
                loading={!preloaded && loading}
                error={!preloaded ? error : null}
                onRetry={reload}
                isEmpty={!loading && !result}
                emptyTitle={t('vocabCurriculum.placementResultTitle')}
                emptyBody={t('vocabCurriculum.placementEmptyBody')}
            >
                {result ? (
                    <>
                        <Card
                            level="hero"
                            padding="xl"
                            className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left"
                        >
                            <Lexi
                                mood="celebrate"
                                size="lg"
                                label={t('vocabCurriculum.placementEstimatedBadge')}
                            />
                            <div className="min-w-0 flex-1">
                                <Chip tone="teal">{t('vocabCurriculum.placementEstimatedBadge')}</Chip>
                                <h2 className="t-display mt-2 text-[2rem]">CEFR {result.estimatedCefr}</h2>
                                <p className="t-body soft mt-1">{t(summaryKeyForCefr(result.estimatedCefr))}</p>
                                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                                    <Chip tone="correct" icon={Check}>
                                        {t('vocabCurriculum.placementScoreChip', {
                                            correct: result.correctCount,
                                            total: result.totalQuestions,
                                            accuracy: result.accuracy,
                                        })}
                                    </Chip>
                                    <Chip icon={Clock}>
                                        {formatMinutesSeconds(result.durationSeconds, t)}
                                    </Chip>
                                </div>
                            </div>
                        </Card>

                        <Card level="edge" padding="lg">
                            <h3 className="t-h3">{t('vocabCurriculum.placementBreakdownTitle')}</h3>
                            <ul className="mt-3 flex list-none flex-col gap-2">
                                {(result.breakdown ?? []).map((tier) => (
                                    <li key={tier.cefrLevel}>
                                        <RowBox center wrap className="gap-3">
                                            <Chip tone="teal" className="min-w-[44px] justify-center">
                                                {tier.cefrLevel}
                                            </Chip>
                                            <div className="min-w-[140px] flex-1">
                                                <ProgressBar
                                                    value={tier.accuracy}
                                                    tone={tier.passed ? 'teal' : 'amber'}
                                                    label={`${tier.cefrLevel} ${tier.accuracy}%`}
                                                />
                                            </div>
                                            <span className="t-micro min-w-[64px] text-right font-mono tabular-nums">
                                                {t('vocabCurriculum.placementTierRatio', {
                                                    correct: tier.correct,
                                                    total: tier.total,
                                                })}
                                            </span>
                                            <Chip tone={tier.passed ? 'correct' : 'amber'}>
                                                {tier.passed
                                                    ? t('vocabCurriculum.placementTierPassed')
                                                    : t('vocabCurriculum.placementTierPractice')}
                                            </Chip>
                                        </RowBox>
                                    </li>
                                ))}
                            </ul>
                        </Card>

                        {result.recommendedTrack ? (
                            <Card level="edge" padding="lg" className="border-[var(--teal)]">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <Chip tone="amber" icon={Sparkles}>
                                            {t('vocabCurriculum.placementRecommendedChip')}
                                        </Chip>
                                        <h3 className="t-h2 mt-2">{result.recommendedTrack.title}</h3>
                                        <p className="t-micro muted mt-1">
                                            {t('vocabCurriculum.placementRecommendedNote', {
                                                cefrMin: result.recommendedTrack.cefrMin,
                                                cefrMax: result.recommendedTrack.cefrMax,
                                            })}
                                        </p>
                                    </div>
                                    <Chip tone="teal">
                                        {result.recommendedTrack.cefrMin}–{result.recommendedTrack.cefrMax}
                                    </Chip>
                                </div>

                                {activateError ? (
                                    <p role="alert" className="t-micro mt-2 font-semibold text-[var(--wrong)]">
                                        {activateError}
                                    </p>
                                ) : null}

                                <div className="mt-4 flex flex-wrap gap-3">
                                    <Button
                                        variant="primary"
                                        size="lg"
                                        className="flex-1"
                                        disabled={activating}
                                        onClick={handleStartRecommended}
                                    >
                                        {activating
                                            ? t('vocabCurriculum.placementActivating')
                                            : t('vocabCurriculum.placementStartTrackCta')}
                                        <ArrowRight size={18} aria-hidden="true" />
                                    </Button>
                                    <ButtonLink to="/vocabulary/placement" variant="ghost" size="lg">
                                        <RotateCcw size={16} aria-hidden="true" />
                                        {t('vocabCurriculum.placementRetakeCta')}
                                    </ButtonLink>
                                </div>
                            </Card>
                        ) : null}
                    </>
                ) : null}
            </AsyncBoundary>
        </div>
    );
}
