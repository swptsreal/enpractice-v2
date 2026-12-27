import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, BookOpen, Check, Flame, Gift, Mic, Star, Target, X } from 'lucide-react';
import { Lexi } from '../../components/mascot/Lexi';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, JournalArt, ProgressBar, SkeletonCard } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { formatDate } from '../../lib/datetime';
import { getChallengeRuleMeta, useWeeklyChallenges } from '../../features/gamification/useGamification';

const RULE_ICONS = {
    mic: Mic,
    book: BookOpen,
    flame: Flame,
    target: Target,
};

const FILTERS = ['all', 'active', 'done'];

function isChallengeDone(challenge) {
    return Boolean(challenge?.completed || challenge?.status === 'COMPLETED' || challenge?.status === 'REWARDED');
}

function isChallengeRewarded(challenge) {
    return Boolean(challenge?.rewardGrantedAt || challenge?.status === 'REWARDED');
}

function getStatusBadge(challenge, t) {
    if (isChallengeRewarded(challenge)) {
        return { label: t('challenges.statusRewarded'), tone: 'correct' };
    }
    if (isChallengeDone(challenge)) {
        return { label: t('challenges.statusCompleted'), tone: 'correct' };
    }
    if (Number(challenge?.currentValue ?? 0) > 0 || challenge?.status === 'IN_PROGRESS') {
        return { label: t('challenges.statusInProgress'), tone: 'teal' };
    }
    return { label: t('challenges.statusNotStarted'), tone: 'neutral' };
}

function ChallengeDetailModal({ challenge, onClose, t }) {
    useEffect(() => {
        if (!challenge) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [challenge, onClose]);

    if (!challenge) return null;

    const done = isChallengeDone(challenge);
    const rewarded = isChallengeRewarded(challenge);
    const notStarted = !done && Number(challenge.currentValue ?? 0) === 0;
    const pct = Math.max(0, Math.min(100, Number(challenge.progressPercent ?? 0)));
    const meta = getChallengeRuleMeta(challenge.ruleType);
    const RuleIcon = done ? Check : RULE_ICONS[meta.iconKey] ?? Target;
    const status = getStatusBadge(challenge, t);

    const heroIconClass = done
        ? 'border-[var(--correct)] bg-[var(--correct-soft)] text-[var(--correct)]'
        : notStarted
          ? 'border-[var(--border-strong)] bg-[var(--surface-alt)] text-[var(--ink-muted)]'
          : 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]';

    const completedDate = challenge.completedAt ? formatDate(challenge.completedAt) : null;
    const grantedDate = challenge.rewardGrantedAt ? formatDate(challenge.rewardGrantedAt) : null;

    const progressSub = done
        ? completedDate
            ? t('challenges.modalCompletedOn', { date: completedDate })
            : t('challenges.statusCompleted')
        : t('challenges.modalRemainingPct', {
              count: Number(challenge.remainingValue ?? Math.max(0, (challenge.targetValue ?? 0) - (challenge.currentValue ?? 0))),
              pct,
          });

    const rewardSub = rewarded
        ? grantedDate
            ? t('challenges.modalGrantedOn', { date: grantedDate })
            : t('challenges.statusRewarded')
        : t('challenges.modalAutoGrant');

    return (
        <div
            className="fixed inset-0 z-50 grid place-items-center bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] p-4"
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="wc-detail-title"
                className="flex max-h-[88vh] w-full max-w-[440px] flex-col gap-4 overflow-y-auto rounded-[var(--r-hero)] border-2 border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[0_6px_0_-2px_var(--border),0_18px_36px_-18px_rgb(20_35_43/0.4)]"
            >
                {/* Hero header: 56px state icon + rule/status chips + title */}
                <div className="flex items-start gap-3.5">
                    <span
                        aria-hidden="true"
                        className={`grid size-14 shrink-0 place-items-center rounded-[var(--r-card)] border-2 ${heroIconClass}`}
                    >
                        <RuleIcon size={26} />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <Chip tone="neutral" className="h-6 px-2.5 text-xs">
                                {t(meta.labelKey)}
                            </Chip>
                            <Chip tone={status.tone} className="h-6 px-2.5 text-xs">
                                {status.label}
                            </Chip>
                        </div>
                        <h2 id="wc-detail-title" className="t-h3 text-[var(--ink)]">
                            {challenge.title}
                        </h2>
                    </div>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className="size-9 shrink-0 px-0"
                    >
                        <X size={18} aria-hidden="true" />
                    </Button>
                </div>

                {challenge.description ? <p className="t-body soft">{challenge.description}</p> : null}

                {/* 2-column metric strip (RowBox, never nested Card) */}
                <div className="grid grid-cols-2 gap-2.5">
                    <RowBox className="flex-col items-center justify-center gap-1 px-2.5 py-3 text-center">
                        <span className="t-micro muted">{t('challenges.modalProgressLabel')}</span>
                        <span
                            className={`font-mono text-xl font-extrabold leading-tight tabular-nums ${
                                done ? 'text-[var(--correct)]' : 'text-[var(--teal)]'
                            }`}
                        >
                            {t('challenges.valueOf', {
                                current: challenge.currentValue ?? 0,
                                target: challenge.targetValue ?? 0,
                            })}
                        </span>
                        <span className="t-micro muted">{progressSub}</span>
                    </RowBox>

                    <RowBox className="flex-col items-center justify-center gap-1 px-2.5 py-3 text-center">
                        <span className="t-micro muted">{t('challenges.modalRewardLabel')}</span>
                        <span
                            className={`inline-flex items-center gap-1 font-mono text-xl font-extrabold leading-tight tabular-nums ${
                                rewarded ? 'text-[var(--correct)]' : 'text-[var(--attention)]'
                            }`}
                        >
                            {rewarded ? <Check size={16} aria-hidden="true" /> : <Star size={16} aria-hidden="true" />}
                            +{challenge.rewardXp ?? 0} XP
                        </span>
                        <span className="t-micro muted">{rewardSub}</span>
                    </RowBox>
                </div>

                {/* Full-width 10px progress bar */}
                <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={Number(challenge.targetValue ?? 100)}
                    aria-valuenow={Number(challenge.currentValue ?? 0)}
                    aria-label={t('challenges.progressAria', {
                        title: challenge.title,
                        current: challenge.currentValue ?? 0,
                        target: challenge.targetValue ?? 0,
                    })}
                    className="h-2.5 overflow-hidden rounded-[var(--r-chip)] bg-[var(--surface-alt)]"
                >
                    <span
                        className={`block h-full rounded-[var(--r-chip)] transition-[width] duration-[var(--m-base)] ease-[var(--ease-out)] ${
                            done ? 'bg-[var(--correct)]' : 'bg-[var(--teal)]'
                        }`}
                        style={{ width: `${pct}%` }}
                    />
                </div>

                <div className="flex items-center gap-2">
                    {done ? (
                        <ButtonLink to="/rewards" size="sm" variant="primary" className="flex-1" onClick={onClose}>
                            {t('challenges.viewRewards')}
                            <ArrowRight size={15} aria-hidden="true" />
                        </ButtonLink>
                    ) : (
                        <ButtonLink to={meta.to} size="sm" variant="primary" className="flex-1" onClick={onClose}>
                            {t(meta.ctaKey)}
                            <ArrowRight size={15} aria-hidden="true" />
                        </ButtonLink>
                    )}
                    <Button size="sm" variant="ghost" onClick={onClose}>
                        {t('common.close')}
                    </Button>
                </div>
            </div>
        </div>
    );
}

/**
 * Weekly challenges — `/challenges` (`30-challenges`).
 *
 * Matches `_design/mockup/30-challenges.html` and `_design/SCREENS-V2.md` §30:
 * - Wide 2-column layout (`minmax(0,380px)` overview + nearest spotlight on left,
 *   filterable icon-first Quest Row list on right, stacks cleanly `<1024px`).
 * - Calm framing: date range + "không bắt buộc" in the shell header, no red countdown,
 *   no fake opt-out switch, no invented badge rewards.
 * - `ruleType` from BE maps each challenge to its skill icon and direct practice route.
 * - Clicking any challenge opens the icon-first 2-metric `ChallengeDetailModal`.
 */
export default function ChallengesPage() {
    const { t } = useTranslation();
    const {
        weekStart,
        weekEnd,
        orderedChallenges,
        completedCount,
        earnedXp,
        totalXpAvailable,
        spotlight,
        loading,
        error,
        reload,
    } = useWeeklyChallenges();

    const [filter, setFilter] = useState('all');
    const [selectedChallenge, setSelectedChallenge] = useState(null);

    const headerSubtitle = useMemo(() => {
        const from = weekStart ? formatDate(weekStart) : null;
        const to = weekEnd ? formatDate(weekEnd) : null;
        if (from && to) return t('challenges.headerSubtitleRange', { from, to });
        return t('challenges.subtitle');
    }, [weekStart, weekEnd, t]);

    useSetPageHeaderSubtitle(headerSubtitle);

    const visibleChallenges = useMemo(() => {
        if (filter === 'active') return orderedChallenges.filter((c) => !isChallengeDone(c));
        if (filter === 'done') return orderedChallenges.filter((c) => isChallengeDone(c));
        return orderedChallenges;
    }, [filter, orderedChallenges]);

    const totalCount = orderedChallenges.length;
    const allDone = totalCount > 0 && completedCount >= totalCount;
    const spotlightMeta = spotlight ? getChallengeRuleMeta(spotlight.ruleType) : null;
    const SpotlightIcon = spotlightMeta ? RULE_ICONS[spotlightMeta.iconKey] ?? Target : Target;
    const spotlightPct = spotlight ? Math.max(0, Math.min(100, Number(spotlight.progressPercent ?? 0))) : 0;

    return (
        <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
            <AsyncBoundary
                loading={loading}
                error={error}
                isEmpty={!loading && !error && totalCount === 0}
                onRetry={reload}
                skeleton={
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
                        <div className="flex flex-col gap-4">
                            <SkeletonCard lines={3} />
                            <SkeletonCard lines={3} />
                        </div>
                        <div className="flex flex-col gap-3">
                            <SkeletonCard lines={2} />
                            <SkeletonCard lines={2} />
                            <SkeletonCard lines={2} />
                        </div>
                    </div>
                }
                emptyTitle={t('challenges.emptyTitle')}
                emptyBody={t('challenges.emptyBody')}
                emptyAction={
                    <ButtonLink to="/home" size="sm" variant="primary">
                        {t('nav.home')}
                    </ButtonLink>
                }
            >
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
                    {/* --- LEFT COLUMN: Weekly overview + nearest active spotlight --- */}
                    <div className="flex flex-col gap-4">
                        <Card as="section" level="edge" radius="hero" journal padding="lg" className="flex flex-col gap-4">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <Lexi mood={allDone ? 'congrats' : 'wow'} size="sm" interactive />
                                    <div className="min-w-0 flex-1">
                                        <span className="t-micro muted block">{t('challenges.weekProgressLabel')}</span>
                                        <strong className="t-h3 block truncate text-[var(--ink)]">
                                            {allDone
                                                ? t('challenges.allDoneHeadline')
                                                : t('challenges.weekCount', {
                                                      done: completedCount,
                                                      total: totalCount,
                                                  })}
                                        </strong>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <JournalArt name="badgeLantern" size="xs" className="hidden sm:inline-flex" />
                                    <ButtonLink to="/rewards" size="sm" variant="ghost" className="shrink-0">
                                        <Gift size={15} aria-hidden="true" />
                                        {t('nav.rewards')}
                                    </ButtonLink>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <RowBox className="flex-col items-center justify-center gap-0.5 px-2 py-2.5 text-center">
                                    <span className="font-mono text-lg font-extrabold leading-tight tabular-nums text-[var(--teal)]">
                                        {completedCount} / {totalCount}
                                    </span>
                                    <span className="t-micro muted">{t('challenges.metricCompleted')}</span>
                                </RowBox>
                                <RowBox className="flex-col items-center justify-center gap-0.5 px-2 py-2.5 text-center">
                                    <span className="inline-flex items-center gap-1 font-mono text-lg font-extrabold leading-tight tabular-nums text-[var(--attention)]">
                                        <Star size={15} aria-hidden="true" />
                                        {earnedXp} / {totalXpAvailable}
                                    </span>
                                    <span className="t-micro muted">{t('challenges.metricWeeklyXp')}</span>
                                </RowBox>
                            </div>
                        </Card>

                        {spotlight && spotlightMeta ? (
                            <Card as="section" level="edge" padding="lg" className="flex flex-col gap-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Chip tone="teal" icon={Flame}>
                                        {t('challenges.spotlightBadge')}
                                    </Chip>
                                    {spotlight.rewardXp ? (
                                        <Chip tone="amber" icon={Star} className="font-mono tabular-nums">
                                            +{spotlight.rewardXp} XP
                                        </Chip>
                                    ) : null}
                                </div>

                                <div className="flex items-center gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="grid size-12 shrink-0 place-items-center rounded-[var(--r-control)] bg-[var(--teal-soft)] text-[var(--teal)]"
                                    >
                                        <SpotlightIcon size={22} />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <h2 className="t-h3 text-[var(--ink)]">{spotlight.title}</h2>
                                        <span className="t-micro muted font-mono block">
                                            {t('challenges.spotlightMeta', {
                                                current: spotlight.currentValue ?? 0,
                                                target: spotlight.targetValue ?? 0,
                                                pct: spotlightPct,
                                            })}
                                        </span>
                                    </div>
                                </div>

                                <ProgressBar
                                    value={spotlightPct}
                                    thin
                                    label={t('challenges.progressAria', {
                                        title: spotlight.title,
                                        current: spotlight.currentValue ?? 0,
                                        target: spotlight.targetValue ?? 0,
                                    })}
                                />

                                <div className="flex items-center gap-2">
                                    <ButtonLink to={spotlightMeta.to} size="sm" variant="primary" className="flex-1">
                                        {t(spotlightMeta.ctaKey)}
                                        <ArrowRight size={15} aria-hidden="true" />
                                    </ButtonLink>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        aria-haspopup="dialog"
                                        onClick={() => setSelectedChallenge(spotlight)}
                                    >
                                        {t('challenges.detailAction')}
                                    </Button>
                                </div>
                            </Card>
                        ) : null}
                    </div>

                    {/* --- RIGHT COLUMN: Filterable Quest Row list --- */}
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="t-h2">{t('challenges.listTitle')}</h2>
                            <div
                                role="group"
                                aria-label={t('challenges.filterAria')}
                                className="grid w-full grid-cols-3 gap-0.5 rounded-[var(--r-control)] border-2 border-[var(--border)] bg-[var(--surface-alt)] p-0.5 sm:inline-grid sm:w-auto"
                            >
                                {FILTERS.map((key) => {
                                    const active = filter === key;
                                    const label =
                                        key === 'all'
                                            ? t('challenges.filterAll')
                                            : key === 'active'
                                              ? t('challenges.filterActive')
                                              : t('challenges.filterDone');
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => setFilter(key)}
                                            className={
                                                'min-h-9 cursor-pointer whitespace-nowrap rounded-[calc(var(--r-control)-4px)] px-3 text-[0.8125rem] font-bold transition-colors ' +
                                                (active
                                                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                                    : 'bg-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]')
                                            }
                                        >
                                            {label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {visibleChallenges.length === 0 ? (
                            <Card level="flat" padding="lg">
                                <p className="t-body soft text-center">
                                    {filter === 'active'
                                        ? t('challenges.filterEmptyActive')
                                        : t('challenges.filterEmptyDone')}
                                </p>
                            </Card>
                        ) : (
                            <div className="flex flex-col gap-2.5">
                                {visibleChallenges.map((challenge) => {
                                    const done = isChallengeDone(challenge);
                                    const idle = !done && Number(challenge.currentValue ?? 0) === 0;
                                    const pct = Math.max(0, Math.min(100, Number(challenge.progressPercent ?? 0)));
                                    const meta = getChallengeRuleMeta(challenge.ruleType);
                                    const RowIcon = done ? Check : RULE_ICONS[meta.iconKey] ?? Target;

                                    const iconBoxClass = done
                                        ? 'bg-[var(--correct-soft)] text-[var(--correct)]'
                                        : idle
                                          ? 'bg-[var(--surface-alt)] text-[var(--ink-muted)]'
                                          : 'bg-[var(--teal-soft)] text-[var(--teal)]';

                                    return (
                                        <Card
                                            key={challenge.definitionId ?? challenge.code}
                                            as="article"
                                            level="edge"
                                            padding="none"
                                            className={
                                                'flex flex-col gap-2.5 px-3.5 py-3 sm:flex-row sm:items-center sm:gap-3.5 ' +
                                                (done
                                                    ? 'bg-[var(--surface-alt)] shadow-[0_2px_0_0_var(--border)]'
                                                    : '')
                                            }
                                        >
                                            <button
                                                type="button"
                                                aria-haspopup="dialog"
                                                onClick={() => setSelectedChallenge(challenge)}
                                                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className={`grid size-11 shrink-0 place-items-center rounded-[var(--r-control)] ${iconBoxClass}`}
                                                >
                                                    <RowIcon size={20} />
                                                </span>
                                                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                                                    <span
                                                        className={`t-h3 block truncate ${
                                                            done ? 'text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                                                        }`}
                                                    >
                                                        {challenge.title}
                                                    </span>
                                                    <span className="flex items-center gap-2">
                                                        <span
                                                            aria-hidden="true"
                                                            className={`h-1.5 flex-1 overflow-hidden rounded-[var(--r-chip)] sm:max-w-[220px] ${
                                                                done ? 'bg-[var(--surface)]' : 'bg-[var(--surface-alt)]'
                                                            }`}
                                                        >
                                                            <span
                                                                className={`block h-full rounded-[var(--r-chip)] ${
                                                                    done ? 'bg-[var(--correct)]' : 'bg-[var(--teal)]'
                                                                }`}
                                                                style={{ width: `${pct}%` }}
                                                            />
                                                        </span>
                                                        <span className="t-micro muted font-mono shrink-0 tabular-nums">
                                                            {t('challenges.valueOf', {
                                                                current: challenge.currentValue ?? 0,
                                                                target: challenge.targetValue ?? 0,
                                                            })}
                                                        </span>
                                                    </span>
                                                </span>
                                            </button>

                                            <div className="flex shrink-0 items-center justify-between gap-2.5 border-t-2 border-[var(--border)] pt-2 sm:justify-end sm:border-t-0 sm:pt-0">
                                                {done ? (
                                                    <Chip tone="correct" icon={Check} className="font-mono tabular-nums">
                                                        +{challenge.rewardXp ?? 0} XP
                                                    </Chip>
                                                ) : (
                                                    <>
                                                        {challenge.rewardXp ? (
                                                            <Chip
                                                                tone="amber"
                                                                icon={Star}
                                                                className="font-mono tabular-nums"
                                                            >
                                                                +{challenge.rewardXp} XP
                                                            </Chip>
                                                        ) : null}
                                                        <ButtonLink to={meta.to} size="sm" variant="primary">
                                                            {t('challenges.doActionShort')}
                                                            <ArrowRight size={15} aria-hidden="true" />
                                                        </ButtonLink>
                                                    </>
                                                )}
                                            </div>
                                        </Card>
                                    );
                                })}
                            </div>
                        )}

                        <p className="t-micro muted mt-1 text-center">{t('challenges.calmFooter')}</p>
                    </div>
                </div>
            </AsyncBoundary>

            <ChallengeDetailModal
                challenge={selectedChallenge}
                onClose={() => setSelectedChallenge(null)}
                t={t}
            />
        </div>
    );
}
