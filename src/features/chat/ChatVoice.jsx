import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, Headphones, Mic, RefreshCw, Square } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Primitives';
import { cn } from '../../lib/cn';
import { useServerSpeechRecording } from '../../hooks/useServerSpeechRecording';
import { MAX_STREAM_TTS_CHARS, speakStreaming, stopSpeaking } from '../../utils/ttsHelper';
import { stripMarkdownForSpeech } from './chatSpeech';

/**
 * THE VOICE PAIR OF THE AI COACH: hearing Lexi, and speaking to her.
 *
 * Both live here, in one file, because the full page (`/ai-chat`) and the floating panel render
 * the SAME conversation and must not drift — an affordance that exists in one of the two would be
 * a difference nobody could explain. The two callers differ only in the class of the input
 * (`inputClassName`), which is sizing.
 *
 * TWO DECISIONS WORTH KNOWING:
 *
 *  1. **No autoplay.** Screen 24b reads a conversation question aloud the moment it appears,
 *     because that question is one sentence the learner must answer. A coach answer is a page of
 *     explanation, and starting to talk while someone is reading — or in a library — is not a
 *     favour. The answer waits for a press, and the button says it is playing.
 *  2. **The mic is present whenever the browser can record.** Transcription runs on the server,
 *     so Safari/Firefox get the same control as Chrome; a browser without `getUserMedia` gets no
 *     mic, because a control that cannot work and cannot be fixed from this screen is worse than
 *     no control. The input still does the whole job.
 */

/** Turn `seconds` into the `mm:ss` the recording chip shows. */
function clockOf(seconds) {
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

async function copyTextToClipboard(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
    }
    if (typeof document !== 'undefined') {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand?.('copy') ?? false;
        document.body.removeChild(textarea);
        return ok;
    }
    return false;
}

const ICON_ACT_CLASS =
    'inline-grid h-7 w-7 place-items-center rounded-[var(--r-sm)] border-0 bg-transparent p-0 text-[var(--ink-muted)] transition-colors duration-[120ms] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer';

/**
 * Compact icon-only action cluster under every finished Lexi answer (screen 36 & 36b):
 *   1. Copy   — copies the answer text and flashes a green checkmark for ~2s.
 *   2. Listen — shown only when plain text < 10,000 chars; tap again while playing to stop.
 *   3. Retry  — re-sends the nearest preceding user prompt (omitted on opening greeting).
 */
export const MessageActions = memo(function MessageActions({
    text,
    onRetry,
    retryDisabled = false,
    retryDisabledReason = null,
    className,
}) {
    const { t } = useTranslation();
    const [playing, setPlaying] = useState(false);
    const [copied, setCopied] = useState(false);
    const copyTimerRef = useRef(null);

    const rawText = String(text ?? '').trim();
    const plain = useMemo(() => stripMarkdownForSpeech(rawText), [rawText]);
    const canSpeak = Boolean(plain) && plain.length < MAX_STREAM_TTS_CHARS;
    const canRetry = typeof onRetry === 'function';

    useEffect(
        () => () => {
            stopSpeaking();
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        },
        []
    );

    if (!rawText) return null;

    async function handleCopy() {
        try {
            const ok = await copyTextToClipboard(rawText);
            if (!ok) return;
            setCopied(true);
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
            copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
        } catch {
            /* Clipboard denial is non-fatal: the answer stays selectable on screen. */
        }
    }

    async function handleListen() {
        if (playing) {
            stopSpeaking();
            setPlaying(false);
            return;
        }
        setPlaying(true);
        try {
            await speakStreaming(plain);
        } catch {
            /* A blocked autoplay or a failed synthesis is not a broken screen: the answer
               is on screen in full, and the button is the way to hear it. */
        } finally {
            setPlaying(false);
        }
    }

    const retryTitle =
        retryDisabled && retryDisabledReason ? retryDisabledReason : t('aiChat.retryAnswer');
    const retryAria =
        retryDisabled && retryDisabledReason
            ? `${t('aiChat.retryAnswer')} — ${retryDisabledReason}`
            : t('aiChat.retryAnswer');

    return (
        <div
            role="group"
            aria-label={t('aiChat.actionsLabel')}
            className={cn('mt-1.5 -ml-1 inline-flex items-center gap-0.5', className)}
        >
            <button
                type="button"
                aria-label={copied ? t('aiChat.copied') : t('aiChat.copy')}
                title={copied ? t('aiChat.copied') : t('aiChat.copy')}
                onClick={handleCopy}
                className={cn(ICON_ACT_CLASS, copied && 'text-[var(--correct)] hover:text-[var(--correct)]')}
            >
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            </button>

            {canSpeak ? (
                <button
                    type="button"
                    aria-label={playing ? t('aiChat.stopListening') : t('aiChat.listen')}
                    title={playing ? t('aiChat.stopListening') : t('aiChat.listen')}
                    aria-pressed={playing}
                    onClick={handleListen}
                    className={cn(
                        ICON_ACT_CLASS,
                        playing && 'bg-[var(--teal-soft)] text-[var(--teal)] hover:bg-[var(--teal-soft)] hover:text-[var(--teal)]'
                    )}
                >
                    {playing ? (
                        <Square size={13} aria-hidden="true" />
                    ) : (
                        <Headphones size={14} aria-hidden="true" />
                    )}
                </button>
            ) : null}

            {canRetry ? (
                <button
                    type="button"
                    aria-label={retryAria}
                    title={retryTitle}
                    disabled={retryDisabled}
                    onClick={onRetry}
                    className={ICON_ACT_CLASS}
                >
                    <RefreshCw size={14} aria-hidden="true" />
                </button>
            ) : null}

            <span className="sr-only" role="status" aria-live="polite">
                {copied ? t('aiChat.copied') : ''}
            </span>
        </div>
    );
});

/** Backwards-compatible alias kept for any caller referencing SpeakButton directly. */
export function SpeakButton({ text, className }) {
    return <MessageActions text={text} className={className} />;
}

/**
 * The composer's voice half: a mic button, or — while recording — the recording strip that
 * replaces the input, plus the input itself the rest of the time.
 */
export function ChatComposerField({
    value,
    onChange,
    maxLength,
    placeholder,
    label,
    inputClassName,
    inputRef,
}) {
    const { t } = useTranslation();
    const [voiceError, setVoiceError] = useState(null);
    const handleVoiceError = useCallback(
        (code) => {
            if (code === 'STT_QUOTA_EXCEEDED') {
                setVoiceError(t('aiChat.quotaExceeded'));
            } else if (
                code === 'MIC_PERMISSION_DENIED' ||
                code === 'MIC_NOT_FOUND' ||
                code === 'MIC_UNAVAILABLE' ||
                code === 'STT_UNSUPPORTED'
            ) {
                setVoiceError(t('aiChat.micDenied'));
            } else {
                setVoiceError(t('aiChat.transcribeFailed'));
            }
        },
        [t]
    );
    const {
        recording,
        transcribing,
        setTranscript,
        timer,
        sttSupported,
        startRecording,
        stopRecording,
    } = useServerSpeechRecording({ onError: handleVoiceError });

    /* A ref, not a dependency: `stopRecording` is a new function every render, and this effect must
       run exactly once, on unmount. Leaving the screen mid-recording would otherwise keep the
       microphone open. */
    const stopRef = useRef(stopRecording);
    useEffect(() => {
        stopRef.current = stopRecording;
    });
    useEffect(
        () => () => {
            stopRef.current?.();
            stopSpeaking();
        },
        []
    );

    const start = useCallback(() => {
        /* Lexi is silenced BEFORE the microphone opens, or her voice ends up inside the learner's
           question. */
        stopSpeaking();
        setVoiceError(null);
        setTranscript('');
        startRecording();
    }, [setTranscript, startRecording]);

    const stop = useCallback(async () => {
        const spoken = (await stopRecording()).trim();
        if (!spoken) return;
        /* THE TRANSCRIPT LANDS IN THE INPUT, it is not sent: speech recognition errs, and a
           question sent to a paid coach should not be something nobody checked. Appending rather
           than replacing keeps whatever the learner had already typed. */
        onChange(value?.trim() ? `${value.trim()} ${spoken}` : spoken);
    }, [onChange, stopRecording, value]);

    if (recording) {
        return (
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <Button
                    type="button"
                    variant="primary"
                    iconOnly
                    aria-label={t('aiChat.recordStop')}
                    onClick={stop}
                >
                    <Square size={18} aria-hidden="true" />
                </Button>
                <Chip tone="wrong" icon={Mic}>
                    {t('aiChat.recording')}
                </Chip>
                <span role="timer" className="t-mono tabular-nums">
                    {clockOf(timer)}
                </span>
            </div>
        );
    }

    return (
        <>
            {transcribing ? (
                <Chip tone="neutral" role="status">
                    {t('aiChat.transcribing')}
                </Chip>
            ) : voiceError ? (
                <Chip
                    tone="wrong"
                    onClick={() => {
                        setVoiceError(null);
                        start();
                    }}
                >
                    {voiceError}
                </Chip>
            ) : sttSupported ? (
                <Button
                    type="button"
                    variant="ghost"
                    iconOnly
                    aria-label={t('aiChat.recordLabel')}
                    onClick={start}
                >
                    <Mic size={20} aria-hidden="true" />
                </Button>
            ) : null}
            <label className="min-w-0 flex-1">
                <span className="sr-only">{label}</span>
                <input
                    ref={inputRef}
                    className={inputClassName}
                    value={value}
                    onChange={(event) => onChange(event.target.value.slice(0, maxLength))}
                    placeholder={placeholder}
                    maxLength={maxLength}
                />
            </label>
        </>
    );
}
