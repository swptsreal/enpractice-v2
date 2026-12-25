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
 * The rewards screen (`/rewards`, screen 31), held to `_design/mockup/31-rewards.html`.
 *
 * Verifies all three tabs against the real backend and dev server (desktop + mobile):
 *   1. Phần thưởng (default): shell header subtitle, XP summary strip, Daily check-in,
 *      XP Milestones, compact XP history — with no console errors, raw i18n keys, or crashes.
 *   2. Nhiệm vụ: calls the real `/api/user/reward-missions` endpoint (catching the old
 *      `getMissions is not a function` bug), renders status/trigger filters cleanly.
 *   3. Vật phẩm: calls `/api/user/inventory`, renders search, usage filters, sort Select,
 *      type pills, and the calm no-streak-freeze commitment.
 */
test.describe('the rewards screen (31-rewards)', () => {
    test('renders all three tabs cleanly against real APIs with filters and zero errors', async ({ page }) => {
        const problems = collectPageProblems(page);
        const missionRequests = [];
        const inventoryRequests = [];

        page.on('request', (req) => {
            const url = req.url();
            if (url.includes('/api/user/reward-missions')) missionRequests.push(url);
            if (url.includes('/api/user/inventory')) inventoryRequests.push(url);
        });

        await gotoWithRetry(page, '/rewards');
        await page.locator('#main').waitFor({ state: 'attached' });
        await expectBodyHasContent(page, { problems });
        await expectNoErrorOverlay(page);

        /* Header & summary strip */
        const header = page.locator('header').first();
        await expect(header.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(
            header.getByText('Điểm danh, mốc XP, nhiệm vụ và vật phẩm của bạn')
        ).toBeVisible({ timeout: 20_000 });

        const main = page.locator('#main');
        await expect(main.getByText('Tổng XP', { exact: true })).toBeVisible();
        await expect(main.getByRole('link', { name: /Bảng xếp hạng/ })).toHaveAttribute('href', '/leaderboard');

        /* 3-tab segmented bar */
        const tablist = page.getByRole('tablist', { name: 'Mục' });
        const rewardsTab = tablist.getByRole('tab', { name: 'Phần thưởng' });
        const missionsTab = tablist.getByRole('tab', { name: 'Nhiệm vụ' });
        const inventoryTab = tablist.getByRole('tab', { name: 'Vật phẩm' });

        await expect(rewardsTab).toHaveAttribute('aria-selected', 'true');
        await expect(missionsTab).toHaveAttribute('aria-selected', 'false');
        await expect(inventoryTab).toHaveAttribute('aria-selected', 'false');

        /* Tab 1: Phần thưởng (Single-row 7-day Check-in, Horizontal XP Milestone Track + Popup, Recent XP history) */
        await expect(page.getByRole('heading', { name: 'Điểm danh', exact: true })).toBeVisible({ timeout: 20_000 });
        const checkInDays = page.getByRole('list', { name: 'Điểm danh 7 ngày trong tuần' }).locator('li');
        if ((await checkInDays.count()) === 7) {
            const firstBox = await checkInDays.first().boundingBox();
            const lastBox = await checkInDays.last().boundingBox();
            expect(firstBox && lastBox).toBeTruthy();
            expect(Math.abs(firstBox.y - lastBox.y)).toBeLessThan(4);
        }
        await expect(page.getByRole('heading', { name: 'Mốc thưởng XP' })).toBeVisible({ timeout: 20_000 });
        await expect(page.getByRole('button', { name: /Về mục tiêu/ })).toBeVisible();

        /* Clicking any milestone node opens the detail popup cleanly and Escape/Close dismisses it. */
        const firstMilestoneNode = page.locator('[data-ms-state] button').first();
        if ((await firstMilestoneNode.count()) > 0) {
            await firstMilestoneNode.click();
            const dialog = page.getByRole('dialog');
            await expect(dialog).toBeVisible();
            await expect(dialog.getByText('Phần thưởng trong mốc')).toBeVisible();
            await page.keyboard.press('Escape');
            await expect(dialog).toHaveCount(0);
        }

        await expect(page.getByRole('heading', { name: 'Lịch sử XP gần đây' })).toBeVisible();
        await expect(page.getByText(/không thể mua/)).toBeVisible();
        await expectNoRawKeyOrCrash(page);

        /* Tab 2: Nhiệm vụ — verify real endpoint call + status/trigger filters */
        await missionsTab.click();
        await expect(missionsTab).toHaveAttribute('aria-selected', 'true');
        await expect(page.getByRole('heading', { name: 'Nhiệm vụ', exact: true })).toBeVisible({ timeout: 20_000 });
        await expect
            .poll(() => missionRequests.length, { timeout: 10_000 })
            .toBeGreaterThan(0);

        /* Clicking a mission opens its detail popup cleanly if any mission is present. */
        const firstMissionBtn = page.locator('#rw-mission button[aria-haspopup="dialog"]').first();
        if ((await firstMissionBtn.count()) > 0) {
            await firstMissionBtn.click();
            const missionDialog = page.getByRole('dialog');
            await expect(missionDialog).toBeVisible();
            await page.keyboard.press('Escape');
            await expect(missionDialog).toHaveCount(0);
        }

        await page.getByRole('button', { name: 'IELTS', exact: true }).click();
        await expect
            .poll(() => missionRequests.some((u) => u.includes('trigger=IELTS_SKILL_COMPLETED')), {
                timeout: 10_000,
            })
            .toBe(true);

        await page.getByRole('button', { name: 'Đã nhận', exact: true }).click();
        await expect
            .poll(
                () =>
                    missionRequests.some(
                        (u) => u.includes('trigger=IELTS_SKILL_COMPLETED') && u.includes('status=CLAIMED')
                    ),
                { timeout: 10_000 }
            )
            .toBe(true);
        await expectNoRawKeyOrCrash(page);

        /* Tab 3: Vật phẩm — verify real endpoint call + search, type, usage, sort */
        await inventoryTab.click();
        await expect(inventoryTab).toHaveAttribute('aria-selected', 'true');
        await expect(page.getByRole('heading', { name: 'Kho vật phẩm' })).toBeVisible({ timeout: 20_000 });
        await expect
            .poll(() => inventoryRequests.length, { timeout: 10_000 })
            .toBeGreaterThan(0);

        await page.getByRole('button', { name: 'Thẻ credit', exact: true }).click();
        await expect
            .poll(() => inventoryRequests.some((u) => u.includes('inventoryItemType=CREDIT_PACK')), {
                timeout: 10_000,
            })
            .toBe(true);

        await page.getByRole('combobox', { name: 'Lọc trạng thái sử dụng' }).click();
        await page.getByRole('option', { name: 'Chưa dùng', exact: true }).click();
        await expect
            .poll(
                () =>
                    inventoryRequests.some(
                        (u) => u.includes('inventoryItemType=CREDIT_PACK') && u.includes('used=false')
                    ),
                { timeout: 10_000 }
            )
            .toBe(true);

        await page.getByLabel('Tìm vật phẩm theo tên').fill('frame');
        await expect
            .poll(() => inventoryRequests.some((u) => u.includes('name=frame')), { timeout: 10_000 })
            .toBe(true);

        await expect(page.getByText(/v2 không bán streak freeze/)).toBeVisible();
        await expectNoRawKeyOrCrash(page);

        /* External dev-seed CDN image URLs (`cdn.swpts.site` / `cdn.enpractices.site`) may be
           unreachable offline; RewardItemArt handles their fallback cleanly. Any app/API/runtime
           error still fails. */
        const appProblems = problems.filter(
            (p) => !/net::ERR_NAME_NOT_RESOLVED \[https:\/\/cdn\.(swpts|enpractices)\.site\//i.test(p)
        );
        expectNoProblems(appProblems);
    });
});
