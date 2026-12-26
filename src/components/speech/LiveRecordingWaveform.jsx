import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';

const BAR_COUNT = 24;

/**
 * A live recording meter inside the composer: the bars follow the microphone's real
 * frequency data via a Web Audio AnalyserNode, instead of a decorative animation.
 * The heights are written directly on the DOM nodes in a requestAnimationFrame loop so
 * the chat screen does not re-render dozens of times per second.
 */
export function LiveRecordingWaveform({ stream, label, className }) {
    const barsRef = useRef([]);

    useEffect(() => {
        if (!stream) return undefined;
        const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextCtor) return undefined;

        let context;
        let source;
        try {
            context = new AudioContextCtor();
            source = context.createMediaStreamSource(stream);
            const analyser = context.createAnalyser();
            analyser.fftSize = 64;
            analyser.smoothingTimeConstant = 0.72;
            source.connect(analyser);

            const data = new Uint8Array(analyser.frequencyBinCount);
            let frame = null;
            let active = true;

            const draw = () => {
                if (!active) return;
                analyser.getByteFrequencyData(data);
                const bars = barsRef.current;
                for (let index = 0; index < BAR_COUNT; index += 1) {
                    const bar = bars[index];
                    if (!bar) continue;
                    const bin = Math.min(
                        data.length - 1,
                        Math.floor((index / BAR_COUNT) * data.length)
                    );
                    const level = data[bin] / 255;
                    bar.style.height = `${Math.max(8, Math.round(level * 100))}%`;
                }
                frame = requestAnimationFrame(draw);
            };

            context.resume?.().catch?.(() => {});
            frame = requestAnimationFrame(draw);

            return () => {
                active = false;
                if (frame) cancelAnimationFrame(frame);
                try {
                    source.disconnect();
                } catch {
                    /* already disconnected */
                }
                try {
                    context.close?.();
                } catch {
                    /* already closed */
                }
            };
        } catch {
            try {
                source?.disconnect();
            } catch {
                /* ignore */
            }
            try {
                context?.close?.();
            } catch {
                /* ignore */
            }
            return undefined;
        }
    }, [stream]);

    return (
        <div
            role="img"
            aria-label={label}
            className={cn(
                'flex h-9 min-w-0 flex-1 items-center justify-center gap-[3px] px-1.5',
                className
            )}
        >
            {Array.from({ length: BAR_COUNT }, (_, index) => (
                <span
                    key={index}
                    ref={(node) => {
                        barsRef.current[index] = node;
                    }}
                    aria-hidden="true"
                    className="min-h-1 w-[3px] rounded-full bg-[var(--teal)]"
                    style={{ height: '12%' }}
                />
            ))}
        </div>
    );
}

export default LiveRecordingWaveform;
