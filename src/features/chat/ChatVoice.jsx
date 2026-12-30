import {
    forwardRef,
    memo,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, Headphones, Loader2, Mic, MicOff, RefreshCw, Square } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Primitives';
import { LiveRecordingWaveform } from '../../components/speech/LiveRecordingWaveform';
import { VoiceModelDownloadPopup } from '../../components/speech/VoiceModelDownloadPopup';
import { cn } from '../../lib/cn';
import { useChatVoiceRecorder } from './useChatVoiceRecorder';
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
 *  2. **The mic is present whenever the browser can record.** Live interim text uses the
 *     browser's Web Speech API, with the server-STT fallback for browsers that can record but
 *     cannot recognise live; a browser without `getUserMedia` gets no mic, because a control that
 *     cannot work and cannot be fixed from this screen is worse than no control. The input still
 *     does the whole job.
 */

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
 * The composer's voice half: a mic button, or — while recording — the cancel control plus the
 * live waveform that replaces the input, with the input itself the rest of the time.
 *
 * The imperative handle lets the parent submit a recording in one action: pressing send calls
 * `stopAndGetTranscript()` and sends the recognised words, matching the custom-conversation
 * composer. `onVoiceStateChange` keeps the parent's suggestion strip, popover and send button
 * in step with the recorder.
 */
export const ChatComposerField = forwardRef(function ChatComposerField(
    {
        value,
        onChange,
        maxLength,
        placeholder,
        label,
        inputClassName,
        inputRef,
        onVoiceStateChange,
    },
    ref
) {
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
    const voice = useChatVoiceRecorder({ onError: handleVoiceError });
    const stopAndGetRef = useRef(voice.stopAndGetTranscript);
    const cancelRef = useRef(voice.cancel);

    useEffect(() => {
        stopAndGetRef.current = voice.stopAndGetTranscript;
        cancelRef.current = voice.cancel;
    });

    useImperativeHandle(
        ref,
        () => ({
            stopAndGetTranscript: () => stopAndGetRef.current(),
        }),
        []
    );

    useEffect(() => {
        onVoiceStateChange?.({
            recording: voice.recording,
            transcript: voice.transcript,
            transcribing: voice.transcribing,
            liveSupported: voice.liveSupported,
        });
    }, [
        onVoiceStateChange,
        voice.recording,
        voice.transcript,
        voice.transcribing,
        voice.liveSupported,
    ]);

    /* Leaving the screen mid-recording must not leave the microphone open. */
    useEffect(
        () => () => {
            cancelRef.current?.();
            stopSpeaking();
        },
        []
    );

    function start() {
        /* Lexi is silenced BEFORE the microphone opens, or her voice ends up inside the learner's
           question. */
        stopSpeaking();
        setVoiceError(null);
        voice.start();
    }

    if (voice.recording) {
        return (
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <Button
                    type="button"
                    variant="danger"
                    iconOnly
                    aria-label={t('aiChat.cancelRecording')}
                    title={t('aiChat.cancelRecording')}
                    onClick={voice.cancel}
                >
                    <MicOff size={18} aria-hidden="true" />
                </Button>
                <LiveRecordingWaveform
                    stream={voice.mediaStream}
                    label={t('aiChat.recordingWaveform')}
                />
            </div>
        );
    }

    const download = voice.download;
    const micPreparing = Boolean(voice.micPreparing);
    const preparingAria = t('voiceModel.micPreparingAria', {
        percent: download?.progress ?? 0,
    });

    return (
        <>
            {voice.transcribing ? (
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
            ) : micPreparing ? (
                <Button
                    type="button"
                    variant="ghost"
                    iconOnly
                    aria-label={preparingAria}
                    title={preparingAria}
                    onClick={() => download?.show?.()}
                >
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                </Button>
            ) : voice.sttSupported ? (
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
            {download ? (
                <VoiceModelDownloadPopup
                    visible={download.visible}
                    progress={download.progress}
                    downloadedMb={download.downloadedMb}
                    totalMb={download.totalMb}
                    phase={download.phase}
                    onHide={download.hide}
                />
            ) : null}
        </>
    );
});
