import { expect, test } from '@playwright/test';
import {
    collectPageProblems,
    expectNoErrorOverlay,
    expectNoProblems,
    expectNoRawKeyOrCrash,
    gotoWithRetry,
} from './helpers/guards.js';
import { captureScreen, expectShellScrollport } from './helpers/screenshot.js';

/**
 * Vocabulary Learning System — end-to-end flows in a real browser (desktop + mobile):
 *
 *   1. `/path?tab=vocabulary`          -> VocabularyPathPanel (06b)
 *      - Multi-Path switcher (`Lộ trình IELTS` / `Lộ trình Từ vựng`)
 *      - Collapsible Track picker + `POST /api/vocab/tracks/:id/activate`
 *      - Alternating 2-sided node chain + inline contextual Action Card swap on node tap
 *   2. `/vocabulary/topics`            -> VocabularyTopicsPage (08b)
 *      - Track tabs + CEFR chip filter + keyword search
 *   3. `/vocabulary/topics/:slug`      -> VocabularyTopicDetailPage (08c)
 *      - 3 concise actions (`Ôn nhanh · 10 câu`, `Flashcard SRS`, `Tạo bài Test`)
 *      - Word status tabs + 1-tap Save word into notebook (`POST /api/dictionary`)
 *   4. `/vocabulary/lessons/:lessonId` -> VocabularyLessonPage (06c) -> Result (06d)
 *      - Focused chrome (outside shell), 3-word intro -> MCQ -> Audio Spelling skip fallback -> Cloze
 *      - Asserts exact `POST /api/vocab/lessons/:id/complete` request body (never request count)
 *   5. `/dictionary`                   -> DictionaryPage (12)
 *      - Source filter (`Mọi nguồn` / `Từ lộ trình` / `Tự tra cứu`) sends `sourceType=CURRICULUM`
 */

const envelope = (data) => JSON.stringify({ success: true, message: 'OK', data });

const TRACK_A2 = {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'foundation-a2-b1',
    title: 'Nền tảng A2–B1',
    cefrMin: 'A2',
    cefrMax: 'B1',
    totalTopics: 3,
    totalLessons: 9,
    completedLessons: 1,
    active: true,
    recommended: true,
};

const TRACK_B2 = {
    id: '00000000-0000-0000-0000-000000000002',
    slug: 'ielts-55-65',
    title: 'IELTS 5.5–6.5',
    cefrMin: 'B1',
    cefrMax: 'B2',
    totalTopics: 3,
    totalLessons: 9,
    completedLessons: 0,
    active: false,
    recommended: false,
};

const PATH_DATA = {
    activeTrack: TRACK_A2,
    tracks: [TRACK_A2, TRACK_B2],
    topics: [
        {
            id: '00000000-0000-0000-0000-000000000101',
            slug: 'environment',
            title: 'Environment',
            cefrLevel: 'B1',
            orderIndex: 1,
            totalWords: 12,
            learnedWords: 6,
            totalLessons: 3,
            completedLessons: 1,
            state: 'ACTIVE',
            lessons: [
                {
                    id: '00000000-0000-0000-0000-000000001001',
                    orderIndex: 1,
                    title: 'Thiên nhiên & Khí hậu',
                    lessonType: 'LEARN',
                    wordCount: 6,
                    estimatedMinutes: 4,
                    xpReward: 20,
                    state: 'DONE',
                    bestScore: 100,
                },
                {
                    id: '00000000-0000-0000-0000-000000001002',
                    orderIndex: 2,
                    title: 'Bảo tồn & Năng lượng',
                    lessonType: 'LEARN',
                    wordCount: 6,
                    estimatedMinutes: 5,
                    xpReward: 25,
                    state: 'CURRENT',
                    bestScore: null,
                },
                {
                    id: '00000000-0000-0000-0000-000000001003',
                    orderIndex: 3,
                    title: 'Checkpoint Environment',
                    lessonType: 'CHECKPOINT',
                    wordCount: 12,
                    estimatedMinutes: 4,
                    xpReward: 40,
                    state: 'LOCKED',
                    bestScore: null,
                },
            ],
        },
        {
            id: '00000000-0000-0000-0000-000000000102',
            slug: 'work-career',
            title: 'Work & Career',
            cefrLevel: 'B1',
            orderIndex: 2,
            totalWords: 12,
            learnedWords: 0,
            totalLessons: 3,
            completedLessons: 0,
            state: 'LOCKED',
            lessons: [],
        },
    ],
};

const TOPIC_LIST = [
    {
        id: '00000000-0000-0000-0000-000000000101',
        slug: 'environment',
        title: 'Environment',
        description: 'Khí hậu, bảo tồn và năng lượng tái tạo.',
        cefrLevel: 'B1',
        trackId: TRACK_A2.id,
        trackTitle: TRACK_A2.title,
        totalWords: 12,
        learnedWords: 6,
        masteredWords: 2,
        dueWords: 1,
        status: 'IN_PROGRESS',
    },
    {
        id: '00000000-0000-0000-0000-000000000102',
        slug: 'work-career',
        title: 'Work & Career',
        description: 'Môi trường công sở và kỹ năng nghề nghiệp.',
        cefrLevel: 'B2',
        trackId: TRACK_B2.id,
        trackTitle: TRACK_B2.title,
        totalWords: 12,
        learnedWords: 0,
        masteredWords: 0,
        dueWords: 0,
        status: 'NOT_STARTED',
    },
];

const TOPIC_DETAIL = {
    id: '00000000-0000-0000-0000-000000000101',
    slug: 'environment',
    title: 'Environment',
    description: 'Khí hậu, bảo tồn và năng lượng tái tạo.',
    cefrLevel: 'B1',
    trackId: TRACK_A2.id,
    trackTitle: TRACK_A2.title,
    totalWords: 2,
    masteredCount: 1,
    learningCount: 0,
    newCount: 1,
    dueCount: 1,
    words: [
        {
            id: '00000000-0000-0000-0000-000000002001',
            word: 'sustainable',
            phonetic: '/səˈsteɪ.nə.bəl/',
            partOfSpeech: 'adj',
            cefrLevel: 'B1',
            meaningVi: 'bền vững, có thể duy trì lâu dài',
            exampleSentence: 'Solar panels provide sustainable energy.',
            exampleVi: 'Pin mặt trời cung cấp năng lượng bền vững.',
            collocations: ['sustainable energy'],
            audioUrl: null,
            masteryStatus: 'MASTERED',
            savedInDictionary: true,
        },
        {
            id: '00000000-0000-0000-0000-000000002002',
            word: 'conserve',
            phonetic: '/kənˈsɜːv/',
            partOfSpeech: 'v',
            cefrLevel: 'B1',
            meaningVi: 'bảo tồn, giữ gìn tài nguyên',
            exampleSentence: 'We must conserve clean water.',
            exampleVi: 'Chúng ta cần bảo tồn nguồn nước sạch.',
            collocations: ['conserve energy'],
            audioUrl: null,
            masteryStatus: 'NEW',
            savedInDictionary: false,
        },
    ],
};

const LESSON_START = {
    lessonId: '00000000-0000-0000-0000-000000001002',
    topicId: TOPIC_DETAIL.id,
    topicSlug: 'environment',
    topicTitle: 'Environment',
    title: 'Bảo tồn & Năng lượng',
    lessonType: 'LEARN',
    xpReward: 25,
    passThresholdPct: 0,
    words: [
        {
            id: '00000000-0000-0000-0000-000000002002',
            word: 'conserve',
            phonetic: '/kənˈsɜːv/',
            partOfSpeech: 'v',
            cefrLevel: 'B1',
            meaningVi: 'bảo tồn, giữ gìn',
            exampleSentence: 'We must conserve clean water.',
            exampleVi: 'Chúng ta cần bảo tồn nguồn nước sạch.',
            collocations: ['conserve energy'],
            audioUrl: null,
            clozeSentence: 'We must ___ clean water.',
        },
    ],
    questions: [
        {
            questionId: 'q-mcq-1',
            wordId: '00000000-0000-0000-0000-000000002002',
            type: 'MCQ_MEANING',
            prompt: 'conserve',
            phonetic: '/kənˈsɜːv/',
            word: 'conserve',
            audioUrl: null,
            hint: null,
            options: ['bảo tồn, giữ gìn', 'phá hủy', 'mở rộng', 'trì hoãn'],
            correctAnswer: 'bảo tồn, giữ gìn',
            explanation: 'We must conserve clean water.',
        },
        {
            questionId: 'q-audio-1',
            wordId: '00000000-0000-0000-0000-000000002002',
            type: 'AUDIO_SPELLING',
            prompt: 'Nghe và gõ từ',
            phonetic: '/kənˈsɜːv/',
            word: 'conserve',
            audioUrl: null,
            hint: 'bảo tồn, giữ gìn',
            options: null,
            correctAnswer: 'conserve',
            explanation: 'We must conserve clean water.',
            fallbackQuestion: {
                questionId: 'q-audio-1-fb',
                wordId: '00000000-0000-0000-0000-000000002002',
                type: 'CLOZE',
                prompt: 'We must ___ clean water.',
                phonetic: '/kənˈsɜːv/',
                word: 'conserve',
                audioUrl: null,
                hint: 'bảo tồn, giữ gìn',
                options: ['conserve', 'pollute', 'waste', 'destroy'],
                correctAnswer: 'conserve',
                explanation: 'We must conserve clean water.',
            },
        },
    ],
};

const LESSON_RESULT = {
    lessonId: LESSON_START.lessonId,
    lessonType: 'LEARN',
    passed: true,
    scorePct: 100,
    xpAwarded: 25,
    firstCompletion: true,
    durationSeconds: 30,
    syncedWordsCount: 1,
    nextLessonId: '00000000-0000-0000-0000-000000001003',
    nextLessonTitle: 'Checkpoint Environment',
    syncedWords: [
        {
            wordId: '00000000-0000-0000-0000-000000002002',
            word: 'conserve',
            phonetic: '/kənˈsɜːv/',
            meaningVi: 'bảo tồn, giữ gìn',
            proficiencyLevel: 1,
            nextReviewAt: '2026-12-23T08:00:00Z',
            missed: false,
        },
    ],
};

async function waitForVisible(locator) {
    await expect(locator).toBeVisible({ timeout: 20_000 });
}

async function stubVocabCurriculum(page) {
    const calls = {
        activatedTrackIds: [],
        lessonCompletePayloads: [],
        savedWords: [],
        dictionaryQueries: [],
        ttsPayloads: [],
    };

    const handlePathRoute = (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: envelope(PATH_DATA) });

    await page.route('**/api/vocab/path', handlePathRoute);
    await page.route('**/api/vocab/path?*', handlePathRoute);
    await page.route('**/api/vocab/tracks/*/path', handlePathRoute);
    await page.route('**/api/vocab/tracks/*/path?*', handlePathRoute);
    await page.route('**/api/vocab/tracks', (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: envelope([TRACK_A2, TRACK_B2]) })
    );
    await page.route('**/api/vocab/tracks/*/activate', async (route) => {
        const match = route.request().url().match(/\/tracks\/([^/]+)\/activate/);
        if (match) calls.activatedTrackIds.push(match[1]);
        return route.fulfill({ status: 200, contentType: 'application/json', body: envelope(PATH_DATA) });
    });
    await page.route('**/api/vocab/topics?*', (route) => {
        const url = new URL(route.request().url());
        const cefr = url.searchParams.get('cefrLevel');
        const list = cefr ? TOPIC_LIST.filter((t) => t.cefrLevel === cefr) : TOPIC_LIST;
        return route.fulfill({ status: 200, contentType: 'application/json', body: envelope(list) });
    });
    await page.route('**/api/vocab/topics', (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: envelope(TOPIC_LIST) })
    );
    await page.route('**/api/vocab/topics/environment', (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: envelope(TOPIC_DETAIL) })
    );
    await page.route('**/api/tts/synthesize-vocabulary', async (route) => {
        calls.ttsPayloads.push(JSON.parse(route.request().postData() ?? '{}'));
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: envelope({ text: 'conserve', language: 'en', provider: 'google', audioBase64: '' }),
        });
    });
    await page.route('**/api/vocab/lessons/*/start', (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: envelope(LESSON_START) })
    );
    await page.route('**/api/vocab/lessons/*/complete', async (route) => {
        calls.lessonCompletePayloads.push(JSON.parse(route.request().postData() ?? '{}'));
        return route.fulfill({ status: 200, contentType: 'application/json', body: envelope(LESSON_RESULT) });
    });
    await page.route('**/api/dictionary/stats', (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: envelope({ totalWords: 2, masteredWords: 1, dueForReview: 1 }),
        })
    );
    await page.route('**/api/dictionary', async (route) => {
        if (route.request().method() === 'POST') {
            calls.savedWords.push(JSON.parse(route.request().postData() ?? '{}'));
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: envelope({ id: 'dict-new-1', word: 'conserve' }),
            });
        }
        calls.dictionaryQueries.push(route.request().url());
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: envelope({
                items: [
                    {
                        id: 'dict-1',
                        word: 'sustainable',
                        ipa: '/səˈsteɪ.nə.bəl/',
                        wordType: 'adj',
                        meaning: 'bền vững',
                        proficiencyLevel: 3,
                        isFavorite: false,
                        sourceType: 'CURRICULUM',
                        cefrLevel: 'B1',
                    },
                ],
                totalElements: 1,
                totalPages: 1,
            }),
        });
    });
    await page.route('**/api/dictionary?*', (route) => {
        calls.dictionaryQueries.push(route.request().url());
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: envelope({
                items: [
                    {
                        id: 'dict-1',
                        word: 'sustainable',
                        ipa: '/səˈsteɪ.nə.bəl/',
                        wordType: 'adj',
                        meaning: 'bền vững',
                        proficiencyLevel: 3,
                        isFavorite: false,
                        sourceType: 'CURRICULUM',
                        cefrLevel: 'B1',
                    },
                ],
                totalElements: 1,
                totalPages: 1,
            }),
        });
    });

    return calls;
}

test.describe('vocabulary learning system', () => {
    test('06b: /path?tab=vocabulary renders path, switches track, and swaps action card', async ({
        page,
    }, testInfo) => {
        const problems = collectPageProblems(page);
        const calls = await stubVocabCurriculum(page);

        await gotoWithRetry(page, '/path?tab=vocabulary');
        await waitForVisible(page.getByRole('link', { name: /Environment/i }));

        await expectNoErrorOverlay(page);
        await expectNoRawKeyOrCrash(page);
        await expectShellScrollport(page);

        await expect(page.getByRole('link', { name: /Bắt đầu học/i })).toBeVisible();
        await captureScreen(page, `e2e/__screenshots__/${testInfo.project.name}/06b-vocabulary-path.png`);

        /* Tapping locked checkpoint swaps the inline action card without leaving the page. */
        await page.getByRole('button', { name: /Checkpoint Environment/i }).click();
        await expect(page.getByText(/Đạt từ 80%/i)).toBeVisible();

        /* Collapsible track picker activates another track via POST /api/vocab/tracks/:id/activate. */
        await page.getByRole('button', { name: /Nền tảng A2–B1/i }).click();
        await page.getByRole('button', { name: /IELTS 5\.5–6\.5/i }).click();
        await expect.poll(() => calls.activatedTrackIds).toContain(TRACK_B2.id);

        expectNoProblems(problems);
    });

    test('08b & 08c: topics catalog filters by CEFR and topic detail saves a word to notebook', async ({
        page,
    }, testInfo) => {
        const problems = collectPageProblems(page);
        const calls = await stubVocabCurriculum(page);

        await gotoWithRetry(page, '/vocabulary/topics');
        await waitForVisible(page.getByRole('heading', { level: 1, name: 'Từ vựng' }));
        await expect(page.getByRole('link', { name: 'Theo chủ đề', exact: true })).toHaveAttribute(
            'aria-current',
            'page'
        );
        await expectNoErrorOverlay(page);
        await expectNoRawKeyOrCrash(page);
        await expectShellScrollport(page);
        await captureScreen(page, `e2e/__screenshots__/${testInfo.project.name}/08b-vocabulary-topics.png`);

        await page.getByRole('button', { name: 'B2' }).click();
        await expect(page.getByRole('heading', { name: 'Work & Career' })).toBeVisible();
        await page.getByRole('button', { name: 'Tất cả' }).first().click();

        await gotoWithRetry(page, '/vocabulary/topics/environment');
        await waitForVisible(page.getByRole('heading', { name: 'Environment' }));
        await expectNoRawKeyOrCrash(page);
        await expectShellScrollport(page);
        await captureScreen(page, `e2e/__screenshots__/${testInfo.project.name}/08c-vocabulary-topic-detail.png`);

        await page.getByRole('button', { name: /^Lưu$/i }).click();
        await expect.poll(() => calls.savedWords.length).toBeGreaterThan(0);
        for (const body of calls.savedWords) {
            expect(body).toMatchObject({
                word: 'conserve',
                sourceType: 'CURRICULUM',
                canonicalWordId: '00000000-0000-0000-0000-000000002002',
                topicId: TOPIC_DETAIL.id,
                cefrLevel: 'B1',
            });
        }

        expectNoProblems(problems);
    });

    test('06c & 06d: micro-loop lesson with audio skip fallback submits exact wordResults and renders result', async ({
        page,
    }, testInfo) => {
        const problems = collectPageProblems(page);
        const calls = await stubVocabCurriculum(page);

        await gotoWithRetry(page, `/vocabulary/lessons/${LESSON_START.lessonId}`);
        await waitForVisible(page.getByRole('heading', { name: 'conserve' }));
        await expectNoErrorOverlay(page);
        await expectNoRawKeyOrCrash(page);
        await captureScreen(page, `e2e/__screenshots__/${testInfo.project.name}/06c-vocabulary-lesson.png`);

        /* Step 1: Word Card Intro -> listen invokes POST /api/tts/synthesize-vocabulary */
        await page.getByRole('button', { name: /^Nghe$/ }).click();
        await expect.poll(() => calls.ttsPayloads.length).toBeGreaterThan(0);
        for (const body of calls.ttsPayloads) {
            expect(body).toEqual({ text: 'conserve' });
        }

        /* Step 1: Word Card Intro -> open & close right-side AI Deep Explain drawer without leaving lesson */
        await page.getByRole('button', { name: /Hỏi AI giải thích sâu/i }).click();
        const aiDrawer = page.getByRole('dialog');
        await waitForVisible(aiDrawer);
        await expect(page).toHaveURL(new RegExp(`/vocabulary/lessons/${LESSON_START.lessonId}`));
        await expect(aiDrawer.getByRole('heading', { name: 'conserve' })).toBeVisible();
        await aiDrawer.getByRole('button', { name: /Quay lại bài học/i }).click();
        await expect(aiDrawer).toBeHidden();

        /* Step 1 -> continue */
        await page.getByRole('button', { name: /Tiếp tục/i }).click();

        /* Step 2: MCQ meaning -> answer correctly */
        await page.getByRole('button', { name: /bảo tồn, giữ gìn/i }).click();
        await page.getByRole('button', { name: /Kiểm tra/i }).click();
        await expect(page.getByText(/Chính xác/i)).toBeVisible();
        await page.getByRole('button', { name: /Tiếp tục/i }).click();

        /* Step 3: Audio Spelling -> trigger "Tạm bỏ qua bài nghe" -> Cloze fallback */
        await page.getByRole('button', { name: /Tạm bỏ qua bài nghe/i }).click();
        await page.getByRole('button', { name: /conserve/i }).click();
        await page.getByRole('button', { name: /Kiểm tra/i }).click();
        await page.getByRole('button', { name: /Hoàn thành bài/i }).click();

        await waitForVisible(page.getByText(/\+25 XP/i));
        await expectNoRawKeyOrCrash(page);
        await captureScreen(page, `e2e/__screenshots__/${testInfo.project.name}/06d-vocabulary-lesson-result.png`);

        await expect.poll(() => calls.lessonCompletePayloads.length).toBeGreaterThan(0);
        for (const payload of calls.lessonCompletePayloads) {
            expect(payload.scorePct).toBe(100);
            expect(payload.wordResults).toEqual([
                {
                    wordId: '00000000-0000-0000-0000-000000002002',
                    correct: true,
                    attempts: 2,
                },
            ]);
        }

        expectNoProblems(problems);
    });

    test('12: /dictionary source filter sends sourceType=CURRICULUM', async ({ page }) => {
        const problems = collectPageProblems(page);
        const calls = await stubVocabCurriculum(page);

        await gotoWithRetry(page, '/dictionary');
        await waitForVisible(page.getByRole('button', { name: 'Từ lộ trình' }));
        await expectNoErrorOverlay(page);
        await expectNoRawKeyOrCrash(page);

        await page.getByRole('button', { name: 'Từ lộ trình' }).click();
        await expect
            .poll(() => calls.dictionaryQueries.some((u) => u.includes('sourceType=CURRICULUM')))
            .toBe(true);

        expectNoProblems(problems);
    });
});
