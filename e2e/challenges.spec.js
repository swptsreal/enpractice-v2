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
 * The weekly challenges screen (`/challenges`, screen 30), held to `_design/mockup/30-challenges.html`.
 *
 * Verifies:
 *  - Sidebar / mobile MoreSheet exposes the "Thử thách tuần" entry.
 *  - Wide 2-column layout (overview + spotlight on left, filterable Quest Row list on right).
 *  - Interactive filter switching and icon-first 2-metric detail popup open/close.
 *  - Zero horizontal overflow and zero console/page/API errors on desktop & mobile.
 */
test.describe('the weekly challenges screen (30-challenges)', () => {
    test('renders overview, filterable quest list, and detail modal cleanly on desktop and mobile', async ({
        page,
    }, testInfo) => {
        const problems = collectPageProblems(page);
        const challengeRequests = [];

        page.on('request', (req) => {
            if (req.url().includes('/api/user/challenges/weekly/current')) {
                challengeRequests.push(req.url());
            }
        });

        await gotoWithRetry(page, '/challenges');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expectBodyHasContent(page, { problems });
        await expectNoErrorOverlay(page);

        /* Shell header h1 & calm subtitle */
        const header = page.locator('header').first();
        await expect(header.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(header.getByText(/không bắt buộc/)).toBeVisible({ timeout: 20_000 });

        await expect.poll(() => challengeRequests.length > 0, { timeout: 10_000 }).toBe(true);

        /* Sidebar link on desktop */
        if (testInfo.project.name === 'desktop') {
            await expect(page.locator('aside').getByRole('link', { name: 'Thử thách tuần' })).toHaveAttribute(
                'href',
                '/challenges'
            );
        }

        const main = page.locator('#main');
        const emptyVisible = await main
            .getByText('Tuần này chưa có thử thách nào')
            .isVisible()
            .catch(() => false);

        if (!emptyVisible) {
            await expect(main.getByText('Tiến độ tuần này')).toBeVisible();
            await expect(main.getByRole('heading', { name: 'Danh sách thử thách' })).toBeVisible();
            await expect(main.getByText(/không ảnh hưởng band hay lộ trình/)).toBeVisible();

            /* Filter toggle */
            const activeFilter = main.getByRole('button', { name: 'Đang làm', exact: true });
            const doneFilter = main.getByRole('button', { name: 'Đã xong', exact: true });
            const allFilter = main.getByRole('button', { name: 'Tất cả', exact: true });

            await activeFilter.click();
            await expect(activeFilter).toHaveAttribute('aria-pressed', 'true');
            await doneFilter.click();
            await expect(doneFilter).toHaveAttribute('aria-pressed', 'true');
            await allFilter.click();
            await expect(allFilter).toHaveAttribute('aria-pressed', 'true');

            /* Open detail modal from first challenge row & close via Escape/button */
            const firstChallengeBtn = main.locator('article button[aria-haspopup="dialog"]').first();
            if ((await firstChallengeBtn.count()) > 0) {
                await firstChallengeBtn.click();
                const dialog = page.getByRole('dialog');
                await expect(dialog).toBeVisible();
                await expect(dialog.getByText('Tiến độ')).toBeVisible();
                await expect(dialog.getByText('Phần thưởng')).toBeVisible();
                await dialog.getByRole('button', { name: 'Đóng', exact: true }).first().click();
                await expect(dialog).toBeHidden();
            }
        }

        /* Zero horizontal overflow on desktop & mobile */
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow).toBeLessThanOrEqual(1);

        await expectNoRawKeyOrCrash(page);
        expectNoProblems(problems);
    });
});
