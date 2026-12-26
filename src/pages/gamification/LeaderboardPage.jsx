import { useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ArrowDown,
    ArrowUp,
    Gift,
    Sparkles,
    Star,
    Trophy,
} from 'lucide-react';
import { Lexi } from '../../components/mascot/Lexi';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, SkeletonCard } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import AuthContext from '../../contexts/AuthContext';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { cn } from '../../lib/cn';
import { formatNumber } from '../../utils/profile';
import {
    LEADERBOARD_PERIODS,
    computeTopPercent,
    useEquippedItemsBatch,
    useLeaderboardFeed,
} from '../../features/gamification/useGamification';

const PERIOD_SHORT_KEYS = {
    WEEKLY: 'leaderboard.periodShort.WEEKLY',
    MONTHLY: 'leaderboard.periodShort.MONTHLY',
    ALL_TIME: 'leaderboard.periodShort.ALL_TIME',
};

const PERIOD_FULL_KEYS = {
    WEEKLY: 'leaderboard.period.WEEKLY',
    MONTHLY: 'leaderboard.period.MONTHLY',
    ALL_TIME: 'leaderboard.period.ALL_TIME',
};

function initialOf(name) {
    const clean = typeof name === 'string' ? name.trim() : '';
    return clean ? clean.charAt(0).toUpperCase() : '?';
}

/**
 * Circular avatar with optional equipped `AVATAR_FRAME` overlay and safe fallbacks
 * for missing/broken URLs (never renders a broken image icon).
 */
function LeaderboardAvatar({
    name,
    avatarUrl,
    frameUrl = null,
    size = 'sm',
    tone = 'teal',
}) {
    const [failedAvatar, setFailedAvatar] = useState(null);
    const [failedFrame, setFailedFrame] = useState(null);

    const hasAvatar = typeof avatarUrl === 'string' && avatarUrl.trim() && failedAvatar !== avatarUrl;
    const hasFrameImg = typeof frameUrl === 'string' && frameUrl.trim() && failedFrame !== frameUrl;
    const hasFrame = typeof frameUrl === 'string' && frameUrl.trim().length > 0;

    const sizeClass =
        size === 'lg'
            ? 'size-16 text-xl'
            : size === 'md'
              ? 'size-[52px] text-lg'
              : 'size-10 text-sm';

    const bgClass =
        tone === 'amber'
            ? 'bg-[var(--amber)] text-[var(--on-amber)]'
            : 'bg-[var(--teal)] text-[var(--on-teal)]';

    return (
        <span
            aria-hidden="true"
            className={cn(
                'relative inline-grid shrink-0 place-items-center rounded-full font-extrabold',
                sizeClass,
                bgClass,
                hasFrame && !hasFrameImg && 'ring-2 ring-[var(--amber-edge)] ring-offset-2 ring-offset-[var(--surface)]'
            )}
        >
            {hasAvatar ? (
                <img
                    src={avatarUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailedAvatar(avatarUrl)}
                    className="size-full rounded-full object-cover"
                />
            ) : (
                <span>{initialOf(name)}</span>
            )}
            {hasFrameImg ? (
                <img
                    src={frameUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailedFrame(frameUrl)}
                    className="pointer-events-none absolute -inset-1.5 size-[calc(100%+12px)] max-w-none object-contain"
                />
            ) : null}
        </span>
    );
}

/**
 * Leaderboard — `/leaderboard` (screen 28), built from `_design/mockup/28-leaderboard.html`.
 *
 * Wide 2-column layout on desktop (stacks vertically below 1024px):
 *   - Top bar: 3-period segmented control (`WEEKLY | MONTHLY | ALL_TIME`) + `Kiếm XP` link
 *   - Left column: 2-tier personal standing card (Identity + 3 equal `.rowbox` metrics:
 *     Rank / XP / Delta, or calm unranked state with Lexi) + Top 3 Podium (2 – 1 – 3)
 *   - Right column: Rank 4+ list with avatar, equipped frame/title from
 *     `POST /api/users/equipped-items/batch`, honest tie indicators, self highlight, and
 *     append-style "Tải thêm".
 */
export default function LeaderboardPage() {
    const { t } = useTranslation();
    const auth = useContext(AuthContext);
    const currentUser = auth?.user ?? null;
    const currentUserId = currentUser?.id ?? currentUser?.userId ?? null;

    const [period, setPeriod] = useState('WEEKLY');
    const { myRank, entries, totalElements, hasMore, loading, loadingMore, error, loadMore, reload } =
        useLeaderboardFeed({ period, size: 20 });

    const subtitle =
        totalElements > 0
            ? t('leaderboard.headerSubtitle', { count: formatNumber(totalElements) })
            : t('leaderboard.headerSubtitleEmpty');
    useSetPageHeaderSubtitle(subtitle);

    const visibleUserIds = useMemo(() => {
        const ids = entries.map((e) => e.userId).filter(Boolean);
        if (currentUserId) ids.push(currentUserId);
        return ids;
    }, [entries, currentUserId]);

    const decorationsByUserId = useEquippedItemsBatch(visibleUserIds);

    const rows = useMemo(
        () =>
            entries.map((entry, idx) => ({
                ...entry,
                tiedWithPrevious: idx > 0 && entries[idx - 1].rank === entry.rank,
            })),
        [entries]
    );

    const topThree = rows.slice(0, 3);
    const restRows = rows.slice(3);

    /* Visual podium order: 2nd – 1st – 3rd so the leader sits tallest in the center. */
    const podiumOrder = useMemo(() => {
        if (topThree.length === 3) return [topThree[1], topThree[0], topThree[2]];
        if (topThree.length === 2) return [topThree[1], topThree[0]];
        return topThree;
    }, [topThree]);

    const effectiveTotal = Math.max(
        Number(myRank?.totalParticipants ?? 0),
        Number(totalElements ?? 0)
    );
    const myTopPct = myRank ? computeTopPercent(myRank.rank, effectiveTotal) : null;
    const myDecoration = currentUserId ? decorationsByUserId[currentUserId] : null;
    const myFrameUrl = myDecoration?.frameUrl ?? currentUser?.avatarFrameUrl ?? null;
    const myTitleName = myDecoration?.titleName ?? null;
    const myDisplayName = currentUser?.displayName ?? currentUser?.fullName ?? t('leaderboard.youBadge');
    const myDelta = Number(myRank?.rankChange ?? 0);

    return (
        <div className="mx-auto flex w-full max-w-[var(--container-wide)] flex-col gap-4">
            {/* --- top bar: 3-period segmented + earn XP link --------------- */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    role="group"
                    aria-label={t('leaderboard.periodLabel')}
                    className="flex w-full gap-1 rounded-[var(--r-control)] bg-[var(--surface-alt)] p-1 sm:inline-flex sm:w-auto"
                >
                    {LEADERBOARD_PERIODS.map((value) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={period === value}
                            onClick={() => setPeriod(value)}
                            className={cn(
                                'min-h-10 flex-1 cursor-pointer rounded-[var(--r-sm)] px-4 text-sm font-bold whitespace-nowrap sm:flex-initial',
                                period === value
                                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                            )}
                        >
                            {t(PERIOD_SHORT_KEYS[value])}
                        </button>
                    ))}
                </div>

                <ButtonLink to="/rewards" size="sm" variant="ghost">
                    <Gift size={16} aria-hidden="true" />
                    {t('leaderboard.earnXpShort')}
                </ButtonLink>
            </div>

            <AsyncBoundary
                loading={loading}
                error={error}
                isEmpty={!loading && !error && rows.length === 0 && !myRank}
                onRetry={reload}
                skeleton={
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
                        <div className="flex flex-col gap-4">
                            <SkeletonCard lines={3} />
                            <SkeletonCard lines={4} />
                        </div>
                        <SkeletonCard lines={6} />
                    </div>
                }
                emptyTitle={t('leaderboard.emptyTitle')}
                emptyBody={t('leaderboard.emptyBody')}
                emptyAction={
                    <ButtonLink to="/rewards" size="sm" variant="primary">
                        {t('leaderboard.earnXpShort')}
                    </ButtonLink>
                }
            >
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
                    {/* --- LEFT COLUMN: Standing hero + Top 3 Podium -------- */}
                    <div className="flex flex-col gap-4">
                        <Card level="hero" padding="lg" className="flex flex-col gap-4">
                            {myRank ? (
                                <>
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <LeaderboardAvatar
                                                name={myDisplayName}
                                                avatarUrl={currentUser?.avatarUrl}
                                                frameUrl={myFrameUrl}
                                                size="md"
                                            />
                                            <div className="min-w-0">
                                                <strong className="t-h3 block truncate text-[var(--ink)]">
                                                    {myDisplayName}
                                                </strong>
                                                {myTopPct != null ? (
                                                    <span className="t-micro muted block">
                                                        {t('leaderboard.topPercent', {
                                                            pct: myTopPct,
                                                            count: formatNumber(effectiveTotal),
                                                        })}
                                                    </span>
                                                ) : effectiveTotal > 0 ? (
                                                    <span className="t-micro muted block">
                                                        {t('leaderboard.participantsCount', {
                                                            count: formatNumber(effectiveTotal),
                                                        })}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>

                                        {myTitleName ? (
                                            <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[var(--r-chip)] bg-[var(--amber-soft)] px-2.5 text-xs font-bold text-[var(--attention)]">
                                                <Sparkles size={12} aria-hidden="true" />
                                                {myTitleName}
                                            </span>
                                        ) : null}
                                    </div>

                                    <div className="grid grid-cols-3 gap-2">
                                        <RowBox className="flex-col items-center justify-center gap-0.5 px-1.5 py-2.5 text-center">
                                            <span className="font-mono text-lg font-extrabold leading-tight tabular-nums text-[var(--teal)]">
                                                #{myRank.rank}
                                            </span>
                                            <span className="t-micro muted">
                                                {t('leaderboard.metricRank')}
                                            </span>
                                        </RowBox>

                                        <RowBox className="flex-col items-center justify-center gap-0.5 px-1.5 py-2.5 text-center">
                                            <span className="inline-flex items-center gap-1 font-mono text-lg font-extrabold leading-tight tabular-nums text-[var(--attention)]">
                                                <Star size={15} aria-hidden="true" />
                                                {formatNumber(myRank.xp)}
                                            </span>
                                            <span className="t-micro muted">
                                                {t('leaderboard.metricXp')}
                                            </span>
                                        </RowBox>

                                        <RowBox className="flex-col items-center justify-center gap-0.5 px-1.5 py-2.5 text-center">
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-0.5 font-mono text-lg font-extrabold leading-tight tabular-nums',
                                                    myDelta > 0
                                                        ? 'text-[var(--correct)]'
                                                        : 'text-[var(--ink-muted)]'
                                                )}
                                            >
                                                {myDelta > 0 ? (
                                                    <>
                                                        <ArrowUp size={15} aria-hidden="true" />+{myDelta}
                                                    </>
                                                ) : myDelta < 0 ? (
                                                    <>
                                                        <ArrowDown size={15} aria-hidden="true" />
                                                        {myDelta}
                                                    </>
                                                ) : (
                                                    '—'
                                                )}
                                            </span>
                                            <span className="t-micro muted">
                                                {t('leaderboard.metricDelta')}
                                            </span>
                                        </RowBox>
                                    </div>
                                </>
                            ) : (
                                <div className="flex items-center gap-3">
                                    <Lexi mood="happy" size="sm" />
                                    <div className="min-w-0 flex-1">
                                        <strong className="t-h3 block text-[var(--ink)]">
                                            {t('leaderboard.unrankedShort')}
                                        </strong>
                                        <span className="t-micro muted block">
                                            {t('leaderboard.unrankedTitle')}
                                        </span>
                                    </div>
                                    <ButtonLink to="/rewards" size="sm" variant="primary">
                                        {t('leaderboard.earnXpShort')}
                                    </ButtonLink>
                                </div>
                            )}
                        </Card>

                        {/* --- Top 3 Podium -------------------------------- */}
                        {topThree.length > 0 ? (
                            <Card level="edge" padding="lg" className="flex flex-col gap-4">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="t-h2">{t('leaderboard.podiumTitle')}</h2>
                                    <Chip tone="neutral">{t(PERIOD_FULL_KEYS[period])}</Chip>
                                </div>

                                <ol className="flex items-end justify-center gap-2.5 pt-1">
                                    {podiumOrder.map((entry) => {
                                        const isFirst = entry.userId === topThree[0]?.userId;
                                        const isSecond = entry.userId === topThree[1]?.userId;
                                        const deco = decorationsByUserId[entry.userId];
                                        const displayName =
                                            entry.displayName ?? t('leaderboard.anonymous');

                                        return (
                                            <li
                                                key={entry.userId}
                                                className="flex min-w-0 max-w-[140px] flex-1 flex-col items-center gap-1.5 text-center"
                                            >
                                                {isFirst ? (
                                                    <span
                                                        aria-hidden="true"
                                                        className="text-[var(--attention)]"
                                                    >
                                                        <Trophy size={20} />
                                                    </span>
                                                ) : null}

                                                <LeaderboardAvatar
                                                    name={displayName}
                                                    avatarUrl={entry.avatarUrl}
                                                    frameUrl={deco?.frameUrl ?? null}
                                                    size={isFirst ? 'lg' : 'md'}
                                                    tone={isFirst ? 'amber' : 'teal'}
                                                />

                                                <strong className="t-label max-w-full truncate text-[var(--ink)]">
                                                    {displayName}
                                                </strong>

                                                {deco?.titleName ? (
                                                    <span className="inline-flex h-[22px] max-w-full items-center truncate rounded-[var(--r-chip)] bg-[var(--amber-soft)] px-2 text-xs font-bold text-[var(--attention)]">
                                                        {deco.titleName}
                                                    </span>
                                                ) : (
                                                    <span className="block h-[22px]" aria-hidden="true" />
                                                )}

                                                <span
                                                    className={cn(
                                                        't-micro t-mono tabular-nums',
                                                        isFirst
                                                            ? 'text-[var(--attention)]'
                                                            : 'text-[var(--ink-soft)]'
                                                    )}
                                                >
                                                    {formatNumber(entry.xp)} XP
                                                </span>

                                                <span
                                                    className={cn(
                                                        'mt-1 grid w-full place-items-center rounded-t-[var(--r-control)] font-mono text-lg font-extrabold',
                                                        isFirst
                                                            ? 'h-[76px] bg-[var(--amber-soft)] text-[var(--attention)]'
                                                            : isSecond
                                                              ? 'h-[56px] bg-[var(--surface-alt)] text-[var(--ink-muted)]'
                                                              : 'h-[42px] bg-[var(--surface-alt)] text-[var(--ink-muted)]'
                                                    )}
                                                >
                                                    <span>
                                                        {entry.rank}
                                                        {entry.tiedWithPrevious ? (
                                                            <span
                                                                title={t('leaderboard.tied')}
                                                                className="ml-0.5 text-xs text-[var(--attention)]"
                                                            >
                                                                =
                                                            </span>
                                                        ) : null}
                                                    </span>
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </Card>
                        ) : null}
                    </div>

                    {/* --- RIGHT COLUMN: Rank 4+ list ---------------------- */}
                    <Card level="edge" padding="lg" className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="t-h2">{t('leaderboard.listTitle')}</h2>
                            <Chip tone="neutral" className="t-mono">
                                {formatNumber(effectiveTotal)}
                            </Chip>
                        </div>

                        {restRows.length > 0 ? (
                            <ul className="flex flex-col gap-2">
                                {restRows.map((entry) => {
                                    const isMe =
                                        currentUserId != null && entry.userId === currentUserId;
                                    const deco = decorationsByUserId[entry.userId];
                                    const displayName =
                                        entry.displayName ?? t('leaderboard.anonymous');
                                    const delta = Number(entry.rankChange ?? 0);

                                    return (
                                        <li key={entry.userId}>
                                            <RowBox
                                                center
                                                className={cn(
                                                    'gap-2.5 border-2 px-3 py-2.5',
                                                    isMe
                                                        ? 'border-[var(--teal)] bg-[var(--teal-soft)]'
                                                        : 'border-transparent',
                                                    entry.tiedWithPrevious &&
                                                        'border-l-4 border-l-[var(--amber-edge)]'
                                                )}
                                            >
                                                <span className="inline-flex w-9 shrink-0 items-center justify-center gap-0.5 font-mono text-sm font-extrabold text-[var(--ink-muted)]">
                                                    {entry.rank}
                                                    {entry.tiedWithPrevious ? (
                                                        <span
                                                            aria-label={t('leaderboard.tied')}
                                                            title={t('leaderboard.tied')}
                                                            className="text-xs text-[var(--attention)]"
                                                        >
                                                            =
                                                        </span>
                                                    ) : null}
                                                </span>

                                                <LeaderboardAvatar
                                                    name={displayName}
                                                    avatarUrl={entry.avatarUrl}
                                                    frameUrl={deco?.frameUrl ?? null}
                                                    size="sm"
                                                />

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <strong className="t-label truncate text-[var(--ink)]">
                                                            {displayName}
                                                        </strong>
                                                        {isMe ? (
                                                            <Chip tone="teal" className="h-[22px] px-2 text-xs">
                                                                {t('leaderboard.youBadge')}
                                                            </Chip>
                                                        ) : null}
                                                        {deco?.titleName ? (
                                                            <span className="inline-flex h-[22px] items-center rounded-[var(--r-chip)] bg-[var(--amber-soft)] px-2 text-xs font-bold text-[var(--attention)]">
                                                                {deco.titleName}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-2">
                                                    {delta > 0 ? (
                                                        <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-[var(--correct)]">
                                                            <ArrowUp size={12} aria-hidden="true" />+{delta}
                                                        </span>
                                                    ) : delta < 0 ? (
                                                        <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-[var(--ink-muted)]">
                                                            <ArrowDown size={12} aria-hidden="true" />
                                                            {delta}
                                                        </span>
                                                    ) : null}
                                                    <span className="t-mono tabular-nums text-[var(--attention)]">
                                                        {formatNumber(entry.xp)} XP
                                                    </span>
                                                </div>
                                            </RowBox>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="t-micro muted py-4 text-center">
                                {t('leaderboard.allInTopThree')}
                            </p>
                        )}

                        {hasMore ? (
                            <div className="flex justify-center pt-1">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    disabled={loadingMore}
                                    onClick={loadMore}
                                >
                                    {t('leaderboard.loadMoreCount', {
                                        shown: entries.length,
                                        total: effectiveTotal,
                                    })}
                                </Button>
                            </div>
                        ) : null}
                    </Card>
                </div>
            </AsyncBoundary>

            <p className="t-micro muted text-center">{t('leaderboard.shortEthics')}</p>
        </div>
    );
}
