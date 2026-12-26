import { useState } from 'react';
import { Award, Coins, Gift, Package, Shield, Sparkles } from 'lucide-react';
import { cn } from '../../lib/cn';

const SIZE_MAP = {
    sm: { box: 'size-10 rounded-[var(--r-sm)]', px: 40, icon: 18 },
    md: { box: 'size-11 rounded-[var(--r-sm)]', px: 44, icon: 20 },
    lg: { box: 'size-16 rounded-[var(--r-card)]', px: 64, icon: 28 },
    xl: { box: 'size-20 rounded-[var(--r-card)]', px: 80, icon: 32 },
};

function PlaceholderIcon({ type, size }) {
    if (type === 'AVATAR_FRAME') return <Shield size={size} aria-hidden="true" />;
    if (type === 'TITLE') return <Sparkles size={size} aria-hidden="true" />;
    if (type === 'BADGE') return <Award size={size} aria-hidden="true" />;
    if (type === 'CREDIT_PACK') return <Coins size={size} aria-hidden="true" />;
    if (type === 'REWARD_CARD') return <Gift size={size} aria-hidden="true" />;
    return <Package size={size} aria-hidden="true" />;
}

/**
 * Renders an inventory/reward item's `assetUrl`, falling back cleanly to a type-matched
 * Lucide icon if `assetUrl` is missing or fails to load (e.g. unreachable CDN in dev).
 */
export function RewardItemArt({ src, type, size = 'lg', tone = 'teal', className }) {
    const [failedSrc, setFailedSrc] = useState(null);
    const spec = SIZE_MAP[size] ?? SIZE_MAP.lg;
    const validSrc = typeof src === 'string' && src.trim() && failedSrc !== src ? src : null;

    if (validSrc) {
        return (
            <img
                src={validSrc}
                alt=""
                width={spec.px}
                height={spec.px}
                loading="lazy"
                decoding="async"
                onError={() => setFailedSrc(validSrc)}
                className={cn(spec.box, 'shrink-0 object-cover', className)}
            />
        );
    }

    const toneClass =
        tone === 'amber'
            ? 'bg-[var(--amber-soft)] text-[var(--attention)]'
            : tone === 'correct'
              ? 'bg-[var(--correct-soft)] text-[var(--correct)]'
              : tone === 'surface'
                ? 'bg-[var(--surface)] text-[var(--teal)]'
                : 'bg-[var(--surface-alt)] text-[var(--teal)]';

    return (
        <span
            aria-hidden="true"
            className={cn(spec.box, 'grid shrink-0 place-items-center', toneClass, className)}
        >
            <PlaceholderIcon type={type} size={spec.icon} />
        </span>
    );
}
