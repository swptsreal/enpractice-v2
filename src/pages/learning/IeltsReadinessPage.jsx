import { useTranslation } from 'react-i18next';
import {
    ArrowLeft,
    ArrowRight,
    BookOpen,
    Check,
    Clock,
    Flag,
    Headphones,
    Mic,
    PenLine,
    Sparkles,
    Trophy,
} from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { ButtonLink } from '../../components/ui/Button';
import { Chip, ProgressBar, SkeletonCard, SkillIconTile, PassportStamp } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Lexi } from '../../components/mascot/Lexi';
import { getLexiRankMood } from '../../components/mascot/lexiMoods';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { useCredit } from '../../contexts/CreditContextCore';
import { getCreditCostDisplay } from '../../features/credits/creditPolicy';
import { formatBandRange, useIeltsReadiness } from '../../features/learning/useIeltsPath';

const SKILL_META = {
    READING: {
        icon: BookOpen,
        tone: 'reading',
        nameKey: 'ieltsPath.skillReading',
        ctaKey: 'ieltsPath.readinessPracticeReading',
    },
    LISTENING: {
        icon: Headphones,
        tone: 'listening',
        nameKey: 'ieltsPath.skillListening',
        ctaKey: 'ieltsPath.readinessPracticeListening',
    },
    WRITING: {
        icon: PenLine,
        tone: 'writing',
        nameKey: 'ieltsPath.skillWriting',
        ctaKey: 'ieltsPath.readinessPracticeWriting',
    },
    SPEAKING: {
        icon: Mic,
        tone: 'speaking',
        nameKey: 'ieltsPath.skillSpeaking',
        ctaKey: 'ieltsPath.readinessPracticeSpeaking',
    },
};

function formatBand(value) {
    if (value == null || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n.toFixed(1) : null;
}

export default function IeltsReadinessPage() {
    const { t } = useTranslation();
    const credit = useCredit();
    const { data, loading, error, reload } = useIeltsReadiness();

    const track = data?.track ?? null;
    const pacing = data?.pacing ?? null;
    const skills = data?.skills ?? [];
    const beforeAfter = data?.beforeAfter ?? [];
    const capstones = data?.capstones ?? [];

    const subtitle = track
        ? `${track.title} · Band ${formatBandRange(track.targetBandMin, track.targetBandMax)}`
        : t('ieltsPath.readinessSubtitleFallback');
    useSetPageHeaderSubtitle(subtitle);

    const targetBandStr = formatBand(data?.targetBand) ?? '6.5';

    return (
        <AsyncBoundary
            loading={loading}
            error={error}
            onRetry={reload}
            isEmpty={!loading && !error && !data}
            skeleton={<SkeletonCard lines={6} />}
            emptyTitle={t('learningPath.emptyTitle')}
            emptyBody={t('learningPath.emptyBody')}
        >
            {data ? (
                <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
                    <div className="flex items-center justify-between gap-2">
                        <ButtonLink to="/path" variant="ghost" size="sm">
                            <ArrowLeft size={16} aria-hidden="true" />
                            {t('ieltsPath.backToPath')}
                        </ButtonLink>
                    </div>

                    {/* Hero card */}
                    <Card
                        as="section"
                        level="edge"
                        radius="hero"
                        padding="xl"
                        journal
                        className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left"
                    >
                        <Lexi mood={getLexiRankMood(data?.targetBand ?? track?.targetBandMax)} size="lg" />
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                                <Chip tone="teal">
                                    {t('ieltsPath.readinessTargetChip', { band: targetBandStr })}
                                </Chip>
                                {pacing?.daysUntilExam != null ? (
                                    <Chip tone={pacing.examSprintRecommended ? 'amber' : 'neutral'} icon={Flag}>
                                        {t('ieltsPath.daysUntilExam', { days: pacing.daysUntilExam })}
                                    </Chip>
                                ) : null}
                            </div>
                            <h2 className="t-display mt-2 text-3xl">
                                {t('ieltsPath.readinessProgressHeadline', { pct: data.progressPercent ?? 0 })}
                            </h2>
                            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                                <Chip tone="correct" icon={Check}>
                                    {t('ieltsPath.readinessNodesChip', {
                                        done: data.completedNodes ?? 0,
                                        total: data.totalNodes ?? 0,
                                    })}
                                </Chip>
                                <Chip tone="teal" icon={Trophy}>
                                    {t('ieltsPath.readinessCheckpointsChip', {
                                        passed: data.checkpointsPassed ?? 0,
                                        total: data.totalCheckpoints ?? 0,
                                    })}
                                </Chip>
                                {pacing?.dailyGoalMinutes ? (
                                    <Chip icon={Clock}>
                                        {t('ieltsPath.readinessDailyChip', { minutes: pacing.dailyGoalMinutes })}
                                    </Chip>
                                ) : null}
                            </div>
                        </div>
                        <PassportStamp
                            title={`${data.checkpointsPassed ?? 0} / ${data.totalCheckpoints ?? 0}`}
                            subtitle={track?.title ?? null}
                            className="hidden md:inline-flex"
                        />
                    </Card>

                    {/* 4-Skill Measured Profile */}
                    <Card as="section" level="edge" padding="xl">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="t-h3">{t('ieltsPath.readinessSkillsTitle')}</h3>
                            <span className="t-micro muted">
                                {t('ieltsPath.readinessTargetShort', { band: targetBandStr })}
                            </span>
                        </div>
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {skills.map((item) => {
                                const meta = SKILL_META[item.skill] ?? SKILL_META.READING;
                                const SkillIcon = meta.icon;
                                const bandStr = formatBand(item.measuredBand);
                                const statusConfig =
                                    item.status === 'ON_TRACK'
                                        ? { tone: 'correct', label: t('ieltsPath.readinessStatusOnTrack') }
                                        : item.status === 'CLOSE'
                                          ? { tone: 'teal', label: t('ieltsPath.readinessStatusClose') }
                                          : item.status === 'NEEDS_WORK'
                                            ? { tone: 'amber', label: t('ieltsPath.readinessStatusNeedsWork') }
                                            : { tone: 'neutral', label: t('ieltsPath.readinessStatusUnmeasured') };

                                return (
                                    <RowBox key={item.skill} className="flex-col items-stretch gap-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-2 font-bold">
                                                <SkillIconTile skill={meta.tone} icon={SkillIcon} size="sm" />
                                                <strong className="t-label">{t(meta.nameKey)}</strong>
                                            </span>
                                            <Chip tone={statusConfig.tone}>{statusConfig.label}</Chip>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="t-h2 font-mono tabular-nums">
                                                {bandStr
                                                    ? t('ieltsPath.readinessBandValue', { band: bandStr })
                                                    : t('ieltsPath.readinessUnmeasuredValue')}
                                            </span>
                                            <ButtonLink to={item.actionUrl || '/ielts'} variant="ghost" size="sm">
                                                {t(meta.ctaKey)}
                                                <ArrowRight size={14} aria-hidden="true" />
                                            </ButtonLink>
                                        </div>
                                    </RowBox>
                                );
                            })}
                        </div>
                    </Card>

                    {/* Before / After Comparison */}
                    <Card as="section" level="edge" padding="xl">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="t-h3">{t('ieltsPath.readinessBeforeAfterTitle')}</h3>
                            <span className="t-micro muted">{t('ieltsPath.readinessBeforeAfterMeta')}</span>
                        </div>
                        {beforeAfter.length > 0 ? (
                            <ul className="mt-3 flex flex-col gap-2">
                                {beforeAfter.map((row) => {
                                    const beforeText = row.baselinePercent != null ? `${row.baselinePercent}%` : '—';
                                    const afterText = `${row.currentPercent}%`;
                                    let deltaTone = 'amber';
                                    let deltaLabel = t('ieltsPath.readinessNewMeasure');
                                    if (row.hasComparison && row.deltaPercent != null) {
                                        if (row.deltaPercent > 0) {
                                            deltaTone = 'correct';
                                            deltaLabel = `+${row.deltaPercent}%`;
                                        } else if (row.deltaPercent < 0) {
                                            deltaTone = 'wrong';
                                            deltaLabel = `${row.deltaPercent}%`;
                                        } else {
                                            deltaTone = 'teal';
                                            deltaLabel = '0%';
                                        }
                                    }

                                    return (
                                        <li key={`${row.skill}-${row.questionType}`}>
                                            <RowBox center wrap>
                                                <span className="min-w-[170px]">
                                                    <strong className="t-label block">{row.label}</strong>
                                                    <span className="t-micro muted block font-mono tabular-nums">
                                                        {`${beforeText} → ${afterText}`}
                                                    </span>
                                                </span>
                                                <div className="min-w-[110px] flex-1">
                                                    <ProgressBar
                                                        value={row.currentPercent}
                                                        tone={row.currentPercent < 60 ? 'amber' : 'teal'}
                                                        label={`${row.label} ${row.currentPercent}%`}
                                                    />
                                                </div>
                                                <Chip tone={deltaTone}>{deltaLabel}</Chip>
                                            </RowBox>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <RowBox center wrap className="mt-3 justify-between">
                                <span className="min-w-[180px] flex-1">
                                    <strong className="t-label block">{t('ieltsPath.readinessEmptyCompareTitle')}</strong>
                                    <span className="t-micro muted block">{t('ieltsPath.readinessEmptyCompareMeta')}</span>
                                </span>
                                <ButtonLink to="/path/ielts/diagnostic" variant="primary" size="sm">
                                    <Sparkles size={15} aria-hidden="true" />
                                    {t('ieltsPath.diagBannerCta')}
                                </ButtonLink>
                            </RowBox>
                        )}
                    </Card>

                    {/* Capstone & Full Mock Milestones */}
                    <Card as="section" level="edge" padding="xl">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="t-h3">{t('ieltsPath.readinessCapstonesTitle')}</h3>
                            <span className="t-micro muted">
                                {t('ieltsPath.readinessCapstonesCount', {
                                    passed: data.checkpointsPassed ?? 0,
                                    total: data.totalCheckpoints ?? 0,
                                })}
                            </span>
                        </div>
                        <ul className="mt-3 flex flex-col gap-2">
                            {capstones.map((cp) => {
                                const isDone = cp.state === 'DONE';
                                const isLocked = cp.state === 'LOCKED';
                                const costEntry =
                                    !cp.freeInPath && cp.costActionCode ? credit.getCost(cp.costActionCode) : null;
                                const cost = getCreditCostDisplay(costEntry);
                                const metaParts = [
                                    cp.freeInPath
                                        ? t('ieltsPath.zeroCredit')
                                        : cost
                                          ? t('learningPath.costLine', { amount: cost.amountLabel })
                                          : t('ieltsPath.aiGradedChip'),
                                ];
                                if (isDone && cp.bestScore != null) {
                                    metaParts.push(
                                        t('ieltsPath.doneWithScore', { score: Math.round(Number(cp.bestScore)) })
                                    );
                                } else if (cp.estimatedMinutes) {
                                    metaParts.push(t('ieltsPath.minutesShort', { count: cp.estimatedMinutes }));
                                }

                                const stateTone = isDone ? 'correct' : isLocked ? 'neutral' : 'teal';
                                const stateLabel = isDone
                                    ? t('ieltsPath.readinessMilestonePassed')
                                    : isLocked
                                      ? t('ieltsPath.readinessMilestoneLocked')
                                      : t('ieltsPath.readinessMilestoneReady');

                                return (
                                    <li key={cp.nodeId}>
                                        <RowBox center wrap className="justify-between">
                                            <span className="min-w-[180px] flex-1">
                                                <span className="t-micro muted block">
                                                    {t('ieltsPath.stageShortLabel', { index: cp.stageOrder })}
                                                </span>
                                                <strong className="t-label block">{cp.title}</strong>
                                                <span className="t-micro muted block">{metaParts.join(' · ')}</span>
                                            </span>
                                            <Chip tone={stateTone}>{stateLabel}</Chip>
                                            <ButtonLink
                                                to={isLocked ? '/path' : cp.actionUrl || '/path'}
                                                variant="secondary"
                                                size="sm"
                                            >
                                                {isDone
                                                    ? t('ieltsPath.ctaReplay')
                                                    : isLocked
                                                      ? t('ieltsPath.backToPath')
                                                      : t('ieltsPath.readinessMilestoneStart')}
                                            </ButtonLink>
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
