import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PageHeaderProvider } from '../../app/PageHeaderContext';

const apiMocks = {
    getTracks: vi.fn(),
    activateTrack: vi.fn(),
    getPath: vi.fn(),
    startLesson: vi.fn(),
    completeLesson: vi.fn(),
    listTopics: vi.fn(),
    getTopicDetail: vi.fn(),
    createQuickPractice: vi.fn(),
    saveTopicWord: vi.fn(),
    getWritingSpeakingHints: vi.fn(),
};

vi.mock('../../api', async () => {
    const actual = await vi.importActual('../../api');
    return {
        ...actual,
        vocabCurriculumApi: apiMocks,
        learningPathApi: { getPath: vi.fn() },
        recordsApi: {
            ...actual.recordsApi,
            getReviewCounts: vi.fn().mockResolvedValue({
                data: { success: true, data: { unreviewed: 5, wrong: 2, all: 10 } },
            }),
        },
        vocabularyTestApi: {
            ...actual.vocabularyTestApi,
            getTests: vi.fn().mockResolvedValue({
                data: {
                    success: true,
                    data: { page: 0, size: 12, totalElements: 0, totalPages: 0, items: [] },
                },
            }),
        },
    };
});

const explainMocks = {
    start: vi.fn(),
    cancel: vi.fn(),
    requestsById: {},
    isConnected: true,
    costEntry: { cost: 1, mode: 'ENABLED' },
};

vi.mock('../../contexts/CreditContextCore', () => ({
    useCredit: () => ({ availableBalance: 100, getCost: () => null }),
}));

const ttsMocks = {
    speak: vi.fn(),
    stopSpeaking: vi.fn(),
};

vi.mock('../../utils/ttsHelper', () => ttsMocks);

vi.mock('../../contexts/VocabularyExplainContextCore', () => ({
    useVocabularyExplain: () => explainMocks,
}));

const { i18nReady } = await import('../../i18n');
const { default: LearningPathPage } = await import('../learning/LearningPathPage');
const { default: VocabularyTopicsPage } = await import('./VocabularyTopicsPage');
const { default: VocabularyTopicDetailPage } = await import('./VocabularyTopicDetailPage');
const { default: VocabularyHubPage } = await import('./VocabularyHubPage');
const { VocabUsageHints } = await import('../../components/vocabulary/VocabUsageHints');
const { isWordUsedInText } = await import('../../features/vocabulary/useVocabCurriculum');
const { default: VocabularyLessonPage } = await import('./VocabularyLessonPage');
const { default: VocabularyLessonResultPage } = await import('./VocabularyLessonResultPage');

function envelope(data) {
    return { data: { success: true, data } };
}

const PATH_PAYLOAD = {
    track: {
        id: 't-core',
        slug: 'ielts-core-55-65',
        title: 'IELTS 5.5–6.5',
        cefrMin: 'B1',
        cefrMax: 'B2',
        totalTopics: 3,
        totalLessons: 9,
        completedLessons: 1,
        totalWords: 36,
        learnedWords: 6,
        active: true,
        recommended: true,
    },
    tracks: [
        {
            id: 't-core',
            slug: 'ielts-core-55-65',
            title: 'IELTS 5.5–6.5',
            cefrMin: 'B1',
            cefrMax: 'B2',
            totalLessons: 9,
            completedLessons: 1,
            active: true,
        },
        {
            id: 't-70',
            slug: 'ielts-academic-70',
            title: 'IELTS 7.0+',
            cefrMin: 'B2',
            cefrMax: 'C1',
            totalLessons: 9,
            completedLessons: 0,
            active: false,
        },
    ],
    activeTopic: {
        id: 'tp-env',
        slug: 'environment',
        title: 'Environment',
        cefrLevel: 'B2',
        orderIndex: 1,
        totalLessons: 3,
        completedLessons: 1,
        totalWords: 12,
        lessons: [
            {
                id: 'l-1',
                slug: 'env-l1',
                title: 'Bài 1 · Biến đổi khí hậu',
                lessonType: 'LEARN',
                orderIndex: 1,
                wordCount: 6,
                estimatedMinutes: 4,
                xpReward: 25,
                state: 'DONE',
                bestAccuracy: 100,
                attemptsCount: 1,
            },
            {
                id: 'l-2',
                slug: 'env-l2',
                title: 'Bài 2 · Năng lượng & bảo tồn',
                lessonType: 'LEARN',
                orderIndex: 2,
                wordCount: 6,
                estimatedMinutes: 4,
                xpReward: 25,
                state: 'CURRENT',
                bestAccuracy: 0,
                attemptsCount: 0,
            },
            {
                id: 'l-cp',
                slug: 'env-cp',
                title: 'Kiểm tra cuối chủ đề · Environment',
                lessonType: 'CHECKPOINT',
                orderIndex: 3,
                wordCount: 12,
                estimatedMinutes: 6,
                xpReward: 50,
                state: 'LOCKED',
                bestAccuracy: 0,
                attemptsCount: 0,
            },
        ],
    },
    topics: [],
    nextTopic: {
        id: 'tp-edu',
        slug: 'education',
        title: 'Education',
        cefrLevel: 'B2',
        orderIndex: 2,
        totalWords: 12,
    },
};

beforeAll(async () => {
    await i18nReady;
});

beforeEach(() => {
    Object.values(apiMocks).forEach((fn) => fn.mockReset());
    explainMocks.start.mockReset();
    explainMocks.cancel.mockReset();
    explainMocks.requestsById = {};
    ttsMocks.speak.mockReset();
    ttsMocks.stopSpeaking.mockReset();
});

describe('VocabularyPathPanel via /path?tab=vocabulary', () => {
    it('renders continuous topic stream, lets user switch tracks, and swaps action card when tapping a locked checkpoint', async () => {
        apiMocks.getPath.mockResolvedValue(envelope(PATH_PAYLOAD));
        apiMocks.activateTrack.mockResolvedValue(envelope(PATH_PAYLOAD.tracks[1]));

        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={['/path?tab=vocabulary']}>
                <PageHeaderProvider>
                    <LearningPathPage />
                </PageHeaderProvider>
            </MemoryRouter>
        );

        expect(await screen.findByRole('link', { name: /Environment/ })).toHaveAttribute(
            'href',
            '/vocabulary/topics/environment'
        );
        expect(screen.getByRole('link', { name: /Bắt đầu học/ })).toHaveAttribute(
            'href',
            '/vocabulary/lessons/l-2'
        );

        await user.click(screen.getByRole('button', { name: /Kiểm tra cuối chủ đề/ }));
        expect(screen.getByText(/Đạt ≥ 80% để mở chủ đề kế tiếp/)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /IELTS 5\.5–6\.5/ }));
        await user.click(screen.getByRole('button', { name: /IELTS 7\.0\+/ }));
        expect(apiMocks.activateTrack).toHaveBeenCalledWith('t-70');
    });

    it('loads 5 lessons per batch across topics and appends next batch on click', async () => {
        const batch1 = [
            { id: 's-1', title: 'Env L1', lessonType: 'LEARN', wordCount: 6, estimatedMinutes: 4, xpReward: 25, state: 'DONE', bestAccuracy: 100, topicId: 'tp-env', topicSlug: 'environment', topicTitle: 'Environment', topicCefrLevel: 'B2', firstInTopic: true },
            { id: 's-2', title: 'Env L2', lessonType: 'LEARN', wordCount: 6, estimatedMinutes: 4, xpReward: 25, state: 'CURRENT', bestAccuracy: 0, topicId: 'tp-env', topicSlug: 'environment', topicTitle: 'Environment', topicCefrLevel: 'B2', firstInTopic: false },
            { id: 's-3', title: 'Env L3', lessonType: 'LEARN', wordCount: 6, estimatedMinutes: 4, xpReward: 25, state: 'LOCKED', bestAccuracy: 0, topicId: 'tp-env', topicSlug: 'environment', topicTitle: 'Environment', topicCefrLevel: 'B2', firstInTopic: false },
            { id: 's-4', title: 'Env CP', lessonType: 'CHECKPOINT', wordCount: 18, estimatedMinutes: 6, xpReward: 50, state: 'LOCKED', bestAccuracy: 0, topicId: 'tp-env', topicSlug: 'environment', topicTitle: 'Environment', topicCefrLevel: 'B2', firstInTopic: false },
            { id: 's-5', title: 'Edu L1', lessonType: 'LEARN', wordCount: 6, estimatedMinutes: 4, xpReward: 25, state: 'LOCKED', bestAccuracy: 0, topicId: 'tp-edu', topicSlug: 'education', topicTitle: 'Education', topicCefrLevel: 'B2', firstInTopic: true },
        ];
        const batch2 = [
            { id: 's-6', title: 'Edu L2', lessonType: 'LEARN', wordCount: 6, estimatedMinutes: 4, xpReward: 25, state: 'LOCKED', bestAccuracy: 0, topicId: 'tp-edu', topicSlug: 'education', topicTitle: 'Education', topicCefrLevel: 'B2', firstInTopic: false },
            { id: 's-7', title: 'Tech L1', lessonType: 'LEARN', wordCount: 6, estimatedMinutes: 4, xpReward: 25, state: 'LOCKED', bestAccuracy: 0, topicId: 'tp-tech', topicSlug: 'technology', topicTitle: 'Technology', topicCefrLevel: 'B2', firstInTopic: true },
        ];

        apiMocks.getPath.mockImplementation((_trackId, params) => {
            if ((params?.offset ?? 0) === 0) {
                return Promise.resolve(
                    envelope({
                        track: PATH_PAYLOAD.track,
                        tracks: PATH_PAYLOAD.tracks,
                        lessons: batch1,
                        offset: 0,
                        limit: 5,
                        totalLessons: 7,
                        hasMore: true,
                    })
                );
            }
            return Promise.resolve(
                envelope({
                    track: PATH_PAYLOAD.track,
                    tracks: PATH_PAYLOAD.tracks,
                    lessons: batch2,
                    offset: 5,
                    limit: 5,
                    totalLessons: 7,
                    hasMore: false,
                })
            );
        });

        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={['/path?tab=vocabulary']}>
                <PageHeaderProvider>
                    <LearningPathPage />
                </PageHeaderProvider>
            </MemoryRouter>
        );

        expect(await screen.findByText('Edu L1')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Environment/ })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Education/ })).toBeInTheDocument();
        expect(screen.getByText(/Đang hiển thị 5 \/ 7 bài/)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Tải thêm 2 bài/ }));
        expect(await screen.findByText('Tech L1')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Technology/ })).toBeInTheDocument();
        expect(apiMocks.getPath).toHaveBeenCalledWith('t-core', { offset: 5, limit: 5 });
    });
});

describe('VocabularyTopicsPage & VocabularyTopicDetailPage', () => {
    it('filters topics by CEFR and allows saving a word on topic detail', async () => {
        apiMocks.getTracks.mockResolvedValue(envelope(PATH_PAYLOAD.tracks));
        apiMocks.listTopics.mockResolvedValue(
            envelope({
                page: 0,
                size: 24,
                totalElements: 1,
                totalPages: 1,
                items: [
                    {
                        id: 'tp-env',
                        slug: 'environment',
                        title: 'Environment',
                        subtitle: 'Biến đổi khí hậu',
                        cefrLevel: 'B2',
                        trackSlug: 'ielts-core-55-65',
                        trackTitle: 'IELTS 5.5–6.5',
                        totalWords: 12,
                        learnedWords: 6,
                        masteredWords: 2,
                        lessonCount: 2,
                        status: 'IN_PROGRESS',
                    },
                ],
            })
        );

        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={['/vocabulary/topics']}>
                <PageHeaderProvider>
                    <VocabularyTopicsPage />
                </PageHeaderProvider>
            </MemoryRouter>
        );

        expect(await screen.findByText('Environment')).toBeInTheDocument();
        expect(screen.getByText('6/12 từ')).toBeInTheDocument();
        expect(screen.getByText('2 bài')).toBeInTheDocument();
        expect(screen.getByText('50%')).toBeInTheDocument();
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

        const trackSelect = screen.getByRole('combobox', { name: 'Tất cả Track' });
        expect(trackSelect).toHaveTextContent('Tất cả Track');
        await user.click(trackSelect);
        await user.click(screen.getByRole('option', { name: 'IELTS 7.0+' }));
        await waitFor(() => {
            expect(apiMocks.listTopics).toHaveBeenCalledWith(
                expect.objectContaining({ trackSlug: 'ielts-academic-70' })
            );
        });

        await user.click(screen.getByRole('button', { name: 'B2' }));
        await waitFor(() => {
            expect(apiMocks.listTopics).toHaveBeenCalledWith(
                expect.objectContaining({ cefrLevel: 'B2' })
            );
        });
    });

    it('renders 3 topic actions and saves a new word into notebook', async () => {
        apiMocks.getTopicDetail.mockResolvedValue(
            envelope({
                id: 'tp-env',
                slug: 'environment',
                title: 'Environment',
                cefrLevel: 'B2',
                trackTitle: 'IELTS 5.5–6.5',
                totalWords: 12,
                newCount: 6,
                learningCount: 4,
                masteredCount: 2,
                dueReviewCount: 3,
                words: [
                    {
                        id: 'w-1',
                        word: 'mitigate',
                        phonetic: '/ˈmɪtɪɡeɪt/',
                        meaningVi: 'làm giảm bớt',
                        masteryStatus: 'NEW',
                        proficiencyLevel: 0,
                        savedInDictionary: false,
                    },
                ],
            })
        );
        apiMocks.saveTopicWord.mockResolvedValue(envelope({ id: 'dict-1' }));

        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={['/vocabulary/topics/environment']}>
                <PageHeaderProvider>
                    <Routes>
                        <Route path="/vocabulary/topics/:topicSlug" element={<VocabularyTopicDetailPage />} />
                    </Routes>
                </PageHeaderProvider>
            </MemoryRouter>
        );

        expect(await screen.findByRole('link', { name: /Ôn nhanh · 10 câu/ })).toHaveAttribute(
            'href',
            '/vocabulary/topics/environment/practice'
        );
        expect(screen.getByRole('link', { name: /Flashcard SRS \(6\)/ })).toHaveAttribute(
            'href',
            '/dictionary/review?mode=quick&topicId=tp-env'
        );

        await user.click(screen.getByRole('button', { name: 'Lưu mitigate vào sổ tay' }));
        expect(apiMocks.saveTopicWord).toHaveBeenCalledWith('environment', 'w-1');
    });
});

describe('VocabularyLessonPage micro-loop & VocabularyLessonResultPage', () => {
    it('completes micro-loop with audio skip fallback and submits exact wordResults payload', async () => {
        apiMocks.startLesson.mockResolvedValue(
            envelope({
                lessonId: 'l-1',
                title: 'Bài 1 · Environment',
                lessonType: 'LEARN',
                topicTitle: 'Environment',
                cefrLevel: 'B2',
                xpReward: 25,
                words: [
                    {
                        id: 'w-1',
                        word: 'mitigate',
                        phonetic: '/ˈmɪtɪɡeɪt/',
                        partOfSpeech: 'verb',
                        cefrLevel: 'B2',
                        meaningVi: 'làm giảm bớt',
                        exampleSentence: 'Clean energy helps mitigate climate change.',
                        collocations: ['mitigate risks'],
                    },
                ],
                questions: [
                    {
                        id: 'audio-w-1',
                        wordId: 'w-1',
                        type: 'AUDIO_SPELLING',
                        groupIndex: 0,
                        prompt: 'mitigate',
                        hint: 'làm giảm bớt',
                        word: 'mitigate',
                        options: [],
                        correctAnswer: 'mitigate',
                        explanationVi: 'Đi với tác động tiêu cực.',
                        fallbackClozePrompt: 'Clean energy helps ______ climate change.',
                        fallbackOptions: ['mitigate', 'escalate'],
                    },
                ],
            })
        );
        apiMocks.completeLesson.mockResolvedValue(
            envelope({
                lessonId: 'l-1',
                lessonTitle: 'Bài 1 · Environment',
                lessonType: 'LEARN',
                topicTitle: 'Environment',
                cefrLevel: 'B2',
                passed: true,
                accuracy: 100,
                xpEarned: 25,
                durationSeconds: 45,
                nextLessonId: 'l-2',
                nextLessonTitle: 'Bài 2 · Bảo tồn',
                unlockedNext: true,
                syncedWords: [
                    {
                        wordId: 'w-1',
                        dictionaryId: 'd-1',
                        word: 'mitigate',
                        phonetic: '/ˈmɪtɪɡeɪt/',
                        meaningVi: 'làm giảm bớt',
                        proficiencyLevel: 1,
                        syncAction: 'CREATED',
                        missedInLesson: false,
                    },
                ],
            })
        );

        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={['/vocabulary/lessons/l-1']}>
                <PageHeaderProvider>
                    <Routes>
                        <Route path="/vocabulary/lessons/:lessonId" element={<VocabularyLessonPage />} />
                        <Route
                            path="/vocabulary/lessons/:lessonId/result"
                            element={<VocabularyLessonResultPage />}
                        />
                    </Routes>
                </PageHeaderProvider>
            </MemoryRouter>
        );

        // Step 1: Word Intro Card -> listen + listen slow invoke /api/tts/synthesize-vocabulary via ttsHelper
        expect(await screen.findByRole('heading', { name: 'mitigate' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Nghe' }));
        expect(ttsMocks.speak).toHaveBeenCalledWith('mitigate', 'en', 1);
        await user.click(screen.getByRole('button', { name: 'Chậm 0.75x' }));
        expect(ttsMocks.speak).toHaveBeenCalledWith('mitigate', 'en', 0.75);

        // Open right-side AI deep explain drawer without leaving lesson
        explainMocks.start.mockResolvedValueOnce('req-1');
        explainMocks.requestsById = {
            'req-1': {
                requestId: 'req-1',
                word: 'mitigate',
                status: 'complete',
                markdown: '**Mitigate** đi với tác động xấu.',
            },
        };
        await user.click(screen.getByRole('button', { name: /Hỏi AI giải thích sâu/ }));
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByText('Bạn còn 100 credit')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Giải thích/ }));
        expect(explainMocks.start).toHaveBeenCalledWith('mitigate');
        expect(screen.getByText(/đi với tác động xấu/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Quay lại bài học' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        // Lesson state stays untouched -> continue to next step
        await user.click(screen.getByRole('button', { name: /Tiếp tục/ }));

        // Step 2: Audio Spelling -> Skip audio swaps to fallback Cloze
        expect(await screen.findByText('Nghe phát âm và gõ lại từ tiếng Anh')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Tạm bỏ qua bài nghe' }));
        expect(await screen.findByText('Clean energy helps ______ climate change.')).toBeInTheDocument();

        // Answer Cloze -> Check -> Finish
        await user.click(screen.getByRole('button', { name: /mitigate/ }));
        await user.click(screen.getByRole('button', { name: /Kiểm tra/ }));
        expect(await screen.findByText('Chính xác')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Hoàn thành/ }));

        await waitFor(() => {
            expect(apiMocks.completeLesson).toHaveBeenCalledWith(
                'l-1',
                expect.objectContaining({
                    wordResults: [{ wordId: 'w-1', wrongCount: 0, audioSkipped: true }],
                    durationSeconds: expect.any(Number),
                })
            );
        });

        // Lands on Result Page with synced SRS row
        expect(await screen.findByText('Hoàn thành bài học!')).toBeInTheDocument();
        expect(screen.getByText('Ôn sau 1 ngày · Mức 1/5')).toBeInTheDocument();
    });

    it('supports Phase B advanced drills: WORD_FAMILY, SENTENCE_ORDER, and COLLOCATION_MATCH', async () => {
        apiMocks.startLesson.mockResolvedValueOnce(
            envelope({
                lessonId: 'l-phase-b',
                slug: 'env-phase-b',
                title: 'Bài nâng cao',
                lessonType: 'CHECKPOINT',
                topicId: 'tp-1',
                topicSlug: 'environment',
                topicTitle: 'Environment',
                cefrLevel: 'B2',
                estimatedMinutes: 5,
                xpReward: 40,
                passThresholdPercent: 80,
                words: [],
                questions: [
                    {
                        id: 'wf-1',
                        wordId: 'w-2',
                        type: 'WORD_FAMILY',
                        groupIndex: 0,
                        prompt: 'Cities need ______ transport.',
                        hint: 'adj · bền vững',
                        word: 'sustainable',
                        rootWord: 'sustain',
                        options: ['sustain', 'sustainable', 'sustainability'],
                        correctAnswer: 'sustainable',
                        explanationVi: 'Cần tính từ bổ nghĩa cho transport.',
                    },
                    {
                        id: 'so-1',
                        wordId: 'w-1',
                        type: 'SENTENCE_ORDER',
                        groupIndex: 0,
                        prompt: 'Chúng ta cần bảo tồn nước.',
                        word: 'conserve',
                        tokens: ['water.', 'conserve', 'We', 'must'],
                        correctAnswer: 'We must conserve water.',
                        explanationVi: 'We must conserve water.',
                    },
                    {
                        id: 'cm-1',
                        wordId: 'w-1',
                        type: 'COLLOCATION_MATCH',
                        groupIndex: 0,
                        prompt: 'mitigate risks · renewable energy',
                        word: 'mitigate',
                        pairs: [
                            { id: 'p-1', left: 'mitigate', right: 'risks' },
                            { id: 'p-2', left: 'renewable', right: 'energy' },
                        ],
                        correctAnswer: 'mitigate risks · renewable energy',
                        explanationVi: 'mitigate risks · renewable energy',
                    },
                ],
            })
        );
        apiMocks.completeLesson.mockResolvedValueOnce(
            envelope({
                lessonId: 'l-phase-b',
                lessonType: 'CHECKPOINT',
                passed: true,
                accuracy: 100,
                durationSeconds: 30,
                xpEarned: 40,
                unlockedNext: true,
                syncedWords: [],
            })
        );

        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={['/vocabulary/lessons/l-phase-b']}>
                <PageHeaderProvider>
                    <Routes>
                        <Route path="/vocabulary/lessons/:lessonId" element={<VocabularyLessonPage />} />
                        <Route
                            path="/vocabulary/lessons/:lessonId/result"
                            element={<VocabularyLessonResultPage />}
                        />
                    </Routes>
                </PageHeaderProvider>
            </MemoryRouter>
        );

        // 1. WORD_FAMILY
        expect(await screen.findByText('Cities need ______ transport.')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /sustainable/ }));
        await user.click(screen.getByRole('button', { name: /Kiểm tra/ }));
        expect(await screen.findByText('Chính xác')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Tiếp tục/ }));

        // 2. SENTENCE_ORDER
        expect(await screen.findByText('Chạm các từ theo đúng thứ tự')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'We' }));
        await user.click(screen.getByRole('button', { name: 'must' }));
        await user.click(screen.getByRole('button', { name: 'conserve' }));
        await user.click(screen.getByRole('button', { name: 'water.' }));
        await user.click(screen.getByRole('button', { name: /Kiểm tra/ }));
        expect(await screen.findByText('Chính xác')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Tiếp tục/ }));

        // 3. COLLOCATION_MATCH
        expect(await screen.findByText('Ghép cụm từ hay đi kèm')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /mitigate/ }));
        await user.click(screen.getByRole('button', { name: /risks/ }));
        await user.click(screen.getByRole('button', { name: /renewable/ }));
        await user.click(screen.getByRole('button', { name: /energy/ }));
        await user.click(screen.getByRole('button', { name: /Kiểm tra/ }));
        expect(await screen.findByText('Chính xác')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Hoàn thành/ }));

        await waitFor(() => {
            expect(apiMocks.completeLesson).toHaveBeenCalledWith(
                'l-phase-b',
                expect.objectContaining({
                    wordResults: [
                        { wordId: 'w-2', wrongCount: 0, audioSkipped: false },
                        { wordId: 'w-1', wrongCount: 0, audioSkipped: false },
                    ],
                })
            );
        });
    });
});

describe('VocabularyHubPage (/vocabulary)', () => {
    it('renders 3 tabs (Theo chủ đề, Ôn tập, Kiểm tra) and switches between them', async () => {
        apiMocks.getTracks.mockResolvedValue(envelope(PATH_PAYLOAD.tracks));
        apiMocks.listTopics.mockResolvedValue(
            envelope({
                page: 0,
                size: 24,
                totalElements: 1,
                totalPages: 1,
                items: [
                    {
                        id: 'tp-env',
                        slug: 'environment',
                        title: 'Environment',
                        subtitle: 'Biến đổi khí hậu',
                        cefrLevel: 'B2',
                        trackSlug: 'ielts-core-55-65',
                        trackTitle: 'IELTS 5.5–6.5',
                        totalWords: 12,
                        learnedWords: 6,
                        masteredWords: 2,
                        lessonCount: 2,
                        status: 'IN_PROGRESS',
                    },
                ],
            })
        );

        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={['/vocabulary']}>
                <PageHeaderProvider>
                    <VocabularyHubPage />
                </PageHeaderProvider>
            </MemoryRouter>
        );

        expect(screen.getByRole('link', { name: 'Theo chủ đề' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Ôn tập' })).toHaveAttribute('href', '/vocabulary?tab=review');
        expect(screen.getByRole('link', { name: 'Kiểm tra' })).toHaveAttribute('href', '/vocabulary?tab=test');
        expect(screen.getByRole('link', { name: 'Lộ trình Từ vựng' })).toHaveAttribute(
            'href',
            '/path?tab=vocabulary'
        );
        expect(await screen.findByText('Environment')).toBeInTheDocument();
        expect(screen.getByText('6/12 từ')).toBeInTheDocument();
        expect(screen.getByText('2 bài')).toBeInTheDocument();
        expect(screen.getByText('50%')).toBeInTheDocument();
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

        await user.click(screen.getByRole('link', { name: 'Ôn tập' }));
        expect(await screen.findByRole('heading', { name: 'Khoảng thời gian' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ôn tập' })).toHaveAttribute('aria-current', 'page');

        await user.click(screen.getByRole('link', { name: 'Kiểm tra' }));
        expect(await screen.findByText(/Tạo bài kiểm tra mới/i)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Kiểm tra' })).toHaveAttribute('aria-current', 'page');
    });
});

describe('VocabUsageHints (Phase B Writing/Speaking)', () => {
    it('tracks live usage count including regular inflections', () => {
        expect(isWordUsedInText('mitigate', 'Clean energy mitigates climate risk.')).toBe(true);
        expect(isWordUsedInText('sustainable', 'We need more roads.')).toBe(false);

        render(
            <VocabUsageHints
                hints={[
                    { wordId: '1', word: 'mitigate', meaningVi: 'giảm thiểu' },
                    { wordId: '2', word: 'sustainable', meaningVi: 'bền vững' },
                ]}
                text="Investing in solar power mitigates emissions."
                variant="panel"
            />
        );

        expect(screen.getByText('Thử dùng từ vừa học')).toBeInTheDocument();
        expect(screen.getByText('1/2')).toBeInTheDocument();
        expect(screen.getByLabelText('mitigate — đã dùng trong bài')).toBeInTheDocument();
    });
});
