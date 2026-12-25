import { expect, test } from '@playwright/test';
import { collectPageProblems, expectNoProblems, gotoWithRetry } from './helpers/guards.js';

/**
 * The profile screen, held to `_design/mockup/33-profile.html`.
 *
 * Asserted in a browser rather than in jsdom for two claims a unit test cannot see: the shell header
 * carries the page's own "Cài đặt" link (published by the page through the header context, so it
 * has to appear AND disappear with the route), and the whole screen renders against the real
 * `/user/profile`, `/user/achievements` and equipped-items endpoints without a console error.
 *
 * Nothing is stubbed: the test account is new, so it also covers the empty states — no goals, no
 * badges, no activity — which is exactly what a first-time learner opens.
 */
test.describe('the profile screen', () => {
    test('draws the design: tag by the name, four tiles, two columns, settings in the header', async ({ page }) => {
        const problems = collectPageProblems(page);
        await gotoWithRetry(page, '/profile');
        await page.locator('#main').waitFor({ state: 'attached' });

        const header = page.locator('header').first();
        await expect(header.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(header.getByText('Tiến độ, mục tiêu và thành tích của bạn')).toBeVisible({ timeout: 20_000 });
        await expect(header.getByRole('link', { name: 'Cài đặt' })).toHaveAttribute('href', '/settings');

        /* The membership tier is a TAG in the same row as the name, never a clause in the email line. */
        const name = page.locator('#main h2').first();
        await expect(name).toBeVisible();
        await expect(name.locator('xpath=..').getByText(/^(Free|Premium|Pro|Special)$/)).toBeVisible();

        await expect(page.getByRole('link', { name: 'Sửa hồ sơ' })).toHaveAttribute('href', '/settings?tab=profile');

        for (const label of ['Bài đã hoàn thành', 'Từ trong sổ tay', 'Band ước tính', 'Huy hiệu']) {
            await expect(page.getByText(label, { exact: true })).toBeVisible();
        }
        for (const heading of [
            'Mục tiêu học tập',
            'Band theo kỹ năng',
            'Lexi của bạn',
            'Từ vựng',
            'Trang trí đang dùng',
            'Huy hiệu gần đây',
            'Hoạt động gần đây',
        ]) {
            await expect(page.getByRole('heading', { name: heading })).toBeVisible();
        }

        /* Removed on purpose: a default list that is not a measurement, a rank card and a streak card. */
        await expect(page.getByText('Cần tập trung')).toHaveCount(0);
        await expect(page.getByText(/chuỗi không phải một khoản nợ/)).toHaveCount(0);

        expectNoProblems(problems);
    });

    test('the header link belongs to this screen only', async ({ page }) => {
        await gotoWithRetry(page, '/profile');
        await expect(page.locator('header').first().getByRole('link', { name: 'Cài đặt' })).toBeVisible({ timeout: 20_000 });

        await page.goto('/home');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expect(page.locator('header').first().getByRole('link', { name: 'Cài đặt' })).toHaveCount(0);
    });
});
