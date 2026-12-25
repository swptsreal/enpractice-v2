import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, Lock, Sparkles, Target } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Primitives';
import { cn } from '../../lib/cn';
import { formatNumber } from '../../utils/profile';
import { RewardItemArt } from './RewardItemArt';
import {
    MILESTONE_STATE_LABEL_KEYS,
    buildMilestoneTrack,
} from '../../features/gamification/useGamification';

function StatusGlyph({ state, size = 14 }) {
    if (state === 'claimed') return <Check size={size} aria-hidden="true" />;
    if (state === 'claimable') return <Sparkles size={size} aria-hidden="true" />;
    if (state === 'active') return <Target size={size} aria-hidden="true" />;
    return <Lock size={size} aria-hidden="true" />;
}

/**
 * Icon-first Horizontal XP Milestone Track for Tab 1 (`Phần thưởng`) of `/rewards`.
 *
 * Matches `_design/mockup/31-rewards.html` and `_design/SCREENS-V2.md` §31:
 *  - Ascending horizontal nodes with left/right arrows (desktop) and snap-center swipe (mobile)
 *  - Auto-centers the first `claimable` milestone, or the nearest `active` target otherwise
 *  - Minimal text on node face: reward icon cluster (+N badge), XP requirement, and one cue
 *    (greyed `✓ Đã nhận`, amber `★ Nhận`, teal `6px` progress bar + `%`, or `🔒` lock)
 *  - Clicking any node opens `MilestoneDetailModal` with full details and actions
 */
export default function XpMilestoneTrack({ milestones, totalXp, claimedCount, onSelectNode }) {
    const { t } = useTranslation();
    const viewportRef = useRef(null);
    const focusSlotRef = useRef(null);

    const { nodes, focusIndex } = useMemo(
        () => buildMilestoneTrack(milestones, totalXp),
        [milestones, totalXp]
    );

    const centerFocus = useCallback((behavior = 'smooth') => {
        const viewport = viewportRef.current;
        const focusEl = focusSlotRef.current;
        if (!viewport || !focusEl || typeof viewport.scrollTo !== 'function') return;
        const targetLeft = focusEl.offsetLeft - (viewport.clientWidth - focusEl.clientWidth) / 2;
        viewport.scrollTo({ left: Math.max(0, targetLeft), behavior });
    }, []);

    useEffect(() => {
        if (focusIndex < 0) return;
        centerFocus('auto');
    }, [focusIndex, nodes.length, centerFocus]);

    function scrollByStep(delta) {
        const viewport = viewportRef.current;
        if (!viewport || typeof viewport.scrollBy !== 'function') return;
        viewport.scrollBy({ left: delta, behavior: 'smooth' });
    }

    return (
        <Card level="edge" padding="lg" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="t-h2">{t('rewards.milestones.title')}</h2>
                    <Chip tone="neutral">
                        {claimedCount} / {nodes.length}
                    </Chip>
                </div>
                <Button variant="ghost" size="sm" onClick={() => centerFocus('smooth')}>
                    <Target size={15} aria-hidden="true" />
                    {t('rewards.milestones.centerTarget')}
                </Button>
            </div>

            <div className="flex items-center gap-2.5">
                <button
                    type="button"
                    aria-label={t('rewards.milestones.prevAria')}
                    onClick={() => scrollByStep(-190)}
                    className="hidden min-h-11 min-w-11 shrink-0 cursor-pointer place-items-center rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-[0_var(--edge)_0_0_var(--border)] transition-transform duration-[90ms] hover:bg-[var(--surface-alt)] active:translate-y-[var(--edge)] active:shadow-none sm:inline-grid"
                >
                    <ArrowLeft size={18} aria-hidden="true" />
                </button>

                <div
                    ref={viewportRef}
                    tabIndex={0}
                    aria-label={t('rewards.milestones.trackAria')}
                    className="min-w-0 flex-1 overflow-x-auto py-1.5 pb-2.5 [scroll-snap-type:x_mandatory] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                    <ol className="flex min-w-max items-stretch px-3 sm:px-6">
                        {nodes.map((node, index) => {
                            const { milestone, state, isFocus, requiredXp, pct, rewardItems } = node;
                            const isFirst = index === 0;
                            const isLast = index === nodes.length - 1;
                            const previewItems = rewardItems.slice(0, 2);
                            const extraCount = Math.max(0, rewardItems.length - 2);
                            const isSolo = previewItems.length <= 1 && extraCount === 0;

                            const leftLineTone =
                                state === 'claimed' || state === 'claimable' || state === 'active'
                                    ? 'bg-[var(--teal)]'
                                    : 'bg-[var(--border)]';
                            const rightLineTone =
                                state === 'claimed'
                                    ? 'bg-[var(--teal)]'
                                    : state === 'claimable'
                                      ? 'bg-[var(--amber)]'
                                      : 'bg-[var(--border)]';

                            const dotTone =
                                state === 'claimed'
                                    ? 'border-[var(--teal)] bg-[var(--surface-alt)] text-[var(--teal)]'
                                    : state === 'claimable'
                                      ? 'border-[var(--amber-edge)] bg-[var(--amber)] text-[var(--on-amber)]'
                                      : state === 'active'
                                        ? 'border-[var(--teal-strong)] bg-[var(--teal)] text-[var(--on-teal)]'
                                        : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-muted)]';

                            const nodeTone =
                                state === 'claimed'
                                    ? 'border-[var(--border)] bg-[var(--surface-alt)] shadow-[0_2px_0_0_var(--border)]'
                                    : state === 'claimable'
                                      ? 'border-[var(--amber-edge)] bg-[var(--amber-soft)] shadow-[0_var(--edge)_0_0_var(--amber-edge)]'
                                      : state === 'active'
                                        ? 'border-[var(--teal)] bg-[var(--surface)] shadow-[0_var(--edge)_0_0_var(--teal-strong)]'
                                        : 'border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_var(--edge)_0_0_var(--border)]';

                            const artTone =
                                state === 'claimed'
                                    ? 'surface'
                                    : state === 'claimable'
                                      ? 'amber'
                                      : 'teal';

                            return (
                                <li
                                    key={milestone.code}
                                    ref={isFocus ? focusSlotRef : undefined}
                                    data-ms-state={state}
                                    data-ms-focus={isFocus ? 'true' : undefined}
                                    className={cn(
                                        'relative flex shrink-0 snap-center flex-col items-center px-2',
                                        isFocus ? 'w-[196px]' : 'w-[172px]'
                                    )}
                                >
                                    {/* Connector rail + icon-only dot */}
                                    <div className="relative mb-2.5 flex h-7 w-full items-center justify-center">
                                        {!isFirst ? (
                                            <span
                                                aria-hidden="true"
                                                className={cn(
                                                    'absolute top-1/2 -left-2 h-1 w-[calc(50%+8px)] -translate-y-1/2',
                                                    leftLineTone
                                                )}
                                            />
                                        ) : null}
                                        {!isLast ? (
                                            <span
                                                aria-hidden="true"
                                                className={cn(
                                                    'absolute top-1/2 -right-2 h-1 w-[calc(50%+8px)] -translate-y-1/2',
                                                    rightLineTone
                                                )}
                                            />
                                        ) : null}
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'relative z-10 grid size-7 place-items-center rounded-full border-2',
                                                dotTone
                                            )}
                                        >
                                            <StatusGlyph state={state} size={14} />
                                        </span>
                                    </div>

                                    {/* Compact icon-first milestone node button (never nested .card) */}
                                    <button
                                        type="button"
                                        aria-haspopup="dialog"
                                        aria-label={t('rewards.milestones.nodeAria', {
                                            xp: formatNumber(requiredXp),
                                            state: t(MILESTONE_STATE_LABEL_KEYS[state]),
                                            count: Math.max(1, rewardItems.length),
                                        })}
                                        onClick={() => onSelectNode(node)}
                                        className={cn(
                                            'flex w-full flex-1 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[var(--r-card)] border-2 px-3 py-4 text-center transition-[transform,box-shadow,border-color] duration-[90ms] ease-[var(--ease-out)] hover:border-[var(--teal)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)] active:translate-y-[var(--edge)] active:shadow-none',
                                            nodeTone
                                        )}
                                    >
                                        <span className="flex min-h-[52px] items-center justify-center gap-1.5">
                                            {previewItems.length > 0 ? (
                                                previewItems.map((item, idx) => (
                                                    <RewardItemArt
                                                        key={item.id ?? item.code ?? idx}
                                                        src={item.assetUrl}
                                                        type={item.type}
                                                        size={isSolo ? 'md' : 'sm'}
                                                        tone={artTone}
                                                        className={cn(
                                                            isSolo && 'size-[52px] rounded-[var(--r-card)]',
                                                            state === 'claimed' && 'opacity-70'
                                                        )}
                                                    />
                                                ))
                                            ) : (
                                                <RewardItemArt
                                                    type="AVATAR_FRAME"
                                                    size="md"
                                                    tone={artTone}
                                                    className={cn(
                                                        'size-[52px] rounded-[var(--r-card)]',
                                                        state === 'claimed' && 'opacity-70'
                                                    )}
                                                />
                                            )}
                                            {extraCount > 0 ? (
                                                <span className="inline-flex h-7 items-center rounded-[var(--r-chip)] border-2 border-[var(--border)] bg-[var(--surface)] px-2 font-mono text-xs font-bold text-[var(--ink-soft)]">
                                                    +{extraCount}
                                                </span>
                                            ) : null}
                                        </span>

                                        <span
                                            className={cn(
                                                'font-mono text-[0.9375rem] font-bold leading-tight tabular-nums',
                                                state === 'claimed'
                                                    ? 'text-[var(--ink-muted)]'
                                                    : 'text-[var(--ink)]'
                                            )}
                                        >
                                            {t('rewards.xp', { count: formatNumber(requiredXp) })}
                                        </span>

                                        {state === 'claimable' ? (
                                            <span className="inline-flex h-6 items-center gap-1 rounded-[var(--r-chip)] bg-[var(--amber)] px-2.5 text-xs font-extrabold text-[var(--on-amber)]">
                                                <Sparkles size={12} aria-hidden="true" />
                                                {t('rewards.milestones.shortClaim')}
                                            </span>
                                        ) : state === 'active' ? (
                                            <span className="flex w-full items-center gap-1.5">
                                                <span className="block h-1.5 flex-1 overflow-hidden rounded-[var(--r-chip)] bg-[var(--surface-alt)]">
                                                    <span
                                                        className="block h-full rounded-[var(--r-chip)] bg-[var(--teal)]"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </span>
                                                <span className="t-micro t-mono muted">{pct}%</span>
                                            </span>
                                        ) : state === 'claimed' ? (
                                            <span className="inline-flex h-6 items-center gap-1 text-xs font-bold text-[var(--ink-muted)]">
                                                <Check size={13} aria-hidden="true" />
                                                {t('rewards.milestones.states.claimed')}
                                            </span>
                                        ) : (
                                            <span
                                                aria-hidden="true"
                                                className="inline-flex h-6 items-center text-[var(--ink-muted)]"
                                            >
                                                <Lock size={13} />
                                            </span>
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </div>

                <button
                    type="button"
                    aria-label={t('rewards.milestones.nextAria')}
                    onClick={() => scrollByStep(190)}
                    className="hidden min-h-11 min-w-11 shrink-0 cursor-pointer place-items-center rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-[0_var(--edge)_0_0_var(--border)] transition-transform duration-[90ms] hover:bg-[var(--surface-alt)] active:translate-y-[var(--edge)] active:shadow-none sm:inline-grid"
                >
                    <ArrowRight size={18} aria-hidden="true" />
                </button>
            </div>
        </Card>
    );
}
