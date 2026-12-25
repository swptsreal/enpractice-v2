import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';

/**
 * The live speech-recognition popover shown above the composer while recording.
 * It is full-width (same as the composer), sits in the suggestion strip's place, and
 * keeps only two lines visible while auto-scrolling to the newest recognised words.
 */
export function RecordingTranscriptPopover({ label, text, ariaLabel, className }) {
    const textRef = useRef(null);

    useEffect(() => {
        const node = textRef.current;
        if (node) node.scrollTop = node.scrollHeight;
    }, [text]);

    return (
        <div
            role="status"
            aria-live="polite"
            aria-label={ariaLabel}
            className={cn(
                'w-full min-w-0 shrink-0 rounded-[var(--r-card)] border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-[0_4px_0_0_var(--border)]',
                className
            )}
        >
            <span className="t-micro muted flex items-center gap-1.5">
                <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-[var(--wrong)]"
                />
                {label}
            </span>
            {text ? (
                <p
                    ref={textRef}
                    className="t-body mt-1 max-h-[3.25rem] overflow-y-auto break-words whitespace-pre-line"
                >
                    {text}
                </p>
            ) : null}
        </div>
    );
}

export default RecordingTranscriptPopover;
