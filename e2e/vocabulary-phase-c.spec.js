import { expect, test } from '@playwright/test';
import {
    collectPageProblems,
    expectNoErrorOverlay,
    expectNoProblems,
    expectNoRawKeyOrCrash,
    gotoWithRetry,
} from './helpers/guards.js';

const envelope = (data) => JSON.stringify({ success: true, message: 'OK', data });

const PATH_DATA = {
    track: {
        id: '00000000-0000-0000-0000-000000000001',
        slug: 'foundation-a2-b1',
        title: 'Nền tảng A2–B1',
        cefrMin: 'A2',
        cefrMax: 'B1',
        completedLessons: 0,
        totalLessons: 4,
    },
    tracks: [
        {
            id: '00000000-0000-0000-0000-000000000001',
            slug: 'foundation-a2-b1',
            title: 'Nền tảng A2–B1',
            cefrMin: 'A2',
            cefrMax: 'B1',
            completedLessons: 0,
            totalLessons: 4,
        },
        {
            id: '00000000-0000-0000-0000-000000000002',
            slug: 'ielts-core-55-65',
            title: 'IELTS 5.5–6.5',
            cefrMin: 'B1',
            cefrMax: 'B2',
            completedLessons: 0,
            totalLessons: 6,
        },
    ],
    lessons: [
        {
            id: '00000000-0000-0000-0000-000000001001',
            title: 'Bài 1 · Biến đổi khí hậu',
            lessonType: 'LEARN',
            wordCount: 6,
            estimatedMinutes: 4,
            xpReward: 25,
            state: 'CURRENT',
            topicId: '00000000-0000-0000-0000-000000000101',
            topicSlug: 'environment',
            topicTitle: 'Environment',
            topicCefrLevel: 'B2',
            firstInTopic: true,
        },
    ],
    totalLessons: 1,
    hasMore: false,
};

const PLACEMENT_START = {
    attemptId: '00000000-0000-0000-0000-000000009001',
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
};

const PLACEMENT_RESULT = {
    attemptId: PLACEMENT_START.attemptId,
    estimatedCefr: 'B2',
    totalQuestions: 2,
    correctCount: 2,
    accuracy: 100,
    durationSeconds: 38,
    breakdown: [
        { cefrLevel: 'A2', total: 1, correct: 1, accuracy: 100, passed: true },
        { cefrLevel: 'B1', total: 0, correct: 0, accuracy: 100, passed: true },
        { cefrLevel: 'B2', total: 1, correct: 1, accuracy: 100, passed: true },
        { cefrLevel: 'C1', total: 0, correct: 0, accuracy: 0, passed: false },
    ],
    recommendedTrack: {
        id: '00000000-0000-0000-0000-000000000002',
        slug: 'ielts-core-55-65',
        title: 'IELTS 5.5–6.5',
        cefrMin: 'B1',
        cefrMax: 'B2',
    },
};

const READING_DETAIL = {
    id: '00000000-0000-0000-0000-000000008001',
    title: 'Cleaner Cities Through Smarter Public Transit',
    cefrLevel: 'B2',
    sourceType: 'TOPIC',
    sourceLabel: 'Chủ đề Environment',
    topicSlug: 'environment',
    lengthMode: 'MEDIUM',
    passage:
        'Rapid urban growth has forced municipalities to mitigate rising emissions.\n\nCity planners invest in sustainable rail networks for commuters.',
    targetWords: [
        { word: 'mitigate', ipa: '/ˈmɪtɪɡeɪt/', meaningVi: 'làm giảm nhẹ mức độ nghiêm trọng' },
        { word: 'sustainable', ipa: '/səˈsteɪnəbl/', meaningVi: 'bền vững, duy trì lâu dài' },
    ],
    questions: [
        {
            id: 'q1',
            question: 'Why do planners invest in rail networks?',
            options: ['To mitigate rising emissions', 'To widen highways', 'To build malls'],
        },
    ],
    attemptCount: 0,
    bestScorePercent: null,
};

test.describe('Phase C — Vocabulary Placement Test (C1) & AI Reading Passage (C2)', () => {
    test('C1: /path?tab=vocabulary banner -> placement test -> result -> activate recommended track', async ({
        page,
    }) => {
        const problems = collectPageProblems(page);
        const submitBodies = [];
        const activatedTrackIds = [];

        const handlePath = (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body: envelope(PATH_DATA) });

        await page.route('**/api/vocab/path', handlePath);
        await page.route('**/api/vocab/path?*', handlePath);
        await page.route('**/api/vocab/placement/latest', (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body: envelope(null) })
        );
        await page.route('**/api/vocab/placement/start', (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body: envelope(PLACEMENT_START) })
        );
        await page.route('**/api/vocab/placement/*/submit', async (route) => {
            submitBodies.push(JSON.parse(route.request().postData() ?? '{}'));
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: envelope(PLACEMENT_RESULT),
            });
        });
        await page.route('**/api/vocab/placement/*', (route) => {
            if (route.request().method() === 'GET') {
                return route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: envelope(PLACEMENT_RESULT),
                });
            }
            return route.continue();
        });
        await page.route('**/api/vocab/tracks/*/activate', (route) => {
            const m = route.request().url().match(/\/tracks\/([^/]+)\/activate/);
            if (m) activatedTrackIds.push(m[1]);
            return route.fulfill({ status: 200, contentType: 'application/json', body: envelope(PATH_DATA.tracks[1]) });
        });

        await gotoWithRetry(page, '/path?tab=vocabulary');
        await expect(page.getByText('Chưa rõ bắt đầu từ lộ trình nào?')).toBeVisible({ timeout: 20_000 });
        await expectNoRawKeyOrCrash(page);

        await page.getByRole('link', { name: /Kiểm tra ngay/i }).click();
        await expect(page).toHaveURL(/\/vocabulary\/placement$/);
        await expect(page.getByText('habit')).toBeVisible({ timeout: 15_000 });

        await page.keyboard.press('1');
        await page.getByRole('button', { name: /Câu tiếp theo/i }).click();
        await expect(page.getByText(/carbon emissions/i)).toBeVisible();

        await page.getByRole('button', { name: /mitigate/i }).click();
        await page.getByRole('button', { name: /Nộp bài/i }).click();

        await expect(page).toHaveURL(/\/vocabulary\/placement\/result\//);
        await expect(page.getByText('CEFR B2')).toBeVisible({ timeout: 15_000 });
        expect(submitBodies.length).toBeGreaterThan(0);
        for (const body of submitBodies) {
            expect(body.answers).toEqual([
                { questionId: 'q1', selectedOption: 'thói quen' },
                { questionId: 'q2', selectedOption: 'mitigate' },
            ]);
            expect(typeof body.durationSeconds).toBe('number');
        }

        await page.getByRole('button', { name: /Bắt đầu lộ trình gợi ý/i }).click();
        await expect(page).toHaveURL(/\/path\?tab=vocabulary/);
        expect(activatedTrackIds).toContain('00000000-0000-0000-0000-000000000002');

        await expectNoErrorOverlay(page);
        await expectNoProblems(problems);
    });

    test('C2: /vocabulary?tab=reading generates passage, inspects highlighted word + TTS, and grades MCQ', async ({
        page,
    }) => {
        const problems = collectPageProblems(page);
        const generateBodies = [];
        const submitBodies = [];
        const ttsBodies = [];

        await page.route('**/api/credits/balance', (route) =>
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: envelope({ availableBalance: 240, reservedBalance: 0, status: 'ACTIVE' }),
            })
        );
        await page.route('**/api/credits/costs', (route) =>
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: envelope([
                    { actionCode: 'VOCABULARY_READING_GENERATE', cost: 1, mode: 'ENFORCE' },
                ]),
            })
        );
        await page.route('**/api/vocab/topics?*', (route) =>
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: envelope({
                    page: 0,
                    size: 60,
                    totalElements: 1,
                    totalPages: 1,
                    items: [{ slug: 'environment', title: 'Environment', cefrLevel: 'B2' }],
                }),
            })
        );
        let readingPhase = 'empty';
        await page.route('**/api/vocab/readings?*', (route) => {
            const items =
                readingPhase === 'empty'
                    ? []
                    : readingPhase === 'pending'
                      ? [
                            {
                                id: READING_DETAIL.id,
                                title: 'Đang tạo bài đọc hiểu AI…',
                                status: 'PENDING',
                                cefrLevel: 'B2',
                                sourceType: 'TOPIC',
                                sourceLabel: 'Chủ đề Environment',
                                targetWordCount: 2,
                                questionCount: 0,
                                attemptCount: 0,
                                bestScorePercent: null,
                            },
                        ]
                      : [
                            {
                                id: READING_DETAIL.id,
                                title: READING_DETAIL.title,
                                status: 'READY',
                                cefrLevel: 'B2',
                                sourceType: 'TOPIC',
                                sourceLabel: 'Chủ đề Environment',
                                targetWordCount: 2,
                                questionCount: 1,
                                attemptCount: 0,
                                bestScorePercent: null,
                            },
                        ];
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: envelope({
                    page: 0,
                    size: 24,
                    totalElements: items.length,
                    totalPages: items.length ? 1 : 0,
                    items,
                }),
            });
        });
        await page.route('**/api/vocab/readings/generate', async (route) => {
            generateBodies.push(JSON.parse(route.request().postData() ?? '{}'));
            readingPhase = 'pending';
            return route.fulfill({
                status: 202,
                contentType: 'application/json',
                body: envelope({
                    readingId: READING_DETAIL.id,
                    status: 'PENDING',
                    title: 'Đang tạo bài đọc hiểu AI…',
                    cefrLevel: 'B2',
                    sourceType: 'TOPIC',
                    sourceLabel: 'Chủ đề Environment',
                    lengthMode: 'MEDIUM',
                    targetWordCount: 2,
                }),
            });
        });
        await page.route(`**/api/vocab/readings/${READING_DETAIL.id}`, (route) =>
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: envelope({ ...READING_DETAIL, status: 'READY' }),
            })
        );
        await page.route('**/api/vocab/readings/*/submit', async (route) => {
            submitBodies.push(JSON.parse(route.request().postData() ?? '{}'));
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: envelope({
                    readingId: READING_DETAIL.id,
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
                }),
            });
        });
        await page.route('**/api/tts/synthesize-vocabulary', async (route) => {
            ttsBodies.push(JSON.parse(route.request().postData() ?? '{}'));
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: envelope({ text: 'sustainable', language: 'en', provider: 'google', audioBase64: '' }),
            });
        });

        await gotoWithRetry(page, '/vocabulary?tab=test');
        await expect(page.getByText('Tạo bài kiểm tra mới')).toBeVisible({
            timeout: 20_000,
        });
        await expectNoRawKeyOrCrash(page);

        await page.getByRole('tab', { name: /^Đọc hiểu$/i }).first().click();
        await page.getByRole('button', { name: /Theo chủ đề/i }).click();
        await page.getByRole('button', { name: /Vừa · ~250 từ/i }).click();
        await page.getByRole('button', { name: /Tạo bài đọc/i }).click();

        await expect(page.getByText(/Đã tiếp nhận yêu cầu/i)).toBeVisible();
        await expect(page.getByText('Đang tạo bài đọc hiểu AI…')).toBeVisible();
        expect(generateBodies.length).toBeGreaterThan(0);
        for (const body of generateBodies) {
            expect(body).toEqual({
                sourceType: 'TOPIC',
                length: 'MEDIUM',
                topicSlug: 'environment',
            });
        }

        // Flip backend state to READY and refresh into detail view
        readingPhase = 'ready';
        await page.getByRole('button', { name: /Làm mới/i }).click();
        await expect(page.getByText(READING_DETAIL.title)).toBeVisible();
        await page.getByRole('link', { name: /Đọc ngay/i }).click();
        await expect(page).toHaveURL(new RegExp(`/vocabulary/reading/${READING_DETAIL.id}$`));

        await page.getByRole('button', { name: 'sustainable' }).click();
        await expect(page.getByText('bền vững, duy trì lâu dài')).toBeVisible();
        await page.getByRole('button', { name: /Nghe sustainable/i }).click();
        await expect.poll(() => ttsBodies.length).toBeGreaterThan(0);
        for (const body of ttsBodies) {
            expect(body.text).toBe('sustainable');
        }

        // On mobile viewports, switch to the Questions tab first if visible
        const quizTab = page.getByRole('tab', { name: /Câu hỏi/i });
        if (await quizTab.isVisible()) {
            await quizTab.click();
        }
        await page.getByRole('button', { name: /To mitigate rising emissions/i }).click();
        await page.getByRole('button', { name: /Nộp bài/i }).click();

        await expect(page.getByText('Bài nêu rõ mục tiêu là giảm khí thải carbon.')).toBeVisible();
        expect(submitBodies.length).toBeGreaterThan(0);
        for (const body of submitBodies) {
            expect(body).toEqual({ answers: [{ questionId: 'q1', selectedIndex: 0 }] });
        }

        await expectNoErrorOverlay(page);
        await expectNoProblems(problems);
    });
});
