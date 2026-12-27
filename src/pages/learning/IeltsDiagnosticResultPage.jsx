import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, BookOpen, Clock, Headphones, Sparkles } from 'lucide-react';
import { ieltsPathApi } from '../../api';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, PassportStamp, ProgressBar, SkeletonCard } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Lexi } from '../../components/mascot/Lexi';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import {
    formatBandRange,
    formatBandRangeDash,
    useIeltsDiagnosticResult,
} from '../../features/learning/useIeltsPath';

export default function IeltsDiagnosticResultPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { attemptId } = useParams();
    const { result, loading, error, reload } = useIeltsDiagnosticResult(attemptId);
    const [activating, setActivating] = useState(false);

    useSetPageHeaderSubtitle(t('ieltsPath.diagResultSubtitle'));

    const recommendedTrack = result?.recommendedTrack ?? null;
    const breakdown = result?.breakdown ?? [];

    async function handleStartRecommendedTrack() {
        if (!recommendedTrack?.id || activating) {
            navigate('/path');
            return;
        }
        setActivating(true);
        try {
            await ieltsPathApi.activateTrack(recommendedTrack.id);
            navigate('/path', { replace: true });
        } finally {
            setActivating(false);
        }
    }

    const durationMin = result?.durationSeconds ? Math.max(1, Math.round(result.durationSeconds / 60)) : null;

    return (
        <AsyncBoundary
            loading={loading}
            error={error}
            onRetry={reload}
            isEmpty={!loading && !error && !result}
            skeleton={<SkeletonCard lines={6} />}
            emptyTitle={t('learningPath.emptyTitle')}
            emptyBody={t('learningPath.emptyBody')}
        >
            {result ? (
                <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
                    {/* Hero Card */}
                    <Card
                        as="section"
                        level="edge"
                        radius="hero"
                        journal
                        padding="xl"
                        className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left"
                    >
                        <Lexi mood="congrats" size="lg" interactive />
                        <div className="min-w-0 flex-1">
                            <Chip tone="teal">{t('ieltsPath.diagResultBandBadge')}</Chip>
                            <h2 className="t-display mt-2 text-3xl">
                                {t('ieltsPath.diagResultBandValue', {
                                    range: formatBandRangeDash(result.estimatedBandMin, result.estimatedBandMax),
                                })}
                            </h2>
                            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                                <Chip tone="reading" icon={BookOpen}>
                                    {t('ieltsPath.diagResultReadingChip', {
                                        pct: Math.round(Number(result.readingAccuracy ?? 0)),
                                        correct: result.readingCorrect ?? 0,
                                        total: result.readingTotal ?? 0,
                                    })}
                                </Chip>
                                <Chip tone="listening" icon={Headphones}>
                                    {t('ieltsPath.diagResultListeningChip', {
                                        pct: Math.round(Number(result.listeningAccuracy ?? 0)),
                                        correct: result.listeningCorrect ?? 0,
                                        total: result.listeningTotal ?? 0,
                                    })}
                                </Chip>
                                {durationMin ? (
                                    <Chip icon={Clock}>{t('ieltsPath.minutesShort', { count: durationMin })}</Chip>
                                ) : null}
                            </div>
                        </div>
                        <PassportStamp
                            tone="teal"
                            label={formatBandRangeDash(result.estimatedBandMin, result.estimatedBandMax)}
                            sublabel={t('ieltsPath.diagResultBandBadge')}
                            className="hidden shrink-0 lg:inline-flex"
                        />
                    </Card>

                    {/* Breakdown by Question Type */}
                    {breakdown.length > 0 ? (
                        <Card as="section" level="edge" padding="xl">
                            <h3 className="t-h3">{t('ieltsPath.diagBreakdownTitle')}</h3>
                            <ul className="mt-3 flex flex-col gap-2">
                                {breakdown.map((item, idx) => {
                                    const tone =
                                        item.status === 'STRONG'
                                            ? 'correct'
                                            : item.status === 'OK'
                                              ? 'teal'
                                              : 'wrong';
                                    const stateLabel =
                                        item.status === 'STRONG'
                                            ? t('ieltsPath.diagStateStrong')
                                            : item.status === 'OK'
                                              ? t('ieltsPath.diagStateOk')
                                              : t('ieltsPath.diagStateWeak');
                                    return (
                                        <li key={`${item.skill}-${item.questionType}-${idx}`}>
                                            <RowBox center wrap>
                                                <strong className="t-label min-w-[170px]">{item.label}</strong>
                                                <div className="min-w-[120px] flex-1">
                                                    <ProgressBar
                                                        value={item.accuracyPercent ?? 0}
                                                        tone={item.status === 'WEAK' ? 'amber' : 'teal'}
                                                        label={`${item.label} ${item.accuracyPercent}%`}
                                                    />
                                                </div>
                                                <span className="t-micro min-w-[44px] text-right font-mono tabular-nums">
                                                    {`${item.accuracyPercent}%`}
                                                </span>
                                                <Chip tone={tone}>{stateLabel}</Chip>
                                            </RowBox>
                                        </li>
                                    );
                                })}
                            </ul>
                        </Card>
                    ) : null}

                    {/* Recommended Track CTA */}
                    {recommendedTrack ? (
                        <Card as="section" level="edge" padding="xl" className="border-[var(--teal)]">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <Chip tone="amber" icon={Sparkles}>
                                        {t('ieltsPath.diagRecommendedChip')}
                                    </Chip>
                                    <h3 className="t-h2 mt-2">
                                        {`${recommendedTrack.title} · Band ${formatBandRange(
                                            recommendedTrack.targetBandMin,
                                            recommendedTrack.targetBandMax
                                        )}`}
                                    </h3>
                                    {recommendedTrack.subtitle ? (
                                        <p className="t-micro muted mt-1">{recommendedTrack.subtitle}</p>
                                    ) : null}
                                </div>
                                <Chip tone="teal">
                                    {formatBandRange(
                                        recommendedTrack.targetBandMin,
                                        recommendedTrack.targetBandMax
                                    )}
                                </Chip>
                            </div>
                            <div className="mt-4 flex flex-wrap gap-3">
                                <Button
                                    variant="primary"
                                    size="lg"
                                    disabled={activating}
                                    onClick={handleStartRecommendedTrack}
                                    className="flex-1"
                                >
                                    {t('ieltsPath.diagStartTrackCta', { track: recommendedTrack.title })}
                                    <ArrowRight size={18} aria-hidden="true" />
                                </Button>
                                <ButtonLink to="/path" variant="ghost" size="lg">
                                    {t('ieltsPath.diagViewOtherTracks')}
                                </ButtonLink>
                            </div>
                        </Card>
                    ) : null}
                </div>
            ) : null}
        </AsyncBoundary>
    );
}
