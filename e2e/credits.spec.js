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
 * The credit wallet screen (`/credits`, screen 32), held to `_design/mockup/32-credits.html`.
 *
 * Verifies the wide 2-column layout (hero balance + `/rewards` CTA, auditable action-price
 * table with mono codes & positive free-boundary verdict, transaction history, and flat
 * held-credit explainer card) against the real backend on desktop & mobile.
 */
test.describe('the credit wallet screen (32-credits)', () => {
    test('renders balance, action price table, history, and held-credit explainer with zero errors', async ({
        page,
    }) => {
        const problems = collectPageProblems(page);
        const creditRequests = [];

        page.on('request', (req) => {
            const url = req.url();
            if (url.includes('/api/credits/')) creditRequests.push(url);
        });

        await gotoWithRetry(page, '/credits');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expectBodyHasContent(page, { problems });
        await expectNoErrorOverlay(page);

        /* Shell header title & published subtitle */
        const header = page.locator('header').first();
        await expect(header.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(header.getByText(/Credit dùng cho các hành động AI/)).toBeVisible({ timeout: 20_000 });

        /* Real backend endpoints queried */
        await expect
            .poll(
                () =>
                    creditRequests.some((u) => u.includes('/api/credits/balance')) &&
                    creditRequests.some((u) => u.includes('/api/credits/costs')) &&
                    creditRequests.some((u) => u.includes('/api/credits/transactions')),
                { timeout: 10_000 }
            )
            .toBe(true);

        const main = page.locator('#main');

        /* Hero balance + CTA to /rewards */
        await expect(main.getByText('Số dư hiện tại')).toBeVisible();
        await expect(main.getByRole('link', { name: /Nhận thêm credit/ })).toHaveAttribute('href', '/rewards');

        /* Left column: Action price table with auditable mono code + green free-boundary verdict */
        await expect(main.getByRole('heading', { name: 'Bảng phí theo hành động' })).toBeVisible();
        await expect(main.getByText('IELTS_START')).toBeVisible();
        await expect(main.getByText(/không tốn credit/i)).toBeVisible();

        /* Right column: Transaction history + flat Held credit card */
        await expect(main.getByRole('heading', { name: 'Lịch sử giao dịch' })).toBeVisible();
        await expect(main.getByRole('heading', { name: 'Credit tạm giữ' })).toBeVisible();

        /* Zero horizontal overflow on both desktop and mobile */
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow).toBeLessThanOrEqual(1);

        await expectNoRawKeyOrCrash(page);
        expectNoProblems(problems);
    });
});
