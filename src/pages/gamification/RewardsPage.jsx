import { useCallback, useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Check,
    Clock,
    Coins,
    Flame,
    Lock,
    Sparkles,
    Trophy,
} from 'lucide-react';
import { Lexi } from '../../components/mascot/Lexi';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, SkeletonCard, JournalArt } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import CreditContext from '../../contexts/CreditContextCore';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { cn } from '../../lib/cn';
import { formatDate } from '../../lib/datetime';
import { formatNumber } from '../../utils/profile';
import RewardsInventory from './RewardsInventory';
import RewardsMissions from './RewardsMissions';
import XpMilestoneTrack from './XpMilestoneTrack';
import { MilestoneDetailModal } from './RewardsModals';
import { inventoryApi } from '../../api';
import {
    buildMilestoneTrack,
    useCheckIn,
    useXpHistory,
    useXpMilestones,
} from '../../features/gamification/useGamification';

const WEEKDAY_KEYS = {
    0: 'rewards.checkIn.weekdays.0',
    1: 'rewards.checkIn.weekdays.1',
    2: 'rewards.checkIn.weekdays.2',
    3: 'rewards.checkIn.weekdays.3',
    4: 'rewards.checkIn.weekdays.4',
    5: 'rewards.checkIn.weekdays.5',
    6: 'rewards.checkIn.weekdays.6',
};

function shortWeekdayKey(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
    if (!match) return null;
    const utcDay = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))).getUTCDay();
    return WEEKDAY_KEYS[utcDay] ?? null;
}

function formatShortDayFallback(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return '—';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
    return formatDate(dateStr) ?? dateStr;
}

/**
 * Rewards — `/rewards` (screen 31), built from `_design/mockup/31-rewards.html`.
 *
 * Layout: wide container (`--container-wide`), compact XP/credit summary strip above a
 * three-tab segmented control:
 *   1. Phần thưởng (default): Daily check-in (7-day strip) · Icon-first horizontal XP
 *      milestone track (left/right arrows + center target + MilestoneDetailModal on click) ·
 *      Compact recent XP history.
 *   2. Nhiệm vụ: Mounted lazily via `<RewardsMissions>`.
 *   3. Vật phẩm: Mounted lazily via `<RewardsInventory>`.
 */
export default function RewardsPage() {
    const { t } = useTranslation();
    const creditCtx = useContext(CreditContext);
    useSetPageHeaderSubtitle(t('rewards.headerSubtitle'));

    const [tab, setTab] = useState('rewards');
    const [historyExpanded, setHistoryExpanded] = useState(false);
    const [selectedMilestoneCode, setSelectedMilestoneCode] = useState(null);
    const [justGrantedItems, setJustGrantedItems] = useState([]);
    const [equippingModalId, setEquippingModalId] = useState(null);

    const milestones = useXpMilestones();
    const xp = useXpHistory({ size: historyExpanded ? 20 : 8 });

    const handleCheckInSuccess = useCallback(async () => {
        milestones.reload();
        xp.reload();
    }, [milestones, xp]);

    const checkIn = useCheckIn({ onClaimed: handleCheckInSuccess });

    const { nodes: milestoneNodes } = useMemo(
        () => buildMilestoneTrack(milestones.milestones, xp.totalXp),
        [milestones.milestones, xp.totalXp]
    );

    const activeModalNode = useMemo(
        () => milestoneNodes.find((n) => n.milestone.code === selectedMilestoneCode) ?? null,
        [milestoneNodes, selectedMilestoneCode]
    );

    function handleSelectNode(node) {
        setJustGrantedItems([]);
        setSelectedMilestoneCode(node.milestone.code);
    }

    function handleCloseMilestoneModal() {
        setSelectedMilestoneCode(null);
        setJustGrantedItems([]);
    }

    async function handleClaimMilestone(code) {
        const result = await milestones.claim(code);
        if (!result) return;
        const granted =
            Array.isArray(result.grantedItems) && result.grantedItems.length > 0
                ? result.grantedItems
                : result.grantedItem
                  ? [result.grantedItem]
                  : [];
        setJustGrantedItems(granted);
    }

    async function handleEquipFromModal(entry) {
        if (!entry?.id) return;
        setEquippingModalId(entry.id);
        try {
            await inventoryApi.equip(entry.id);
            handleCloseMilestoneModal();
        } finally {
            setEquippingModalId(null);
        }
    }

    const visibleHistory = historyExpanded ? xp.history : xp.history.slice(0, 5);
    const canToggleHistory = xp.history.length > 5 || xp.totalElements > 5;
    const creditBalance = creditCtx?.availableBalance;

    return (
        <div className="mx-auto flex w-full max-w-[var(--container-wide)] flex-col gap-4">
            {/* --- summary strip above tabs --------------------------------- */}
            <Card
                level="edge"
                radius="hero"
                padding="lg"
                journal
                className="flex flex-col gap-4 md:flex-row md:items-center"
            >
                <Lexi mood="wow" size="md" />
                <div className="min-w-0 flex-1">
                    <span className="t-micro muted">{t('rewards.xpTitle')}</span>
                    <div className="flex flex-wrap items-baseline gap-3">
                        <span className="font-mono text-4xl font-bold tabular-nums text-[var(--attention)]">
                            {formatNumber(xp.totalXp)}
                        </span>
                        <span className="t-micro muted">
                            {t('rewards.weeklyXp', { count: xp.weeklyXp })}
                        </span>
                    </div>
                </div>
                <JournalArt name="badgeLantern" size="md" className="hidden md:block" />
                <div className="flex flex-wrap items-center gap-2">
                    <ButtonLink to="/credits" size="sm" variant="ghost">
                        <Coins size={16} aria-hidden="true" />
                        {creditBalance != null
                            ? t('rewards.credits', { count: creditBalance })
                            : t('nav.credits')}
                    </ButtonLink>
                    <ButtonLink to="/leaderboard" size="sm" variant="ghost">
                        <Trophy size={16} aria-hidden="true" />
                        {t('nav.leaderboard')}
                    </ButtonLink>
                </div>
            </Card>

            {/* --- 3-tab segmented control ---------------------------------- */}
            <div
                role="tablist"
                aria-label={t('rewards.screenTabsLabel')}
                className="flex gap-1 rounded-[var(--r-control)] bg-[var(--surface-alt)] p-1"
            >
                {[
                    { id: 'rewards', panelId: 'rw-rewards', tabId: 'rw-rewards-tab', label: t('rewards.screenTabs.rewards') },
                    { id: 'missions', panelId: 'rw-mission', tabId: 'rw-mission-tab', label: t('rewards.screenTabs.missions') },
                    { id: 'inventory', panelId: 'rw-inv', tabId: 'rw-inv-tab', label: t('rewards.screenTabs.inventory') },
                ].map(({ id, panelId, tabId, label }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        id={tabId}
                        aria-controls={panelId}
                        aria-selected={tab === id}
                        onClick={() => setTab(id)}
                        className={cn(
                            'min-h-11 flex-1 cursor-pointer rounded-[var(--r-sm)] px-3 text-sm font-bold',
                            tab === id
                                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {tab === 'missions' ? (
                <RewardsMissions onViewInventory={() => setTab('inventory')} />
            ) : tab === 'inventory' ? (
                <RewardsInventory />
            ) : (
                <div
                    id="rw-rewards"
                    role="tabpanel"
                    aria-labelledby="rw-rewards-tab"
                    className="flex flex-col gap-6"
                >
                    {/* --- daily check-in ---------------------------------- */}
                    <AsyncBoundary
                        loading={checkIn.loading}
                        error={checkIn.error}
                        isEmpty={!checkIn.loading && !checkIn.error && !checkIn.status}
                        onRetry={checkIn.reload}
                        skeleton={<SkeletonCard lines={3} />}
                        emptyTitle={t('rewards.checkIn.empty')}
                        emptyMood="explain"
                    >
                        <Card level="edge" padding="lg" className="flex flex-col gap-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <JournalArt name="badgeLantern" size="xs" />
                                    <h2 className="t-h2">{t('rewards.checkIn.shortTitle')}</h2>
                                    <Chip tone="amber" icon={Flame}>
                                        {t('rewards.checkIn.streakDays', { count: checkIn.currentStreak })}
                                    </Chip>
                                </div>
                                {checkIn.checkedInToday ? (
                                    <Chip tone="correct" icon={Check}>
                                        {t('rewards.checkIn.claimedToday')}
                                    </Chip>
                                ) : (
                                    <Button
                                        size="sm"
                                        variant="reward"
                                        disabled={checkIn.claiming}
                                        onClick={checkIn.claimToday}
                                    >
                                        <Sparkles size={15} aria-hidden="true" />
                                        {checkIn.todayXp > 0
                                            ? t('rewards.checkIn.claimWithXp', { xp: checkIn.todayXp })
                                            : t('rewards.checkIn.claim')}
                                    </Button>
                                )}
                            </div>

                            {checkIn.claimError ? (
                                <p role="alert" className="t-micro font-semibold text-[var(--wrong)]">
                                    {t('rewards.errors.claimCheckIn')}
                                </p>
                            ) : null}

                            {checkIn.claimResult ? (
                                <p role="status" className="t-micro font-semibold text-[var(--correct)]">
                                    {checkIn.claimResult.alreadyClaimed
                                        ? t('rewards.checkIn.alreadyClaimed')
                                        : t('rewards.checkIn.claimSuccess', {
                                              xp: checkIn.claimResult.xpAwarded ?? 0,
                                          })}
                                </p>
                            ) : null}

                            {checkIn.week.length > 0 ? (
                                <ul
                                    aria-label={t('rewards.checkIn.weekAria')}
                                    className="grid grid-cols-7 gap-1 sm:gap-2"
                                >
                                    {checkIn.week.map((day) => {
                                        const isDone = Boolean(day.checkedIn);
                                        const isToday = Boolean(day.today) && !isDone;
                                        const dayKey = shortWeekdayKey(day.date);
                                        const dayLabel = dayKey
                                            ? t(dayKey)
                                            : formatShortDayFallback(day.date);
                                        const stateLabel = isDone
                                            ? t('rewards.checkIn.dayChecked')
                                            : isToday
                                              ? t('rewards.checkIn.today')
                                              : t('rewards.checkIn.dayPending');

                                        return (
                                            <li
                                                key={day.date}
                                                aria-label={t('rewards.checkIn.dayAria', {
                                                    day: dayLabel,
                                                    state: stateLabel,
                                                    xp: day.xpReward,
                                                })}
                                                className={cn(
                                                    'flex min-w-0 flex-col items-center gap-1 rounded-[var(--r-sm)] border-2 px-0.5 py-2 text-center sm:gap-1.5 sm:rounded-[var(--r-control)] sm:px-1 sm:py-2.5',
                                                    isToday
                                                        ? 'border-[var(--amber-edge)] bg-[var(--amber-soft)]'
                                                        : isDone
                                                          ? 'border-transparent bg-[var(--correct-soft)]'
                                                          : 'border-transparent bg-[var(--surface-alt)]'
                                                )}
                                            >
                                                <span className="t-micro muted leading-none">
                                                    {dayLabel}
                                                </span>
                                                <span
                                                    aria-hidden="true"
                                                    className={cn(
                                                        'grid size-6 place-items-center rounded-full sm:size-7',
                                                        isDone
                                                            ? 'bg-[var(--correct)] text-[var(--on-teal)]'
                                                            : isToday
                                                              ? 'bg-[var(--amber)] text-[var(--on-amber)]'
                                                              : 'bg-[var(--surface)] text-[var(--ink-muted)]'
                                                    )}
                                                >
                                                    {isDone ? (
                                                        <Check size={13} />
                                                    ) : isToday ? (
                                                        <Sparkles size={13} />
                                                    ) : (
                                                        <Clock size={13} />
                                                    )}
                                                </span>
                                                <span
                                                    className={cn(
                                                        'font-mono text-xs font-bold leading-none tabular-nums',
                                                        isDone
                                                            ? 'text-[var(--correct)]'
                                                            : isToday
                                                              ? 'text-[var(--attention)]'
                                                              : 'text-[var(--ink)]'
                                                    )}
                                                >
                                                    +{day.xpReward}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : null}
                        </Card>
                    </AsyncBoundary>

                    {/* --- horizontal icon-first XP milestone track -------- */}
                    <AsyncBoundary
                        loading={milestones.loading}
                        error={milestones.error}
                        isEmpty={!milestones.loading && !milestones.error && milestones.milestones.length === 0}
                        onRetry={milestones.reload}
                        skeleton={<SkeletonCard lines={3} />}
                        emptyTitle={t('rewards.milestones.empty')}
                        emptyMood="explain"
                    >
                        <XpMilestoneTrack
                            milestones={milestones.milestones}
                            totalXp={xp.totalXp}
                            claimedCount={milestones.claimed.length}
                            onSelectNode={handleSelectNode}
                        />
                    </AsyncBoundary>

                    {/* --- compact recent XP history ----------------------- */}
                    <Card level="edge" padding="lg" className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="t-h2">{t('rewards.historyTitle')}</h2>
                            {canToggleHistory ? (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setHistoryExpanded((prev) => !prev)}
                                >
                                    {historyExpanded
                                        ? t('rewards.historyLess')
                                        : t('rewards.historyMore')}
                                </Button>
                            ) : null}
                        </div>

                        {visibleHistory.length > 0 ? (
                            <ul className="flex flex-col gap-2">
                                {visibleHistory.map((row, idx) => {
                                    const delta = Number(row.xp ?? row.amount ?? 0);
                                    const when = formatDate(row.earnedAt ?? row.createdAt ?? row.date);
                                    const label = row.description || row.reason || row.source || '—';
                                    return (
                                        <li key={row.id ?? idx}>
                                            <RowBox center className="justify-between">
                                                <div className="min-w-0 flex-1">
                                                    <span className="t-label block text-[var(--ink)]">
                                                        {label}
                                                    </span>
                                                    {when ? <span className="t-micro muted">{when}</span> : null}
                                                </div>
                                                <span className="t-mono shrink-0 text-[var(--attention)]">
                                                    {delta > 0 ? '+' : ''}
                                                    {delta} XP
                                                </span>
                                            </RowBox>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="t-body soft">{t('rewards.noHistory')}</p>
                        )}
                    </Card>

                    <div className="flex items-center justify-center gap-2">
                        <Lock size={15} className="text-[var(--ink-muted)]" aria-hidden="true" />
                        <span className="t-micro muted">{t('rewards.noPurchase')}</span>
                    </div>
                </div>
            )}

            <MilestoneDetailModal
                node={activeModalNode}
                totalXp={xp.totalXp}
                claiming={milestones.claiming === activeModalNode?.milestone?.code}
                claimError={milestones.claimError}
                justGrantedItems={justGrantedItems}
                equippingId={equippingModalId}
                onClaim={handleClaimMilestone}
                onEquip={handleEquipFromModal}
                onViewInventory={() => {
                    handleCloseMilestoneModal();
                    setTab('inventory');
                }}
                onClose={handleCloseMilestoneModal}
            />
        </div>
    );
}
