import { Suspense, lazy } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen, Clock, Target } from 'lucide-react';
import { ButtonLink } from '../../components/ui/Button';
import { SkeletonCard } from '../../components/ui/Primitives';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';

const VocabularyTopicsPage = lazy(() => import('./VocabularyTopicsPage'));
const ReviewConfigPage = lazy(() => import('../evaluation/ReviewConfigPage'));
const VocabularyListPage = lazy(() => import('./VocabularyListPage'));

const VOCAB_TABS = [
    {
        id: 'topics',
        to: '/vocabulary?tab=topics',
        labelKey: 'vocabCurriculum.vocabTabTopics',
        icon: BookOpen,
    },
    {
        id: 'review',
        to: '/vocabulary?tab=review',
        labelKey: 'vocabCurriculum.vocabTabReview',
        icon: Clock,
    },
    {
        id: 'test',
        to: '/vocabulary?tab=test',
        labelKey: 'vocabCurriculum.vocabTabTest',
        icon: Target,
    },
];

function normalizeVocabTab(raw) {
    const value = String(raw ?? '').trim().toLowerCase();
    if (value === 'review' || value === 'test' || value === 'topics') {
        return value;
    }
    return 'topics';
}

function TestTabPanel() {
    const { t } = useTranslation();
    useSetPageHeaderSubtitle(t('vocabCurriculum.vocabTestHubSubtitle'));
    return <VocabularyListPage />;
}

/**
 * Unified Vocabulary hub — `/vocabulary?tab=topics|review|test`.
 *
 * Groups the three vocabulary workflows under one primary destination:
 *   - `topics` (default) -> `VocabularyTopicsPage` (`08b`)
 *   - `review`           -> `ReviewConfigPage` (`15`)
 *   - `test`             -> `VocabularyListPage` (`08`, unified Trắc nghiệm & Đọc hiểu)
 *
 * Legacy `?tab=reading` redirects cleanly to `?tab=test&type=reading`.
 */
export default function VocabularyHubPage() {
    const { t } = useTranslation();
    const [params] = useSearchParams();
    const rawTab = String(params.get('tab') ?? '').trim().toLowerCase();

    if (rawTab === 'reading') {
        return <Navigate to="/vocabulary?tab=test&type=reading" replace />;
    }

    const activeTab = normalizeVocabTab(rawTab);

    const fallback = (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
                <SkeletonCard key={i} lines={3} />
            ))}
        </div>
    );

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <ul
                    aria-label={t('vocabCurriculum.vocabHubLabel')}
                    className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
                >
                    {VOCAB_TABS.map(({ id, to, labelKey, icon: Icon }) => {
                        const current = id === activeTab;
                        return (
                            <li key={id} className="shrink-0">
                                <Link
                                    to={to}
                                    aria-current={current ? 'page' : undefined}
                                    className={
                                        'inline-flex min-h-10 items-center gap-1.5 rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold whitespace-nowrap ' +
                                        (current
                                            ? 'border-[var(--teal)] bg-[var(--teal)] text-[var(--on-teal)]'
                                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]')
                                    }
                                >
                                    <Icon size={16} aria-hidden="true" />
                                    {t(labelKey)}
                                </Link>
                            </li>
                        );
                    })}
                </ul>

                <ButtonLink to="/path?tab=vocabulary" variant="ghost" size="sm" className="shrink-0">
                    <Target size={16} aria-hidden="true" />
                    {t('vocabCurriculum.pathTabVocab')}
                </ButtonLink>
            </div>

            <Suspense fallback={fallback}>
                {activeTab === 'review' ? (
                    <ReviewConfigPage />
                ) : activeTab === 'test' ? (
                    <TestTabPanel />
                ) : (
                    <VocabularyTopicsPage />
                )}
            </Suspense>
        </div>
    );
}
