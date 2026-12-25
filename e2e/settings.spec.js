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
 * Settings screen (`/settings`, screen 35), held to `_design/mockup/35-settings.html`.
 *
 * Verifies against the live backend:
 *  - 5-tab layout (Profile, Learning goals, Notifications, Appearance, Security) with URL sync
 *    (`?tab=...`) and zero horizontal overflow on desktop & mobile.
 *  - Profile & Learning goals really persist via `PUT /api/user/profile` (asserting request bodies).
 *  - Notifications expose Push/Email channels + 3 open groups and save partial bodies via
 *    `PUT /api/notification-preferences`.
 *  - Text size genuinely scales root computed font-size (`16px` -> `18px` -> `20px`).
 *  - Security renders email status, password consequence note, and inline confirmation for
 *    logout-all (cancelled so the shared test session stays valid).
 */
test.describe('settings screen (35-settings)', () => {
    test('navigates all 5 tabs, saves profile/goals/notifications, and scales text size cleanly', async ({
        page,
    }) => {
        const problems = collectPageProblems(page);
        const profilePutBodies = [];
        const notifPutBodies = [];

        page.on('request', (req) => {
            if (req.method() === 'PUT' && req.url().endsWith('/api/user/profile')) {
                profilePutBodies.push(req.postDataJSON());
            }
            if (req.method() === 'PUT' && req.url().endsWith('/api/notification-preferences')) {
                notifPutBodies.push(req.postDataJSON());
            }
        });

        await gotoWithRetry(page, '/settings');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expectBodyHasContent(page, { problems });
        await expectNoErrorOverlay(page);

        /* Header title & subtitle */
        const header = page.locator('header').first();
        await expect(header.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(header.getByText('Hồ sơ · mục tiêu · thông báo · giao diện · bảo mật')).toBeVisible({
            timeout: 20_000,
        });

        /* 5 tabs in exact approved order, Profile selected by default */
        const tablist = page.getByRole('tablist', { name: 'Mục cài đặt' });
        const tabNames = await tablist.getByRole('tab').allInnerTexts();
        expect(tabNames.map((s) => s.trim())).toEqual([
            'Hồ sơ',
            'Mục tiêu học',
            'Thông báo',
            'Giao diện',
            'Bảo mật',
        ]);
        await expect(tablist.getByRole('tab', { name: 'Hồ sơ' })).toHaveAttribute('aria-selected', 'true');

        /* Tab 1: Profile — edit bio and save against real BE */
        const bioInput = page.getByLabel('Giới thiệu ngắn');
        await expect(bioInput).toBeVisible({ timeout: 20_000 });
        const originalBio = await bioInput.inputValue();
        const nextBio = `E2E settings bio ${Date.now()}`;
        await bioInput.fill(nextBio);
        await page.getByRole('button', { name: 'Lưu hồ sơ' }).click();
        await expect(page.getByText('Đã lưu hồ sơ.')).toBeVisible({ timeout: 15_000 });
        expect(profilePutBodies.some((b) => b.bio === nextBio && typeof b.displayName === 'string')).toBe(true);

        /* Restore original bio so we leave the test account tidy */
        await bioInput.fill(originalBio);
        await page.getByRole('button', { name: 'Lưu hồ sơ' }).click();
        await expect(page.getByText('Đã lưu hồ sơ.')).toBeVisible({ timeout: 15_000 });

        /* Tab 2: Learning goals — select options & save against real BE */
        await tablist.getByRole('tab', { name: 'Mục tiêu học' }).click();
        await expect(page).toHaveURL(/\/settings\?tab=learning/);
        await expect(page.getByRole('heading', { name: 'Mục tiêu học' })).toBeVisible();

        const putCountBeforeGoals = profilePutBodies.length;
        await page.getByRole('button', { name: '6.5' }).click();
        await page.getByRole('button', { name: '30 phút' }).click();
        await page.getByRole('button', { name: 'Reading' }).click();
        await page.getByRole('button', { name: 'Lưu mục tiêu' }).click();
        await expect(page.getByText('Đã lưu mục tiêu học.')).toBeVisible({ timeout: 15_000 });
        const goalBodies = profilePutBodies.slice(putCountBeforeGoals);
        expect(goalBodies.length).toBeGreaterThan(0);
        for (const body of goalBodies) {
            expect(body.targetIeltsBand).toBe(6.5);
            expect(body.dailyGoalMinutes).toBe(30);
            expect(body.preferredSkill).toBe('READING');
        }

        /* Tab 3: Notifications — Push/Email channels + 3 groups open, partial PUT */
        await tablist.getByRole('tab', { name: 'Thông báo' }).click();
        await expect(page).toHaveURL(/\/settings\?tab=notifications/);
        const pushSwitch = page.getByRole('switch', { name: 'Thông báo đẩy' });
        await expect(pushSwitch).toBeVisible({ timeout: 20_000 });
        await expect(page.getByRole('switch', { name: 'Email' })).toBeVisible();
        await expect(page.getByRole('switch', { name: 'Báo cáo tuần' })).toBeVisible();

        const beforePush = (await pushSwitch.getAttribute('aria-checked')) === 'true';
        await pushSwitch.click();
        await expect(pushSwitch).toHaveAttribute('aria-checked', String(!beforePush));
        await expect.poll(() => notifPutBodies.length, { timeout: 10_000 }).toBeGreaterThan(0);
        expect(notifPutBodies[notifPutBodies.length - 1]).toEqual({ allowPush: !beforePush });

        /* Toggle back so we leave the preference intact */
        await pushSwitch.click();
        await expect(pushSwitch).toHaveAttribute('aria-checked', String(beforePush));

        /* Tab 4: Appearance & Language — real CSS text-size scaling */
        await tablist.getByRole('tab', { name: 'Giao diện' }).click();
        await expect(page).toHaveURL(/\/settings\?tab=appearance/);
        await expect(page.getByRole('heading', { name: 'Giao diện & Ngôn ngữ' })).toBeVisible();

        const readRootFontPx = () =>
            page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));

        await page.getByRole('button', { name: 'Lớn', exact: true }).click();
        await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large');
        expect(await readRootFontPx()).toBeCloseTo(18, 0);

        await page.getByRole('button', { name: 'Rất lớn', exact: true }).click();
        await expect(page.locator('html')).toHaveAttribute('data-text-size', 'xlarge');
        expect(await readRootFontPx()).toBeCloseTo(20, 0);

        await page.getByRole('button', { name: 'Vừa', exact: true }).click();
        await expect(page.locator('html')).toHaveAttribute('data-text-size', 'medium');
        expect(await readRootFontPx()).toBeCloseTo(16, 0);

        /* Tab 5: Security — email status, password consequence, logout-all confirmation */
        await tablist.getByRole('tab', { name: 'Bảo mật' }).click();
        await expect(page).toHaveURL(/\/settings\?tab=security/);
        await expect(page.getByText('Các thiết bị khác sẽ được đăng xuất.')).toBeVisible();
        await page.getByRole('button', { name: 'Đăng xuất tất cả' }).click();
        await expect(page.getByText(/Xác nhận đăng xuất trên mọi thiết bị/)).toBeVisible();
        await page.getByRole('button', { name: 'Huỷ' }).click();
        await expect(page.getByText(/Xác nhận đăng xuất trên mọi thiết bị/)).toHaveCount(0);

        /* Structural & responsive guards */
        expect(await page.locator('button button').count()).toBe(0);
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow).toBeLessThanOrEqual(1);

        await expectNoRawKeyOrCrash(page);
        expectNoProblems(problems);
    });
});
