import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Coins, Flag, Loader2, Mic, MicOff, Volume2 } from 'lucide-react';
import { Lexi } from '../../components/mascot/Lexi';
import { Card } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, SkeletonCard } from '../../components/ui/Primitives';
import { Markdown } from '../../components/ui/Markdown';
import { LiveRecordingWaveform } from '../../components/speech/LiveRecordingWaveform';
import { RecordingTranscriptPopover } from '../../components/speech/RecordingTranscriptPopover';
import { VoiceModelDownloadPopup } from '../../components/speech/VoiceModelDownloadPopup';
import { cn } from '../../lib/cn';
import { useHybridVoiceRecorder } from '../../features/speech/useHybridVoiceRecorder';
import { useCredit } from '../../contexts/CreditContextCore';
import { CREDIT_ACTIONS } from '../../features/credits/creditConstants';
import { getCreditCostDisplay } from '../../features/credits/creditPolicy';
import { useConversationSession } from '../../features/speaking/useCustomConversation';
import { speakWithVoice, stopSpeaking } from '../../utils/ttsHelper';

const SUGGESTIONS = [
    'customSpeaking.suggestion1',
    'customSpeaking.suggestion2',
    'customSpeaking.suggestion3',
];

function findLastAiIndex(log) {
    for (let index = log.length - 1; index >= 0; index -= 1) {
        const entry = log[index];
        if (entry.role === 'assistant' && entry.text) return index;
    }
    return -1;
}

function aiMessageKey(conversationId, entry, index) {
    return `${conversationId}:${entry.turnNumber ?? index}:${entry.text}`;
}

/**
 * Custom speaking conversation — `/custom-speaking/conversation/:conversationId` (screen 27c).
 *
 * THE CONVERSATION LIVES ON THE SERVER, and that is the whole reason this is a route. `GET
 * /custom-speaking-conversations/{id}` returns `turns[]`, and each row holds the partner's line
 * and the learner's transcript, so a reload — or "Tiếp tục" from history — rebuilds the log
 * instead of losing an exchange the server still has. The old page kept the chat in component
 * state on `/custom-speaking`, so a refresh discarded it.
 *
 * RESUMING CHARGES NOTHING. The conversation was charged once at start (`SPEAKING_START`);
 * submitting a turn is free. The line under the composer says exactly that, and the send control
 * never carries a price. The old screen priced every send as `AI_CHAT`, which is neither the
 * action nor the moment the backend uses.
 *
 * THE SCREEN IS EXACTLY ONE VIEWPORT TALL and the page never scrolls: the log is its own
 * scrollport and the composer is docked, so a long conversation cannot push the controls off
 * screen. It is outside the shell for the same reason 24b is — a rail and a tab bar would eat the
 * height the chat needs.
 *
 * A TURN IS A RECORDED ANSWER. The learner speaks, speech recognition returns the transcript, and
 * the composer shows that text for correction before sending, because the transcript is what the
 * grader reads. An empty transcript is refused rather than sent.
 *
 * LEXI IS SPOKEN, NOT ONLY PRINTED. The latest AI line is read aloud when the screen opens
 * (including the pending question on resume) and whenever a new reply arrives, using the
 * conversation's own voiceName. The replay control asks the TTS endpoint again; playback failure
 * is non-fatal because the line stays on screen. Starting a recording stops the audio first, so
 * the partner's voice is never captured by the learner's microphone.
 */
export default function CustomSpeakingConversationPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { conversationId } = useParams();

    const credit = useCredit();
    const session = useConversationSession(conversationId);

    const {
        recording,
        transcribing,
        transcript,
        timer,
        sttSupported,
        liveSupported,
        micPreparing,
        download,
        mediaStream,
        start: startRecording,
        stopAndGetTranscript,
        cancel: cancelRecording,
    } = useHybridVoiceRecorder({ language: 'en' });

    const [draft, setDraft] = useState('');
    const [playingKey, setPlayingKey] = useState(null);
    const playTokenRef = useRef(0);
    const logRef = useRef(null);
    const voiceName = session.conversation?.voiceName ?? undefined;

    const lastAiIndex = findLastAiIndex(session.log);
    const lastAiText = lastAiIndex >= 0 ? session.log[lastAiIndex].text : '';
    const lastAiKey = lastAiIndex >= 0 ? aiMessageKey(conversationId, session.log[lastAiIndex], lastAiIndex) : '';

    const play = useCallback(
        async (text, key) => {
            if (!text) return;
            const token = ++playTokenRef.current;
            /* Deferred one microtask so an effect can start playback without a synchronous
               setState, and a newer line or unmount can invalidate the request before it starts. */
            await Promise.resolve();
            if (playTokenRef.current !== token) return;
            setPlayingKey(key);
            try {
                await speakWithVoice(text, { voiceName });
            } catch {
                /* A blocked autoplay or a failed TTS call is not a screen failure: the line is on
                   screen in full and its speaker control is the way to hear it. */
            } finally {
                if (playTokenRef.current === token) setPlayingKey(null);
            }
        },
        [voiceName]
    );

    const stopPlayback = useCallback(() => {
        playTokenRef.current += 1;
        stopSpeaking();
        setPlayingKey(null);
    }, []);

    /* A new AI line — on load, on resume, or after a turn — is read aloud once. Cleanup stops it
       on unmount or when the line changes, which also makes StrictMode's effect replay safe. */
    useEffect(() => {
        if (!lastAiText) return undefined;
        play(lastAiText, lastAiKey);
        return () => {
            playTokenRef.current += 1;
            stopSpeaking();
        };
    }, [lastAiKey, lastAiText, play]);

    const costEntry = credit.getCost(CREDIT_ACTIONS.SPEAKING_START);
    const cost = getCreditCostDisplay(costEntry);
    const amount = Number(costEntry?.cost ?? 0);
    const balance = credit.availableBalance;
    const balanceKnown = balance !== null && balance !== undefined;

    const turnsLeft =
        session.maxUserTurns == null ? null : Math.max(0, session.maxUserTurns - session.userTurnCount);

    const rowCount = session.log.length;
    useEffect(() => {
        const scroller = logRef.current;
        if (!scroller) return undefined;
        const pin = () => {
            scroller.scrollTop = scroller.scrollHeight;
        };
        pin();
        /* One frame later as well: a row that has just mounted can still change height when its
           font swaps in, and a pin taken before that leaves the newest turn half cut off. */
        const frame = requestAnimationFrame(pin);
        return () => cancelAnimationFrame(frame);
    }, [rowCount, session.sending]);

    async function onSend(event) {
        event?.preventDefault?.();
        if (session.sending) return;
        stopPlayback();

        if (recording) {
            const seconds = timer;
            const recognized = String((await stopAndGetTranscript()) || '').trim();
            if (!recognized) return;
            setDraft('');
            const data = await session.sendTurn({ transcript: recognized, timeSpentSeconds: seconds });
            /* The last allowed answer completes the conversation server-side, so there is no next
               question to wait for — the result is where the flow goes. */
            if (data?.conversationComplete) {
                navigate(`/custom-speaking/${conversationId}`);
            }
            return;
        }

        const content = draft.trim();
        if (!content) return;
        setDraft('');
        const data = await session.sendTurn({ transcript: content, timeSpentSeconds: timer });
        if (data?.conversationComplete) {
            navigate(`/custom-speaking/${conversationId}`);
        }
    }

    function onMicClick() {
        if (micPreparing) {
            download?.show?.();
            return;
        }
        if (recording) {
            /* Pressing the mic again aborts the recording: discard the recognised text and
               restore the composer with any draft that was there before. */
            cancelRecording();
            return;
        }
        stopPlayback();
        startRecording();
    }

    async function onFinish() {
        try {
            await session.finish();
            navigate(`/custom-speaking/${conversationId}`);
        } catch {
            /* The error line below the composer reports it; nothing is lost by staying. */
        }
    }

    const attachLog = useCallback((node) => {
        logRef.current = node;
        if (node) node.scrollTop = node.scrollHeight;
    }, []);

    if (session.loading) {
        return (
            <div className="mx-auto flex h-dvh w-full max-w-[960px] flex-col justify-center p-4" aria-busy="true">
                <SkeletonCard lines={5} />
            </div>
        );
    }

    if (!session.conversation) {
        return (
            <div className="mx-auto flex h-dvh w-full max-w-[960px] items-center justify-center p-4">
                <Card level="edge" padding="xl" className="w-full text-center">
                    <h1 className="t-h2">{t('customSpeaking.goneTitle')}</h1>
                    <p className="t-body muted mt-2">{t('customSpeaking.goneBody')}</p>
                    <ButtonLink to="/custom-speaking" variant="primary" className="mt-4">
                        {t('customSpeaking.title')}
                    </ButtonLink>
                </Card>
            </div>
        );
    }

    /* Navigating from one conversation to another reuses this component; until the new detail
       arrives, the old one must not be drawn under the new id. */
    if (session.conversation.id !== conversationId) {
        return (
            <div className="mx-auto flex h-dvh w-full max-w-[960px] flex-col justify-center p-4" aria-busy="true">
                <SkeletonCard lines={5} />
            </div>
        );
    }

    /* A finished conversation has no chat left to draw; its result is the screen for it. */
    if (!session.inProgress) {
        return <Navigate to={`/custom-speaking/${conversationId}`} replace />;
    }

    return (
        <div className="mx-auto flex h-dvh w-full max-w-[960px] flex-col gap-3 p-3 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] sm:p-4">
            <div className="flex shrink-0 items-center gap-2 rounded-[var(--r-card)] border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 shadow-[0_var(--edge)_0_0_var(--border)] sm:gap-3 sm:px-4 sm:py-3">
                <Link
                    to="/custom-speaking"
                    aria-label={t('common.back', 'Quay lại')}
                    className="inline-flex size-10 items-center justify-center rounded-[var(--r-control)] text-[var(--ink-soft)] hover:bg-[var(--surface-alt)]"
                >
                    <ArrowLeft size={18} aria-hidden="true" />
                </Link>
                <div className="min-w-0 flex-1">
                    <h1 className="t-label truncate text-[var(--ink)]">
                        {session.conversation.title || t('customSpeaking.title')}
                    </h1>
                    <p className="t-micro muted truncate">
                        {session.conversation.topic
                            ? `${t('customSpeaking.topicLabel')}: ${session.conversation.topic} · `
                            : ''}
                        {t('customSpeaking.turnN', { number: session.userTurnCount + 1 })}
                        {turnsLeft != null ? ` · ${t('customSpeaking.turnsLeft', { count: turnsLeft })}` : ''}
                    </p>
                </div>
                <Chip tone="teal" icon={Coins} className="hidden sm:inline-flex">
                    {balanceKnown ? t('aiChat.balance', { count: balance }) : '—'}
                </Chip>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onFinish}
                    disabled={session.finishing}
                    aria-label={t('customSpeaking.finish')}
                >
                    {session.finishing ? (
                        <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    ) : (
                        <Flag size={15} aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">{t('customSpeaking.finish')}</span>
                </Button>
            </div>

            <div
                ref={attachLog}
                aria-live="polite"
                aria-label={t('aiChat.logLabel')}
                className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-1"
            >
                {session.log.map((entry, index) => {
                    const isUser = entry.role === 'user';
                    const audioKey = isUser ? null : aiMessageKey(conversationId, entry, index);
                    return (
                        <div
                            key={`${entry.role}-${index}`}
                            className={cn('flex items-end gap-2.5', isUser ? 'justify-end' : 'justify-start')}
                        >
                            {!isUser ? <Lexi mood="explain" size="xs" /> : null}
                            <div
                                className={cn(
                                    'bubble min-w-0 max-w-[min(84%,680px)]',
                                    isUser
                                        ? 'bubble--user bubble--right'
                                        : 'bubble--lexi bubble--left pr-10'
                                )}
                            >
                                <span className="sr-only">{isUser ? t('aiChat.you') : t('aiChat.lexi')}</span>
                                {isUser ? (
                                    <p className="whitespace-pre-line">{entry.text}</p>
                                ) : (
                                    <>
                                        <Markdown content={entry.text} />
                                        <span className="absolute bottom-0 right-1.5">
                                            {playingKey === audioKey ? (
                                                <span className="t-micro muted inline-flex h-7 items-center px-1.5">
                                                    {t('customSpeaking.playing')}
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => play(entry.text, audioKey)}
                                                    disabled={session.sending}
                                                    aria-label={t('customSpeaking.replayAria')}
                                                    title={t('customSpeaking.replayAria')}
                                                    className="inline-flex size-7 items-center justify-center rounded-[var(--r-sm)] text-[var(--ink-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--teal)] disabled:cursor-not-allowed disabled:opacity-45"
                                                >
                                                    <Volume2 size={14} aria-hidden="true" />
                                                </button>
                                            )}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}

                {session.sending ? (
                    <div className="flex items-end gap-2.5">
                        <Lexi mood="thinking" size="xs" />
                        <div className="bubble bubble--lexi bubble--left min-w-0 max-w-[min(84%,680px)]">
                            <span className="t-micro muted mb-1.5 block">{t('customSpeaking.speakingNow')}</span>
                            <span aria-hidden="true" className="flex flex-col gap-2">
                                <span className="block h-3.5 w-32 animate-pulse rounded bg-[var(--surface-alt)]" />
                            </span>
                        </div>
                    </div>
                ) : null}
            </div>

            {recording ? (
                <RecordingTranscriptPopover
                    label={t('customSpeaking.recognizing')}
                    ariaLabel={t('customSpeaking.recognizing')}
                    text={transcript}
                />
            ) : (
                <div className="flex shrink-0 flex-col gap-1.5">
                    <span className="t-micro muted">{t('customSpeaking.suggestHeading', 'Gợi ý')}</span>
                    <div className="flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                        {SUGGESTIONS.map((key) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setDraft(t(key))}
                                className="inline-flex h-[30px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[var(--r-chip)] border-2 border-[var(--border-strong)] bg-transparent px-3 text-[0.8125rem] font-bold tracking-[0.01em] text-[var(--ink-soft)] hover:bg-[var(--surface-alt)]"
                            >
                                {t(key)}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <form
                onSubmit={onSend}
                className={cn('chat__input shrink-0', recording && 'border-[var(--teal)]')}
            >
                {transcribing ? (
                    <Chip tone="neutral" role="status">
                        {t('aiChat.transcribing')}
                    </Chip>
                ) : (
                    <button
                        type="button"
                        aria-label={
                            micPreparing
                                ? t('voiceModel.micPreparingAria', { percent: download?.progress ?? 0 })
                                : recording
                                  ? t('customSpeaking.cancelRecording')
                                  : t('customSpeaking.record')
                        }
                        title={
                            micPreparing
                                ? t('voiceModel.micPreparingAria', { percent: download?.progress ?? 0 })
                                : recording
                                  ? t('customSpeaking.cancelRecording')
                                  : t('customSpeaking.record')
                        }
                        onClick={onMicClick}
                        className={cn(
                            'inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--r-control)] transition-colors',
                            recording
                                ? 'bg-[var(--wrong)] text-white'
                                : 'text-[var(--ink-soft)] hover:bg-[var(--surface-alt)]'
                        )}
                    >
                        {micPreparing ? (
                            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                        ) : recording ? (
                            <MicOff size={18} aria-hidden="true" />
                        ) : (
                            <Mic size={18} aria-hidden="true" />
                        )}
                    </button>
                )}

                {recording ? (
                    <LiveRecordingWaveform
                        stream={mediaStream}
                        label={t('customSpeaking.recordingWaveform')}
                    />
                ) : (
                    <label className="min-w-0 flex-1">
                        <span className="sr-only">{t('customSpeaking.replyLabel')}</span>
                        <input
                            className="chat__input-field"
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            placeholder={t('customSpeaking.replyPlaceholder')}
                        />
                    </label>
                )}

                <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={
                        session.sending ||
                        transcribing ||
                        (recording ? liveSupported && !transcript.trim() : !draft.trim())
                    }
                >
                    {session.sending || transcribing ? (
                        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                    ) : (
                        <ArrowRight size={18} aria-hidden="true" />
                    )}
                    <span>{t('customSpeaking.send')}</span>
                </Button>
            </form>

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

            <p className="t-micro muted shrink-0 text-center">
                {cost
                    ? balanceKnown
                        ? t('customSpeaking.chargedAtStart', { amount, balance })
                        : t('customSpeaking.chargedAtStartShort', { amount })
                    : null}
            </p>

            {!sttSupported ? (
                <p className="t-micro muted shrink-0 text-center">{t('customSpeaking.sttNote')}</p>
            ) : null}

            {session.error ? (
                <p role="alert" className="t-micro shrink-0 text-center text-[var(--wrong)]">
                    {t('common.error.generic')}
                </p>
            ) : null}
        </div>
    );
}
