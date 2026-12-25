import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Clock, Coins, ExternalLink, Gift, Lock, Sparkles, Target, X } from 'lucide-react';
import { Button, ButtonLink } from '../../components/ui/Button';
import { RowBox } from '../../components/ui/Card';
import { Chip, ProgressBar } from '../../components/ui/Primitives';
import { formatDate } from '../../lib/datetime';
import { formatNumber } from '../../utils/profile';
import { RewardItemArt } from './RewardItemArt';
import {
    MILESTONE_STATE_LABEL_KEYS,
    creditPackMetadata,
    inventoryGrantSourceLabelKey,
    inventoryRarityLabelKey,
    inventoryTypeLabelKey,
    inventoryUseEffect,
    missionActionRoute,
    missionCondition,
    missionHasInventoryReward,
    missionInventoryPreview,
    missionRepeatLabelKey,
    missionRewardDefinitions,
    missionTriggerLabelKey,
} from '../../features/gamification/useGamification';

function ModalFrame({ title, badge = null, onClose, children }) {
    const { t } = useTranslation();

    useEffect(() => {
        function onKeyDown(e) {
            if (e.key === 'Escape') onClose();
        }
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(12_22_27/0.45)] p-4"
            role="presentation"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="w-full max-w-md rounded-[var(--r-card)] border-2 border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[0_6px_0_-2px_var(--border),0_16px_32px_-18px_rgb(20_35_43/0.38)]"
            >
                <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h2 className="t-h3 text-[var(--ink)]">{title}</h2>
                        {badge}
                    </div>
                    <button
                        type="button"
                        aria-label={t('rewards.rewardModal.close')}
                        onClick={onClose}
                        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-[var(--r-sm)] text-[var(--ink-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

/**
 * Milestone detail popup opened by clicking ANY node on `XpMilestoneTrack`.
 */
export function MilestoneDetailModal({
    node,
    totalXp = 0,
    claiming = false,
    claimError = null,
    justGrantedItems = [],
    equippingId = null,
    onClaim,
    onEquip,
    onViewInventory,
    onClose,
}) {
    const { t } = useTranslation();
    if (!node) return null;

    const { milestone, state, requiredXp, remainingXp, pct, rewardItems } = node;
    const isJustClaimed = justGrantedItems.length > 0;
    const effectiveState = isJustClaimed ? 'claimed' : state;

    const badgeTone =
        effectiveState === 'claimable'
            ? 'amber'
            : effectiveState === 'claimed'
              ? 'correct'
              : effectiveState === 'active'
                ? 'teal'
                : 'neutral';
    const badgeIcon =
        effectiveState === 'claimed'
            ? Check
            : effectiveState === 'claimable'
              ? Sparkles
              : effectiveState === 'active'
                ? Target
                : Lock;

    const title = t('rewards.milestones.modalTitle', { xp: formatNumber(requiredXp) });
    const primaryGranted = justGrantedItems[0] ?? null;
    const canEquipGranted =
        Boolean(primaryGranted?.id) && primaryGranted?.item?.usageType !== 'CONSUMABLE';

    return (
        <ModalFrame
            title={title}
            badge={
                <Chip tone={badgeTone} icon={badgeIcon}>
                    {t(MILESTONE_STATE_LABEL_KEYS[effectiveState])}
                </Chip>
            }
            onClose={onClose}
        >
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="t-micro t-mono muted">
                            {formatNumber(totalXp)} / {formatNumber(requiredXp)} XP
                        </span>
                        <span className="t-micro t-mono muted">{isJustClaimed ? 100 : pct}%</span>
                    </div>
                    <ProgressBar
                        value={isJustClaimed ? 100 : pct}
                        thin
                        tone={effectiveState === 'claimable' ? 'amber' : 'teal'}
                        label={t('rewards.milestones.progressAria', {
                            name: title,
                            current: Math.min(totalXp, requiredXp),
                            target: requiredXp,
                        })}
                    />
                    <p className="t-micro muted">
                        {isJustClaimed
                            ? t('rewards.milestones.justClaimed')
                            : effectiveState === 'claimed'
                              ? t('rewards.milestones.claimedNote')
                              : effectiveState === 'claimable'
                                ? t('rewards.milestones.readyNote')
                                : t('rewards.milestones.remainingXp', {
                                      count: formatNumber(remainingXp),
                                  })}
                    </p>
                </div>

                {claimError ? (
                    <p role="alert" className="t-micro font-semibold text-[var(--wrong)]">
                        {t('rewards.errors.claimMilestone')}
                    </p>
                ) : null}

                <div className="flex flex-col gap-2">
                    <h3 className="t-label text-[var(--ink)]">
                        {t('rewards.milestones.itemsHeading')}
                    </h3>
                    {rewardItems.length > 0 ? (
                        <ul className="flex max-h-60 flex-col gap-2 overflow-y-auto">
                            {rewardItems.map((item, idx) => {
                                const typeKey = inventoryTypeLabelKey(item.type);
                                const rarityKey = inventoryRarityLabelKey(item.rarity);
                                const meta = [
                                    typeKey ? t(typeKey) : null,
                                    rarityKey ? t(rarityKey) : null,
                                ]
                                    .filter(Boolean)
                                    .join(' · ');

                                return (
                                    <li key={item.id ?? item.code ?? idx}>
                                        <RowBox center>
                                            <RewardItemArt
                                                src={item.assetUrl}
                                                type={item.type}
                                                size="md"
                                                tone="surface"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <span className="t-label block text-[var(--ink)]">
                                                    {item.name ?? item.code ?? '—'}
                                                </span>
                                                {meta ? (
                                                    <span className="t-micro muted block">{meta}</span>
                                                ) : null}
                                                {item.description ? (
                                                    <span className="t-micro soft mt-0.5 block">
                                                        {item.description}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </RowBox>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <RowBox center>
                            <Gift size={18} className="shrink-0 text-[var(--teal)]" aria-hidden="true" />
                            <span className="t-label">{milestone.code}</span>
                        </RowBox>
                    )}
                </div>

                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                    {isJustClaimed ? (
                        <>
                            {canEquipGranted && onEquip ? (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    block
                                    disabled={equippingId === primaryGranted.id}
                                    onClick={() => onEquip(primaryGranted)}
                                >
                                    {t('rewards.rewardModal.equipNow')}
                                </Button>
                            ) : null}
                            {onViewInventory ? (
                                <Button variant="ghost" size="sm" block onClick={onViewInventory}>
                                    {t('rewards.rewardModal.viewInventory')}
                                </Button>
                            ) : null}
                        </>
                    ) : effectiveState === 'claimable' ? (
                        <>
                            <Button
                                variant="reward"
                                size="sm"
                                block
                                disabled={claiming}
                                onClick={() => onClaim?.(milestone.code)}
                            >
                                {t('rewards.milestones.claim')}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={onClose}>
                                {t('rewards.rewardModal.close')}
                            </Button>
                        </>
                    ) : effectiveState === 'claimed' ? (
                        <>
                            {onViewInventory ? (
                                <Button variant="primary" size="sm" block onClick={onViewInventory}>
                                    {t('rewards.milestones.viewInventory')}
                                </Button>
                            ) : null}
                            <Button variant="ghost" size="sm" onClick={onClose}>
                                {t('rewards.rewardModal.close')}
                            </Button>
                        </>
                    ) : (
                        <Button variant="ghost" size="sm" block onClick={onClose}>
                            {t('rewards.rewardModal.close')}
                        </Button>
                    )}
                </div>
            </div>
        </ModalFrame>
    );
}

/**
 * Mission detail popup opened when tapping a mission card header or reward preview.
 * Keeps card faces minimal/icon-first while making every detail inspectable on demand.
 */
export function MissionDetailModal({ mission, onViewInventory, onClose }) {
    const { t } = useTranslation();
    if (!mission) return null;

    const isClaimed = mission.status === 'CLAIMED';
    const triggerKey = missionTriggerLabelKey(mission.trigger);
    const repeatKey = missionRepeatLabelKey(mission.repeatPolicy);
    const target = Number(mission.progress?.target ?? 0);
    const current = Number(mission.progress?.current ?? 0);
    const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    const condition = missionCondition(mission);
    const rewards = missionRewardDefinitions(mission);
    const hasItemReward = missionHasInventoryReward(mission);
    const actionRoute = missionActionRoute(mission.trigger);

    const conditionText =
        condition?.kind === 'ielts'
            ? condition.minBandScore != null
                ? t('rewards.missions.conditionBand', {
                      skill: condition.skill,
                      band: condition.minBandScore,
                  })
                : condition.skill
            : condition?.kind === 'text'
              ? condition.text
              : null;

    return (
        <ModalFrame
            title={mission.name ?? mission.code}
            badge={
                <Chip tone={isClaimed ? 'correct' : 'neutral'} icon={isClaimed ? Check : Clock}>
                    {isClaimed
                        ? t('rewards.missions.statuses.CLAIMED')
                        : t('rewards.missions.statuses.LOCKED')}
                </Chip>
            }
            onClose={onClose}
        >
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                    {triggerKey ? <Chip tone="teal">{t(triggerKey)}</Chip> : null}
                    {repeatKey ? <span className="t-micro muted">{t(repeatKey)}</span> : null}
                </div>

                {target > 0 ? (
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="t-micro muted">
                                {mission.progress?.label || `${current} / ${target}`}
                            </span>
                            <span className="t-micro t-mono muted">{pct}%</span>
                        </div>
                        <ProgressBar
                            value={pct}
                            thin
                            tone={isClaimed ? 'teal' : 'amber'}
                            label={t('rewards.progressAria', {
                                name: mission.name ?? mission.code,
                                current,
                                target,
                            })}
                        />
                    </div>
                ) : conditionText ? (
                    <p className="t-micro muted">
                        {t('rewards.missions.conditionLabel', { condition: conditionText })}
                    </p>
                ) : null}

                {rewards.length > 0 ? (
                    <div className="flex flex-col gap-2">
                        <h3 className="t-label text-[var(--ink)]">{t('rewards.missions.rewardItems')}</h3>
                        <ul className="flex flex-col gap-2">
                            {rewards.map((reward, idx) => {
                                if (reward.type === 'CREDIT') {
                                    return (
                                        <li key={`credit-${idx}`}>
                                            <RowBox center>
                                                <span
                                                    aria-hidden="true"
                                                    className="grid size-11 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--amber-soft)] text-[var(--attention)]"
                                                >
                                                    <Coins size={20} />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <span className="t-label block text-[var(--ink)]">
                                                        {t('rewards.missions.creditReward', {
                                                            count: reward.amount,
                                                        })}
                                                    </span>
                                                    {reward.expiryDays > 0 ? (
                                                        <span className="t-micro muted block">
                                                            {t('rewards.missions.creditExpiry', {
                                                                count: reward.expiryDays,
                                                            })}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </RowBox>
                                        </li>
                                    );
                                }

                                const preview = missionInventoryPreview(mission, reward);
                                return (
                                    <li key={`item-${reward.itemCode}-${idx}`}>
                                        <RowBox center>
                                            <RewardItemArt
                                                src={preview?.assetUrl}
                                                type={preview?.type ?? 'REWARD_CARD'}
                                                size="md"
                                                tone="surface"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <span className="t-label block text-[var(--ink)]">
                                                    {preview?.name ?? reward.itemCode}{' '}
                                                    <span className="t-mono muted">×{reward.quantity}</span>
                                                </span>
                                                {preview?.description ? (
                                                    <span className="t-micro soft mt-0.5 block">
                                                        {preview.description}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </RowBox>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ) : null}

                <p className="t-micro muted">
                    {isClaimed
                        ? mission.claimedAt
                            ? t('rewards.missions.claimedAt', { date: formatDate(mission.claimedAt) })
                            : t('rewards.missions.granted')
                        : t('rewards.missions.autoGrantNote')}
                </p>

                <div className="flex flex-col gap-2 sm:flex-row">
                    {isClaimed ? (
                        hasItemReward && onViewInventory ? (
                            <Button
                                variant="primary"
                                size="sm"
                                block
                                onClick={() => {
                                    onClose();
                                    onViewInventory();
                                }}
                            >
                                {t('rewards.missions.viewInventory')}
                            </Button>
                        ) : null
                    ) : (
                        <ButtonLink to={actionRoute} variant="primary" size="sm" block onClick={onClose}>
                            {t('rewards.missions.doNow')}
                        </ButtonLink>
                    )}
                    <Button variant="ghost" size="sm" block={!isClaimed || !hasItemReward} onClick={onClose}>
                        {t('rewards.rewardModal.close')}
                    </Button>
                </div>
            </div>
        </ModalFrame>
    );
}

/**
 * Inventory item detail popup opened when clicking an item's artwork or title.
 * Moves descriptions, rarity, grant source/date, and credit validity out of the 4-col grid tile.
 */
export function ItemDetailModal({
    entry,
    busy = false,
    onToggleEquip,
    onUse,
    onOpenInstructions,
    onClose,
}) {
    const { t } = useTranslation();
    if (!entry) return null;

    const item = entry.item ?? {};
    const typeKey = inventoryTypeLabelKey(item.type);
    const rarityKey = inventoryRarityLabelKey(item.rarity);
    const sourceKey = inventoryGrantSourceLabelKey(entry.grantSource);
    const creditMeta = creditPackMetadata(item);
    const useEffect = inventoryUseEffect(entry);
    const consumable = item.usageType === 'CONSUMABLE';

    const metaParts = [
        entry.grantedAt ? t('rewards.inventory.grantedOn', { date: formatDate(entry.grantedAt) }) : null,
        sourceKey ? t(sourceKey) : null,
    ].filter(Boolean);

    return (
        <ModalFrame
            title={item.name ?? item.code ?? '—'}
            badge={
                entry.equipped ? (
                    <Chip tone="teal" icon={Check}>
                        {t('rewards.inventory.equipped')}
                    </Chip>
                ) : entry.used ? (
                    <Chip tone="neutral" icon={Check}>
                        {t('rewards.inventory.used')}
                    </Chip>
                ) : null
            }
            onClose={onClose}
        >
            <div className="flex flex-col items-center gap-3 text-center">
                <RewardItemArt src={item.assetUrl} type={item.type} size="xl" />

                <div className="flex flex-wrap justify-center gap-1.5">
                    {typeKey ? <Chip tone="neutral">{t(typeKey)}</Chip> : null}
                    {rarityKey ? <Chip tone="teal">{t(rarityKey)}</Chip> : null}
                </div>

                {creditMeta ? (
                    <p className="t-label text-[var(--attention)]">
                        {t('rewards.inventory.creditPackMeta', {
                            amount: creditMeta.creditAmount,
                            days: creditMeta.expiryDays,
                        })}
                    </p>
                ) : null}

                {item.description ? <p className="t-body soft">{item.description}</p> : null}

                {metaParts.length > 0 ? <p className="t-micro muted">{metaParts.join(' · ')}</p> : null}

                {entry.used && entry.usedAt ? (
                    <p className="t-micro muted">
                        {t('rewards.inventory.usedAt', { date: formatDate(entry.usedAt) })}
                    </p>
                ) : null}

                <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row">
                    {consumable ? (
                        entry.used ? (
                            useEffect && onOpenInstructions ? (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    block
                                    onClick={() => {
                                        onClose();
                                        onOpenInstructions(entry);
                                    }}
                                >
                                    {t('rewards.inventory.viewInstructions')}
                                </Button>
                            ) : null
                        ) : (
                            <Button
                                variant="reward"
                                size="sm"
                                block
                                disabled={busy}
                                onClick={() => onUse?.(entry)}
                            >
                                {t('rewards.inventory.use')}
                            </Button>
                        )
                    ) : (
                        <Button
                            variant={entry.equipped ? 'ghost' : 'primary'}
                            size="sm"
                            block
                            disabled={busy}
                            onClick={() => onToggleEquip?.(entry)}
                        >
                            {entry.equipped
                                ? t('rewards.inventory.unequip')
                                : t('rewards.inventory.equip')}
                        </Button>
                    )}
                    <Button variant="ghost" size="sm" block={consumable && entry.used && !useEffect} onClick={onClose}>
                        {t('rewards.rewardModal.close')}
                    </Button>
                </div>
            </div>
        </ModalFrame>
    );
}

/**
 * Shown after using a consumable item (`CREDIT_PACK` or item with `metadata.useEffect`),
 * or when reopening redemption instructions on an already-used item.
 */
export function ItemUsedModal({ entry, onClose }) {
    const { t } = useTranslation();
    if (!entry) return null;

    const item = entry.item ?? {};
    const creditMeta = creditPackMetadata(item);
    const effect = inventoryUseEffect(entry);
    const title = effect?.title || t('rewards.useEffect.title');
    const previewImg = effect?.imageUrl || item.assetUrl;

    return (
        <ModalFrame title={title} onClose={onClose}>
            <div className="flex flex-col items-center gap-3 text-center">
                <RewardItemArt src={previewImg} type={item.type} size="xl" tone="correct" />

                <h3 className="t-h3 text-[var(--ink)]">{item.name ?? item.code ?? '—'}</h3>

                {creditMeta ? (
                    <p className="t-body font-semibold text-[var(--attention)]">
                        {t('rewards.useEffect.creditAdded', {
                            amount: creditMeta.creditAmount,
                            days: creditMeta.expiryDays,
                        })}
                    </p>
                ) : null}

                {effect?.description ? (
                    <p className="t-body soft">{effect.description}</p>
                ) : !creditMeta && item.description ? (
                    <p className="t-body soft">{item.description}</p>
                ) : null}

                {Array.isArray(effect?.instructions) && effect.instructions.length > 0 ? (
                    <RowBox className="w-full flex-col gap-2 text-left">
                        <strong className="t-label text-[var(--ink)]">
                            {t('rewards.useEffect.instructions')}
                        </strong>
                        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-[var(--ink-soft)]">
                            {effect.instructions.map((step, idx) => (
                                <li key={`${idx}-${step}`}>{step}</li>
                            ))}
                        </ol>
                    </RowBox>
                ) : null}

                <div className="mt-3 flex w-full flex-col gap-2 sm:flex-row">
                    {creditMeta ? (
                        <ButtonLink to="/credits" variant="primary" size="sm" block onClick={onClose}>
                            {t('rewards.useEffect.viewCredits')}
                        </ButtonLink>
                    ) : null}
                    {effect?.ctaUrl ? (
                        <a
                            href={effect.ctaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--r-sm)] border-2 border-transparent bg-[var(--teal)] px-3.5 text-sm font-extrabold text-[var(--on-teal)] shadow-[0_4px_0_0_var(--teal-strong)]"
                        >
                            {effect.ctaLabel || t('rewards.useEffect.cta')}
                            <ExternalLink size={14} aria-hidden="true" />
                        </a>
                    ) : null}
                    <Button variant="ghost" size="sm" block onClick={onClose}>
                        {t('rewards.useEffect.close')}
                    </Button>
                </div>
            </div>
        </ModalFrame>
    );
}
