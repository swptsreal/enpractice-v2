import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Coins, Search, X } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { Chip, SkeletonCard } from '../../components/ui/Primitives';
import { Select } from '../../components/ui/Select';
import CreditContext from '../../contexts/CreditContextCore';
import { cn } from '../../lib/cn';
import { ItemDetailModal, ItemUsedModal } from './RewardsModals';
import { RewardItemArt } from './RewardItemArt';
import {
    creditPackMetadata,
    inventoryTypeLabelKey,
    inventoryUseEffect,
    useInventoryActions,
    useInventoryFeed,
} from '../../features/gamification/useGamification';

const TYPE_FILTERS = [
    { value: 'ALL', key: 'rewards.inventory.filters.ALL' },
    { value: 'AVATAR_FRAME', key: 'rewards.inventory.filters.AVATAR_FRAME' },
    { value: 'TITLE', key: 'rewards.inventory.filters.TITLE' },
    { value: 'BADGE', key: 'rewards.inventory.filters.BADGE' },
    { value: 'CREDIT_PACK', key: 'rewards.inventory.filters.CREDIT_PACK' },
    { value: 'REWARD_CARD', key: 'rewards.inventory.filters.REWARD_CARD' },
    { value: 'OTHER', key: 'rewards.inventory.filters.OTHER' },
];

/**
 * Tab 3 of Rewards (`/rewards`) — Kho vật phẩm (artwork / icon / action first, minimal text).
 *
 * Matches `_design/mockup/31-rewards.html` and `_design/SCREENS-V2.md` §31:
 *  - Tile face shows only: short type label + compact corner status/credit badge, prominent
 *    72px artwork, 1-line item name, and 1 primary action button.
 *  - Tapping the artwork or title opens `ItemDetailModal` with full description, rarity,
 *    grant source/date, and credit validity.
 */
export default function RewardsInventory() {
    const { t } = useTranslation();
    const creditCtx = useContext(CreditContext);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [usageFilter, setUsageFilter] = useState('ALL');
    const [sort, setSort] = useState('NEWEST');
    const [detailEntryId, setDetailEntryId] = useState(null);
    const [usedModalEntry, setUsedModalEntry] = useState(null);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const inventory = useInventoryFeed({
        size: 8,
        inventoryItemType: typeFilter === 'ALL' ? undefined : typeFilter,
        used: usageFilter === 'ALL' ? undefined : usageFilter === 'USED',
        name: debouncedSearch || undefined,
        sort,
    });

    const actions = useInventoryActions(inventory.reload, {
        onCreditPackUsed: () => creditCtx?.refreshBalance?.(),
    });

    const detailEntry = inventory.items.find((row) => row.id === detailEntryId) ?? null;

    const usageOptions = [
        { value: 'ALL', label: t('rewards.inventory.usageSelectAll') },
        { value: 'UNUSED', label: t('rewards.inventory.usageFilters.UNUSED') },
        { value: 'USED', label: t('rewards.inventory.usageFilters.USED') },
    ];

    const sortOptions = [
        { value: 'NEWEST', label: t('rewards.inventory.sort.NEWEST') },
        { value: 'NAME', label: t('rewards.inventory.sort.NAME') },
    ];

    async function handleUse(row) {
        const result = await actions.use(row);
        if (!result) return;
        setDetailEntryId(null);
        const nextEntry = typeof result === 'object' && result.item ? result : { ...row, used: true };
        setUsedModalEntry(nextEntry);
    }

    async function handleToggleEquip(row) {
        const ok = await actions.toggleEquip(row);
        if (ok && detailEntryId === row.id) {
            setDetailEntryId(null);
        }
    }

    return (
        <div
            id="rw-inv"
            role="tabpanel"
            aria-labelledby="rw-inv-tab"
            className="flex flex-col gap-4"
        >
            <div className="flex flex-wrap items-center gap-2">
                <h2 className="t-h2">{t('rewards.inventory.title')}</h2>
                <Chip tone="neutral" className="t-mono">
                    {inventory.totalElements}
                </Chip>
            </div>

            {/* Search + paired Selects (50/50 on mobile, inline on desktop) */}
            <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[200px] flex-1">
                    <label htmlFor="rw-inv-search" className="sr-only">
                        {t('rewards.inventory.searchLabel')}
                    </label>
                    <Search
                        size={16}
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
                    />
                    <input
                        id="rw-inv-search"
                        type="text"
                        inputMode="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder={t('rewards.inventory.shortSearchPlaceholder')}
                        className="min-h-11 w-full rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] py-2 pr-10 pl-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--teal)] focus:outline-3 focus:outline-offset-2 focus:outline-[var(--teal)]"
                    />
                    {searchInput ? (
                        <button
                            type="button"
                            aria-label={t('rewards.inventory.clearSearch')}
                            onClick={() => setSearchInput('')}
                            className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-[var(--r-sm)] text-[var(--ink-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]"
                        >
                            <X size={15} aria-hidden="true" />
                        </button>
                    ) : null}
                </div>

                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0">
                    <Select
                        value={usageFilter}
                        onChange={setUsageFilter}
                        options={usageOptions}
                        ariaLabel={t('rewards.inventory.usageFilterLabel')}
                        size="md"
                        block
                        className="sm:w-auto sm:min-w-[168px]"
                    />
                    <Select
                        value={sort}
                        onChange={setSort}
                        options={sortOptions}
                        ariaLabel={t('rewards.inventory.sortLabel')}
                        size="md"
                        align="right"
                        block
                        className="sm:w-auto sm:min-w-[140px]"
                    />
                </div>
            </div>

            {/* 1-row horizontal scrollable type pill rail (never stacks into multiple rows) */}
            <div
                className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                role="group"
                aria-label={t('rewards.inventory.filtersLabel')}
            >
                {TYPE_FILTERS.map(({ value, key }) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={typeFilter === value}
                        onClick={() => setTypeFilter(value)}
                        className={cn(
                            'min-h-11 shrink-0 cursor-pointer rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold whitespace-nowrap',
                            typeFilter === value
                                ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]'
                                : 'border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-soft)]'
                        )}
                    >
                        {t(key)}
                    </button>
                ))}
            </div>

            <AsyncBoundary
                loading={inventory.loading}
                error={inventory.error}
                isEmpty={!inventory.loading && !inventory.error && inventory.items.length === 0}
                onRetry={inventory.reload}
                skeleton={
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {Array.from({ length: 4 }, (_, i) => (
                            <SkeletonCard key={i} lines={2} />
                        ))}
                    </div>
                }
                emptyTitle={t('rewards.inventory.empty')}
                emptyBody={t('rewards.inventory.emptyBody')}
                emptyMood="sleepy"
            >
                <div className="flex flex-col gap-4">
                    {actions.actionError ? (
                        <p role="alert" className="t-micro font-semibold text-[var(--wrong)]">
                            {t('common.error.generic')}
                        </p>
                    ) : null}

                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {inventory.items.map((row) => {
                            const item = row.item ?? {};
                            const itemName = item.name ?? item.code ?? '—';
                            const typeKey = inventoryTypeLabelKey(item.type);
                            const creditMeta = creditPackMetadata(item);
                            const useEffect = inventoryUseEffect(row);
                            const busy = actions.pendingId === row.id;
                            const consumable = item.usageType === 'CONSUMABLE';

                            return (
                                <li key={row.id}>
                                    <Card
                                        level="edge"
                                        padding="md"
                                        className="flex h-full flex-col items-center gap-3 text-center"
                                    >
                                        <div className="flex min-h-6 w-full items-center justify-between gap-2">
                                            <span className="t-micro muted truncate">
                                                {typeKey ? t(typeKey) : ''}
                                            </span>
                                            {row.equipped ? (
                                                <span
                                                    aria-label={t('rewards.inventory.equipped')}
                                                    className="inline-flex h-6 shrink-0 items-center justify-center rounded-[var(--r-chip)] bg-[var(--teal-soft)] px-2 text-[var(--teal)]"
                                                >
                                                    <Check size={13} aria-hidden="true" />
                                                </span>
                                            ) : creditMeta && !row.used ? (
                                                <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[var(--r-chip)] bg-[var(--amber-soft)] px-2 font-mono text-xs font-bold text-[var(--attention)]">
                                                    <Coins size={12} aria-hidden="true" />+{creditMeta.creditAmount}
                                                </span>
                                            ) : row.used ? (
                                                <span
                                                    aria-label={t('rewards.inventory.used')}
                                                    className="inline-flex h-6 shrink-0 items-center justify-center rounded-[var(--r-chip)] bg-[var(--surface-alt)] px-2 text-[var(--ink-muted)]"
                                                >
                                                    <Check size={13} aria-hidden="true" />
                                                </span>
                                            ) : null}
                                        </div>

                                        <button
                                            type="button"
                                            aria-haspopup="dialog"
                                            aria-label={t('rewards.inventory.inspectAria', { name: itemName })}
                                            onClick={() => setDetailEntryId(row.id)}
                                            className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-[var(--r-sm)] py-1 text-center focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
                                        >
                                            <RewardItemArt
                                                src={item.assetUrl}
                                                type={item.type}
                                                size="lg"
                                                className={cn(
                                                    'size-[72px]',
                                                    row.used && 'opacity-65'
                                                )}
                                            />
                                            <span className="t-label w-full truncate text-[var(--ink)]">
                                                {itemName}
                                            </span>
                                        </button>

                                        <div className="mt-auto w-full">
                                            {consumable ? (
                                                row.used ? (
                                                    useEffect ? (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            block
                                                            onClick={() => setUsedModalEntry(row)}
                                                        >
                                                            {t('rewards.inventory.shortInstructions')}
                                                        </Button>
                                                    ) : (
                                                        <span className="inline-flex min-h-10 items-center justify-center gap-1 text-xs font-bold text-[var(--ink-muted)]">
                                                            <Check size={13} aria-hidden="true" />
                                                            {t('rewards.inventory.used')}
                                                        </span>
                                                    )
                                                ) : (
                                                    <Button
                                                        variant="reward"
                                                        size="sm"
                                                        block
                                                        disabled={busy}
                                                        onClick={() => handleUse(row)}
                                                    >
                                                        {t('rewards.inventory.use')}
                                                    </Button>
                                                )
                                            ) : (
                                                <Button
                                                    variant={row.equipped ? 'ghost' : 'primary'}
                                                    size="sm"
                                                    block
                                                    disabled={busy}
                                                    onClick={() => handleToggleEquip(row)}
                                                >
                                                    {row.equipped
                                                        ? t('rewards.inventory.unequip')
                                                        : t('rewards.inventory.equip')}
                                                </Button>
                                            )}
                                        </div>
                                    </Card>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </AsyncBoundary>

            {inventory.hasMore ? (
                <div className="flex justify-center pt-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={inventory.loadingMore}
                        onClick={inventory.loadMore}
                    >
                        {t('rewards.inventory.loadMoreCount', {
                            shown: inventory.items.length,
                            total: inventory.totalElements,
                        })}
                    </Button>
                </div>
            ) : null}

            <p className="t-micro muted text-center">{t('rewards.noStreakFreeze')}</p>

            <ItemDetailModal
                entry={detailEntry}
                busy={actions.pendingId === detailEntry?.id}
                onToggleEquip={handleToggleEquip}
                onUse={handleUse}
                onOpenInstructions={(entry) => setUsedModalEntry(entry)}
                onClose={() => setDetailEntryId(null)}
            />

            <ItemUsedModal entry={usedModalEntry} onClose={() => setUsedModalEntry(null)} />
        </div>
    );
}
