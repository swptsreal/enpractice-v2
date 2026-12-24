import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { Lexi } from '../../components/mascot/Lexi';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { SkeletonCard, inputClass } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { cn } from '../../lib/cn';
import {
    estimateMinutes,
    readReviewPrefs,
    writeReviewPrefs,
} from '../../features/evaluation/useEvaluation';
import { useReviewCounts } from '../../features/evaluation/useReviewSession';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import {
    REVIEW_DIRECTIONS,
    REVIEW_GROUP_KEYS,
    REVIEW_PRESETS,
    applyPreset,
    clampLimit,
    describeWindow,
    presetFor,
    sessionSearch,
    windowRangeLabel,
} from '../../features/evaluation/reviewSession';

/**
 * Review setup — `/vocabulary?tab=review` (legacy `/review`, screen 15), step 1 of the three-step review flow.
 *
 * Mirrors `_design/mockup/15-review.html` and `_design/SCREENS-V2.md` §15:
 *  1. Summary card with Lexi + real due count and estimated duration (or empty state when 0).
 *  2. Time window card with 6 preset pills, conditional date/week/month inputs, and resolved date line.
 *  3. Word group card with the 3 API-backed `.answer` options carrying circular radio checks and counts.
 *  4. Combined 2-column card for Direction (2-option segmented control) and Session Count (1 slider + marks).
 *  5. Primary CTA ("Bắt đầu ôn (N từ · M phút)") paired with secondary exit ("Để sau").
 */
export default function ReviewConfigPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    /* The mockup's header is two lines: the shared `<h1>` plus this context line. */
    useSetPageHeaderSubtitle(t('review.configSubtitle'));

    const prefs = useMemo(() => readReviewPrefs(), []);
    const [direction, setDirection] = useState(() =>
        REVIEW_DIRECTIONS.includes(prefs.direction) ? prefs.direction : 'EN_TO_VI',
    );
    const [preset, setPreset] = useState('last7');
    const [params, setParams] = useState(() => ({
        ...applyPreset('last7'),
        group: 'unreviewed',
        limit: 20,
    }));

    /* The direction is a device preference, and it stays one: no endpoint stores it. */
    useEffect(() => {
        writeReviewPrefs({ direction });
    }, [direction]);

    const window = describeWindow(params);
    const rangeLabel = windowRangeLabel(window);
    const { counts, loaded, loading, error, reload } = useReviewCounts(params);
    const available = counts[params.group] ?? 0;
    const limit = clampLimit(params.limit, available);
    const minutes = estimateMinutes(limit);
    const sliderMax = Math.max(1, Math.min(available, 300));

    function choosePreset(next) {
        setPreset(next);
        setParams((current) => ({ ...current, ...applyPreset(next) }));
    }

    function patch(next) {
        /* Merged outside the updater so StrictMode double-invocations stay pure. */
        const merged = { ...params, ...next };
        setParams(merged);
        setPreset(presetFor(merged));
    }

    const GROUP_HINTS = {
        unreviewed: t('review.group.unreviewedHint'),
        wrong: t('review.group.wrongHint'),
        all: t('review.group.allHint'),
    };

    const canStart = window.complete && available > 0;

    return (
        <div className="mx-auto flex w-full max-w-[var(--container-focus)] flex-col gap-4">
            <AsyncBoundary
                /* The skeleton is for the FIRST answer only. On a refetch the previous numbers stay
                   mounted so the scroll position never jumps when a preset is tapped. */
                loading={loading && !loaded}
                error={error}
                isEmpty={false}
                onRetry={reload}
                skeleton={<SkeletonCard lines={3} />}
            >
                <div
                    aria-busy={loading || undefined}
                    className={cn(
                        'flex flex-col gap-4 transition-opacity',
                        loading && 'opacity-60',
                    )}
                >
                    {/* --- summary card (Lexi + due count + duration) ---------- */}
                    <Card as="section" padding="lg">
                        <div className="flex items-center gap-3">
                            <Lexi mood="explain" size="sm" />
                            <div className="min-w-0 flex-1">
                                <h2 className="t-body-lg font-bold text-[var(--ink)]">
                                    {available > 0
                                        ? t('review.readyHeadline', {
                                              count: available,
                                              minutes,
                                          })
                                        : t('review.emptyTitle')}
                                </h2>
                                {available > 0 ? null : (
                                    <p className="t-micro muted mt-1">
                                        {t('review.emptyBody')}
                                    </p>
                                )}
                            </div>
                        </div>
                    </Card>

                    {/* --- 1 · the time window --------------------------------- */}
                    <Card as="section" padding="lg">
                        <h2 className="t-label block">{t('review.windowTitle')}</h2>
                        <p className="t-micro muted mt-0.5">
                            {t('review.windowBody')}
                        </p>

                        <div
                            role="group"
                            aria-label={t('review.windowTitle')}
                            className="mt-3 flex flex-wrap gap-2"
                        >
                            {REVIEW_PRESETS.map((key) => {
                                const on = preset === key;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        aria-pressed={on}
                                        onClick={() => choosePreset(key)}
                                        className={cn(
                                            'inline-flex min-h-[38px] cursor-pointer items-center rounded-[var(--r-chip)] border-2 px-3.5 text-[0.8125rem] font-bold transition-colors',
                                            on
                                                ? 'border-[var(--teal)] bg-[var(--teal)] text-[var(--on-teal)]'
                                                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)] hover:bg-[var(--surface-alt)]',
                                        )}
                                    >
                                        {t(`review.preset.${key}`)}
                                    </button>
                                );
                            })}
                        </div>

                        {/* The week and month inputs keep their name for screen readers ONLY: the frame
                            draws neither control, so a visible label here would be text the design never
                            wrote — but an unnamed input is not an option either. */}
                        {window.kind === 'week' ? (
                            <label className="mt-3 block">
                                <span className="sr-only">
                                    {t('review.weekLabel')}
                                </span>
                                <input
                                    type="week"
                                    value={params.week}
                                    onChange={(event) =>
                                        patch({ week: event.target.value })
                                    }
                                    className={inputClass}
                                />
                            </label>
                        ) : null}

                        {window.kind === 'month' ? (
                            <label className="mt-3 block">
                                <span className="sr-only">
                                    {t('review.monthLabel')}
                                </span>
                                <input
                                    type="month"
                                    value={params.month}
                                    onChange={(event) =>
                                        patch({ month: event.target.value })
                                    }
                                    className={inputClass}
                                />
                            </label>
                        ) : null}

                        {window.kind === 'range' ? (
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                <label className="flex flex-col gap-1.5">
                                    <span className="t-label">
                                        {t('review.fromDate')}
                                    </span>
                                    <input
                                        type="date"
                                        value={params.from}
                                        max={params.to || undefined}
                                        onChange={(event) =>
                                            patch({ from: event.target.value })
                                        }
                                        className={inputClass}
                                    />
                                </label>
                                <label className="flex flex-col gap-1.5">
                                    <span className="t-label">
                                        {t('review.toDate')}
                                    </span>
                                    <input
                                        type="date"
                                        value={params.to}
                                        min={params.from || undefined}
                                        onChange={(event) =>
                                            patch({ to: event.target.value })
                                        }
                                        className={inputClass}
                                    />
                                </label>
                            </div>
                        ) : null}

                        {rangeLabel ? (
                            <p
                                role={window.complete ? undefined : 'status'}
                                className={cn(
                                    't-micro mt-2.5',
                                    window.complete
                                        ? 'muted'
                                        : 'text-[var(--attention)]',
                                )}
                            >
                                {t('review.selectedWindow', {
                                    label: rangeLabel,
                                })}
                            </p>
                        ) : null}
                    </Card>

                    {/* --- 2 · the word group ---------------------------------- */}
                    <Card as="section" padding="lg">
                        <h2 className="t-label block">{t('review.groupTitle')}</h2>
                        <p className="t-micro muted mt-0.5">
                            {t('review.groupBody')}
                        </p>

                        <div
                            role="group"
                            aria-label={t('review.groupTitle')}
                            className="mt-3 flex flex-col gap-2"
                        >
                            {REVIEW_GROUP_KEYS.map((key) => {
                                const on = params.group === key;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        aria-pressed={on}
                                        onClick={() => patch({ group: key })}
                                        className={cn(
                                            'flex min-h-[58px] w-full cursor-pointer items-center gap-3.5 rounded-[var(--r-control)] border-2 px-4 py-3 text-left transition-[transform,box-shadow,background-color,border-color] duration-[90ms] ease-[var(--ease-out)] active:translate-y-[var(--edge)] active:shadow-none',
                                            on
                                                ? 'border-[var(--teal)] bg-[var(--teal-soft)] shadow-[0_var(--edge)_0_0_var(--teal-strong)]'
                                                : 'border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_var(--edge)_0_0_var(--border-strong)] hover:bg-[var(--surface-alt)]',
                                        )}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'grid size-8 shrink-0 place-items-center rounded-full border-2',
                                                on
                                                    ? 'border-[var(--teal)] text-[var(--teal)]'
                                                    : 'border-[var(--border-strong)]',
                                            )}
                                        >
                                            {on ? (
                                                <Check size={14} strokeWidth={3} />
                                            ) : null}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <strong className="t-label block">
                                                {t(`review.group.${key}`)}
                                            </strong>
                                            <span className="t-micro muted block">
                                                {GROUP_HINTS[key]}
                                            </span>
                                        </span>
                                        <span className="t-mono shrink-0 text-[var(--ink)]">
                                            {t('review.wordCount', {
                                                count: counts[key] ?? 0,
                                            })}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </Card>

                    {/* --- 3 · direction and count, side by side --------------- */}
                    <Card as="section" padding="lg">
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <div>
                                <h2 className="t-label block">
                                    {t('review.directionTitle')}
                                </h2>
                                <p className="t-micro muted mt-0.5">
                                    {t('review.directionNote')}
                                </p>
                                <div
                                    role="group"
                                    aria-label={t('review.directionTitle')}
                                    className="mt-2.5 inline-flex gap-1 rounded-[var(--r-chip)] bg-[var(--surface-alt)] p-1"
                                >
                                    {REVIEW_DIRECTIONS.map((key) => {
                                        const on = direction === key;
                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                aria-pressed={on}
                                                onClick={() => setDirection(key)}
                                                className={cn(
                                                    'min-h-[34px] cursor-pointer rounded-[var(--r-chip)] px-3.5 text-[0.8125rem] font-bold transition-colors',
                                                    on
                                                        ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]',
                                                )}
                                            >
                                                {t(`review.direction.${key}`)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <h2 className="t-label block">
                                    {t('review.countTitle')}
                                </h2>
                                <p className="t-micro muted mt-0.5">
                                    {t('review.countBody')}
                                </p>

                                {/* ONE control for one number. Marks below answer what the maximum is. */}
                                <div className="mt-3.5 flex items-center gap-3">
                                    <input
                                        type="range"
                                        className="range grow"
                                        min={1}
                                        max={sliderMax}
                                        value={limit}
                                        disabled={available === 0}
                                        aria-label={t('review.countTitle')}
                                        aria-describedby="count-range"
                                        aria-valuetext={t('review.wordCount', {
                                            count: limit,
                                        })}
                                        onChange={(event) =>
                                            patch({
                                                limit: Number(event.target.value),
                                            })
                                        }
                                    />
                                    <span className="t-h3 t-mono shrink-0 tabular-nums">
                                        {limit}
                                    </span>
                                </div>
                                <div
                                    id="count-range"
                                    className="t-mono t-micro muted mt-1 flex items-center justify-between"
                                >
                                    <span>1</span>
                                    {sliderMax > 2 ? (
                                        <span>{Math.floor((1 + sliderMax) / 2)}</span>
                                    ) : null}
                                    {sliderMax > 1 ? <span>{sliderMax}</span> : null}
                                </div>
                                <p className="t-micro muted mt-1.5">
                                    {t('review.countMax', { count: available })}
                                </p>
                            </div>
                        </div>
                    </Card>

                    {/* --- primary CTA + leave --------------------------------- */}
                    <div className="flex flex-wrap gap-3">
                        <Button
                            variant="primary"
                            size="lg"
                            className="flex-1"
                            disabled={!canStart}
                            onClick={() =>
                                navigate(
                                    `/review/session?${sessionSearch({ ...params, limit }, direction)}`,
                                )
                            }
                        >
                            {t('review.startWithDuration', {
                                count: limit,
                                minutes,
                            })}
                            <ArrowRight size={18} aria-hidden="true" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="lg"
                            onClick={() => navigate('/home')}
                        >
                            {t('review.later')}
                        </Button>
                    </div>
                </div>
            </AsyncBoundary>
        </div>
    );
}
