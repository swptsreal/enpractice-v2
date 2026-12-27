import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import {
    ArrowRight,
    BarChart3,
    BookOpen,
    Check,
    ChevronDown,
    Clock,
    Coins,
    Flag,
    Flame,
    Headphones,
    Lock,
    Mic,
    PenLine,
    Play,
    RotateCcw,
    Settings,
    Sparkles,
    Star,
    Target,
    Trophy,
    X,
} from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, ProgressBar, PassportStamp } from '../../components/ui/Primitives';
import { PathNode } from '../../components/ui/PathNode';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Lexi } from '../../components/mascot/Lexi';
import { getLexiRankMood } from '../../components/mascot/lexiMoods';
import { cn } from '../../lib/cn';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { useCredit } from '../../contexts/CreditContextCore';
import { getCreditCostDisplay } from '../../features/credits/creditPolicy';
import VocabularyPathPanel from './VocabularyPathPanel';
import {
    IELTS_NODE_STATES,
    formatBandRange,
    formatBandRangeDash,
    useIeltsPathActive,
} from '../../features/learning/useIeltsPath';

function iconForNode(node) {
    if (!node) return Play;
    if (node.state === IELTS_NODE_STATES.DONE) return Check;
    if (node.state === IELTS_NODE_STATES.LOCKED) return Lock;
    if (node.checkpoint || node.state === IELTS_NODE_STATES.MILESTONE) return Trophy;
    if (node.state === IELTS_NODE_STATES.CURRENT) return Play;
    switch (node.nodeKind) {
        case 'VOCAB_BRIDGE':
            return BookOpen;
        case 'WRITING_TASK':
            return PenLine;
        case 'SPEAKING_PRACTICE':
            return Mic;
        case 'IELTS_TYPE_DRILL':
        case 'IELTS_SCOPED':
            return String(node.skill).toUpperCase() === 'LISTENING' ? Headphones : Target;
        default:
            return Play;
    }
}

function CostToken({ amount, size = 13, className }) {
    const label = `${amount} credit`;
    return (
        <span className={cn('inline-flex items-center gap-0.5 font-mono tabular-nums', className)} aria-label={label}>
            <Coins size={size} aria-hidden="true" />
            <span>{amount}</span>
        </span>
    );
}

export default function LearningPathPage() {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const activeTab = searchParams.get('tab') === 'vocabulary' ? 'vocabulary' : 'ielts';

    const pathSwitcher = (
        <nav className="flex flex-wrap items-center gap-2" aria-label={t('vocabCurriculum.pathSwitcherAria')}>
            <Link
                to="/path"
                aria-current={activeTab === 'ielts' ? 'page' : undefined}
                className={cn(
                    'inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold transition-colors',
                    activeTab === 'ielts'
                        ? 'border-[var(--teal)] bg-[var(--teal)] text-[var(--on-teal)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]'
                )}
            >
                <Target size={16} aria-hidden="true" />
                {t('vocabCurriculum.pathTabIelts')}
            </Link>
            <Link
                to="/path?tab=vocabulary"
                aria-current={activeTab === 'vocabulary' ? 'page' : undefined}
                className={cn(
                    'inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold transition-colors',
                    activeTab === 'vocabulary'
                        ? 'border-[var(--teal)] bg-[var(--teal)] text-[var(--on-teal)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]'
                )}
            >
                <BookOpen size={16} aria-hidden="true" />
                {t('vocabCurriculum.pathTabVocab')}
            </Link>
        </nav>
    );

    if (activeTab === 'vocabulary') {
        return <VocabularyPathPanel switcher={pathSwitcher} />;
    }

    return <IeltsPathPanel switcher={pathSwitcher} />;
}

function IeltsPathPanel({ switcher }) {
    const { t } = useTranslation();
    const credit = useCredit();
    const { data, loading, error, reload, activateTrack, activatingId } = useIeltsPathActive();

    const [pickerOpen, setPickerOpen] = useState(false);
    const [asideOpen, setAsideOpen] = useState(false);
    const [selectedStageOrder, setSelectedStageOrder] = useState(null);
    const [selectedNodeId, setSelectedNodeId] = useState(null);
    const [sprintMode, setSprintMode] = useState(false);

    const track = data?.track ?? null;
    const tracks = data?.tracks ?? [];
    const comprehensiveTracks = tracks.filter(
        (item) => item.trackType !== 'SKILL_BOOSTER' && item.trackType !== 'LONG_TERM_MARATHON'
    );
    const boosterTracks = tracks.filter((item) => item.trackType === 'SKILL_BOOSTER');
    const marathonTracks = tracks.filter((item) => item.trackType === 'LONG_TERM_MARATHON');
    const stages = data?.stages ?? [];
    const pacing = data?.pacing ?? null;
    const remedialDrills = data?.remedialDrills ?? [];
    const weakCriteria = data?.weakCriteria ?? [];
    const nextRecommendedTrack = data?.nextRecommendedTrack ?? null;

    const currentStageOrder = selectedStageOrder ?? data?.activeStageOrder ?? stages[0]?.stageOrder ?? 1;
    const activeStage = stages.find((s) => s.stageOrder === currentStageOrder) ?? stages[0] ?? null;

    const stageNodes = activeStage?.nodes ?? [];
    const sprintFilteredNodes =
        sprintMode && activeStage?.status !== 'LOCKED'
            ? stageNodes.filter((n) => n.checkpoint || n.capstone || n.priorityFix || n.recommendedNext)
            : stageNodes;
    const visibleStageNodes = sprintFilteredNodes.length > 0 ? sprintFilteredNodes : stageNodes;

    const defaultStageNode =
        visibleStageNodes.find((n) => n.recommendedNext) ??
        visibleStageNodes.find((n) => n.state === IELTS_NODE_STATES.CURRENT) ??
        visibleStageNodes.find((n) => n.state === IELTS_NODE_STATES.OPEN) ??
        visibleStageNodes[0] ??
        null;
    const activeNode = visibleStageNodes.find((n) => n.id === selectedNodeId) ?? defaultStageNode;

    const bandDash = track ? formatBandRangeDash(track.targetBandMin, track.targetBandMax) : '';
    const headerSubtitle = track
        ? t('ieltsPath.headerSubtitle', {
              track: `${track.title} ${bandDash}`.trim(),
              stage: data?.activeStageOrder ?? 1,
              total: stages.length || 4,
          })
        : null;
    useSetPageHeaderSubtitle(headerSubtitle);

    async function handleSelectTrack(trackId) {
        if (trackId === track?.id) {
            setPickerOpen(false);
            return;
        }
        await activateTrack(trackId);
        setSelectedStageOrder(null);
        setSelectedNodeId(null);
        setPickerOpen(false);
        setAsideOpen(false);
    }

    function handleSelectStage(stageOrder) {
        setSelectedStageOrder(stageOrder);
        setSelectedNodeId(null);
    }

    function getNodeCostInfo(node) {
        if (node.freeInPath) {
            return { amount: null, affordable: true, paid: false };
        }
        const costEntry = node.costActionCode ? credit.getCost(node.costActionCode) : null;
        const cost = getCreditCostDisplay(costEntry);
        const raw = Number(costEntry?.cost ?? 0);
        if (!cost || raw <= 0) {
            return { amount: null, affordable: true, paid: false };
        }
        const affordable = credit.availableBalance == null || credit.availableBalance >= raw;
        return { amount: raw, affordable, paid: true };
    }

    function renderNodeMeta(node, alignRight = false) {
        const costInfo = getNodeCostInfo(node);
        const isDone = node.state === IELTS_NODE_STATES.DONE;
        return (
            <span
                className={cn(
                    't-micro muted inline-flex flex-wrap items-center gap-1.5 font-mono tabular-nums',
                    alignRight && 'justify-end'
                )}
            >
                {node.estimatedMinutes ? (
                    <span>{t('ieltsPath.minutesCompact', { count: node.estimatedMinutes })}</span>
                ) : null}
                {isDone ? (
                    <>
                        {node.estimatedMinutes ? <span aria-hidden="true">·</span> : null}
                        <span className="inline-flex items-center gap-0.5 text-[var(--correct)]">
                            <Check size={13} aria-hidden="true" />
                            {node.bestScore != null ? `${Math.round(Number(node.bestScore))}%` : t('ieltsPath.doneLabel')}
                        </span>
                    </>
                ) : costInfo.paid ? (
                    <>
                        {node.estimatedMinutes ? <span aria-hidden="true">·</span> : null}
                        <CostToken amount={costInfo.amount} size={13} />
                    </>
                ) : null}
            </span>
        );
    }

    function renderNodeCtaLabel(node) {
        if (node.state === IELTS_NODE_STATES.DONE) {
            return node.nodeKind === 'STRATEGY_LESSON'
                ? t('ieltsPath.ctaReviewStrategy')
                : t('ieltsPath.ctaReplay');
        }
        switch (node.nodeKind) {
            case 'STRATEGY_LESSON':
                return t('ieltsPath.ctaStrategy');
            case 'VOCAB_BRIDGE':
                return t('ieltsPath.ctaVocab');
            case 'IELTS_TYPE_DRILL':
                return t('ieltsPath.ctaDrill');
            case 'WRITING_TASK':
                return t('ieltsPath.ctaWriting');
            case 'SPEAKING_PRACTICE':
                return t('ieltsPath.ctaSpeaking');
            case 'STAGE_CHECKPOINT':
                return t('ieltsPath.ctaCheckpoint', { stage: activeStage?.stageOrder ?? 1 });
            default:
                return t('ieltsPath.ctaPractice');
        }
    }

    function renderActionCard(node) {
        const costInfo = getNodeCostInfo(node);
        const isDone = node.state === IELTS_NODE_STATES.DONE;

        return (
            <div className="my-3 w-full max-w-[460px]">
                <Card level="raised" padding="md" className="border-[var(--teal)]" aria-live="polite">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                            {node.priorityFix ? (
                                <Chip tone="amber" icon={Sparkles} className="mb-1.5">
                                    {node.priorityReason || t('ieltsPath.priorityFixBadge')}
                                </Chip>
                            ) : null}
                            <strong className="t-h3 block">{node.title}</strong>
                        </div>
                        {isDone ? (
                            <Chip tone="correct" icon={Check}>
                                {t('ieltsPath.doneLabel')}
                            </Chip>
                        ) : node.checkpoint ? (
                            <Chip tone="amber" icon={Trophy}>
                                {t('ieltsPath.checkpointChip', {
                                    next: Math.min((activeStage?.stageOrder ?? 1) + 1, stages.length || 4),
                                })}
                            </Chip>
                        ) : costInfo.paid ? (
                            <Chip
                                tone={costInfo.affordable ? 'amber' : 'wrong'}
                                icon={Coins}
                                aria-label={`${costInfo.amount} credit`}
                            >
                                {String(costInfo.amount)}
                            </Chip>
                        ) : (
                            <Chip tone="teal">{`+${node.xpReward ?? 25} XP`}</Chip>
                        )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                        <ButtonLink
                            to={node.actionUrl || '/path'}
                            variant={isDone ? 'ghost' : 'primary'}
                            size="sm"
                            className="flex-1"
                        >
                            {isDone ? <RotateCcw size={15} aria-hidden="true" /> : null}
                            <span>{renderNodeCtaLabel(node)}</span>
                            <ArrowRight size={15} aria-hidden="true" />
                        </ButtonLink>
                    </div>
                </Card>
            </div>
        );
    }

    const activeUnlockedStageOrder = data?.activeStageOrder ?? 1;
    const unlockPct = Math.round(Number(activeStage?.unlockCompletionRatio ?? 0.75) * 100);
    const hasRemedial = remedialDrills.length > 0 || weakCriteria.length > 0;

    return (
        <AsyncBoundary
            loading={loading}
            error={error}
            onRetry={reload}
            isEmpty={!loading && !error && (!track || stages.length === 0)}
            emptyTitle={t('learningPath.emptyTitle')}
            emptyBody={t('learningPath.emptyBody')}
        >
            {track && stages.length > 0 ? (
                <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-4">
                    {/* Slim Top Bar: Multi-Path switcher + Track Picker trigger */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        {switcher}
                        <Button
                            variant="ghost"
                            size="sm"
                            aria-expanded={pickerOpen}
                            aria-controls="ielts-track-sheet"
                            onClick={() => setPickerOpen((prev) => !prev)}
                        >
                            <span>{`${track.title} ${bandDash}`.trim()}</span>
                            <ChevronDown size={15} aria-hidden="true" />
                        </Button>
                    </div>

                    {/* Collapsible 3-Column Track Picker (icon/chip-first, minimal text) */}
                    {pickerOpen ? (
                        <Card
                            as="section"
                            id="ielts-track-sheet"
                            level="raised"
                            padding="md"
                            aria-label={t('ieltsPath.pickerTitle')}
                        >
                            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                <strong className="t-label">{t('ieltsPath.pickerTitle')}</strong>
                                <Button variant="ghost" size="sm" onClick={() => setPickerOpen(false)}>
                                    <X size={15} aria-hidden="true" />
                                    {t('common.close')}
                                </Button>
                            </div>
                            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
                                {[
                                    { label: t('ieltsPath.pickerGroupComprehensive'), list: comprehensiveTracks },
                                    { label: t('ieltsPath.pickerGroupBoosters'), list: boosterTracks },
                                    { label: t('ieltsPath.pickerGroupMarathon'), list: marathonTracks },
                                ]
                                    .filter((g) => g.list.length > 0)
                                    .map((group) => (
                                        <div key={group.label}>
                                            <span className="t-micro muted mb-1.5 block font-bold">{group.label}</span>
                                            <div className="flex flex-col gap-2">
                                                {group.list.map((opt) => {
                                                    const isSelected = opt.id === track.id;
                                                    const optBand = formatBandRange(
                                                        opt.targetBandMin,
                                                        opt.targetBandMax
                                                    );
                                                    const isMarathon = opt.trackType === 'LONG_TERM_MARATHON';
                                                    return (
                                                        <RowBox
                                                            key={opt.id}
                                                            as="button"
                                                            type="button"
                                                            center
                                                            disabled={activatingId === opt.id}
                                                            onClick={() => handleSelectTrack(opt.id)}
                                                            className={cn(
                                                                'w-full cursor-pointer justify-between text-left transition-colors',
                                                                isSelected
                                                                    ? 'border-2 border-[var(--teal)] bg-[var(--teal-soft)]'
                                                                    : 'border-2 border-transparent hover:border-[var(--border-strong)]'
                                                            )}
                                                        >
                                                            <span className="min-w-0 flex-1">
                                                                <span className="flex flex-wrap items-center gap-1.5">
                                                                    <strong className="t-label">{opt.title}</strong>
                                                                    {isMarathon && opt.estimatedWeeks ? (
                                                                        <Chip tone="amber">
                                                                            {t('ieltsPath.weeksChip', {
                                                                                weeks: opt.estimatedWeeks,
                                                                            })}
                                                                        </Chip>
                                                                    ) : opt.focusSkill && opt.focusSkill !== 'ALL' ? (
                                                                        <Chip tone="amber">{opt.focusSkill}</Chip>
                                                                    ) : null}
                                                                    <Chip tone="teal">{optBand}</Chip>
                                                                    {opt.recommended ? (
                                                                        <Chip tone="amber" icon={Sparkles}>
                                                                            {t('ieltsPath.recommendedBadge')}
                                                                        </Chip>
                                                                    ) : null}
                                                                </span>
                                                                <span className="mt-1.5 block">
                                                                    <ProgressBar
                                                                        value={opt.progressPercent ?? 0}
                                                                        tone={isSelected ? 'amber' : 'teal'}
                                                                        label={`${opt.title} ${opt.progressPercent ?? 0}%`}
                                                                    />
                                                                </span>
                                                            </span>
                                                            <span className="t-micro muted shrink-0 font-mono tabular-nums">
                                                                {`${opt.completedNodes ?? 0}/${opt.totalNodes ?? 0}`}
                                                            </span>
                                                            {isSelected ? (
                                                                <Check
                                                                    size={16}
                                                                    className="shrink-0 text-[var(--teal)]"
                                                                    aria-hidden="true"
                                                                />
                                                            ) : null}
                                                        </RowBox>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                            </div>
                            <div className="mt-3 border-t-2 border-[var(--border)] pt-2.5">
                                <ButtonLink to="/path/ielts/diagnostic" variant="ghost" size="sm" block>
                                    <Sparkles size={15} aria-hidden="true" />
                                    <span>{t('ieltsPath.pickerDiagnosticShort')}</span>
                                </ButtonLink>
                            </div>
                        </Card>
                    ) : null}

                    {/* Mobile / Tablet (<1024px) ultra-compact summary strip toggling Right Panel */}
                    <RowBox center wrap className="justify-between lg:hidden">
                        <span className="flex flex-wrap items-center gap-2">
                            <Chip tone="teal">{formatBandRange(track.targetBandMin, track.targetBandMax)}</Chip>
                            <span className="t-micro font-mono font-extrabold tabular-nums">
                                {`${track.progressPercent ?? 0}%`}
                            </span>
                            {pacing?.daysUntilExam != null ? (
                                <Chip tone={pacing.examSprintRecommended ? 'amber' : 'neutral'} icon={Flag}>
                                    {t('ieltsPath.daysShort', { days: pacing.daysUntilExam })}
                                </Chip>
                            ) : null}
                        </span>
                        <Button
                            variant="secondary"
                            size="sm"
                            aria-expanded={asideOpen}
                            aria-controls="ipath-aside"
                            onClick={() => setAsideOpen((prev) => !prev)}
                        >
                            <BarChart3 size={15} aria-hidden="true" />
                            {t('ieltsPath.mobileOverviewToggle')}
                        </Button>
                    </RowBox>

                    {/* 2-PANEL SPLIT: Left = Path | Right = Sticky Overview & Controls */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
                        {/* ==================== LEFT PANEL: PATH ==================== */}
                        <div className="min-w-0">
                            {/* Horizontal Stage Bar (scrollable for 8-10 Marathon stages) */}
                            <div
                                role="tablist"
                                aria-label={t('ieltsPath.stagesAria')}
                                className={cn(
                                    'flex gap-2 overflow-x-auto pb-1',
                                    stages.length <= 4 &&
                                        (stages.length === 3
                                            ? 'md:grid md:grid-cols-3 md:overflow-visible'
                                            : 'md:grid md:grid-cols-4 md:overflow-visible')
                                )}
                            >
                                {stages.map((stage) => {
                                    const selected = stage.stageOrder === activeStage?.stageOrder;
                                    const isDone = stage.status === 'COMPLETED';
                                    const isLocked = stage.status === 'LOCKED';
                                    const isFinal = stage.stageOrder === stages.length;

                                    return (
                                        <button
                                            key={stage.id}
                                            type="button"
                                            role="tab"
                                            id={`istage-${stage.stageOrder}-tab`}
                                            aria-controls={`istage-${stage.stageOrder}`}
                                            aria-selected={selected}
                                            onClick={() => handleSelectStage(stage.stageOrder)}
                                            className={cn(
                                                'flex shrink-0 cursor-pointer items-center gap-2 rounded-[var(--r-control)] border-2 px-2.5 py-2 text-left transition-colors',
                                                stages.length > 4 ? 'min-w-[148px]' : 'min-w-[132px] md:min-w-0',
                                                selected
                                                    ? 'border-[var(--teal)] bg-[var(--teal-soft)] shadow-[0_2px_0_0_var(--teal)]'
                                                    : 'border-[var(--border)] bg-[var(--surface)] shadow-[0_2px_0_0_var(--border)]'
                                            )}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={cn(
                                                    'grid size-6 shrink-0 place-items-center rounded-[var(--r-chip)] font-mono text-xs font-extrabold',
                                                    isDone
                                                        ? 'bg-[var(--correct-soft)] text-[var(--correct)]'
                                                        : !isLocked
                                                          ? 'bg-[var(--teal)] text-[var(--on-teal)]'
                                                          : 'bg-[var(--surface-alt)] text-[var(--ink-muted)]'
                                                )}
                                            >
                                                {isDone ? (
                                                    <Check size={13} />
                                                ) : isLocked ? (
                                                    isFinal ? (
                                                        <Trophy size={13} />
                                                    ) : (
                                                        <Lock size={13} />
                                                    )
                                                ) : (
                                                    stage.stageOrder
                                                )}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <strong className="t-label block truncate">
                                                    {t('ieltsPath.stageShortLabel', { index: stage.stageOrder })}
                                                </strong>
                                                <span className="t-micro muted block truncate">
                                                    {`${stage.shortTitle} · ${stage.completedNodes}/${stage.totalNodes}`}
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Active / Selected Stage Panel */}
                            {activeStage ? (
                                <section
                                    id={`istage-${activeStage.stageOrder}`}
                                    role="tabpanel"
                                    aria-labelledby={`istage-${activeStage.stageOrder}-tab`}
                                    className="mt-3.5 flex flex-col gap-4"
                                >
                                    {/* 1-line compact Stage header */}
                                    <RowBox center wrap className="justify-between">
                                        <span className="flex min-w-0 flex-wrap items-center gap-2">
                                            {activeStage.status === 'LOCKED' ? (
                                                <Lock size={15} className="text-[var(--ink-muted)]" aria-hidden="true" />
                                            ) : activeStage.status === 'COMPLETED' ? (
                                                <PassportStamp compact tone="teal" title={t('ieltsPath.doneLabel')} />
                                            ) : null}
                                            <strong className="t-label">{activeStage.title}</strong>
                                            {activeStage.status === 'LOCKED' ? (
                                                <Chip>{t('ieltsPath.stageLockRuleChip', { pct: unlockPct })}</Chip>
                                            ) : null}
                                        </span>
                                        {activeStage.status === 'LOCKED' ? (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleSelectStage(activeUnlockedStageOrder)}
                                            >
                                                {t('ieltsPath.backToActiveStage', { stage: activeUnlockedStageOrder })}
                                            </Button>
                                        ) : activeStage.status === 'COMPLETED' ? (
                                            <Chip tone="correct" icon={Check}>
                                                {`${activeStage.completedNodes} / ${activeStage.totalNodes}`}
                                            </Chip>
                                        ) : (
                                            <Chip tone={sprintMode ? 'teal' : 'amber'}>
                                                {sprintMode
                                                    ? `${visibleStageNodes.length} / ${activeStage.totalNodes}`
                                                    : `${activeStage.completedNodes} / ${activeStage.totalNodes}`}
                                            </Chip>
                                        )}
                                    </RowBox>

                                    {/* Locked stage preview vs Unlocked alternating Path Nodes */}
                                    {activeStage.status === 'LOCKED' ? (
                                        <div className="flex flex-col gap-2">
                                            {stageNodes.map((node) => (
                                                <RowBox
                                                    key={node.id}
                                                    center
                                                    wrap
                                                    className="justify-between opacity-75"
                                                >
                                                    <span className="flex min-w-0 flex-1 items-center gap-3">
                                                        <span
                                                            aria-hidden="true"
                                                            className="grid size-7 shrink-0 place-items-center rounded-[var(--r-chip)] bg-[var(--surface)] text-[var(--ink-muted)]"
                                                        >
                                                            <Lock size={14} />
                                                        </span>
                                                        <span className="min-w-0 flex-1">
                                                            <strong className="t-label block">{node.title}</strong>
                                                            {renderNodeMeta(node)}
                                                        </span>
                                                    </span>
                                                </RowBox>
                                            ))}
                                        </div>
                                    ) : (
                                        <ol className="flex list-none flex-col items-center">
                                            {visibleStageNodes.map((node, index) => {
                                                const toRight = index % 2 === 1;
                                                const isSelected = activeNode?.id === node.id;
                                                const NodeIcon = iconForNode(node);

                                                return (
                                                    <li key={node.id} className="flex w-full flex-col items-center">
                                                        {index > 0 ? (
                                                            <span
                                                                aria-hidden="true"
                                                                className={cn(
                                                                    'flight-trail',
                                                                    visibleStageNodes[index - 1]?.state ===
                                                                        IELTS_NODE_STATES.DONE && 'flight-trail--done'
                                                                )}
                                                            />
                                                        ) : null}

                                                        <div
                                                            className={cn(
                                                                'flex w-full max-w-[460px] items-center gap-3.5',
                                                                toRight && 'flex-row-reverse text-right'
                                                            )}
                                                        >
                                                            <PathNode
                                                                state={node.state}
                                                                icon={NodeIcon}
                                                                selected={isSelected}
                                                                onClick={() => setSelectedNodeId(node.id)}
                                                                label={node.title}
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                {node.priorityFix || node.capstone ? (
                                                                    <span
                                                                        className={cn(
                                                                            'mb-1 inline-flex flex-wrap gap-1.5',
                                                                            toRight && 'justify-end'
                                                                        )}
                                                                    >
                                                                        {node.priorityFix ? (
                                                                            <Chip tone="amber" icon={Sparkles}>
                                                                                {t('ieltsPath.priorityFixShort')}
                                                                            </Chip>
                                                                        ) : null}
                                                                        {node.capstone ? (
                                                                            <Chip tone="teal" icon={Trophy}>
                                                                                {t('ieltsPath.capstoneBadge')}
                                                                            </Chip>
                                                                        ) : null}
                                                                    </span>
                                                                ) : null}
                                                                <strong className="t-label block">{node.title}</strong>
                                                                {renderNodeMeta(node, toRight)}
                                                            </div>
                                                            {node.recommendedNext ? (
                                                                <span className="hidden shrink-0 sm:inline-flex">
                                                                    <Lexi mood="studyChill" size="sm" interactive />
                                                                </span>
                                                            ) : null}
                                                        </div>

                                                        {isSelected ? renderActionCard(node) : null}
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    )}
                                </section>
                            ) : null}
                        </div>

                        {/* ==================== RIGHT PANEL: STICKY OVERVIEW & CONTROLS ==================== */}
                        <aside
                            id="ipath-aside"
                            aria-label={t('ieltsPath.asideAria')}
                            className={cn(
                                'flex-col gap-3.5 lg:sticky lg:top-[84px]',
                                asideOpen ? 'flex' : 'hidden lg:flex'
                            )}
                        >
                            {/* Mobile-only sheet header */}
                            <div className="flex items-center justify-between gap-2 lg:hidden">
                                <strong className="t-label">{t('ieltsPath.mobileOverviewToggle')}</strong>
                                <Button variant="ghost" size="sm" onClick={() => setAsideOpen(false)}>
                                    <X size={15} aria-hidden="true" />
                                    {t('common.close')}
                                </Button>
                            </div>

                            {/* Card 1: Track Overview + Lexi Band Rank + Pacing + Integrated Exam Sprint Toggle */}
                            <Card as="section" level="edge" padding="md" journal>
                                <div className="flex items-center gap-3">
                                    <Lexi
                                        mood={getLexiRankMood(track.targetBandMax ?? track.targetBandMin)}
                                        size="md"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <Chip tone="teal">
                                                {t('ieltsPath.bandChip', {
                                                    range: formatBandRange(track.targetBandMin, track.targetBandMax),
                                                })}
                                            </Chip>
                                            {data?.hasDiagnostic && data?.latestDiagnosticBandMin ? (
                                                <Chip tone="amber" icon={Star}>
                                                    {formatBandRangeDash(
                                                        data.latestDiagnosticBandMin,
                                                        data.latestDiagnosticBandMax
                                                    )}
                                                </Chip>
                                            ) : null}
                                        </div>
                                        <div className="mt-1.5 flex items-baseline justify-between gap-2">
                                            <h2 className="t-h3 truncate">{track.title}</h2>
                                            <span className="t-micro shrink-0 font-mono font-extrabold tabular-nums">
                                                {`${track.progressPercent ?? 0}%`}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <ProgressBar
                                    value={track.progressPercent ?? 0}
                                    tone="amber"
                                    className="mt-2"
                                    label={t('ieltsPath.trackProgress')}
                                />

                                {/* Icon-first pacing tiles */}
                                {pacing ? (
                                    <div
                                        className={cn(
                                            'mt-3 grid gap-2',
                                            pacing.daysUntilExam != null ? 'grid-cols-2' : 'grid-cols-1'
                                        )}
                                    >
                                        <RowBox center className="gap-2">
                                            <Clock
                                                size={16}
                                                className="shrink-0 text-[var(--teal)]"
                                                aria-hidden="true"
                                            />
                                            <span className="min-w-0">
                                                <strong className="t-label block font-mono tabular-nums">
                                                    {t('ieltsPath.dailyMinutesShort', {
                                                        minutes: pacing.dailyGoalMinutes,
                                                    })}
                                                </strong>
                                                <span className="t-micro muted block">
                                                    {t('ieltsPath.weeksEstimateShort', {
                                                        weeks: Math.max(
                                                            1,
                                                            pacing.estimatedWeeksRemaining || track.estimatedWeeks || 4
                                                        ),
                                                    })}
                                                </span>
                                            </span>
                                        </RowBox>
                                        {pacing.daysUntilExam != null ? (
                                            <RowBox center className="gap-2">
                                                <Flag
                                                    size={16}
                                                    className="shrink-0 text-[var(--attention)]"
                                                    aria-hidden="true"
                                                />
                                                <span className="min-w-0">
                                                    <strong className="t-label block font-mono tabular-nums">
                                                        {t('ieltsPath.examDaysValue', { days: pacing.daysUntilExam })}
                                                    </strong>
                                                    <span className="t-micro muted block">
                                                        {t('ieltsPath.examDaysCaption')}
                                                    </span>
                                                </span>
                                            </RowBox>
                                        ) : null}
                                    </div>
                                ) : null}

                                {/* Integrated Exam Sprint Toggle (when targetExamDate <= 21 days) */}
                                {pacing?.examSprintRecommended ? (
                                    <RowBox
                                        center
                                        className="mt-2.5 justify-between border-2 border-[var(--amber)] bg-[var(--amber-soft)]"
                                    >
                                        <span className="flex min-w-0 items-center gap-2">
                                            <Flame
                                                size={16}
                                                className="shrink-0 text-[var(--attention)]"
                                                aria-hidden="true"
                                            />
                                            <strong className="t-label truncate">{t('ieltsPath.sprintShortTitle')}</strong>
                                        </span>
                                        <Button
                                            variant={sprintMode ? 'primary' : 'secondary'}
                                            size="sm"
                                            aria-pressed={sprintMode}
                                            onClick={() => setSprintMode((prev) => !prev)}
                                        >
                                            {sprintMode ? t('ieltsPath.sprintOnLabel') : t('ieltsPath.sprintOffLabel')}
                                        </Button>
                                    </RowBox>
                                ) : null}

                                {/* Quick icon links */}
                                <div className="mt-3 grid grid-cols-2 gap-2 border-t-2 border-[var(--border)] pt-3">
                                    <ButtonLink to="/path/ielts/readiness" variant="ghost" size="sm">
                                        <BarChart3 size={15} aria-hidden="true" />
                                        {t('ieltsPath.readinessShortCta')}
                                    </ButtonLink>
                                    <ButtonLink to="/settings" variant="ghost" size="sm">
                                        <Settings size={15} aria-hidden="true" />
                                        {t('ieltsPath.goalShortCta')}
                                    </ButtonLink>
                                </div>
                            </Card>

                            {/* Card 2: Adaptive Remedial (compact icon-first rows) */}
                            {hasRemedial ? (
                                <Card
                                    as="section"
                                    level="edge"
                                    padding="md"
                                    aria-label={t('ieltsPath.remedialAria')}
                                    className="border-[var(--amber)]"
                                >
                                    <div className="mb-2.5 flex items-center justify-between gap-2">
                                        <Chip tone="amber" icon={Sparkles}>
                                            {t('ieltsPath.remedialShortTitle')}
                                        </Chip>
                                        <Lexi mood="think" size="xs" />
                                    </div>
                                    {remedialDrills.length > 0 ? (
                                        <div className="flex flex-col gap-2">
                                            {remedialDrills.map((drill) => (
                                                <RowBox key={drill.id} center className="justify-between">
                                                    <span className="min-w-0 flex-1">
                                                        <strong className="t-label block truncate">
                                                            {`${drill.skill} · ${drill.label}`}
                                                        </strong>
                                                        <span className="t-micro muted block font-mono tabular-nums">
                                                            {`${drill.accuracyPercent}% · ${t('ieltsPath.minutesCompact', {
                                                                count: drill.estimatedMinutes ?? 6,
                                                            })}`}
                                                        </span>
                                                    </span>
                                                    <ButtonLink
                                                        to={drill.actionUrl}
                                                        variant="secondary"
                                                        size="sm"
                                                        aria-label={`${t('ieltsPath.remedialCta')} ${drill.skill} ${drill.label}`}
                                                    >
                                                        <ArrowRight size={15} aria-hidden="true" />
                                                    </ButtonLink>
                                                </RowBox>
                                            ))}
                                        </div>
                                    ) : null}
                                    {weakCriteria.length > 0 ? (
                                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                                            {weakCriteria.map((c) => {
                                                const isSpeaking = String(c.skill).toUpperCase() === 'SPEAKING';
                                                const CriterionIcon = isSpeaking ? Mic : PenLine;
                                                return (
                                                    <Chip
                                                        key={`${c.skill}-${c.criterionCode}`}
                                                        tone={isSpeaking ? 'speaking' : 'writing'}
                                                        icon={CriterionIcon}
                                                        aria-label={`${c.skill} ${c.criterionCode} ${c.averageScore}/${c.targetScore}`}
                                                    >
                                                        {`${c.criterionCode} ${c.averageScore}/${c.targetScore}`}
                                                    </Chip>
                                                );
                                            })}
                                        </div>
                                    ) : null}
                                </Card>
                            ) : null}

                            {/* Card 3: Single contextual slot (Track Completed Progression OR Quick Diagnostic) */}
                            {data?.trackCompleted && nextRecommendedTrack ? (
                                <Card
                                    as="section"
                                    level="edge"
                                    padding="md"
                                    aria-label={t('ieltsPath.progressionAria')}
                                    className="border-[var(--teal)]"
                                >
                                    <div className="flex flex-col gap-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <Chip tone="correct" icon={Trophy}>
                                                {t('ieltsPath.trackCompletedChip')}
                                            </Chip>
                                            <Chip tone="teal">
                                                {formatBandRange(
                                                    nextRecommendedTrack.targetBandMin,
                                                    nextRecommendedTrack.targetBandMax
                                                )}
                                            </Chip>
                                        </div>
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            block
                                            disabled={activatingId === nextRecommendedTrack.id}
                                            onClick={() => handleSelectTrack(nextRecommendedTrack.id)}
                                        >
                                            {t('ieltsPath.progressionCta', { track: nextRecommendedTrack.title })}
                                            <ArrowRight size={15} aria-hidden="true" />
                                        </Button>
                                    </div>
                                </Card>
                            ) : !data?.hasDiagnostic ? (
                                <Card
                                    as="section"
                                    level="flat"
                                    padding="md"
                                    aria-label={t('ieltsPath.diagBannerAria')}
                                    className="border-2 border-dashed border-[var(--teal)] bg-[var(--teal-soft)]"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Lexi mood="reading" size="xs" />
                                        <div className="min-w-0 flex-1">
                                            <strong className="t-label block">{t('ieltsPath.diagShortTitle')}</strong>
                                            <span className="t-micro muted block font-mono tabular-nums">~10p</span>
                                        </div>
                                        <ButtonLink to="/path/ielts/diagnostic" variant="primary" size="sm">
                                            {t('ieltsPath.diagShortCta')}
                                            <ArrowRight size={14} aria-hidden="true" />
                                        </ButtonLink>
                                    </div>
                                </Card>
                            ) : null}
                        </aside>
                    </div>
                </div>
            ) : null}
        </AsyncBoundary>
    );
}
