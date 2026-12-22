import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Clock, Headphones, Loader2, Sparkles, X } from 'lucide-react';
import { RowBox } from '../ui/Card';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Primitives';
import { Markdown } from '../ui/Markdown';
import { Lexi } from '../mascot/Lexi';
import { useVocabularyExplain } from '../../contexts/VocabularyExplainContextCore';
import { useCredit } from '../../contexts/CreditContextCore';
import { getCreditCostDisplay } from '../../features/credits/creditPolicy';

/**
 * Right-side slide-over AI Deep Explain drawer for `06c-vocabulary-lesson`.
 *
 * Keeps the learner inside their active lesson (zero route navigation, zero lost micro-loop
 * progress), states the credit cost upfront before calling AI, and streams the live response
 * from `VocabularyExplainProvider`.
 */
export function VocabDeepExplainDrawer({ word, onSpeak, onClose }) {
    const { t } = useTranslation();
    const { start, cancel, requestsById, isConnected, costEntry } = useVocabularyExplain();
    const credit = useCredit();

    const [activeId, setActiveId] = useState(null);
    const [requestError, setRequestError] = useState(null);

    const targetWord = word?.word ?? '';
    const normalizedTarget = targetWord.trim().toLowerCase();

    const cost = getCreditCostDisplay(costEntry);
    const balance = credit.availableBalance;
    const balanceKnown = balance !== null && balance !== undefined;
    const requiredCost = Number(costEntry?.cost ?? 0);
    const insufficient = Boolean(cost) && balanceKnown && balance < requiredCost;

    const active = useMemo(() => {
        if (activeId && requestsById?.[activeId]) {
            return requestsById[activeId];
        }
        const list = Object.values(requestsById ?? {});
        for (let i = list.length - 1; i >= 0; i -= 1) {
            const candidate = list[i];
            if (candidate?.word?.trim().toLowerCase() === normalizedTarget) {
                return candidate;
            }
        }
        return null;
    }, [activeId, normalizedTarget, requestsById]);

    const streaming = active?.status === 'pending' || active?.status === 'streaming';

    useEffect(() => {
        function handleKeyDown(e) {
            if (e.key === 'Escape') {
                onClose?.();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    async function handleExplain() {
        if (!targetWord.trim() || streaming || insufficient) return;
        setRequestError(null);
        try {
            const id = await start(targetWord.trim());
            if (id) setActiveId(id);
        } catch (err) {
            setRequestError(
                err?.code === 'INVALID_REQUEST'
                    ? t('vocabCheck.wordTooLong')
                    : err?.code === 'GUEST_DAILY_LIMIT_REACHED'
                      ? t('vocabCheck.quotaReached')
                      : t('common.error.generic')
            );
        }
    }

    function handleStop() {
        if (active?.requestId || activeId) {
            cancel(active?.requestId ?? activeId);
        }
    }

    return (
        <div className="fixed inset-0 z-40 flex justify-end">
            <div
                className="absolute inset-0 bg-[color-mix(in_srgb,var(--ink)_26%,transparent)]"
                aria-hidden="true"
                onClick={onClose}
            />

            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="vl-ai-drawer-title"
                className="relative z-10 flex h-dvh w-full max-w-[440px] flex-col border-l-2 border-[var(--border-strong)] bg-[var(--surface)] shadow-[-12px_0_32px_-18px_color-mix(in_srgb,var(--ink)_38%,transparent)] max-sm:border-l-0"
            >
                {/* Sticky Drawer Header */}
                <header className="flex shrink-0 items-center gap-2.5 border-b-2 border-[var(--border)] px-4 py-3.5">
                    <Lexi mood="explain" size="xs" />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                            <h2
                                id="vl-ai-drawer-title"
                                className="t-h3 truncate font-[var(--font-display)]"
                            >
                                {targetWord}
                            </h2>
                            {word?.phonetic ? (
                                <span className="t-micro font-mono text-[var(--teal)]">
                                    {word.phonetic}
                                </span>
                            ) : null}
                        </div>
                        <span className="t-micro muted block truncate">
                            {t('vocabCurriculum.aiDrawerSubtitle')}
                        </span>
                    </div>

                    <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        aria-label={t('vocabCurriculum.listenWord', { word: targetWord })}
                        onClick={() => onSpeak?.(targetWord, { audioUrl: word?.audioUrl })}
                    >
                        <Headphones size={16} aria-hidden="true" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        aria-label={t('common.close')}
                        onClick={onClose}
                    >
                        <X size={18} aria-hidden="true" />
                    </Button>
                </header>

                {/* Scrollable Drawer Body */}
                <div className="flex-1 overflow-y-auto p-4">
                    <RowBox center wrap className="justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <strong className="t-micro block">
                                {t('vocabCurriculum.aiDrawerCostTitle')}
                            </strong>
                            <span id="vl-ai-cost-note" className="t-micro muted block">
                                {insufficient
                                    ? t('vocabCheck.insufficient', {
                                          need: requiredCost,
                                          have: balanceKnown ? balance : '—',
                                      })
                                    : balanceKnown
                                      ? t('vocabCurriculum.aiDrawerBalance', { count: balance })
                                      : t('vocabCheck.freeNote')}
                            </span>
                        </div>

                        <Button
                            variant="primary"
                            size="sm"
                            disabled={streaming || insufficient}
                            aria-describedby={insufficient ? 'vl-ai-cost-note' : undefined}
                            onClick={handleExplain}
                        >
                            {streaming ? (
                                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                            ) : (
                                <Sparkles size={15} aria-hidden="true" />
                            )}
                            {cost
                                ? t('vocabCheck.explainWithCost', { amount: cost.amountLabel })
                                : t('vocabCheck.explain')}
                        </Button>
                    </RowBox>

                    {!isConnected ? (
                        <p className="t-micro muted mt-2.5 flex items-center gap-1.5">
                            <Clock size={14} aria-hidden="true" />
                            {t('vocabCheck.connecting')}
                        </p>
                    ) : null}

                    {requestError ? (
                        <p role="alert" className="t-micro mt-3 flex items-center gap-1.5 text-[var(--wrong)]">
                            <AlertTriangle size={14} aria-hidden="true" />
                            {requestError}
                        </p>
                    ) : null}

                    {active ? (
                        <div className="mt-4" aria-live="polite" aria-busy={streaming}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Chip
                                    tone={active.status === 'error' ? 'wrong' : streaming ? 'teal' : 'correct'}
                                    icon={Sparkles}
                                >
                                    {t(
                                        active.status === 'error'
                                            ? 'vocabCheck.statusError'
                                            : streaming
                                              ? 'vocabCheck.statusStreaming'
                                              : 'vocabCheck.statusComplete'
                                    )}
                                </Chip>
                                {streaming ? (
                                    <Button variant="ghost" size="sm" onClick={handleStop}>
                                        {t('vocabCurriculum.aiDrawerStop')}
                                    </Button>
                                ) : null}
                            </div>

                            {active.status === 'error' ? (
                                <RowBox className="mt-3">
                                    <AlertTriangle
                                        size={18}
                                        className="mt-0.5 shrink-0 text-[var(--wrong)]"
                                        aria-hidden="true"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <strong className="t-label block">{t('vocabCheck.streamError')}</strong>
                                        <p className="t-micro muted mt-1">
                                            {active.errorCode === 'INSUFFICIENT_CREDIT'
                                                ? t('common.error.notEnoughCreditsHint')
                                                : (active.errorMessage ?? t('common.error.generic'))}
                                        </p>
                                    </div>
                                </RowBox>
                            ) : (
                                <div className="mt-3 flex flex-col gap-3">
                                    <RowBox>
                                        <div className="min-w-0 flex-1">
                                            <Markdown content={active.markdown} />
                                        </div>
                                    </RowBox>
                                    {streaming ? (
                                        <div className="flex flex-col gap-2" aria-hidden="true">
                                            <span className="block h-3 w-3/5 animate-pulse rounded bg-[var(--surface-alt)]" />
                                            <span className="block h-3 w-2/5 animate-pulse rounded bg-[var(--surface-alt)]" />
                                        </div>
                                    ) : null}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="mt-4 flex flex-col gap-2.5">
                            {word?.meaningVi ? (
                                <RowBox>
                                    <div className="min-w-0 flex-1">
                                        <span className="t-micro muted block">
                                            {t('vocabCurriculum.meaningLabel')}
                                        </span>
                                        <p className="t-body mt-0.5 font-bold">{word.meaningVi}</p>
                                    </div>
                                </RowBox>
                            ) : null}
                            {word?.exampleSentence ? (
                                <RowBox>
                                    <div className="min-w-0 flex-1">
                                        <span className="t-micro muted block">
                                            {t('vocabCurriculum.exampleLabel')}
                                        </span>
                                        <p className="t-micro soft mt-1">{word.exampleSentence}</p>
                                    </div>
                                </RowBox>
                            ) : null}
                        </div>
                    )}
                </div>

                {/* Sticky Drawer Footer */}
                <footer className="shrink-0 border-t-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
                    <Button variant="ghost" block onClick={onClose}>
                        {t('vocabCurriculum.aiDrawerBackToLesson')}
                    </Button>
                </footer>
            </aside>
        </div>
    );
}

export default VocabDeepExplainDrawer;
