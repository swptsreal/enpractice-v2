import { memo, useCallback } from 'react';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/Button';
import { Markdown } from '../../components/ui/Markdown';
import { ChatBubble } from './ChatBubble';
import { MessageActions } from './ChatVoice';

function findNearestUserPrompt(messages, assistantIndex) {
    for (let i = assistantIndex - 1; i >= 0; i -= 1) {
        const candidate = messages[i];
        if (candidate?.role === 'user' && String(candidate.content ?? '').trim()) {
            return String(candidate.content).trim();
        }
    }
    for (let i = messages.length - 1; i >= 0; i -= 1) {
        const candidate = messages[i];
        if (candidate?.role === 'user' && String(candidate.content ?? '').trim()) {
            return String(candidate.content).trim();
        }
    }
    return null;
}

function TypingDots({ label }) {
    return (
        <>
            <span className="typing-dots" aria-hidden="true">
                <span className="typing-dots__dot" />
                <span className="typing-dots__dot" />
                <span className="typing-dots__dot" />
            </span>
            <span className="sr-only">{label}</span>
        </>
    );
}

const ChatMessageRow = memo(function ChatMessageRow({
    message,
    nearestPrompt,
    onRetryPrompt,
    retryDisabled,
    retryDisabledReason,
}) {
    const { t } = useTranslation();
    const isUser = message.role === 'user';
    const failed = message.status === 'failed' || message.status === 'error';

    const handleRetryNearest = useCallback(() => {
        if (nearestPrompt) onRetryPrompt?.(nearestPrompt);
    }, [nearestPrompt, onRetryPrompt]);

    const handleRetrySelf = useCallback(() => {
        onRetryPrompt?.(message.content);
    }, [message.content, onRetryPrompt]);

    const waitingForFirstToken = !isUser && message.status === 'streaming' && !message.content;

    return (
        <ChatBubble
            role={isUser ? 'user' : 'assistant'}
            failed={failed}
            streaming={message.status === 'streaming'}
        >
            {isUser ? (
                <p className="whitespace-pre-line">{message.content}</p>
            ) : waitingForFirstToken ? (
                <TypingDots label={t('aiChat.thinking')} />
            ) : (
                <Markdown content={message.content} />
            )}

            {/* Compact icon action cluster under every finished Lexi answer (copy,
                listen < 10,000 chars, retry nearest user prompt). */}
            {!isUser && message.status !== 'streaming' ? (
                <MessageActions
                    text={message.content}
                    onRetry={
                        nearestPrompt && typeof onRetryPrompt === 'function'
                            ? handleRetryNearest
                            : undefined
                    }
                    retryDisabled={retryDisabled}
                    retryDisabledReason={retryDisabledReason}
                />
            ) : null}

            {failed ? (
                <span className="t-micro mt-2 flex flex-wrap items-center gap-2 text-[var(--wrong)]">
                    <AlertTriangle size={14} aria-hidden="true" />
                    {t('aiChat.sendFailed')}
                    <Button size="sm" variant="ghost" onClick={handleRetrySelf}>
                        <RefreshCw size={14} aria-hidden="true" />
                        {t('common.retry')}
                    </Button>
                </span>
            ) : null}
        </ChatBubble>
    );
});

/**
 * The conversation log: Lexi's opening line, the messages, and the streaming placeholder.
 *
 * Extracted for the same reason as `ChatBubble`: the full-page coach (`/ai-chat`) and the floating
 * panel render THE SAME conversation, and two copies of this loop would drift — the second one
 * would quietly lose the failed-send retry, or the skeleton-inside-the-bubble, because nobody
 * re-reads markup they did not write.
 *
 * `className` is the one thing the callers differ on, and it is sizing only (the panel is short).
 */
export const ChatLog = memo(function ChatLog({ chat, opening, logRef, className, affordable = true }) {
    const { t } = useTranslation();
    const retryDisabled = Boolean(chat.sending || chat.streaming || !affordable);
    const retryDisabledReason = !affordable ? t('aiChat.insufficient') : t('aiChat.thinking');
    const openingText = opening?.key ? t(opening.key, opening.values) : '';

    return (
        <div
            ref={logRef}
            aria-live="polite"
            aria-label={t('aiChat.logLabel')}
            className={className}
        >
            {chat.hasMoreHistory ? (
                <div className="flex justify-center py-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={chat.loadingOlder}
                        onClick={chat.loadOlder}
                        className="gap-2 text-xs"
                    >
                        {chat.loadingOlder ? (
                            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        ) : null}
                        {t('common.loadMore')}
                    </Button>
                </div>
            ) : null}

            {/* Lexi opens, demonstrating what she knows — or saying she does not know yet, which is
                the honest version for a new account. */}
            {openingText ? (
                <ChatBubble role="assistant" lexiMood="explain">
                    <p>{openingText}</p>
                    <MessageActions text={openingText} />
                </ChatBubble>
            ) : null}

            {chat.messages.map((message, index) => (
                <ChatMessageRow
                    key={message.id}
                    message={message}
                    nearestPrompt={
                        message.role !== 'user'
                            ? findNearestUserPrompt(chat.messages, index)
                            : null
                    }
                    onRetryPrompt={chat.retry}
                    retryDisabled={retryDisabled}
                    retryDisabledReason={retryDisabledReason}
                />
            ))}

            {(chat.sending || chat.streaming) && chat.messages.at(-1)?.role === 'user' ? (
                <ChatBubble role="assistant" streaming>
                    <TypingDots label={t('aiChat.thinking')} />
                </ChatBubble>
            ) : null}
        </div>
    );
});

export default ChatLog;
