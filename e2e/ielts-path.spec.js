import { expect, test } from '@playwright/test';
import {
    collectPageProblems,
    expectBodyHasContent,
    expectNoErrorOverlay,
    expectNoProblems,
    expectNoRawKeyOrCrash,
    gotoWithRetry,
} from './helpers/guards.js';

/**
 * Phase A — Hybrid IELTS Learning Path E2E against the live backend.
 *
 * Covers screens:
 *  - 06-path (`/path`)
 *  - 06g-ielts-strategy-lesson (`/path/ielts/lesson/:lessonId`)
 *  - 06h-ielts-diagnostic (`/path/ielts/diagnostic`)
 *  - 06i-ielts-diagnostic-result (`/path/ielts/diagnostic/result/:attemptId`)
 *  - 04-home (`/home` Primary Hero CTA synced to active IELTS Path)
 */
test.describe('IELTS learning path (Phase A)', () => {
    test('loads 4-stage path, switches tracks, completes strategy micro-lesson, and syncs Home CTA', async ({
        page,
    }) => {
        const problems = collectPageProblems(page);
        const strategyCompleteBodies = [];
        const activateTrackUrls = [];

        page.on('request', (req) => {
            if (req.method() === 'POST' && req.url().includes('/api/ielts-path/strategy-lessons/') && req.url().endsWith('/complete')) {
                strategyCompleteBodies.push(req.postDataJSON());
            }
            if (req.method() === 'PUT' && req.url().includes('/api/ielts-path/tracks/') && req.url().endsWith('/activate')) {
                activateTrackUrls.push(req.url());
            }
        });

        await gotoWithRetry(page, '/path');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expectBodyHasContent(page, { problems });
        await expectNoErrorOverlay(page);
        await expectNoRawKeyOrCrash(page);

        /* 4-Stage horizontal tab bar visible */
        const stageList = page.getByRole('tablist', { name: 'Các chặng trong lộ trình IELTS' });
        await expect(stageList).toBeVisible({ timeout: 20_000 });
        await expect(stageList.getByRole('tab')).toHaveCount(4);

        /* Preview locked Stage 3 */
        await stageList.getByRole('tab', { name: /Chặng 3/ }).click();
        await expect(page.getByText(/≥\d+% \+ Checkpoint/)).toBeVisible();
        await stageList.getByRole('tab', { name: /Chặng 1/ }).click();

        /* Open collapsible Track picker (Band Comprehensive + Skill Boosters + Marathon) and activate IELTS Core */
        await page.getByRole('button', { name: /IELTS (Foundation|Core|Target|Marathon|Mastery)|Writing Booster|Speaking Fluency|R & L Speed/ }).click();
        const picker = page.getByRole('region', { name: 'Chọn Track IELTS theo mục tiêu' });
        await expect(picker).toBeVisible();
        await expect(picker.getByText('Lộ trình tổng hợp (4 kỹ năng)')).toBeVisible();
        await expect(picker.getByText('Chặng dài hạn · Bộ bài tập lớn')).toBeVisible();
        await picker.getByRole('button', { name: /IELTS Core/ }).click();
        await expect(picker).toBeHidden({ timeout: 10_000 });

        /* If track wasn't already Core, verify PUT activate fired */
        if (activateTrackUrls.length > 0) {
            expect(activateTrackUrls.every((u) => u.includes('/api/ielts-path/tracks/'))).toBe(true);
        }

        /* Tap the first strategy node in Stage 1 and open the strategy micro-lesson */
        const strategyBtn = page.getByRole('button', { name: /Chiến thuật ·/ }).first();
        await expect(strategyBtn).toBeVisible({ timeout: 15_000 });
        await strategyBtn.click();

        const openStrategyLink = page
            .getByRole('link', { name: /(Học chiến thuật ngay|Xem lại chiến thuật)/ })
            .first();
        await expect(openStrategyLink).toBeVisible();
        await openStrategyLink.click();

        /* Screen 06g: 3-step Strategy Micro-Lesson (chrome-free) */
        await expect(page).toHaveURL(/\/path\/ielts\/lesson\//, { timeout: 15_000 });
        await expect(page.getByText('0 credit')).toBeVisible({ timeout: 15_000 });
        await expect(page.getByText('Bước 1 / 3 · Quy tắc cốt lõi')).toBeVisible();
        await expectNoRawKeyOrCrash(page);

        /* Step 1 -> Step 2 -> Step 3 */
        await page.getByRole('button', { name: /Tiếp theo/ }).click();
        await expect(page.getByText('Bước 2 / 3 · Ví dụ & Bẫy thường gặp')).toBeVisible();

        await page.getByRole('button', { name: /Tiếp theo/ }).click();
        await expect(page.getByText('Bước 3 / 3 · Kiểm tra hiểu nhanh')).toBeVisible();

        /* Answer Quick Check option and finish */
        const quickAnswer = page.locator('#sl-3 button[type="button"]').first();
        await quickAnswer.click();

        const finishBtn = page.getByRole('button', { name: /Hoàn thành \(\+\d+ XP\)/ });
        await expect(finishBtn).toBeEnabled();
        await finishBtn.click();

        /* Assert completion payload body (never request count) */
        await expect.poll(() => strategyCompleteBodies.length, { timeout: 15_000 }).toBeGreaterThan(0);
        for (const body of strategyCompleteBodies) {
            expect(typeof body.quickCheckTotal).toBe('number');
            expect(typeof body.durationSeconds).toBe('number');
        }

        /* Screen 04-home: Primary Hero CTA synced to active IELTS Path */
        await gotoWithRetry(page, '/home');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expect(page.getByRole('link', { name: /Học tiếp ngay/ })).toBeVisible({ timeout: 20_000 });
        await expect(page.getByRole('link', { name: /Xem toàn bộ lộ trình/ })).toBeVisible();
        await expectNoRawKeyOrCrash(page);

        expectNoProblems(problems);
    });

    test('completes IELTS Quick Diagnostic (0 credit) with optional skip and activates recommended track', async ({
        page,
    }) => {
        const problems = collectPageProblems(page);
        const completeDiagBodies = [];

        page.on('request', (req) => {
            if (req.method() === 'POST' && req.url().includes('/api/ielts-path/diagnostic/') && req.url().endsWith('/complete')) {
                completeDiagBodies.push(req.postDataJSON());
            }
        });

        await gotoWithRetry(page, '/path/ielts/diagnostic');
        await expect(page.getByText('0 credit')).toBeVisible({ timeout: 20_000 });
        await expect(page.getByText('Phần 1 / 2 · Mini Reading')).toBeVisible({ timeout: 20_000 });
        await expectNoRawKeyOrCrash(page);

        /* Answer or advance through Reading -> Listening -> Optional Step 3 */
        await page.getByRole('tab', { name: /2\. Mini Listening/ }).click();
        await expect(page.getByText('Phần 2 / 2 · Mini Listening')).toBeVisible();

        await page.getByRole('tab', { name: /3\. W \/ S/ }).click();
        await expect(page.getByText('Thêm mẫu Writing hoặc Speaking?')).toBeVisible();

        /* Explicit skip button */
        await page.getByRole('button', { name: /Bỏ qua & xem kết quả ngay/ }).first().click();

        await expect(page).toHaveURL(/\/path\/ielts\/diagnostic\/result\//, { timeout: 20_000 });
        await expect.poll(() => completeDiagBodies.length, { timeout: 10_000 }).toBeGreaterThan(0);
        for (const body of completeDiagBodies) {
            expect(body.skippedOptional).toBe(true);
            expect(Array.isArray(body.readingAnswers)).toBe(true);
            expect(Array.isArray(body.listeningAnswers)).toBe(true);
        }

        /* Screen 06i: Diagnostic Result */
        await expect(page.getByText('Mức khởi điểm ước tính (R & L)')).toBeVisible({ timeout: 20_000 });
        await expect(page.getByText(/Band \d\.\d–\d\.\d/)).toBeVisible();
        await expect(page.getByText('Track IELTS gợi ý cho bạn')).toBeVisible();
        await expectNoRawKeyOrCrash(page);

        /* Activate recommended track -> navigates to /path */
        await page.getByRole('button', { name: /Bắt đầu Track/ }).click();
        await expect(page).toHaveURL(/\/path$/, { timeout: 15_000 });

        expectNoProblems(problems);
    });

    test('launches a 0-credit IELTS drill from the path with pathNodeId in startSession payload', async ({
        page,
    }) => {
        const problems = collectPageProblems(page);
        const startSessionBodies = [];

        /* Legacy seeded IELTS passages reference an old offline image CDN hostname. */
        await page.route('https://cdn.swpts.site/**', (route) =>
            route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.alloc(0) })
        );

        page.on('request', (req) => {
            if (req.method() === 'POST' && req.url().endsWith('/api/ielts/sessions/start')) {
                startSessionBodies.push(req.postDataJSON());
            }
        });

        await gotoWithRetry(page, '/path');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expect(page.getByRole('tablist', { name: 'Các chặng trong lộ trình IELTS' })).toBeVisible({
            timeout: 20_000,
        });

        const drillNode = page.getByRole('button', { name: /Reading Drill ·/ }).first();
        await expect(drillNode).toBeVisible({ timeout: 15_000 });
        await drillNode.click();

        const startDrillLink = page.getByRole('link', { name: /(Làm Drill|Làm lại bài này)/ }).first();
        await expect(startDrillLink).toBeVisible();
        const href = await startDrillLink.getAttribute('href');
        expect(href).toContain('pathNodeId=');
        await startDrillLink.click();

        await expect(page).toHaveURL(/\/ielts\/take.*pathNodeId=/, { timeout: 15_000 });
        await expect.poll(() => startSessionBodies.length, { timeout: 20_000 }).toBeGreaterThan(0);
        for (const body of startSessionBodies) {
            expect(typeof body.pathNodeId).toBe('string');
            expect(body.pathNodeId.length).toBeGreaterThan(10);
        }

        expectNoProblems(problems);
    });

    test('renders cleanly with zero horizontal overflow at 390px mobile viewport', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        const problems = collectPageProblems(page);

        await gotoWithRetry(page, '/path');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expect(page.getByRole('tablist', { name: 'Các chặng trong lộ trình IELTS' })).toBeVisible({
            timeout: 20_000,
        });

        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(2);
        expectNoProblems(problems);
    });

    test('opens Exam Readiness report (/path/ielts/readiness) with 4-skill profile and capstones', async ({ page }) => {
        const problems = collectPageProblems(page);

        await gotoWithRetry(page, '/path/ielts/readiness');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expect(page.getByText('Hồ sơ 4 kỹ năng (đo thực tế)')).toBeVisible({ timeout: 20_000 });
        await expect(page.getByText('So sánh Trước / Sau theo dạng bài')).toBeVisible();
        await expect(page.getByText('Mốc Capstone & Thi thử trong Track')).toBeVisible();
        await expectNoErrorOverlay(page);
        await expectNoRawKeyOrCrash(page);

        expectNoProblems(problems);
    });
});
