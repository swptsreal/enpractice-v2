import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Send, X } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Lexi } from "../components/mascot/Lexi";
import { RecordingTranscriptPopover } from "../components/speech/RecordingTranscriptPopover";
import { ChatLog } from "../features/chat/ChatLog";
import { ChatComposerField } from "../features/chat/ChatVoice";
import { useAiChat } from "../features/chat/useAiChat";
import { CREDIT_ACTIONS } from "../features/credits/creditConstants";
import { getCreditCostDisplay } from "../features/credits/creditPolicy";
import { useCredit } from "../contexts/CreditContextCore";

/**
 * Lexi in a panel: the floating helper's conversation, without leaving the screen.
 *
 * ── WHY THIS EXISTS ───────────────────────────────────────────────────────────
 *
 * The 56px helper used to be a `<Link to="/ai-chat">`, so "Hỏi Lexi" navigated AWAY from whatever
 * the learner was doing — and the question is nearly always about that screen ("vì sao câu này
 * sai?"). `_design/DESIGN-V2.md` §7.3 has always said "Opens the Lexi panel", so the mockup was the
 * half that was wrong and the app followed it. Designed as `_design/mockup/36b-lexi-panel.html`.
 *
 * ── NON-MODAL, DELIBERATELY ───────────────────────────────────────────────────
 *
 * `aria-modal="false"` and no backdrop: the page behind stays readable and scrollable, which is the
 * whole point — a learner reading a passage must be able to keep reading it while asking about it.
 * Claiming a modal would trap focus and dim the very content the question is about.
 *
 * ── WHAT IT SHARES WITH /ai-chat ──────────────────────────────────────────────
 *
 * `useAiChat` (the ported state machine), `ChatLog` and `ChatBubble`, so the conversation cannot
 * look or behave differently in the two places. What it does NOT do is call `useProfile()` for a
 * data-aware greeting: that request would then fire on every shell screen for a panel most visits
 * never open. The panel greets with the CONTEXT it already has — which screen you are on — and
 * `/ai-chat` remains the surface that knows your weak skills.
 */
const PANEL_SUGGESTIONS = [
    "aiChat.suggestion1",
    "aiChat.suggestion2",
    "aiChat.suggestion3",
];

/**
 * Isolated panel composer so rapid typing never re-renders the entire `ChatLog` Markdown list.
 */
function LexiPanelComposer({
    maxCharacters,
    sending,
    affordable,
    cost,
    balanceKnown,
    balance,
    isConnected,
    sendError,
    inputRef,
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

    async function onSubmit(event) {
        event.preventDefault();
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
        /* A failed send keeps the text: it is the learner's own sentence. The optimistic bubble
           already shows the failure with a retry, so the composer is restored rather than the text
           being lost. */
        if (!ok) setDraft(content);
    }

    return (
        <>
            <form
                onSubmit={onSubmit}
                className="flex flex-col gap-1.5 border-t-2 border-[var(--border)] pt-3"
            >
                {recording ? (
                    <RecordingTranscriptPopover
                        label={t("aiChat.recognizing")}
                        ariaLabel={t("aiChat.recognizing")}
                        text={voiceState.transcript}
                    />
                ) : null}
                <div className="flex items-center gap-2">
                    <ChatComposerField
                        ref={composerRef}
                        value={draft}
                        onChange={setDraft}
                        maxLength={maxCharacters}
                        placeholder={t("aiChat.composerPlaceholder")}
                        label={t("aiChat.composerLabel")}
                        inputClassName="min-h-11 w-full rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3.5"
                        inputRef={inputRef}
                        onVoiceStateChange={handleVoiceStateChange}
                    />
                    <Button
                        type="submit"
                        variant="primary"
                        iconOnly
                        aria-label={
                            cost
                                ? t("aiChat.sendWithCost", {
                                      amount: cost.amountLabel,
                                  })
                                : t("aiChat.send")
                        }
                        disabled={sendDisabled}
                    >
                        {sending ? (
                            <Loader2
                                size={18}
                                className="animate-spin"
                                aria-hidden="true"
                            />
                        ) : (
                            <Send size={18} aria-hidden="true" />
                        )}
                    </Button>
                </div>
                {/* Cost before the press, and the connection state, because a panel that silently
                    receives nothing is the hardest failure to notice. */}
                <span className="t-micro muted flex flex-wrap items-center gap-x-2">
                    {!isConnected ? <span>· {t('aiChat.connecting')}</span> : null}
                </span>
                {sendError ? (
                    <p role="alert" className="t-micro text-[var(--wrong)]">
                        {sendError.message === "INVALID_REQUEST"
                            ? t("aiChat.messageRequired")
                            : t("common.error.generic")}
                    </p>
                ) : null}
            </form>
        </>
    );
}

export default function LexiPanel({ contextLabel, onClose }) {
    const { t } = useTranslation();
    const chat = useAiChat();
    const credit = useCredit();

    const logRef = useRef(null);
    const inputRef = useRef(null);

    const opening = useMemo(
        () => ({
            key: "aiChat.panelOpening",
            values: { page: contextLabel },
        }),
        [contextLabel]
    );

    const costEntry = credit.getCost(CREDIT_ACTIONS.AI_CHAT);
    const cost = getCreditCostDisplay(costEntry);
    const balance = credit.availableBalance;
    const balanceKnown = balance !== null && balance !== undefined;
    const affordable =
        !cost || !balanceKnown || balance >= Number(costEntry?.cost ?? 0);

    /* Focus the composer on open: the panel exists to be typed into, and a keyboard user should not
       have to tab through the shell to reach it. */
    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    /* Escape closes. The shell owns the focus RETURN (it focuses the helper button), because the
       button is the thing that knows it opened this panel. */
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    /* Keep the newest message in view as it streams. */
    useEffect(() => {
        const node = logRef.current;
        if (node) node.scrollTop = node.scrollHeight;
    }, [chat.messages]);

    return (
        <section
            id="lexi-panel"
            role="dialog"
            aria-modal="false"
            aria-label={t("a11y.askLexi")}
            /* Bottom sheet above the tab bar on phones, 380px popover bottom-right at >=1024px. A
               380px panel next to a 56px button does not fit a 390px screen. */
            className="fixed inset-x-3 bottom-[calc(var(--shell-tabbar)+64px)] z-40 flex min-w-0 flex-col gap-3 rounded-[var(--r-card)] border-2 border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[0_16px_36px_-14px_rgb(20_35_43/0.4)] lg:inset-x-auto lg:right-4 lg:bottom-[72px] lg:w-[380px]"
        >
            <header className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2.5">
                    <Lexi mood="thinking" size="xs" />
                    <span className="min-w-0">
                        <strong className="t-label block">
                            {t("a11y.askLexi")}
                        </strong>
                        {/* What she can see, said rather than left to be guessed. */}
                        <span className="t-micro muted block truncate">
                            {t("aiChat.panelContext", { page: contextLabel })}
                        </span>
                    </span>
                </span>
                <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label={t("common.close")}
                    onClick={onClose}
                >
                    <X size={18} aria-hidden="true" />
                </Button>
            </header>

            <ChatLog
                chat={chat}
                opening={opening}
                logRef={logRef}
                affordable={affordable}
                className="flex max-h-[42vh] min-h-[160px] flex-col gap-3 overflow-y-auto p-0.5"
            />

            <LexiPanelComposer
                maxCharacters={chat.maxCharacters}
                sending={chat.sending}
                affordable={affordable}
                cost={cost}
                balanceKnown={balanceKnown}
                balance={balance}
                isConnected={chat.isConnected}
                sendError={chat.sendError}
                inputRef={inputRef}
                onSend={chat.send}
            />
        </section>
    );
}
