import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Search, Volume2, Sparkles, Loader2, X, Coins, BookPlus, AlertTriangle, Clock, Check } from 'lucide-react';
import { Lexi } from '../../components/mascot/Lexi';
import { Card } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Primitives';
import { Markdown } from '../../components/ui/Markdown';
/* The hook is a named export of the Core module, which the provider imports too.
   `hooks/useVocabularyExplain.js` re-exports it as DEFAULT, so a named import from
   there resolves to nothing and the build fails. */
import { useVocabularyExplain } from '../../contexts/VocabularyExplainContextCore';
import { useCredit } from '../../contexts/CreditContextCore';
import { useAuth } from '../../contexts/AuthContext';
import { getCreditCostDisplay } from '../../features/credits/creditPolicy';
import { useWordMutations } from '../../features/vocabulary/useDictionary';

/**
 * Dictionary lookup + AI explain — `/vocabulary/check` (screen 07).
 *
 * The whole point of this screen is one product rule, implemented structurally
 * rather than as copy: **the cost is on the button, before it is pressed.** The
 * button reads "Giải thích · −1 credit" while it is still unpressed. `PRODUCT.md`
 * commits to being truthful on the free/paid boundary, and the only place that
 * matters is the moment of decision — a price revealed afterwards is not a price,
 * it is a bill.
 *
 * ── IT IS OUTSIDE THE SHELL, BUT IT IS NOT OUTSIDE THE PRODUCT ────────────────
 *
 * The route deliberately skips `AppLayout`: this is the surface the landing page
 * and the login card promise a visitor WITHOUT an account ("Học thử không cần tài
 * khoản"), so it must not render the sidebar, the tab bar, the notification bell
 * or the floating Lexi — all of which belong to an account the guest does not
 * have. `App.test.jsx` pins that absence.
 *
 * What it DID lack was any anchor at all: `ProviderLayout` renders no chrome, so
 * the screen opened straight onto an input card floating on the canvas with no
 * brand above it and no way to the rest of the product. That reads as a broken
 * app, not as a deliberate no-chrome trial. The fix keeps the surface full-bleed
 * and chrome-free — no nav landmark, no sidebar, no tab bar, no floating helper —
 * and adds the minimum that makes it legible as EN Practice: the brand as a link
 * back to the product's front door, one sign-in affordance, and the guest-trial
 * caveat. Everything else on this screen is unchanged.
 *
 * The stream is over STOMP (`/app/vocabulary/explain` -> `/user/queue/...`), which
 * is why this page needs the provider chain mounted in `ProviderLayout`. The state
 * machine that folds the events (START / DELTA / COMPLETE / ERROR) is v1's
 * `vocabularyExplainState`, ported unchanged and already covered by its own tests.
 *
 * The button is DISABLED while the wallet cannot cover the action, with the reason
 * stated next to it, rather than letting the click fail with a 402-style error. The
 * backend does enforce it too — an `INSUFFICIENT_CREDIT` event mid-stream raises the
 * access issue and refunds nothing — but a user should not have to learn the price
 * by being refused.
 */
const RECENT_STORAGE_KEY = 'enpractice:vocab-check:recent';
const MAX_RECENT_LOOKUPS = 20;
const MAX_CACHED_MARKDOWN_LEN = 6000;

function readRecentLookups() {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
        const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed
            .filter((item) => item && typeof item.word === 'string' && item.word.trim())
            .slice(0, MAX_RECENT_LOOKUPS)
            .map((item) => ({
                word: item.word.trim(),
                markdown: typeof item.markdown === 'string' ? item.markdown.slice(0, MAX_CACHED_MARKDOWN_LEN) : '',
            }));
    } catch {
        return [];
    }
}

function writeRecentLookups(items) {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
        const payload = items.slice(0, MAX_RECENT_LOOKUPS).map((item) => ({
            word: item.word,
            markdown: typeof item.markdown === 'string' ? item.markdown.slice(0, MAX_CACHED_MARKDOWN_LEN) : '',
        }));
        window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
        /* Ignore storage quota or private-mode failures. */
    }
}

function mergeRecentLookups(incoming, existing) {
    const merged = [];
    const seen = new Set();
    for (const item of [...incoming, ...existing]) {
        const trimmed = typeof item?.word === 'string' ? item.word.trim() : '';
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (seen.has(key)) {
            /* Backfill cached markdown if a newer entry has none yet. */
            const prev = merged.find((entry) => entry.word.toLowerCase() === key);
            if (prev && !prev.markdown && typeof item.markdown === 'string' && item.markdown) {
                prev.markdown = item.markdown.slice(0, MAX_CACHED_MARKDOWN_LEN);
            }
            continue;
        }
        seen.add(key);
        merged.push({
            word: trimmed,
            requestId: item.requestId ?? null,
            markdown: typeof item.markdown === 'string' ? item.markdown.slice(0, MAX_CACHED_MARKDOWN_LEN) : '',
        });
        if (merged.length >= MAX_RECENT_LOOKUPS) break;
    }
    return merged;
}

export default function VocabularyCheckPage() {
    const { t } = useTranslation();
    const { isAuthenticated } = useAuth();

    const { start, cancel, requestsById, isConnected, costEntry } = useVocabularyExplain();
    const credit = useCredit();
    const { addWord } = useWordMutations();

    const [word, setWord] = useState('');
    const [context, setContext] = useState('');
    const [activeId, setActiveId] = useState(null);
    const [selectedCached, setSelectedCached] = useState(null);
    const [storedRecent, setStoredRecent] = useState(readRecentLookups);
    const [savedById, setSavedById] = useState({});
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [inputError, setInputError] = useState(null);

    const cost = getCreditCostDisplay(costEntry);
    const balance = credit.availableBalance;
    const balanceKnown = balance !== null && balance !== undefined;
    const insufficient = Boolean(cost) && balanceKnown && balance < Number(costEntry?.cost ?? 0);

    /**
     * The stream to show.
     *
     * Falls back to the NEWEST request when nothing has been explicitly selected.
     * That is not a convenience: a stream can begin without this page's own submit
     * handler — a reconnect, or a request started before a navigation — and the first
     * version rendered the intro card while the answer was already streaming into
     * `requestsById`. In other words the user paid for an explanation and saw
     * nothing, which is the worst outcome this screen can produce.
     */
    const ordered = useMemo(() => Object.values(requestsById), [requestsById]);
    const active = activeId ? requestsById[activeId] : (selectedCached ?? ordered[ordered.length - 1] ?? null);
    const activeKey = active ? (active.requestId ?? active.word) : null;
    const isSaved = Boolean(activeKey && savedById[activeKey]);
    const streaming = active?.status === 'pending' || active?.status === 'streaming';

    /** Recent lookups, newest first, deduplicated and capped at 20 (persisted in localStorage). */
    const recent = useMemo(() => {
        const liveNewestFirst = ordered
            .filter((r) => r.word)
            .slice()
            .reverse()
            .map((r) => ({
                word: r.word,
                requestId: r.requestId,
                markdown: r.status === 'complete' ? (r.markdown ?? '') : '',
            }));
        return mergeRecentLookups(liveNewestFirst, storedRecent);
    }, [ordered, storedRecent]);

    useEffect(() => {
        if (recent.length > 0) {
            writeRecentLookups(recent);
        }
    }, [recent]);

    async function onExplain(e) {
        e?.preventDefault?.();
        setInputError(null);
        setSaveError(null);

        const trimmed = word.trim();
        if (!trimmed) {
            setInputError(t('vocabCheck.wordRequired'));
            return;
        }
        try {
            const id = await start(trimmed);
            setSelectedCached(null);
            setStoredRecent((prev) => mergeRecentLookups([{ word: trimmed }], prev));
            if (id) setActiveId(id);
        } catch (error) {
            /* `normalizeVocabularyExplainWord` throws INVALID_REQUEST for a word
               over 100 characters, and the guest path throws when quota-blocked.
               Both are the user's situation, not a crash. */
            setInputError(
                error?.code === 'INVALID_REQUEST'
                    ? t('vocabCheck.wordTooLong')
                    : error?.code === 'GUEST_DAILY_LIMIT_REACHED'
                      ? t('vocabCheck.quotaReached')
                      : t('common.error.generic')
            );
        }
    }

    function speak(text) {
        if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
    }

    async function onSave() {
        if (!active?.word || saving || isSaved) return;
        setSaveError(null);
        setSaving(true);
        try {
            await addWord({
                word: active.word,
                meaning: t('vocabCheck.savedFromExplain'),
                explanation: active.markdown?.slice(0, 2000),
                sourceType: 'WORD_EXPLORER',
            });
            if (activeKey) {
                setSavedById((prev) => ({ ...prev, [activeKey]: true }));
            }
        } catch (err) {
            const serverMessage =
                err?.response?.data?.message ||
                err?.data?.message ||
                (err?.message && !/^Request failed with status code/i.test(err.message)
                    ? err.message
                    : null);
            setSaveError(serverMessage || t('common.error.generic'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <>
            {/* The anchor strip — FOR A VISITOR ONLY.
                Inside the shell this page already has a header (title, notification bell, avatar)
                and two navigation affordances, so rendering this strip too would stack two headers
                and offer a "Đăng nhập" button to someone who is already signed in.
                It exists at all because the guest surface has no chrome of its own: without it the
                page opened straight onto an input card floating on the canvas with no brand above
                it and no way back to the product, which reads as a broken app rather than as a
                deliberate no-chrome trial.

                Same surface/border tokens as the landing header and the shell header, but slimmer
                and with nothing in it that needs an account. Deliberately NOT a <nav>: this surface
                has no navigation, and App.test.jsx asserts that no nav landmark renders for a
                guest. A fragment rather than a page wrapper: `body` already carries the canvas
                background and `min-height: 100dvh`, so nothing else is needed to keep the guest
                surface full-bleed. */}
            {!isAuthenticated ? (
                <header className="sticky top-0 z-30 border-b-2 border-[var(--border)] bg-[var(--surface)]">
                    <div className="mx-auto flex min-h-14 w-full max-w-[820px] items-center gap-3 px-3.5">
                        <Link to="/" className="flex items-center gap-2.5">
                            <Lexi mood="idle" size="xs" eager />
                            <span className="t-label">{t('common.appName')}</span>
                        </Link>
                        <span className="flex-1" />
                        <ButtonLink to="/login" size="sm" variant="primary">
                            {t('common.login')}
                        </ButtonLink>
                    </div>
                </header>
            ) : null}

            <div className="mx-auto flex w-full max-w-[820px] flex-col gap-4 px-3.5 pt-5 pb-10">
                <p className="t-micro muted">{t('vocabCheck.subtitle')}</p>
                {/* Why this screen has no shell around it, said in words rather than
                    left for the visitor to interpret as a broken page. Only true for a visitor —
                    a signed-in learner IS inside the shell, so the sentence would contradict what
                    is on screen. */}
                {!isAuthenticated ? <p className="t-micro muted">{t('landing.guestCaveat')}</p> : null}

                {/* --- the input ------------------------------------------------ */}
                <Card level="edge" padding="xl">
                    <form onSubmit={onExplain} className="flex flex-col gap-3">
                        <label className="flex flex-col gap-1.5">
                            <span className="t-label">{t('vocabCheck.wordLabel')}</span>
                            <span className="flex gap-2">
                                <span className="relative flex flex-1 items-center">
                                    <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 text-[var(--ink-muted)]" />
                                    <input
                                        className="min-h-12 w-full rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] pl-11 pr-3.5"
                                        placeholder={t('vocabCheck.wordPlaceholder')}
                                        value={word}
                                        onChange={(e) => setWord(e.target.value)}
                                        autoComplete="off"
                                        autoCapitalize="none"
                                        spellCheck="false"
                                        aria-describedby={inputError ? 'word-error' : undefined}
                                    />
                                </span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="md"
                                    iconOnly
                                    aria-label={t('dictionary.listen')}
                                    onClick={() => speak(word)}
                                    disabled={!word.trim()}
                                >
                                    <Volume2 size={18} aria-hidden="true" />
                                </Button>
                            </span>
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="t-label">{t('vocabCheck.contextLabel')}</span>
                            <textarea
                                className="min-h-[84px] resize-y rounded-[var(--r-control)] border-2 border-[var(--border-strong)] bg-[var(--surface)] p-3.5"
                                placeholder={t('vocabCheck.contextPlaceholder')}
                                value={context}
                                onChange={(e) => setContext(e.target.value)}
                                rows={3}
                            />
                            <span className="t-micro muted">{t('vocabCheck.contextHint')}</span>
                        </label>

                        {inputError ? (
                            <p id="word-error" role="alert" className="t-micro flex items-center gap-2 text-[var(--wrong)]">
                                <AlertTriangle size={14} aria-hidden="true" />
                                {inputError}
                            </p>
                        ) : null}

                        {/* THE COST IS HERE, ON THE BUTTON, BEFORE IT IS PRESSED. */}
                        <div className="flex flex-wrap items-center gap-3">
                            <Button
                                type="submit"
                                variant="primary"
                                size="lg"
                                disabled={streaming || insufficient}
                                aria-describedby={insufficient ? 'cost-note' : undefined}
                            >
                                {streaming ? (
                                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                                ) : (
                                    <Sparkles size={18} aria-hidden="true" />
                                )}
                                {cost ? t('vocabCheck.explainWithCost', { amount: cost.amountLabel }) : t('vocabCheck.explain')}
                            </Button>

                            {streaming ? (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="md"
                                    onClick={() => {
                                        cancel(activeId);
                                        setActiveId(null);
                                    }}
                                >
                                    <X size={16} aria-hidden="true" />
                                    {t('common.cancel')}
                                </Button>
                            ) : null}

                            <span id="cost-note" className="t-micro muted flex items-center gap-1.5">
                                <Coins size={14} aria-hidden="true" />
                                {insufficient
                                    ? t('vocabCheck.insufficient', {
                                          need: Number(costEntry?.cost ?? 0),
                                          have: balanceKnown ? balance : '—',
                                      })
                                    : t('vocabCheck.freeNote')}
                            </span>
                        </div>

                        {!isConnected ? (
                            <p className="t-micro muted flex items-center gap-2">
                                <Clock size={14} aria-hidden="true" />
                                {t('vocabCheck.connecting')}
                            </p>
                        ) : null}
                    </form>
                </Card>

                {/* --- the streamed answer -------------------------------------- */}
                {active ? (
                    <Card level="hero" padding="xl" aria-live="polite" aria-busy={streaming}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                                <h2 className="t-h2 break-words">{active.word}</h2>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    iconOnly
                                    aria-label={t('dictionary.listen')}
                                    onClick={() => speak(active.word)}
                                >
                                    <Volume2 size={16} aria-hidden="true" />
                                </Button>
                            </div>
                            <Chip tone={active.status === 'error' ? 'wrong' : streaming ? 'amber' : 'teal'}>
                                {t(
                                    active.status === 'error'
                                        ? 'vocabCheck.statusError'
                                        : streaming
                                          ? 'vocabCheck.statusStreaming'
                                          : 'vocabCheck.statusComplete'
                                )}
                            </Chip>
                        </div>

                        {active.status === 'error' ? (
                            <div role="alert" className="mt-3 flex gap-3">
                                <span aria-hidden="true" className="text-[var(--wrong)]">
                                    <AlertTriangle size={20} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <strong className="t-label block">{t('vocabCheck.streamError')}</strong>
                                    <p className="t-micro muted mt-1">
                                        {active.errorCode === 'INSUFFICIENT_CREDIT'
                                            ? t('common.error.notEnoughCreditsHint')
                                            : (active.errorMessage ?? t('common.error.generic'))}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <>
                                <Markdown content={active.markdown} className="mt-3" />
                                {/* Two skeleton lines while streaming: a bare spinner
                                    would hide how much is already readable. */}
                                {streaming ? (
                                    <div className="mt-3 flex flex-col gap-2" aria-hidden="true">
                                        <span className="block h-3.5 w-full animate-pulse rounded bg-[var(--surface-alt)]" />
                                        <span className="block h-3.5 w-3/5 animate-pulse rounded bg-[var(--surface-alt)]" />
                                    </div>
                                ) : null}
                            </>
                        )}

                        {active.status === 'complete' ? (
                            <div className="mt-4 flex flex-col gap-2 border-t-2 border-[var(--border)] pt-3.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        size="sm"
                                        variant="secondary"
                                        onClick={onSave}
                                        disabled={saving || isSaved}
                                        aria-busy={saving || undefined}
                                        className={
                                            isSaved
                                                ? '!border-[var(--correct)] !bg-[var(--correct-soft)] !text-[var(--correct)] !shadow-none'
                                                : undefined
                                        }
                                    >
                                        {saving ? (
                                            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                                        ) : isSaved ? (
                                            <Check size={15} aria-hidden="true" />
                                        ) : (
                                            <BookPlus size={15} aria-hidden="true" />
                                        )}
                                        {isSaved ? t('vocabCheck.saved') : t('vocabCheck.saveToNotebook')}
                                    </Button>
                                    <ButtonLink size="sm" variant="ghost" to="/dictionary">
                                        {t('vocabTest.openDictionary')}
                                    </ButtonLink>
                                </div>
                                {saveError ? (
                                    <p
                                        role="alert"
                                        className="t-micro flex items-center gap-1.5 font-semibold text-[var(--wrong)]"
                                    >
                                        <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
                                        {saveError}
                                    </p>
                                ) : null}
                            </div>
                        ) : null}
                    </Card>
                ) : (
                    <Card level="flat" padding="xl" className="flex items-center gap-4">
                        <Lexi mood="explain" size="md" />
                        <p className="t-body soft">{t('vocabCheck.intro')}</p>
                    </Card>
                )}

                {/* --- recent lookups ------------------------------------------- */}
                {recent.length > 0 ? (
                    <div className="flex flex-col gap-2">
                        <span className="t-micro muted">{t('vocabCheck.recent')}</span>
                        <div className="flex flex-wrap gap-1.5">
                            {recent.map((r) => {
                                const isCurrent =
                                    active?.word && active.word.toLowerCase() === r.word.toLowerCase();
                                return (
                                    <button
                                        key={r.word.toLowerCase()}
                                        type="button"
                                        onClick={() => {
                                            setWord(r.word);
                                            setSaveError(null);
                                            if (r.requestId && requestsById[r.requestId]) {
                                                setSelectedCached(null);
                                                setActiveId(r.requestId);
                                            } else if (r.markdown) {
                                                setActiveId(null);
                                                setSelectedCached({
                                                    requestId: `cached:${r.word.toLowerCase()}`,
                                                    word: r.word,
                                                    status: 'complete',
                                                    markdown: r.markdown,
                                                });
                                            } else {
                                                setActiveId(null);
                                                setSelectedCached(null);
                                            }
                                        }}
                                        aria-label={`${t('vocabCheck.reopen')}: ${r.word}`}
                                    >
                                        <Chip tone={isCurrent ? 'teal' : 'neutral'}>{r.word}</Chip>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : null}

                <div className="flex justify-center">
                    <Link to="/dictionary" className="t-label text-[var(--teal)]">
                        {t('vocabCheck.goToNotebook')}
                    </Link>
                </div>
            </div>
        </>
    );
}
