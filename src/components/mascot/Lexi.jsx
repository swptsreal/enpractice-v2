import { useState, useRef, useEffect } from 'react';
import { cn } from '../../lib/cn';
import { LEXI_MOODS, LEXI_SIZES } from './lexiMoods';

/**
 * Lexi — the authored illustration set, mapped onto product states.
 *
 * Supports smooth opacity transitions on mood swaps and an optional
 * interactive tap-to-hop micro-delight on greeting/path surfaces.
 */
export function Lexi({
    mood = 'idle',
    size = 'md',
    label = null,
    eager = false,
    interactive = false,
    onTap = null,
    tapLabel = null,
    className,
}) {
    const [hopping, setHopping] = useState(false);
    const timerRef = useRef(null);

    useEffect(
        () => () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        },
        []
    );

    const entry = LEXI_MOODS[mood] ?? LEXI_MOODS.idle;
    const token = LEXI_SIZES[size] ?? LEXI_SIZES.md;
    const height = Math.round((token.w * entry.h) / entry.w);

    const img = (
        <img
            src={`/lexi/${entry.file}.webp`}
            alt={interactive ? '' : (label ?? '')}
            aria-hidden={interactive || !label ? 'true' : undefined}
            data-mood={mood}
            width={token.w}
            height={height}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
            className={cn(
                token.box,
                'shrink-0 origin-bottom object-contain object-bottom transition-opacity duration-[var(--m-fast)] select-none',
                hopping ? 'lexi lexi-tap-hop' : `lexi lexi--${mood}`,
                !interactive && className
            )}
        />
    );

    if (!interactive && !onTap) {
        return img;
    }

    const handleClick = () => {
        setHopping(false);
        requestAnimationFrame(() => setHopping(true));
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setHopping(false), 680);
        if (typeof onTap === 'function') onTap();
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            aria-label={tapLabel ?? label ?? 'Lexi'}
            className={cn(
                'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-card)] bg-transparent p-0 border-0',
                'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]',
                className
            )}
        >
            {img}
        </button>
    );
}
