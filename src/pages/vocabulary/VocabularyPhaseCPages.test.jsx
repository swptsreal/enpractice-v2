import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PageHeaderProvider } from '../../app/PageHeaderContext';

const apiMocks = {
    getTracks: vi.fn(),
    activateTrack: vi.fn(),
    getPath: vi.fn(),
    listTopics: vi.fn(),
    getLatestPlacement: vi.fn(),
    getPlacementResult: vi.fn(),
    startPlacement: vi.fn(),
    submitPlacement: vi.fn(),
    listReadings: vi.fn(),
    generateReading: vi.fn(),
    getReadingDetail: vi.fn(),
    submitReading: vi.fn(),
};

const creditMockState = {
    availableBalance: 240,
    getCost: vi.fn(() => ({ cost: 1, mode: 'ENFORCE' })),
    refreshBalance: vi.fn(),
};

const ttsMocks = {
    speak: vi.fn(),
    stopSpeaking: vi.fn(),
};

vi.mock('../../api', async () => {
    const actual = await vi.importActual('../../api');
    return {
        ...actual,
        vocabCurriculumApi: apiMocks,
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

vi.mock('../../contexts/CreditContextCore', () => ({
    useCredit: () => creditMockState,
}));

vi.mock('../../utils/ttsHelper', () => ttsMocks);

const { i18nReady } = await import('../../i18n');
const { default: VocabularyPlacementPage } = await import('./VocabularyPlacementPage');
const { default: VocabularyPlacementResultPage } = await import('./VocabularyPlacementResultPage');
const { default: VocabularyHubPage } = await import('./VocabularyHubPage');
const { default: VocabularyReadingDetailPage } = await import('./VocabularyReadingDetailPage');
const { default: VocabularyPathPanel } = await import('../learning/VocabularyPathPanel');

function envelope(data) {
    return { data: { success: true, data } };
}

describe('Phase C — Vocabulary Placement Test (C1) & AI Reading Passage (C2)', () => {
    beforeAll(async () => {
        await i18nReady;
    });

    beforeEach(() => {
        vi.clearAllMocks();
        creditMockState.availableBalance = 240;
        creditMockState.getCost = vi.fn(() => ({ cost: 1, mode: 'ENFORCE' }));
        creditMockState.refreshBalance = vi.fn();
    });

    it('shows placement banner on /path?tab=vocabulary only when user has no placement attempt yet', async () => {
        apiMocks.getPath.mockResolvedValue(
            envelope({
                track: {
                    id: 't-core',
                    slug: 'ielts-core-55-65',
                    title: 'IELTS 5.5–6.5',
                    cefrMin: 'B1',
                    cefrMax: 'B2',
                    completedLessons: 0,
                    totalLessons: 4,
                },
                tracks: [
                    {
                        id: 't-core',
                        slug: 'ielts-core-55-65',
                        title: 'IELTS 5.5–6.5',
                        cefrMin: 'B1',
                        cefrMax: 'B2',
                        completedLessons: 0,
                        totalLessons: 4,
                    },
                ],
                lessons: [
                    {
                        id: 'l-1',
                        title: 'Bài 1 · Biến đổi khí hậu',
                        state: 'CURRENT',
                        wordCount: 6,
                        estimatedMinutes: 4,
                        xpReward: 25,
                        topicId: 'tp-1',
                        topicSlug: 'environment',
                        topicTitle: 'Environment',
                        topicCefrLevel: 'B2',
                        firstInTopic: true,
                    },
                ],
                totalLessons: 1,
                hasMore: false,
            })
        );
        apiMocks.getLatestPlacement.mockResolvedValue(envelope(null));

        render(
            <MemoryRouter initialEntries={['/path?tab=vocabulary']}>
                <PageHeaderProvider>
                    <VocabularyPathPanel switcher={<div />} />
                </PageHeaderProvider>
            </MemoryRouter>
        );

        expect(await screen.findByText(/Chưa rõ bắt đầu từ lộ trình nào/i)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Kiểm tra ngay/i })).toHaveAttribute(
            'href',
            '/vocabulary/placement'
        );
    });

    it('completes C1 placement test, submits exact answers payload, and activates recommended track from Lesson 1', async () => {
        const user = userEvent.setup();
        apiMocks.startPlacement.mockResolvedValue(
            envelope({
                attemptId: 'att-1',
                totalQuestions: 2,
                questions: [
                    {
                        id: 'q1',
                        cefrLevel: 'A2',
                        type: 'MEANING_MCQ',
                        prompt: 'habit',
                        options: ['thói quen', 'dự báo', 'tài nguyên', 'kế hoạch'],
                    },
                    {
                        id: 'q2',
                        cefrLevel: 'B2',
                        type: 'CLOZE_MCQ',
                        prompt: 'Cities invest to ______ carbon emissions.',
                        options: ['mitigate', 'celebrate', 'borrow', 'repair'],
                    },
                ],
            })
        );
        apiMocks.submitPlacement.mockResolvedValue(
            envelope({
                attemptId: 'att-1',
                estimatedCefr: 'B2',
                totalQuestions: 2,
                correctCount: 2,
                accuracy: 100,
                durationSeconds: 42,
                breakdown: [
                    { cefrLevel: 'A2', total: 1, correct: 1, accuracy: 100, passed: true },
                    { cefrLevel: 'B2', total: 1, correct: 1, accuracy: 100, passed: true },
                ],
                recommendedTrack: {
                    id: 'track-core',
                    slug: 'ielts-core-55-65',
                    title: 'IELTS 5.5–6.5',
                    cefrMin: 'B1',
                    cefrMax: 'B2',
                },
            })
        );
        apiMocks.activateTrack.mockResolvedValue(envelope({ id: 'track-core', active: true }));

        render(
            <MemoryRouter initialEntries={['/vocabulary/placement']}>
                <PageHeaderProvider>
                    <Routes>
                        <Route path="/vocabulary/placement" element={<VocabularyPlacementPage />} />
                        <Route
                            path="/vocabulary/placement/result/:attemptId"
                            element={<VocabularyPlacementResultPage />}
                        />
                        <Route path="/path" element={<div>PATH_LANDED</div>} />
                    </Routes>
                </PageHeaderProvider>
            </MemoryRouter>
        );

        expect(await screen.findByText('habit')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /thói quen/i }));
        await user.click(screen.getByRole('button', { name: /Câu tiếp theo/i }));

        expect(await screen.findByText(/carbon emissions/i)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /mitigate/i }));
        await user.click(screen.getByRole('button', { name: /Nộp bài/i }));

        await waitFor(() => expect(apiMocks.submitPlacement).toHaveBeenCalled());
        const [calledId, submittedPayload] = apiMocks.submitPlacement.mock.calls[0];
        expect(calledId).toBe('att-1');
        expect(submittedPayload.answers).toEqual([
            { questionId: 'q1', selectedOption: 'thói quen' },
            { questionId: 'q2', selectedOption: 'mitigate' },
        ]);

        expect(await screen.findByText('CEFR B2')).toBeInTheDocument();
        expect(screen.getByText('IELTS 5.5–6.5')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Bắt đầu lộ trình gợi ý/i }));
        await waitFor(() => expect(apiMocks.activateTrack).toHaveBeenCalledWith('track-core'));
        expect(await screen.findByText('PATH_LANDED')).toBeInTheDocument();
    });

    it('unifies Trắc nghiệm & Đọc hiểu inside Kiểm tra tab, syncs generator/list mode, enqueues 202, and hides failed items', async () => {
        const user = userEvent.setup();
        apiMocks.listReadings
            .mockResolvedValueOnce(
                envelope({
                    page: 0,
                    size: 24,
                    totalElements: 2,
                    totalPages: 1,
                    items: [
                        {
                            id: 'rd-failed',
                            title: 'Không thể tạo bài đọc hiểu AI',
                            status: 'FAILED',
                            cefrLevel: 'B2',
                            sourceType: 'TOPIC',
                            sourceLabel: 'Chủ đề Environment',
                            targetWordCount: 8,
                            questionCount: 0,
                            attemptCount: 0,
                            bestScorePercent: null,
                        },
                        {
                            id: 'rd-1',
                            title: 'Cleaner Cities Through Smarter Public Transit',
                            status: 'READY',
                            cefrLevel: 'B2',
                            sourceType: 'TOPIC',
                            sourceLabel: 'Chủ đề Environment',
                            targetWordCount: 8,
                            questionCount: 4,
                            attemptCount: 1,
                            bestScorePercent: 75,
                        },
                    ],
                })
            )
            .mockResolvedValue(
                envelope({
                    page: 0,
                    size: 24,
                    totalElements: 3,
                    totalPages: 1,
                    items: [
                        {
                            id: 'rd-new',
                            title: 'Đang tạo bài đọc hiểu AI…',
                            status: 'PENDING',
                            cefrLevel: 'B2',
                            sourceType: 'TOPIC',
                            sourceLabel: 'Chủ đề Environment',
                            targetWordCount: 8,
                            questionCount: 0,
                            attemptCount: 0,
                            bestScorePercent: null,
                        },
                        {
                            id: 'rd-failed',
                            title: 'Không thể tạo bài đọc hiểu AI',
                            status: 'FAILED',
                            cefrLevel: 'B2',
                            sourceType: 'TOPIC',
                            sourceLabel: 'Chủ đề Environment',
                            targetWordCount: 8,
                            questionCount: 0,
                            attemptCount: 0,
                            bestScorePercent: null,
                        },
                        {
                            id: 'rd-1',
                            title: 'Cleaner Cities Through Smarter Public Transit',
                            status: 'READY',
                            cefrLevel: 'B2',
                            sourceType: 'TOPIC',
                            sourceLabel: 'Chủ đề Environment',
                            targetWordCount: 8,
                            questionCount: 4,
                            attemptCount: 1,
                            bestScorePercent: 75,
                        },
                    ],
                })
            );
        apiMocks.listTopics.mockResolvedValue(
            envelope({
                page: 0,
                size: 60,
                totalElements: 1,
                totalPages: 1,
                items: [{ slug: 'environment', title: 'Environment', cefrLevel: 'B2' }],
            })
        );
        apiMocks.generateReading.mockResolvedValue(
            envelope({
                readingId: 'rd-new',
                status: 'PENDING',
                title: 'Đang tạo bài đọc hiểu AI…',
                cefrLevel: 'B2',
                sourceType: 'TOPIC',
                sourceLabel: 'Chủ đề Environment',
                lengthMode: 'MEDIUM',
                targetWordCount: 8,
                message: 'Vocab reading passage generation has been queued',
            })
        );

        render(
            <MemoryRouter initialEntries={['/vocabulary?tab=test']}>
                <PageHeaderProvider>
                    <Routes>
                        <Route path="/vocabulary" element={<VocabularyHubPage />} />
                        <Route path="/vocabulary/reading/:readingId" element={<div>READING_DETAIL_OPEN</div>} />
                    </Routes>
                </PageHeaderProvider>
            </MemoryRouter>
        );

        // Hub has 3 tabs (no separate "Đọc hiểu AI" hub tab) and Kiểm tra is active
        expect(await screen.findByRole('link', { name: /^Kiểm tra$/i })).toHaveAttribute(
            'aria-current',
            'page'
        );
        expect(screen.queryByRole('link', { name: /Đọc hiểu/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: /^Tất cả$/i })).not.toBeInTheDocument();

        // Default mode is Trắc nghiệm; clicking Đọc hiểu on the generator bar syncs BOTH generator & list
        const readingTabs = await screen.findAllByRole('tab', { name: /^Đọc hiểu$/i });
        expect(readingTabs).toHaveLength(2);
        await user.click(readingTabs[0]);

        expect(readingTabs[0]).toHaveAttribute('aria-selected', 'true');
        expect(readingTabs[1]).toHaveAttribute('aria-selected', 'true');

        expect(await screen.findByText('Cleaner Cities Through Smarter Public Transit')).toBeInTheDocument();
        expect(screen.queryByText('Không thể tạo bài đọc hiểu AI')).not.toBeInTheDocument();
        expect(screen.queryByText(/Bạn còn \d+ credit/i)).not.toBeInTheDocument();

        // Switch to TOPIC + MEDIUM and enqueue async generation (coin icon + 1 inside button)
        await user.click(screen.getByRole('button', { name: /Theo chủ đề/i }));
        await user.click(screen.getByRole('button', { name: /Vừa · ~250 từ/i }));
        const generateBtn = screen.getByRole('button', { name: /Tạo bài đọc/i });
        expect(generateBtn).toHaveTextContent('1');
        await user.click(generateBtn);

        await waitFor(() => expect(apiMocks.generateReading).toHaveBeenCalled());
        expect(apiMocks.generateReading).toHaveBeenCalledWith({
            sourceType: 'TOPIC',
            length: 'MEDIUM',
            topicSlug: 'environment',
        });
        expect(await screen.findByText(/Đã tiếp nhận yêu cầu/i)).toBeInTheDocument();
        expect(await screen.findByText('Đang tạo bài đọc hiểu AI…')).toBeInTheDocument();
        expect(screen.getByText('Đang tạo')).toBeInTheDocument();
        expect(screen.queryByText('READING_DETAIL_OPEN')).not.toBeInTheDocument();
    });

    it('redirects legacy /vocabulary?tab=reading to Kiểm tra (Đọc hiểu) and hides credit icon when free', async () => {
        creditMockState.getCost = vi.fn(() => ({ cost: 0, mode: 'DISABLED' }));
        apiMocks.listReadings.mockResolvedValue(
            envelope({ page: 0, size: 24, totalElements: 0, totalPages: 0, items: [] })
        );
        apiMocks.listTopics.mockResolvedValue(
            envelope({ page: 0, size: 60, totalElements: 0, totalPages: 0, items: [] })
        );

        render(
            <MemoryRouter initialEntries={['/vocabulary?tab=reading']}>
                <PageHeaderProvider>
                    <Routes>
                        <Route path="/vocabulary" element={<VocabularyHubPage />} />
                    </Routes>
                </PageHeaderProvider>
            </MemoryRouter>
        );

        const generateBtn = await screen.findByRole('button', { name: /^Tạo bài đọc$/i });
        expect(generateBtn.textContent.trim()).toBe('Tạo bài đọc');
        expect(screen.queryByText(/credit/i)).not.toBeInTheDocument();
    });

    it('highlights target words with tap-to-inspect + TTS and grades comprehension MCQs on VocabularyReadingDetailPage', async () => {
        const user = userEvent.setup();
        apiMocks.getReadingDetail.mockResolvedValue(
            envelope({
                id: 'rd-1',
                title: 'Cleaner Cities Through Transit',
                cefrLevel: 'B2',
                sourceType: 'TOPIC',
                sourceLabel: 'Chủ đề Environment',
                passage: 'To **mitigate** rising carbon emissions, planners build **sustainable** rail networks.',
                targetWords: [
                    { word: 'mitigate', ipa: '/ˈmɪtɪɡeɪt/', meaningVi: 'làm giảm bớt mức độ nghiêm trọng' },
                    { word: 'sustainable', ipa: '/səˈsteɪnəbl/', meaningVi: 'bền vững' },
                ],
                questions: [
                    {
                        id: 'q1',
                        question: 'Why do planners build rail networks?',
                        options: ['To lower carbon emissions', 'To widen highways', 'To cut parks'],
                    },
                ],
            })
        );
        apiMocks.submitReading.mockResolvedValue(
            envelope({
                readingId: 'rd-1',
                correctCount: 1,
                totalQuestions: 1,
                scorePercent: 100,
                attemptCount: 1,
                bestScorePercent: 100,
                results: [
                    {
                        questionId: 'q1',
                        selectedIndex: 0,
                        correctIndex: 0,
                        correct: true,
                        explanationVi: 'Bài nêu rõ mục tiêu là giảm khí thải carbon.',
                    },
                ],
            })
        );

        render(
            <MemoryRouter initialEntries={['/vocabulary/reading/rd-1']}>
                <PageHeaderProvider>
                    <Routes>
                        <Route path="/vocabulary/reading/:readingId" element={<VocabularyReadingDetailPage />} />
                    </Routes>
                </PageHeaderProvider>
            </MemoryRouter>
        );

        const sustainableBtn = await screen.findByRole('button', { name: 'sustainable' });
        expect(screen.queryByText(/\*\*/)).not.toBeInTheDocument();
        await user.click(sustainableBtn);
        expect(screen.getByText('bền vững')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Nghe sustainable/i }));
        expect(ttsMocks.speak).toHaveBeenCalledWith('sustainable', 'en', 1.0);

        await user.click(screen.getByRole('button', { name: /To lower carbon emissions/i }));
        await user.click(screen.getByRole('button', { name: /Nộp bài/i }));

        await waitFor(() => expect(apiMocks.submitReading).toHaveBeenCalled());
        expect(apiMocks.submitReading).toHaveBeenCalledWith('rd-1', {
            answers: [{ questionId: 'q1', selectedIndex: 0 }],
        });
        expect(await screen.findByText('Bài nêu rõ mục tiêu là giảm khí thải carbon.')).toBeInTheDocument();
        expect(screen.getAllByText('1/1 (100%)').length).toBeGreaterThan(0);
    });
});
