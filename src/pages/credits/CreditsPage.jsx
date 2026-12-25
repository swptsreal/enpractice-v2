import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Coins, Gift, Lock } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, SkeletonCard } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { creditApi } from '../../api';
import { unwrapData, readPage } from '../../api/envelope';
import { formatDateTime } from '../../lib/datetime';
import { CREDIT_MODES, WALLET_STATUSES } from '../../features/credits/creditConstants';
import {
    CREDIT_ACTION_LABEL_KEYS,
    formatCreditNumber,
    formatCreditTransactionAmount,
    resolveCreditTransactionLabel,
} from '../../features/credits/creditTransactions';

const PAGE_SIZE = 10;

/**
 * Append-style paginated loader for `GET /api/credits/transactions`.
 * Keeps strict-mode double invocations idempotent via a monotonic request token.
 */
function useTransactionsFeed() {
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);
    const requestSeq = useRef(0);

    useEffect(() => {
        const seq = ++requestSeq.current;
        let cancelled = false;

        creditApi
            .getTransactions({ page: 0, size: PAGE_SIZE })
            .then(readPage)
            .then((res) => {
                if (cancelled || seq !== requestSeq.current) return;
                const nextItems = res.items ?? [];
                setItems(nextItems);
                setPage(res.page ?? 0);
                setTotalElements(res.totalElements ?? nextItems.length);
                setTotalPages(res.totalPages ?? (nextItems.length > 0 ? 1 : 0));
                setError(null);
            })
            .catch((err) => {
                if (cancelled || seq !== requestSeq.current) return;
                setError(err);
            })
            .finally(() => {
                if (!cancelled && seq === requestSeq.current) {
                    setLoading(false);
                    setLoadingMore(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [reloadTick]);

    const reload = useCallback(() => {
        setLoading(true);
        setError(null);
        setReloadTick((n) => n + 1);
    }, []);

    const loadMore = useCallback(async () => {
        if (loadingMore || loading) return;
        const seq = ++requestSeq.current;
        const nextPage = page + 1;
        setLoadingMore(true);
        setError(null);
        try {
            const res = await creditApi.getTransactions({ page: nextPage, size: PAGE_SIZE }).then(readPage);
            if (seq !== requestSeq.current) return;
            const nextItems = res.items ?? [];
            setItems((prev) => {
                const seen = new Set(prev.map((entry) => entry.id));
                return [...prev, ...nextItems.filter((entry) => !seen.has(entry.id))];
            });
            setPage(res.page ?? nextPage);
            setTotalElements(res.totalElements ?? nextItems.length);
            setTotalPages(res.totalPages ?? (nextItems.length > 0 ? 1 : 0));
        } catch (err) {
            if (seq !== requestSeq.current) return;
            setError(err);
        } finally {
            if (seq === requestSeq.current) {
                setLoadingMore(false);
            }
        }
    }, [loading, loadingMore, page]);

    const hasMore = items.length < totalElements && page + 1 < Math.max(totalPages, 1);

    return { items, totalElements, loading, loadingMore, error, hasMore, reload, loadMore };
}

/**
 * Credits Wallet — `/credits` (`32-credits`).
 *
 * Matches `_design/mockup/32-credits.html` and `_design/SCREENS-V2.md` §32:
 * - Wide 2-column layout (`1.15fr` action-price table + `0.85fr` transaction history & held-credit card).
 * - Hero balance card shows only backend-backed fields (`availableBalance`, `reservedBalance`, `status`)
 *   and links to `/rewards` to earn more credits — no invented expiry date or non-existent top-up flow.
 * - Every action row shows its readable label plus internal `actionCode` in mono so costs are auditable,
 *   and distinguishes `DISABLED` (unavailable), `OBSERVE` (not yet charged), free (`0`), and paid actions.
 */
export default function CreditsPage() {
    const { t } = useTranslation();
    useSetPageHeaderSubtitle(t('credits.subtitle'));

    const balanceLoader = useCallback(() => creditApi.getBalance().then(unwrapData), []);
    const costsLoader = useCallback(() => creditApi.getCosts().then(unwrapData), []);

    const balance = useAsyncData(balanceLoader, 'credits-balance');
    const costs = useAsyncData(costsLoader, 'credits-costs');
    const transactions = useTransactionsFeed();

    const orderedCosts = useMemo(() => {
        const rows = costs.data ?? [];
        const paid = [];
        const free = [];
        const disabled = [];
        for (const row of rows) {
            if (row.mode === CREDIT_MODES.DISABLED) disabled.push(row);
            else if (Number(row.cost) > 0) paid.push(row);
            else free.push(row);
        }
        return { rows: [...paid, ...free, ...disabled], disabledCount: disabled.length };
    }, [costs.data]);

    const reloadAll = () => {
        balance.reload();
        costs.reload();
        transactions.reload();
    };

    const availableBalance = balance.data?.availableBalance;
    const reservedBalance = Number(balance.data?.reservedBalance ?? 0);
    const isFrozen = balance.data?.status === WALLET_STATUSES.FROZEN;

    return (
        <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
            <AsyncBoundary
                loading={balance.loading && costs.loading}
                error={balance.error ?? costs.error}
                onRetry={reloadAll}
                skeleton={
                    <div className="flex flex-col gap-4">
                        <SkeletonCard lines={2} />
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                            <SkeletonCard lines={6} />
                            <div className="flex flex-col gap-4">
                                <SkeletonCard lines={5} />
                                <SkeletonCard lines={2} />
                            </div>
                        </div>
                    </div>
                }
                isEmpty={false}
            >
                {/* --- Hero balance ------------------------------------------ */}
                <Card as="section" level="edge" radius="hero" padding="xl">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0">
                            <span className="t-micro muted block">{t('credits.balanceLabel')}</span>
                            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-2">
                                <span className="font-mono text-4xl font-bold leading-none tabular-nums text-[var(--teal)] sm:text-5xl">
                                    {availableBalance != null ? formatCreditNumber(availableBalance) : '—'}
                                </span>
                                <span className="t-body muted">{t('credits.unit')}</span>
                                {reservedBalance > 0 ? (
                                    <Chip tone="amber" icon={Lock}>
                                        {t('credits.reserved', { count: formatCreditNumber(reservedBalance) })}
                                    </Chip>
                                ) : null}
                                {isFrozen ? (
                                    <Chip tone="wrong" icon={Lock}>
                                        {t('credits.frozen')}
                                    </Chip>
                                ) : null}
                            </div>
                        </div>

                        <ButtonLink to="/rewards" variant="primary" className="w-full sm:w-auto">
                            <Gift size={16} aria-hidden="true" />
                            {t('credits.earnMore')}
                        </ButtonLink>
                    </div>
                </Card>

                {/* --- Two-column body: Action costs | History + Held note --- */}
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                    {/* Left: Action costs */}
                    <Card as="section" level="edge" padding="lg">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="t-h3">{t('credits.costsTitle')}</h2>
                            {orderedCosts.disabledCount > 0 ? (
                                <Chip tone="neutral">
                                    {t('credits.someUnavailable', { count: orderedCosts.disabledCount })}
                                </Chip>
                            ) : null}
                        </div>

                        <ul className="mt-2.5 flex flex-col">
                            {orderedCosts.rows.map((row) => {
                                const disabled = row.mode === CREDIT_MODES.DISABLED;
                                const observed = row.mode === CREDIT_MODES.OBSERVE;
                                const cost = Number(row.cost ?? 0);
                                const label = CREDIT_ACTION_LABEL_KEYS[row.actionCode]
                                    ? t(CREDIT_ACTION_LABEL_KEYS[row.actionCode])
                                    : row.actionCode;

                                return (
                                    <li
                                        key={row.actionCode}
                                        className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border)] py-3 last:border-b-0 last:pb-0"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <strong
                                                className={
                                                    't-label block ' +
                                                    (disabled ? 'text-[var(--ink-muted)]' : 'text-[var(--ink)]')
                                                }
                                            >
                                                {label}
                                            </strong>
                                            <span className="t-micro muted font-mono block break-all">
                                                {row.actionCode}
                                            </span>
                                            {observed ? (
                                                <span className="t-micro muted mt-0.5 block">
                                                    {t('credits.observeNote')}
                                                </span>
                                            ) : null}
                                        </div>

                                        <div className="shrink-0">
                                            {disabled ? (
                                                <Chip tone="neutral">{t('credits.unavailable')}</Chip>
                                            ) : cost > 0 ? (
                                                <Chip tone="teal" icon={Coins} className="font-mono tabular-nums">
                                                    {formatCreditNumber(cost)}
                                                </Chip>
                                            ) : (
                                                <Chip tone="correct" icon={Check}>
                                                    {t('credits.free')}
                                                </Chip>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>

                        <div className="mt-4 flex items-start gap-3 rounded-[var(--r-control)] border-2 border-[var(--correct)] bg-[var(--correct-soft)] px-3.5 py-3 shadow-[0_var(--edge)_0_0_var(--correct)]">
                            <Check size={20} className="mt-0.5 shrink-0 text-[var(--correct)]" aria-hidden="true" />
                            <p className="t-micro text-[var(--ink)]">
                                {t('credits.freeSurfaceLead')}{' '}
                                <strong>{t('credits.freeSurfaceStrong')}</strong>
                                {t('credits.freeSurfaceTail')}
                            </p>
                        </div>
                    </Card>

                    {/* Right: Transaction history + Held credit explainer */}
                    <div className="flex flex-col gap-4">
                        <Card as="section" level="edge" padding="lg">
                            <h2 className="t-h3">{t('credits.transactionsTitle')}</h2>

                            <AsyncBoundary
                                loading={transactions.loading}
                                error={transactions.error}
                                isEmpty={!transactions.loading && !transactions.error && transactions.items.length === 0}
                                onRetry={transactions.reload}
                                skeleton={<SkeletonCard lines={3} className="mt-3" />}
                                emptyTitle={t('credits.noTransactionsTitle')}
                                emptyBody={t('credits.noTransactionsBody')}
                            >
                                <ul className="mt-2.5 flex flex-col">
                                    {transactions.items.map((tx) => {
                                        const label = resolveCreditTransactionLabel(tx, t);
                                        const { text: signedAmount, positive } = formatCreditTransactionAmount(tx);
                                        const when = formatDateTime(tx.createdAt) ?? '—';
                                        const afterLabel =
                                            tx.availableBalanceAfter != null
                                                ? t('credits.balanceAfter', {
                                                      count: formatCreditNumber(tx.availableBalanceAfter),
                                                  })
                                                : undefined;

                                        return (
                                            <li
                                                key={tx.id}
                                                className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border)] py-2.5 last:border-b-0 last:pb-0"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <strong className="t-label block truncate text-[var(--ink)]">
                                                        {label}
                                                    </strong>
                                                    <span className="t-micro muted block">{when}</span>
                                                </div>
                                                <span
                                                    title={afterLabel}
                                                    aria-label={afterLabel ? `${signedAmount} (${afterLabel})` : signedAmount}
                                                    className={
                                                        'shrink-0 font-mono text-sm font-bold tabular-nums ' +
                                                        (positive ? 'text-[var(--correct)]' : 'text-[var(--ink-soft)]')
                                                    }
                                                >
                                                    {signedAmount}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>

                                {transactions.hasMore ? (
                                    <div className="mt-3 flex justify-center">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            disabled={transactions.loadingMore}
                                            onClick={transactions.loadMore}
                                        >
                                            {t('credits.loadMore', {
                                                shown: transactions.items.length,
                                                total: transactions.totalElements,
                                            })}
                                        </Button>
                                    </div>
                                ) : null}
                            </AsyncBoundary>
                        </Card>

                        <Card as="section" level="flat" padding="lg">
                            <h2 className="t-h3">{t('credits.holdTitle')}</h2>
                            <p className="t-micro soft mt-1.5">{t('credits.holdBody')}</p>
                        </Card>
                    </div>
                </div>
            </AsyncBoundary>
        </div>
    );
}
