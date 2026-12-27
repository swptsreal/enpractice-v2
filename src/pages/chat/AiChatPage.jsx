import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { Lexi } from "../../components/mascot/Lexi";
import { Button } from "../../components/ui/Button";
import { SkeletonCard } from "../../components/ui/Primitives";
import { AsyncBoundary } from "../../components/ui/AsyncBoundary";
import { RecordingTranscriptPopover } from "../../components/speech/RecordingTranscriptPopover";
import { useAiChat } from "../../features/chat/useAiChat";
import { ChatLog } from "../../features/chat/ChatLog";
import { ChatComposerField } from "../../features/chat/ChatVoice";
import { useProfile } from "../../features/profile/useProfile";
import { useCredit } from "../../contexts/CreditContextCore";
import { CREDIT_ACTIONS } from "../../features/credits/creditConstants";
import { getCreditCostDisplay } from "../../features/credits/creditPolicy";

/**
 * AI coach — `/ai-chat` (screen 36).
 *
 * LEXI'S OPENING MESSAGE CARRIES REAL DATA. The design is explicit: the coach should
 * demonstrate it knows the user BEFORE asking them anything. So the first bubble is built
 * from `GET /user/profile` — `weakSkills`, `recommendedPractice` and `overview` — and
 * when the account is too new to have any of it, the opening says THAT rather than
 * inventing a weakness. A brand-new account has `weakSkills: []`, and telling someone
 * they are "weak at Matching Headings" when they have never answered a question would be
 * the single most damaging lie this screen could tell.
 *
 * THE COST IS ON THE SEND BUTTON, and the balance sits in the header, so the price of the
 * next message is visible before it is typed. Same rule as the explain and marking
 * screens.
 *
 * THE STREAMING STATE IS A SKELETON LINE INSIDE THE BUBBLE, not a separate spinner, so
 * the answer grows in place where it will end up.
 *
 * THE VOICE PAIR LIVES IN `features/chat/ChatVoice.jsx` and is shared with the floating panel:
 * every Lexi answer can be heard ("Nghe"), and the composer takes speech through its mic — while
 * recording, the input becomes a live waveform with a recognition popover, the mic cancels, and
 * pressing Send sends the recognised transcript. There is no autoplay here, unlike the
 * conversation screen: an explanation is a page of text, not one question.
 *
 * Message rendering goes through `Markdown`, which does NOT use `rehype-raw` — the
 * content is model output, so raw HTML stays inert.
 */
const SUGGESTIONS = [
    "aiChat.suggestion1",
    "aiChat.suggestion2",
    "aiChat.suggestion3",
    "aiChat.suggestion4",
];

/**
 * Isolated composer + suggestion strip so rapid keystrokes only re-render this small subtree
 * instead of re-parsing every Markdown bubble in `ChatLog`.
 */
function AiChatComposer({
    maxCharacters,
    sending,
    affordable,
    cost,
    isConnected,
    sendError,
    onSend,
}) {
    const { t } = useTranslation();
    const [draft, setDraft] = useState("");
    const [voiceState, setVoiceState] = useState({
        recording: false,
        transcript: "",
        transcribing: false,
        liveSupported: true,
    });
    const composerRef = useRef(null);
    const handleVoiceStateChange = useCallback((next) => setVoiceState(next), []);
    const recording = voiceState.recording;
    const hasRecognized = Boolean(voiceState.transcript.trim());
    const sendDisabled =
        sending ||
        !affordable ||
        voiceState.transcribing ||
        (recording
            ? voiceState.liveSupported && !hasRecognized
            : !draft.trim());

    async function onSubmit(e) {
        e.preventDefault();
        if (sending || !affordable || voiceState.transcribing) return;
        let content = draft.trim();
        if (recording) {
            const spoken = (await composerRef.current?.stopAndGetTranscript()) || "";
            content = spoken.trim();
            if (!content) return;
        } else if (!content) {
            return;
        }
        setDraft("");
        const ok = await onSend(content);
        /* A failed send keeps the text so it is not lost. The optimistic bubble already
           shows it as failed, so restoring the composer would duplicate it — instead the
           bubble itself offers a retry. */
        if (!ok) setDraft(content);
    }

    return (
        <>
            {/* --- suggestions: hidden while recording; the full-width recognition
                     popover takes this strip's place --- */}
            {recording ? (
                <RecordingTranscriptPopover
                    label={t("aiChat.recognizing")}
                    ariaLabel={t("aiChat.recognizing")}
                    text={voiceState.transcript}
                />
            ) : (
                <div className="flex w-full min-w-0 max-w-full shrink-0 flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                    {SUGGESTIONS.map((key) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setDraft(t(key))}
                            disabled={sending}
                            className="inline-flex h-[30px] shrink-0 whitespace-nowrap items-center rounded-[var(--r-chip)] border-2 border-[var(--border-strong)] bg-transparent px-3 text-[0.8125rem] font-bold tracking-[0.01em] text-[var(--ink-soft)] hover:bg-[var(--surface-alt)] cursor-pointer disabled:opacity-50"
                        >
                            {t(key)}
                        </button>
                    ))}
                </div>
            )}

            {/* --- 1-line composer (.chat__input): mic, input, send ------------------- */}
            <form
                onSubmit={onSubmit}
                className={`chat__input shrink-0 ${recording ? "border-[var(--teal)]" : ""}`}
            >
                <ChatComposerField
                    ref={composerRef}
                    value={draft}
                    onChange={setDraft}
                    maxLength={maxCharacters}
                    placeholder={t("aiChat.composerPlaceholder")}
                    label={t("aiChat.composerLabel")}
                    inputClassName="chat__input-field"
                    onVoiceStateChange={handleVoiceStateChange}
                />

                <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={sendDisabled}
                >
                    {sending ? (
                        <Loader2
                            size={18}
                            className="animate-spin"
                            aria-hidden="true"
                        />
                    ) : (
                        <ArrowRight size={18} aria-hidden="true" />
                    )}
                    <span>
                        {cost
                            ? t("aiChat.sendWithCost", {
                                  amount: cost.amountLabel,
                              })
                            : t("aiChat.send")}
                    </span>
                </Button>
            </form>
            {!isConnected ? (
                <div className="flex shrink-0 items-center justify-between px-1">
                    <span className="t-micro muted inline-flex items-center gap-1.5">
                        <Sparkles size={13} aria-hidden="true" />
                        {t("aiChat.connecting")}
                    </span>
                </div>
            ) : null}

            {sendError ? (
                <p
                    role="alert"
                    className="t-micro shrink-0 text-center text-[var(--wrong)]"
                >
                    {sendError.message === "INVALID_REQUEST"
                        ? t("aiChat.messageRequired")
                        : t("common.error.generic")}
                </p>
            ) : null}
        </>
    );
}

export default function AiChatPage() {
    const { t } = useTranslation();
    const chat = useAiChat();
    const { profile } = useProfile();
    const credit = useCredit();

    const logRef = useRef(null);

    const costEntry = credit.getCost(CREDIT_ACTIONS.AI_CHAT);
    const cost = getCreditCostDisplay(costEntry);
    const balance = credit.availableBalance;
    const balanceKnown = balance !== null && balance !== undefined;
    const affordable =
        !cost || !balanceKnown || balance >= Number(costEntry?.cost ?? 0);

    /**
     * Lexi's opening line, built ONLY from data the account actually has.
     *
     * `weakSkills` is empty for a new account (verified), so the three cases are distinct:
     * a named weakness, some practice but nothing ranked yet, and nothing at all.
     */
    const opening = useMemo(() => {
        const weak = profile?.weakSkills ?? [];
        const overview = profile?.overview ?? {};
        const studied =
            (overview.totalLessonsCompleted ?? 0) > 0 ||
            (overview.totalStudyMinutes ?? 0) > 0;

        if (weak.length > 0) {
            return {
                key: "aiChat.openingWithWeakness",
                values: { skills: weak.slice(0, 2).join(", ") },
            };
        }
        if (studied) {
            return { key: "aiChat.openingNoWeakness", values: {} };
        }
        return { key: "aiChat.openingNewAccount", values: {} };
    }, [profile?.weakSkills, profile?.overview]);

    /* Keep the newest message in view as it streams. */
    useEffect(() => {
        const node = logRef.current;
        if (node) node.scrollTop = node.scrollHeight;
    }, [chat.messages]);

    return (
        <div className="mx-auto flex h-[calc(100dvh-var(--shell-header)-var(--shell-tabbar)-24px)] lg:h-[calc(100dvh-var(--shell-header)-60px)] w-full min-w-0 max-w-[960px] flex-col gap-3">
            {/* --- header: back, Lexi xs, title/subtitle (hidden on mobile) --- */}
            <div className="journal-paper hidden lg:flex shrink-0 items-center gap-3 rounded-[var(--r-card)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[0_var(--edge)_0_0_var(--border)]">
                <Lexi mood="think" size="xs" interactive />
                <div className="min-w-0 flex-1">
                    <h2 className="t-label truncate text-[var(--ink)]">
                        {t("aiChat.title")}
                    </h2>
                    <p className="t-micro muted truncate">
                        {t("aiChat.subtitle")}
                    </p>
                </div>
            </div>

            {/* --- the log --- */}
            <div className="flex flex-1 min-h-0 flex-col">
                <AsyncBoundary
                    loading={chat.historyLoading}
                    error={chat.historyError}
                    onRetry={chat.reload}
                    skeleton={
                        <div className="flex flex-col gap-3">
                            <SkeletonCard lines={2} />
                            <SkeletonCard lines={3} />
                        </div>
                    }
                    isEmpty={false}
                >
                    {/* The log is shared with the floating panel (`ChatLog`), so the two cannot drift:
                        the failed-send retry and the skeleton-inside-the-bubble live in one place. */}
                    <ChatLog
                        chat={chat}
                        opening={opening}
                        logRef={logRef}
                        affordable={affordable}
                        className="flex flex-1 min-h-0 flex-col gap-3.5 overflow-y-auto p-1"
                    />
                </AsyncBoundary>
            </div>

            <AiChatComposer
                maxCharacters={chat.maxCharacters}
                sending={chat.sending}
                affordable={affordable}
                cost={cost}
                isConnected={chat.isConnected}
                sendError={chat.sendError}
                onSend={chat.send}
            />
        </div>
    );
}
