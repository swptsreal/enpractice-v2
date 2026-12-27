import { useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, BookOpen, Check, Clock, RotateCcw, Star } from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { ButtonLink } from '../../components/ui/Button';
import { Chip, PassportStamp, Stat } from '../../components/ui/Primitives';
import { Lexi } from '../../components/mascot/Lexi';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';

function formatDuration(seconds = 0) {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Vocabulary Lesson Result — `/vocabulary/lessons/:lessonId/result` (mockup `06d-vocabulary-lesson-result.html`).
 *
 * Inside the app shell: once the lesson is over, exits are navigation. Reports real accuracy,
 * XP earned, and each synced word's actual SRS schedule returned by the server.
 */
export default function VocabularyLessonResultPage() {
    const { lessonId } = useParams();
    const { state } = useLocation();
    const { t } = useTranslation();

    const result = state?.result ?? null;
    const fromIeltsPath = Boolean(state?.fromIeltsPath);
    const subtitle = result ? `${result.topicTitle} · ${result.lessonTitle}` : null;
    useSetPageHeaderSubtitle(subtitle);

    if (!result) {
        return (
            <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4">
                <Card level="edge" padding="xl" className="flex flex-col items-center gap-3 text-center">
                    <Lexi mood="reading" size="md" />
                    <h2 className="t-h3">{t('vocabCurriculum.resultTitle')}</h2>
                    <ButtonLink to="/path?tab=vocabulary" variant="primary">
                        {t('vocabCurriculum.backToVocabPath')}
                    </ButtonLink>
                </Card>
            </div>
        );
    }

    const syncedWords = result.syncedWords ?? [];

    function srsChip(word) {
        if (word.syncAction === 'PRESERVED_HIGHER_LEVEL') {
            return {
                tone: 'correct',
                label: t('vocabCurriculum.srsPreserved', { level: word.proficiencyLevel }),
            };
        }
        if (word.missedInLesson || word.syncAction === 'UPDATED_EARLY_REVIEW') {
            return {
                tone: 'amber',
                label: t('vocabCurriculum.srsEarly', { level: word.proficiencyLevel }),
            };
        }
        return {
            tone: 'teal',
            label: t('vocabCurriculum.srsNextDay', { level: word.proficiencyLevel }),
        };
    }

    return (
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
            <Card
                level="edge"
                radius="hero"
                journal
                padding="xl"
                className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left"
            >
                <Lexi
                    mood={result.passed ? 'congrats' : 'think'}
                    size="lg"
                    interactive
                    label={result.passed ? t('vocabCurriculum.resultPassed') : t('vocabCurriculum.resultTitle')}
                />
                <div className="min-w-0 flex-1">
                    {result.unlockedNext ? (
                        <Chip tone="correct" icon={Check}>
                            {t('vocabCurriculum.unlockedNextChip')}
                        </Chip>
                    ) : null}
                    <h2 className="t-display mt-2 text-[1.75rem]">
                        {result.passed
                            ? t('vocabCurriculum.resultPassed')
                            : t('vocabCurriculum.resultCheckpointFailed', {
                                  threshold: result.passThresholdPercent || 80,
                              })}
                    </h2>
                    <p className="t-body soft mt-1">
                        {result.passed
                            ? t('vocabCurriculum.resultPassedBody')
                            : t('vocabCurriculum.resultCheckpointFailedBody', {
                                  accuracy: result.accuracy,
                              })}
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                        {result.xpEarned > 0 ? (
                            <Chip tone="amber" icon={Star}>
                                +{result.xpEarned} XP
                            </Chip>
                        ) : null}
                        <Chip tone="vocab">{result.accuracy}%</Chip>
                        <Chip>{formatDuration(result.durationSeconds)}</Chip>
                    </div>
                </div>
                {result.passed ? (
                    <PassportStamp
                        tone="teal"
                        label={`${result.accuracy}%`}
                        sublabel={result.topicTitle}
                        className="hidden shrink-0 lg:inline-flex"
                    />
                ) : null}
            </Card>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat
                    value={String(syncedWords.length)}
                    label={t('vocabCurriculum.statWords')}
                    tone="teal"
                    icon={BookOpen}
                />
                <Stat
                    value={`${result.accuracy}%`}
                    label={t('vocabCurriculum.statAccuracy')}
                    icon={Check}
                />
                <Stat
                    value={formatDuration(result.durationSeconds)}
                    label={t('vocabCurriculum.statDuration')}
                    icon={Clock}
                />
                <Stat
                    value={`+${result.xpEarned}`}
                    label={t('vocabCurriculum.statXp')}
                    tone="amber"
                    icon={Star}
                />
            </div>

            {syncedWords.length > 0 ? (
                <Card level="edge" padding="lg">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="t-h3">{t('vocabCurriculum.syncedTitle')}</h3>
                            <p className="t-micro muted">
                                {t('vocabCurriculum.syncedSubtitle', {
                                    topic: result.topicTitle,
                                    cefr: result.cefrLevel,
                                })}
                            </p>
                        </div>
                        <ButtonLink to="/dictionary" variant="ghost" size="sm">
                            {t('vocabCurriculum.openNotebook')}
                        </ButtonLink>
                    </div>

                    <ul className="mt-3.5 flex list-none flex-col gap-2">
                        {syncedWords.map((w) => {
                            const chip = srsChip(w);
                            return (
                                <li key={w.wordId}>
                                    <RowBox center wrap className="justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <strong className="t-label">{w.word}</strong>
                                                {w.phonetic ? (
                                                    <span className="t-micro muted font-mono">
                                                        {w.phonetic}
                                                    </span>
                                                ) : null}
                                            </div>
                                            <span className="t-micro soft mt-0.5 block">
                                                {w.meaningVi}
                                            </span>
                                        </div>
                                        <Chip tone={chip.tone}>{chip.label}</Chip>
                                    </RowBox>
                                </li>
                            );
                        })}
                    </ul>
                </Card>
            ) : null}

            <div className="flex flex-wrap gap-3">
                {!result.passed ? (
                    <ButtonLink
                        to={`/vocabulary/lessons/${lessonId}${fromIeltsPath ? '?from=ielts-path' : ''}`}
                        variant="primary"
                        size="lg"
                        className="flex-1"
                    >
                        <RotateCcw size={18} aria-hidden="true" />
                        {t('vocabCurriculum.retryCheckpointCta')}
                    </ButtonLink>
                ) : fromIeltsPath ? (
                    <ButtonLink to="/path" variant="primary" size="lg" className="flex-1">
                        {t('ieltsPath.backToPath')}
                        <ArrowRight size={18} aria-hidden="true" />
                    </ButtonLink>
                ) : result.nextLessonId ? (
                    <ButtonLink
                        to={`/vocabulary/lessons/${result.nextLessonId}`}
                        variant="primary"
                        size="lg"
                        className="flex-1"
                    >
                        {t('vocabCurriculum.nextLessonCta', { title: result.nextLessonTitle })}
                        <ArrowRight size={18} aria-hidden="true" />
                    </ButtonLink>
                ) : null}

                {!fromIeltsPath ? (
                    <ButtonLink to="/path?tab=vocabulary" variant="ghost" size="lg">
                        {t('vocabCurriculum.backToVocabPath')}
                    </ButtonLink>
                ) : null}
            </div>
        </div>
    );
}
