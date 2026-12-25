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
 * The notification centre (`/notifications`, screen 34), held to `_design/mockup/34-notifications.html`.
 *
 * Verifies:
 *  - Focus 1-column layout with dynamic unread subtitle in the shell header.
 *  - Single-row 4-pill filter bar (`Tất cả` · `Chưa đọc` · `Học tập` · `Hệ thống`) with
 *    `Cài đặt thông báo` (`/settings`) positioned to its right, and NO inline preference switches.
 *  - No nested button-inside-button, zero horizontal overflow, and zero console/API errors on
 *    desktop & mobile.
 */
test.describe('the notification centre (34-notifications)', () => {
    test('renders 4-pill filter bar, settings shortcut, and inbox cleanly on desktop and mobile', async ({
        page,
    }) => {
        const problems = collectPageProblems(page);
        const notifRequests = [];

        page.on('request', (req) => {
            if (req.url().includes('/api/notifications')) notifRequests.push(req.url());
        });

        await gotoWithRetry(page, '/notifications');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expectBodyHasContent(page, { problems });
        await expectNoErrorOverlay(page);

        /* Header title & dynamic subtitle */
        const header = page.locator('header').first();
        await expect(header.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(header.getByText(/chưa đọc|Đã đọc tất cả/i)).toBeVisible({ timeout: 20_000 });

        await expect
            .poll(() => notifRequests.some((u) => u.includes('/api/notifications')), { timeout: 10_000 })
            .toBe(true);

        const main = page.locator('#main');

        /* 4 minimal filter pills + Settings shortcut on the right, NO inline switches */
        const allBtn = main.getByRole('button', { name: 'Tất cả', exact: true });
        const unreadBtn = main.getByRole('button', { name: /^Chưa đọc/ });
        const learningBtn = main.getByRole('button', { name: 'Học tập', exact: true });
        const systemBtn = main.getByRole('button', { name: 'Hệ thống', exact: true });

        await expect(allBtn).toHaveAttribute('aria-pressed', 'true');
        await expect(main.getByRole('link', { name: /Cài đặt thông báo/ })).toHaveAttribute('href', '/settings?tab=notifications');
        await expect(main.getByRole('switch')).toHaveCount(0);

        /* Switch through filters cleanly */
        await unreadBtn.click();
        await expect(unreadBtn).toHaveAttribute('aria-pressed', 'true');
        await expect
            .poll(() => notifRequests.some((u) => u.includes('isRead=false')), { timeout: 10_000 })
            .toBe(true);

        await learningBtn.click();
        await expect(learningBtn).toHaveAttribute('aria-pressed', 'true');

        await systemBtn.click();
        await expect(systemBtn).toHaveAttribute('aria-pressed', 'true');

        await allBtn.click();
        await expect(allBtn).toHaveAttribute('aria-pressed', 'true');

        /* Structural HTML guard: no button inside button */
        const nestedButtons = await page.locator('button button').count();
        expect(nestedButtons).toBe(0);

        /* Zero horizontal overflow on both desktop & mobile */
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow).toBeLessThanOrEqual(1);

        await expectNoRawKeyOrCrash(page);
        expectNoProblems(problems);
    });
});
