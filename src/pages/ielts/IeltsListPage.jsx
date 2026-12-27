import { Suspense, lazy, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import {
    Headphones,
    BookOpen,
    PenLine,
    Mic,
    Clock,
    ListChecks,
    RotateCcw,
    ArrowRight,
} from "lucide-react";
import { Card, RowBox } from "../../components/ui/Card";
import { ButtonLink } from "../../components/ui/Button";
import { Band, Chip, SkeletonCard } from "../../components/ui/Primitives";
import { AsyncBoundary } from "../../components/ui/AsyncBoundary";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { readPage, unwrapData } from "../../api/envelope";
import { ieltsApi } from "../../api";
import {
    SKILL_LABEL_KEYS,
    DIFFICULTY_LABEL_KEYS,
    SKILL_TONE,
    DIFFICULTY_TONE,
} from "../../features/ielts/useIeltsDetail";
import { getIeltsAccuracy, normalizeIeltsHubSkill } from "../../utils/ielts";

const WritingListPage = lazy(() => import("../writing/WritingListPage"));
const SpeakingListPage = lazy(() => import("../speaking/SpeakingListPage"));

/**
 * Unified IELTS hub — `/ielts?skill=LISTENING|READING|WRITING|SPEAKING`.
 *
 * Defaults to `LISTENING` (the old "All" pill was removed). Listening and Reading
 * render the filtered IELTS test library; Writing and Speaking render their own
 * task/topic lists directly inside the hub so learners switch all four skills in place.
 */
const SKILL_PILLS = [
    {
        key: "listening",
        skill: "LISTENING",
        to: "/ielts?skill=LISTENING",
        icon: Headphones,
    },
    {
        key: "reading",
        skill: "READING",
        to: "/ielts?skill=READING",
        icon: BookOpen,
    },
    {
        key: "writing",
        skill: "WRITING",
        to: "/ielts?skill=WRITING",
        icon: PenLine,
    },
    {
        key: "speaking",
        skill: "SPEAKING",
        to: "/ielts?skill=SPEAKING",
        icon: Mic,
    },
];

const SKILL_PILL_LABEL_KEYS = {
    listening: "ielts.skill.listening",
    reading: "ielts.skill.reading",
    writing: "ielts.skill.writing",
    speaking: "ielts.skill.speaking",
};

function IeltsSkillLibrary({ skill }) {
    const { t } = useTranslation();

    const tests = useAsyncResource(
        async () => {
            const raw = await ieltsApi.getTests({
                page: 0,
                size: 24,
                skill,
            });
            const items = readPage(raw).items;

            const scores = {};
            if (items.length) {
                try {
                    for (const row of unwrapData(
                        await ieltsApi.getHighestScores(
                            items.map((test) => test.id),
                        ),
                    )) {
                        scores[row.testId] = row;
                    }
                } catch {
                    /* Swallowed so the test list remains usable if scores fail. */
                }
            }

            return { items, scores };
        },
        { initialData: { items: [], scores: {} }, deps: [skill] },
    );

    const list = tests.data?.items ?? [];
    const scores = tests.data?.scores ?? {};
    const reload = useCallback(() => tests.reload(), [tests]);

    return (
        <>
            <div className="flex items-center justify-between">
                <h2 className="t-h2">{t("ielts.available")}</h2>
                <Link
                    to="/ielts/history"
                    className="inline-flex items-center gap-1.5 text-sm font-bold"
                >
                    <Clock size={16} aria-hidden="true" />
                    {t("ielts.history")}
                </Link>
            </div>

            <AsyncBoundary
                loading={tests.loading}
                error={tests.error}
                isEmpty={!tests.loading && !tests.error && list.length === 0}
                onRetry={reload}
                skeleton={
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }, (_, i) => (
                            <SkeletonCard key={i} lines={3} />
                        ))}
                    </div>
                }
                emptyTitle={t("ielts.emptyFilterTitle")}
                emptyBody={t("ielts.empty")}
                emptyMood="reading"
                emptyAction={
                    <ButtonLink
                        to="/vocabulary?tab=test"
                        size="sm"
                        variant="primary"
                    >
                        {t("home.suggestVocab")}
                    </ButtonLink>
                }
            >
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((test) => {
                        const id = test?.id;
                        const title = test?.title ?? t("ielts.untitled");
                        const testSkill = String(test?.skill ?? "").toUpperCase();
                        const minutes = test?.timeLimitMinutes ?? null;
                        const questionCount = test?.totalQuestions ?? null;
                        const difficulty = String(
                            test?.difficulty ?? "",
                        ).toUpperCase();

                        const score = scores[id];
                        const attempted = score?.attempted === true;
                        const band =
                            attempted &&
                            typeof score.highestBandScore === "number"
                                ? score.highestBandScore
                                : null;
                        const measured =
                            attempted &&
                            typeof score.correctCount === "number" &&
                            typeof score.totalQuestions === "number" &&
                            score.totalQuestions > 0;
                        const accuracy = measured
                            ? Math.round(getIeltsAccuracy(score))
                            : null;
                        const action = t(
                            attempted ? "ielts.retake" : "ielts.startTest",
                        );

                        return (
                            <li key={id}>
                                <Card
                                    level="edge"
                                    padding="lg"
                                    className="flex h-full flex-col gap-3"
                                >
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <Chip
                                            tone={
                                                SKILL_TONE[testSkill] ?? "neutral"
                                            }
                                        >
                                            {SKILL_LABEL_KEYS[testSkill]
                                                ? t(SKILL_LABEL_KEYS[testSkill])
                                                : t("ielts.skill.all")}
                                        </Chip>
                                        {DIFFICULTY_TONE[difficulty] ? (
                                            <Chip
                                                tone={
                                                    DIFFICULTY_TONE[difficulty]
                                                }
                                            >
                                                {t(
                                                    DIFFICULTY_LABEL_KEYS[
                                                        difficulty
                                                    ],
                                                )}
                                            </Chip>
                                        ) : null}
                                        {band !== null ? (
                                            <Band
                                                value={band}
                                                className="ml-auto"
                                            />
                                        ) : null}
                                    </div>

                                    <h3
                                        title={title}
                                        className="t-h3 line-clamp-2 min-h-[2.75em] leading-snug"
                                    >
                                        {title}
                                    </h3>

                                    {questionCount || minutes || accuracy !== null ? (
                                        <RowBox
                                            center
                                            wrap
                                            className="gap-x-4 gap-y-2 px-3 py-2.5"
                                        >
                                            {questionCount ? (
                                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                                    <ListChecks
                                                        size={15}
                                                        className="shrink-0 text-[var(--teal)]"
                                                        aria-hidden="true"
                                                    />
                                                    {t("ielts.questionCount", {
                                                        count: questionCount,
                                                    })}
                                                </span>
                                            ) : null}
                                            {minutes ? (
                                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-soft)] tabular-nums">
                                                    <Clock
                                                        size={15}
                                                        className="shrink-0 text-[var(--info)]"
                                                        aria-hidden="true"
                                                    />
                                                    {t("ielts.timeLimit", {
                                                        count: minutes,
                                                    })}
                                                </span>
                                            ) : null}
                                            {accuracy !== null ? (
                                                <span
                                                    title={t(
                                                        "ielts.bestAccuracy",
                                                        { value: accuracy },
                                                    )}
                                                    aria-label={t(
                                                        "ielts.bestAccuracy",
                                                        { value: accuracy },
                                                    )}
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
                                    ) : null}

                                    <div className="mt-auto flex items-center gap-2 pt-1">
                                        <ButtonLink
                                            to={`/ielts/test/${encodeURIComponent(id)}`}
                                            variant="primary"
                                            size="sm"
                                            className="flex-1"
                                            aria-label={`${action}: ${title}`}
                                        >
                                            {attempted ? (
                                                <>
                                                    <RotateCcw
                                                        size={15}
                                                        aria-hidden="true"
                                                    />
                                                    {action}
                                                </>
                                            ) : (
                                                <>
                                                    {action}
                                                    <ArrowRight
                                                        size={15}
                                                        aria-hidden="true"
                                                    />
                                                </>
                                            )}
                                        </ButtonLink>
                                        {attempted && score?.attemptId ? (
                                            <ButtonLink
                                                to={`/ielts/result?attemptId=${encodeURIComponent(score.attemptId)}`}
                                                variant="ghost"
                                                size="sm"
                                                className="flex-1"
                                                aria-label={`${t("ielts.viewResult")}: ${title}`}
                                            >
                                                {t("ielts.viewResult")}
                                            </ButtonLink>
                                        ) : null}
                                    </div>
                                </Card>
                            </li>
                        );
                    })}
                </ul>
            </AsyncBoundary>
        </>
    );
}

export default function IeltsListPage() {
    const { t } = useTranslation();
    const [params] = useSearchParams();
    const activeSkill = normalizeIeltsHubSkill(params.get("skill"));

    const tabFallback = (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
                <SkeletonCard key={i} lines={3} />
            ))}
        </div>
    );

    return (
        <div className="flex flex-col gap-4">
            <ul
                aria-label={t("ielts.skillLabel")}
                className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
            >
                {SKILL_PILLS.map(({ key, skill, to, icon: Icon }) => {
                    const current = skill === activeSkill;
                    return (
                        <li key={key} className="shrink-0">
                            <Link
                                to={to}
                                aria-current={current ? "page" : undefined}
                                className={
                                    "inline-flex min-h-10 items-center gap-1.5 rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold whitespace-nowrap " +
                                    (current
                                        ? "border-[var(--teal)] bg-[var(--teal)] text-[var(--on-teal)]"
                                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]")
                                }
                            >
                                <Icon size={16} aria-hidden="true" />
                                {t(SKILL_PILL_LABEL_KEYS[key])}
                            </Link>
                        </li>
                    );
                })}
            </ul>

            {activeSkill === "WRITING" ? (
                <Suspense fallback={tabFallback}>
                    <WritingListPage />
                </Suspense>
            ) : activeSkill === "SPEAKING" ? (
                <Suspense fallback={tabFallback}>
                    <SpeakingListPage />
                </Suspense>
            ) : (
                <IeltsSkillLibrary skill={activeSkill} />
            )}
        </div>
    );
}
