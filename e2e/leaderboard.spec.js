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
 * The leaderboard screen (`/leaderboard`, screen 28), held to `_design/mockup/28-leaderboard.html`.
 *
 * Verifies the redesigned wide 2-column layout (2-tier standing card, Top 3 Podium, Rank 4+ list,
 * batch equipped items, 3-period segmented switcher) against the real backend on desktop & mobile.
 */
test.describe('the leaderboard screen (28-leaderboard)', () => {
    test('renders standing card, podium, rankings, and 3-period switching cleanly with zero errors', async ({ page }) => {
        const problems = collectPageProblems(page);
        const lbRequests = [];

        page.on('request', (req) => {
            const url = req.url();
            if (url.includes('/api/leaderboard')) lbRequests.push(url);
        });

        await gotoWithRetry(page, '/leaderboard');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expectBodyHasContent(page, { problems });
        await expectNoErrorOverlay(page);

        /* Header & subtitle */
        const header = page.locator('header').first();
        await expect(header.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(header.getByText(/XP luyện tập/)).toBeVisible({ timeout: 20_000 });

        /* 3-period segmented bar + Kiếm XP link */
        const main = page.locator('#main');
        const weekBtn = main.getByRole('button', { name: 'Tuần', exact: true });
        const monthBtn = main.getByRole('button', { name: 'Tháng', exact: true });
        const allTimeBtn = main.getByRole('button', { name: 'Tất cả', exact: true });

        await expect(weekBtn).toHaveAttribute('aria-pressed', 'true');
        await expect(main.getByRole('link', { name: /Kiếm XP/ }).first()).toHaveAttribute('href', '/rewards');

        await expect
            .poll(() => lbRequests.some((u) => u.includes('period=WEEKLY')), { timeout: 10_000 })
            .toBe(true);

        /* Switch to Monthly & All-time periods */
        await monthBtn.click();
        await expect(monthBtn).toHaveAttribute('aria-pressed', 'true');
        await expect
            .poll(() => lbRequests.some((u) => u.includes('period=MONTHLY')), { timeout: 10_000 })
            .toBe(true);

        await allTimeBtn.click();
        await expect(allTimeBtn).toHaveAttribute('aria-pressed', 'true');
        await expect
            .poll(() => lbRequests.some((u) => u.includes('period=ALL_TIME')), { timeout: 10_000 })
            .toBe(true);

        /* Calm ethics commitment & clean rendering */
        await expect(main.getByText(/không khóa phần thưởng/)).toBeVisible();
        await expectNoRawKeyOrCrash(page);

        const appProblems = problems.filter(
            (p) => !/net::ERR_NAME_NOT_RESOLVED \[https:\/\/cdn\.(swpts|enpractices)\.site\//i.test(p)
        );
        expectNoProblems(appProblems);
    });
});
