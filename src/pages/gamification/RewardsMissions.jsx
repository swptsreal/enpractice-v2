import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CalendarCheck, Check, Coins, Target, Trophy } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Chip, ProgressBar, SkeletonCard } from '../../components/ui/Primitives';
import { cn } from '../../lib/cn';
import { RewardItemArt } from './RewardItemArt';
import { MissionDetailModal } from './RewardsModals';
import {
    useRewardMissions,
    missionRewardDefinitions,
    missionInventoryPreview,
    missionHasInventoryReward,
    missionCondition,
    missionActionRoute,
} from '../../features/gamification/useGamification';

const STATUS_FILTERS = [
    { value: 'ALL', key: 'rewards.missions.statusFilters.ALL' },
    { value: 'LOCKED', key: 'rewards.missions.statusFilters.LOCKED' },
    { value: 'CLAIMED', key: 'rewards.missions.statusFilters.CLAIMED' },
];

const TRIGGER_FILTERS = [
    { value: 'ALL', key: 'rewards.missions.triggerFilters.ALL', icon: null },
    { value: 'DAILY_TASK_PLAN_COMPLETED', key: 'rewards.missions.shortTriggers.DAILY_TASK_PLAN_COMPLETED', icon: CalendarCheck },
    { value: 'WEEKLY_CHALLENGE_COMPLETED', key: 'rewards.missions.shortTriggers.WEEKLY_CHALLENGE_COMPLETED', icon: Trophy },
    { value: 'IELTS_SKILL_COMPLETED', key: 'rewards.missions.triggers.IELTS_SKILL_COMPLETED', icon: Target },
];

function TriggerIcon({ trigger, size = 22 }) {
    if (trigger === 'DAILY_TASK_PLAN_COMPLETED') return <CalendarCheck size={size} aria-hidden="true" />;
    if (trigger === 'WEEKLY_CHALLENGE_COMPLETED') return <Trophy size={size} aria-hidden="true" />;
    return <Target size={size} aria-hidden="true" />;
}

/**
 * Tab 2 of Rewards (`/rewards`) — Nhiệm vụ (Horizontal Quest Row layout).
 *
 * Matches `_design/mockup/31-rewards.html` and `_design/SCREENS-V2.md` §31:
 *  - Single compact filter bar combining title + status pills + icon trigger pills
 *  - Wide single-column Quest Rows scanning left -> right:
 *      [48px trigger/check icon] -> [title + thin progress bar or band chip] ->
 *      [direct credit/item reward visuals] -> [compact action button]
 *  - Claimed rows calm down to `--surface-alt` with a `--correct` check icon tile
 *  - Tapping the row body or item reward slot opens `MissionDetailModal`
 */
export default function RewardsMissions({ onViewInventory }) {
    const { t } = useTranslation();
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [triggerFilter, setTriggerFilter] = useState('ALL');
    const [selectedMission, setSelectedMission] = useState(null);

    const { missions, loading, error, reload } = useRewardMissions({
        status: statusFilter,
        trigger: triggerFilter,
    });

    const sortedMissions = [...missions].sort((a, b) => {
        if (a.status !== b.status) return a.status === 'LOCKED' ? -1 : 1;
        const pa = Number(a.progress?.target) > 0 ? Number(a.progress.current) / Number(a.progress.target) : 0;
        const pb = Number(b.progress?.target) > 0 ? Number(b.progress.current) / Number(b.progress.target) : 0;
        if (pa !== pb) return pb - pa;
        return String(a.name ?? a.code ?? '').localeCompare(String(b.name ?? b.code ?? ''));
    });

    return (
        <div
            id="rw-mission"
            role="tabpanel"
            aria-labelledby="rw-mission-tab"
            className="flex flex-col gap-4"
        >
            {/* Compact 2-tier filter bar: segmented status + 1-row scrollable trigger pill rail */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                    <h2 className="t-h2">{t('rewards.missions.shortTitle')}</h2>
                    <div
                        className="flex w-full gap-1 rounded-[var(--r-control)] bg-[var(--surface-alt)] p-1 sm:inline-flex sm:w-auto"
                        role="group"
                        aria-label={t('rewards.missions.statusFilterLabel')}
                    >
                        {STATUS_FILTERS.map(({ value, key }) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={statusFilter === value}
                                onClick={() => setStatusFilter(value)}
                                className={cn(
                                    'min-h-10 flex-1 cursor-pointer rounded-[var(--r-sm)] px-3 text-sm font-bold whitespace-nowrap sm:flex-initial',
                                    statusFilter === value
                                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                                )}
                            >
                                {t(key)}
                            </button>
                        ))}
                    </div>
                </div>

                <div
                    className="flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:w-auto"
                    role="group"
                    aria-label={t('rewards.missions.triggerFilterLabel')}
                >
                    {TRIGGER_FILTERS.map(({ value, key, icon: Icon }) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={triggerFilter === value}
                            onClick={() => setTriggerFilter(value)}
                            className={cn(
                                'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold whitespace-nowrap',
                                triggerFilter === value
                                    ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]'
                                    : 'border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-soft)]'
                            )}
                        >
                            {Icon ? <Icon size={15} aria-hidden="true" /> : null}
                            {t(key)}
                        </button>
                    ))}
                </div>
            </div>

            <AsyncBoundary
                loading={loading}
                error={error}
                isEmpty={!loading && !error && sortedMissions.length === 0}
                onRetry={reload}
                skeleton={
                    <div className="flex flex-col gap-2.5">
                        {Array.from({ length: 3 }, (_, i) => (
                            <SkeletonCard key={i} lines={2} />
                        ))}
                    </div>
                }
                emptyTitle={t('rewards.missions.empty')}
                emptyBody={t('rewards.missions.emptyBody')}
                emptyMood="explain"
            >
                <ul className="flex flex-col gap-2.5">
                    {sortedMissions.map((mission) => {
                        const isClaimed = mission.status === 'CLAIMED';
                        const target = Number(mission.progress?.target ?? 0);
                        const current = Number(mission.progress?.current ?? 0);
                        const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                        const condition = missionCondition(mission);
                        const rewards = missionRewardDefinitions(mission);
                        const hasItemReward = missionHasInventoryReward(mission);
                        const actionRoute = missionActionRoute(mission.trigger);

                        const shortCondition =
                            condition?.kind === 'ielts'
                                ? condition.minBandScore != null
                                    ? t('rewards.missions.shortConditionBand', {
                                          skill: condition.skill,
                                          band: condition.minBandScore,
                                      })
                                    : condition.skill
                                : condition?.kind === 'text'
                                  ? condition.text
                                  : null;

                        return (
                            <li key={mission.code}>
                                <Card
                                    level="edge"
                                    padding="none"
                                    className={cn(
                                        'flex flex-col items-stretch gap-3 px-4 py-3.5 transition-colors duration-[160ms] md:flex-row md:items-center md:gap-4 md:px-[18px]',
                                        isClaimed
                                            ? 'bg-[var(--surface-alt)] shadow-[0_2px_0_0_var(--border)] hover:border-[var(--border-strong)]'
                                            : 'hover:border-[var(--teal)]'
                                    )}
                                >
                                    {/* Left clickable quest main: icon + title + progress/condition */}
                                    <button
                                        type="button"
                                        aria-haspopup="dialog"
                                        aria-label={t('rewards.missions.inspectAria', {
                                            name: mission.name ?? mission.code,
                                        })}
                                        onClick={() => setSelectedMission(mission)}
                                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'grid size-12 shrink-0 place-items-center rounded-[var(--r-control)]',
                                                isClaimed
                                                    ? 'bg-[var(--correct-soft)] text-[var(--correct)]'
                                                    : 'bg-[var(--teal-soft)] text-[var(--teal)]'
                                            )}
                                        >
                                            {isClaimed ? (
                                                <Check size={22} />
                                            ) : (
                                                <TriggerIcon trigger={mission.trigger} size={22} />
                                            )}
                                        </span>

                                        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                                            <span
                                                className={cn(
                                                    't-h3 truncate block',
                                                    isClaimed ? 'text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                                                )}
                                            >
                                                {mission.name ?? mission.code}
                                            </span>

                                            {target > 0 ? (
                                                <span className="flex max-w-none items-center gap-2 md:max-w-[280px]">
                                                    <span className="min-w-0 flex-1">
                                                        <ProgressBar
                                                            value={pct}
                                                            thin
                                                            tone={isClaimed ? 'teal' : 'amber'}
                                                            label={t('rewards.progressAria', {
                                                                name: mission.name ?? mission.code,
                                                                current,
                                                                target,
                                                            })}
                                                            className={cn(
                                                                'h-1.5',
                                                                isClaimed && 'bg-[var(--surface)]'
                                                            )}
                                                        />
                                                    </span>
                                                    <span className="t-micro t-mono muted shrink-0">
                                                        {current}/{target}
                                                    </span>
                                                </span>
                                            ) : shortCondition ? (
                                                <span>
                                                    <span className="inline-flex h-6 items-center gap-1 rounded-[var(--r-chip)] bg-[var(--teal-soft)] px-2.5 text-xs font-bold text-[var(--teal)]">
                                                        <Target size={13} aria-hidden="true" />
                                                        {shortCondition}
                                                    </span>
                                                </span>
                                            ) : null}
                                        </span>
                                    </button>

                                    {/* Right tail: direct reward visuals + compact action button */}
                                    <div className="flex shrink-0 items-center justify-between gap-3.5 md:justify-end">
                                        {rewards.length > 0 ? (
                                            <div className="flex flex-wrap items-center gap-2">
                                                {rewards.map((reward, index) => {
                                                    if (reward.type === 'CREDIT') {
                                                        return (
                                                            <Chip
                                                                key={`credit-${index}`}
                                                                tone="amber"
                                                                icon={Coins}
                                                                className="t-mono"
                                                                onClick={() => setSelectedMission(mission)}
                                                            >
                                                                {t('rewards.missions.shortCredit', {
                                                                    count: reward.amount,
                                                                })}
                                                            </Chip>
                                                        );
                                                    }

                                                    const preview = missionInventoryPreview(mission, reward);
                                                    return (
                                                        <button
                                                            key={`item-${reward.itemCode}-${index}`}
                                                            type="button"
                                                            aria-haspopup="dialog"
                                                            aria-label={preview?.name ?? reward.itemCode}
                                                            title={preview?.name ?? reward.itemCode}
                                                            onClick={() => setSelectedMission(mission)}
                                                            className={cn(
                                                                'relative inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-[var(--r-sm)] border-2 border-[var(--border)] bg-[var(--surface)]',
                                                                isClaimed && 'opacity-75'
                                                            )}
                                                        >
                                                            <RewardItemArt
                                                                src={preview?.assetUrl}
                                                                type={preview?.type ?? 'REWARD_CARD'}
                                                                size="sm"
                                                                tone="surface"
                                                            />
                                                            <span className="absolute -right-1.5 -bottom-1.5 inline-flex h-5 items-center rounded-[var(--r-chip)] bg-[var(--teal)] px-1.5 font-mono text-[0.6875rem] font-extrabold text-[var(--on-teal)]">
                                                                ×{reward.quantity}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : null}

                                        {isClaimed ? (
                                            hasItemReward && onViewInventory ? (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={onViewInventory}
                                                >
                                                    {t('rewards.missions.shortViewInventory')}
                                                    <ArrowRight size={15} aria-hidden="true" />
                                                </Button>
                                            ) : (
                                                <Chip tone="correct" icon={Check}>
                                                    {t('rewards.missions.statuses.CLAIMED')}
                                                </Chip>
                                            )
                                        ) : (
                                            <ButtonLink to={actionRoute} variant="primary" size="sm">
                                                {t('rewards.missions.shortDoNow')}
                                                <ArrowRight size={15} aria-hidden="true" />
                                            </ButtonLink>
                                        )}
                                    </div>
                                </Card>
                            </li>
                        );
                    })}
                </ul>
            </AsyncBoundary>

            <p className="t-micro muted text-center">{t('rewards.missions.footerAutoNote')}</p>

            <MissionDetailModal
                mission={selectedMission}
                onViewInventory={onViewInventory}
                onClose={() => setSelectedMission(null)}
            />
        </div>
    );
}
