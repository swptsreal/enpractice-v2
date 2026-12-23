import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, Link } from "react-router-dom";
import {
    Plus,
    RefreshCw,
    Clock,
    Loader2,
    AlertTriangle,
    ListChecks,
    RotateCcw,
    ArrowRight,
} from "lucide-react";
import { Lexi } from "../../components/mascot/Lexi";
import { Card, RowBox } from "../../components/ui/Card";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Chip, SkeletonCard } from "../../components/ui/Primitives";
import { AsyncBoundary } from "../../components/ui/AsyncBoundary";
import { isCreatedWithinLastDay } from "../../utils/date";
import {
    useVocabularyTestList,
    useGenerateVocabularyTest,
    isGenerating,
    isFailed,
    isNotEnoughDataError,
    VOCABULARY_SOURCES,
    SOURCE_LABEL_KEYS,
} from "../../features/vocabulary/useVocabularyTest";

/**
 * Vocabulary test list.
 *
 * The screen exists to answer "what can I do right now", so the states matter more
 * than the list itself:
 *
 *   GENERATING  the backend builds the paper asynchronously, so a freshly
 *               generated test is not playable for a few seconds. It renders as a
 *               real in-progress card, and the list polls until it settles — not
 *               as an empty card the user clicks into and gets nothing.
 *   FAILED      generation can genuinely fail; that is shown and offered a retry.
 *   not enough  an account with no vocabulary data cannot generate at all. The
 *   data        backend says so in words; the UI turns that into a pointer at the
 *               dictionary rather than a retry that cannot succeed.
 *
 * The skill filter from v1 is gone because the backend has no such filter: the
 * only real dimension here is the source, and sources are a closed enum.
 */
export default function VocabularyListPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [pending, setPending] = useState(false);
    const [generateError, setGenerateError] = useState(null);

    const list = useVocabularyTestList({ page: 0, size: 12 });
    const { generate, generating } = useGenerateVocabularyTest();

    async function onGenerate(questionCount) {
        setGenerateError(null);
        setPending(true);
        try {
            await generate({ questionCount, sources: [] });
            /* Start polling straight away so the new card appears in the list
               and updates its state automatically without navigating away. */
            list.pollNow();
        } catch (err) {
            setGenerateError(err);
        } finally {
            setPending(false);
        }
    }

    const notEnoughData = isNotEnoughDataError(generateError);

    return (
        <div className="flex flex-col gap-4">
            {/* --- generate ------------------------------------------------- */}
            <Card level="edge" padding="xl">
                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <Lexi mood="happy" size="md" />
                    <div className="min-w-0 flex-1">
                        <h2 className="t-h3">{t("vocabTest.generateTitle")}</h2>
                        <p className="t-body muted mt-1">
                            {t("vocabTest.generateBody")}
                        </p>
                        <p className="t-micro muted mt-1">
                            {t("vocabTest.sourcesNote", {
                                sources: VOCABULARY_SOURCES.filter(
                                    (s) => s !== "ALL",
                                )
                                    .map((s) => t(SOURCE_LABEL_KEYS[s]))
                                    .join(", "),
                            })}
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                        {[5, 10, 20].map((n) => (
                            <Button
                                key={n}
                                size="sm"
                                variant={n === 10 ? "primary" : "secondary"}
                                disabled={generating || pending}
                                onClick={() => onGenerate(n)}
                            >
                                <Plus size={15} aria-hidden="true" />
                                {t("vocabTest.generateCount", { count: n })}
                            </Button>
                        ))}
                    </div>
                </div>

                {generating || pending ? (
                    <p className="t-micro muted mt-3 flex items-center gap-2">
                        <Loader2
                            size={14}
                            className="animate-spin"
                            aria-hidden="true"
                        />
                        {t("vocabTest.generatingNow")}
                    </p>
                ) : null}

                {generateError ? (
                    <div
                        role="alert"
                        className="mt-3 flex gap-3 rounded-[var(--r-card)] border-2 border-[var(--border-strong)] p-3.5"
                    >
                        <span
                            aria-hidden="true"
                            className="text-[var(--wrong)]"
                        >
                            <AlertTriangle size={20} />
                        </span>
                        <div className="min-w-0 flex-1">
                            <strong className="t-label block">
                                {notEnoughData
                                    ? t("vocabTest.notEnoughDataTitle")
                                    : t("common.error.generic")}
                            </strong>
                            <p className="t-micro muted mt-1">
                                {notEnoughData
                                    ? t("vocabTest.notEnoughDataBody")
                                    : t("vocabTest.generateFailedBody")}
                            </p>
                            {notEnoughData ? (
                                <ButtonLink
                                    to="/dictionary"
                                    size="sm"
                                    variant="primary"
                                    className="mt-2"
                                >
                                    {t("vocabTest.openDictionary")}
                                </ButtonLink>
                            ) : null}
                        </div>
                    </div>
                ) : null}
            </Card>

            {/* --- the list ------------------------------------------------- */}
            <AsyncBoundary
                loading={list.loading}
                error={list.error}
                isEmpty={
                    !list.loading && !list.error && list.items.length === 0
                }
                onRetry={list.reload}
                skeleton={
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 3 }, (_, i) => (
                            <SkeletonCard key={i} lines={3} />
                        ))}
                    </div>
                }
                emptyTitle={t("vocabTest.emptyTitle")}
                emptyBody={t("vocabTest.emptyBody")}
                emptyAction={
                    <Button
                        size="sm"
                        variant="primary"
                        onClick={() => onGenerate(10)}
                        disabled={generating}
                    >
                        {t("vocabTest.generateCount", { count: 10 })}
                    </Button>
                }
            >
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {list.items.map((test) => {
                        const generatingThis = isGenerating(test.status);
                        const failedThis = isFailed(test.status);
                        const accuracy =
                            test.latestAccuracyPercent != null
                                ? Math.round(test.latestAccuracyPercent)
                                : null;
                        const isCompleted =
                            test.latestAttemptStatus === "COMPLETED" ||
                            (test.attemptCount > 0 && accuracy != null);
                        const isNew =
                            !isCompleted &&
                            isCreatedWithinLastDay(test.createdAt);
                        const title = test.title ?? t("vocabTest.untitled");
                        const hasHeaderRow =
                            generatingThis || failedThis || isNew;
                        const actionVerb = isCompleted
                            ? t("vocabTest.retake")
                            : t("vocabTest.start");

                        return (
                            <li key={test.testId}>
                                <Card
                                    level="edge"
                                    padding="lg"
                                    className="flex h-full flex-col gap-3"
                                >
                                    {hasHeaderRow ? (
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {generatingThis ? (
                                                <Chip
                                                    tone="amber"
                                                    icon={Loader2}
                                                >
                                                    {t(
                                                        "vocabTest.statusGenerating",
                                                    )}
                                                </Chip>
                                            ) : failedThis ? (
                                                <Chip
                                                    tone="wrong"
                                                    icon={AlertTriangle}
                                                >
                                                    {t(
                                                        "vocabTest.statusFailed",
                                                    )}
                                                </Chip>
                                            ) : null}
                                            {isNew ? (
                                                <Chip tone="amber">
                                                    {t("vocabTest.tagNew")}
                                                </Chip>
                                            ) : null}
                                        </div>
                                    ) : null}

                                    <h3
                                        title={title}
                                        className="t-h3 line-clamp-2 min-h-[2.75em] leading-snug"
                                    >
                                        {title}
                                    </h3>

                                    <RowBox
                                        center
                                        wrap
                                        className="gap-x-4 gap-y-2 px-3 py-2.5"
                                    >
                                        {test.questionCount ? (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                                <ListChecks
                                                    size={15}
                                                    className="shrink-0 text-[var(--teal)]"
                                                    aria-hidden="true"
                                                />
                                                {t("vocabTest.questionCount", {
                                                    count: test.questionCount,
                                                })}
                                            </span>
                                        ) : null}
                                        {test.estimatedMinutes ? (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                                <Clock
                                                    size={15}
                                                    className="shrink-0 text-[var(--info)]"
                                                    aria-hidden="true"
                                                />
                                                {t("home.minutes", {
                                                    count: test.estimatedMinutes,
                                                })}
                                            </span>
                                        ) : null}
                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                            <RotateCcw
                                                size={15}
                                                className="shrink-0 text-[var(--attention)]"
                                                aria-hidden="true"
                                            />
                                            {test.attemptCount > 0
                                                ? t("vocabTest.attemptCount", {
                                                      count: test.attemptCount,
                                                  })
                                                : t("vocabTest.notAttempted")}
                                        </span>
                                        {accuracy != null ? (
                                            <span
                                                className={
                                                    "ml-auto inline-flex h-[22px] shrink-0 items-center rounded-[var(--r-chip)] px-2 font-mono text-xs font-bold tabular-nums " +
                                                    (accuracy >= 80
                                                        ? "bg-[var(--teal-soft)] text-[var(--teal)]"
                                                        : "bg-[var(--amber-soft)] text-[var(--attention)]")
                                                }
                                            >
                                                {accuracy}%
                                            </span>
                                        ) : null}
                                    </RowBox>

                                    <div className="mt-auto pt-1">
                                        <Button
                                            variant={
                                                generatingThis ||
                                                failedThis ||
                                                isCompleted
                                                    ? "ghost"
                                                    : "primary"
                                            }
                                            size="sm"
                                            block
                                            disabled={generatingThis}
                                            aria-label={`${actionVerb}: ${title}`}
                                            onClick={() =>
                                                navigate(
                                                    `/vocabulary/test?testId=${encodeURIComponent(test.testId)}`,
                                                )
                                            }
                                        >
                                            {generatingThis ? (
                                                t("vocabTest.waitForReady")
                                            ) : failedThis ? (
                                                t("vocabTest.viewFailed")
                                            ) : isCompleted ? (
                                                <>
                                                    <RotateCcw
                                                        size={15}
                                                        aria-hidden="true"
                                                    />
                                                    {t("vocabTest.retake")}
                                                </>
                                            ) : (
                                                <>
                                                    {t("vocabTest.start")}
                                                    <ArrowRight
                                                        size={15}
                                                        aria-hidden="true"
                                                    />
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </Card>
                            </li>
                        );
                    })}
                </ul>
            </AsyncBoundary>

            <div className="flex flex-wrap items-center justify-center gap-4">
                <Link
                    to="/vocabulary/history"
                    className="t-label text-[var(--teal)]"
                >
                    <span className="inline-flex items-center gap-2">
                        <Clock size={16} aria-hidden="true" />
                        {t("vocabTest.historyLink")}
                    </span>
                </Link>
                {list.items.some((item) => isGenerating(item.status)) ? (
                    <Button size="sm" variant="ghost" onClick={list.reload}>
                        <RefreshCw size={15} aria-hidden="true" />
                        {t("common.retry")}
                    </Button>
                ) : null}
            </div>
        </div>
    );
}
