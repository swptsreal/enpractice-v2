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
    };
});

vi.mock('../../contexts/CreditContextCore', () => ({
    useCredit: () => ({ availableBalance: 100, getCost: () => null }),
}));

const { i18nReady } = await import('../../i18n');
const { default: LearningPathPage } = await import('../learning/LearningPathPage');
const { default: VocabularyTopicsPage } = await import('./VocabularyTopicsPage');
const { default: VocabularyTopicDetailPage } = await import('./VocabularyTopicDetailPage');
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
});

describe('VocabularyPathPanel via /path?tab=vocabulary', () => {
    it('renders active topic, lets user switch tracks, and swaps action card when tapping a locked checkpoint', async () => {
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

        expect(await screen.findByRole('heading', { name: 'Environment' })).toBeInTheDocument();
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

        // Step 1: Word Intro Card
        expect(await screen.findByRole('heading', { name: 'mitigate' })).toBeInTheDocument();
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
