import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CreditContext from '../../contexts/CreditContextCore';

/**
 * The three gamification screens, and the product's gamification ethics applied
 * structurally rather than as tone of voice:
 *
 *  - **Unranked is a real state.** `myRank` is null for an account with no XP.
 *  - **A TIE IS A TIE.** Two accounts on the same rank both render.
 *  - **THERE IS NO CLAIM ENDPOINT FOR REWARD MISSIONS.** `RewardMissionStatus` is only
 *    LOCKED or CLAIMED and rewards are granted automatically; `rewardMissionApi.getMine`
 *    is the real client method.
 *  - **XP MILESTONES DO HAVE A CLAIM ROUTE.** `POST /user/xp-milestones/{code}/claim` is
 *    keyed on `eligible && !claimed` and opens the RewardUnlockedModal.
 *  - **DAILY CHECK-IN** (`checkInApi`) lives on Tab 1 (Phần thưởng) with a 7-day strip.
 *  - **INVENTORY** (`inventoryApi`) lives on Tab 3 (Vật phẩm) with search, type/usage/sort
 *    filters, append-style "Tải thêm", equip/unequip/use, CreditContext refresh and ItemUsedModal.
 */
const getLeaderboard = vi.fn();
const getXpHistory = vi.fn();
const getMissions = vi.fn();
const getCurrentWeekly = vi.fn();
const getAllMilestones = vi.fn();
const claimMilestone = vi.fn();
const getInventory = vi.fn();
const equipInventory = vi.fn();
const unequipInventory = vi.fn();
const useInventoryItem = vi.fn();
const getEquippedItemsByUserIds = vi.fn();
const getCheckInStatus = vi.fn();
const claimCheckInToday = vi.fn();

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    leaderboardApi: {
        getLeaderboard: (...a) => getLeaderboard(...a),
        getXpHistory: (...a) => getXpHistory(...a),
    },
    rewardMissionApi: { getMine: (...a) => getMissions(...a) },
    challengeApi: { getCurrentWeekly: (...a) => getCurrentWeekly(...a) },
    xpMilestoneApi: { getAll: (...a) => getAllMilestones(...a), claim: (...a) => claimMilestone(...a) },
    inventoryApi: {
        getMine: (...a) => getInventory(...a),
        equip: (...a) => equipInventory(...a),
        unequip: (...a) => unequipInventory(...a),
        useItem: (...a) => useInventoryItem(...a),
        getEquippedItemsByUserIds: (...a) => getEquippedItemsByUserIds(...a),
    },
    checkInApi: {
        getStatus: (...a) => getCheckInStatus(...a),
        claimToday: (...a) => claimCheckInToday(...a),
    },
}));

const { i18nReady } = await import('../../i18n');
const { default: LeaderboardPage } = await import('./LeaderboardPage');
const { default: RewardsPage } = await import('./RewardsPage');
const { default: ChallengesPage } = await import('./ChallengesPage');
const {
    creditValueOf,
    xpValueOf,
    milestoneState,
    milestoneRewardNames,
    buildMilestoneTrack,
    computeTopPercent,
    parseEquippedBatch,
    getChallengeRuleMeta,
    computeWeeklyChallengeSummary,
    inventoryTypeLabelKey,
    missionRewardDefinitions,
    missionInventoryPreview,
    missionCondition,
    creditPackMetadata,
    inventoryUseEffect,
} = await import('../../features/gamification/useGamification');

beforeAll(async () => {
    await i18nReady;
});

const envelope = (data) => ({ data: { success: true, message: 'OK', data } });

const TIED_ENTRIES = [
    { rank: 1, userId: 'u-a', displayName: 'Flow', xp: 50, currentStreak: 0, rankChange: 0, rankChangeDirection: 'NEW' },
    { rank: 1, userId: 'u-b', displayName: 'VF', xp: 50, currentStreak: 0, rankChange: 0, rankChangeDirection: 'NEW' },
    { rank: 2, userId: 'u-c', displayName: 'Wr', xp: 15, currentStreak: 3, rankChange: 1, rankChangeDirection: 'UP' },
];

const leaderboardPage = (myRank, entries = TIED_ENTRIES) =>
    envelope({ myRank, topUsers: entries, page: { page: 0, size: 20, totalElements: entries.length, totalPages: 1 } });

const DEFAULT_CHECK_IN = {
    checkedInToday: false,
    currentStreak: 3,
    todayXp: 20,
    nextXp: 25,
    week: [
        { date: '2026-10-19', checkedIn: true, today: false, streakDayIfClaimed: 1, xpReward: 10 },
        { date: '2026-10-20', checkedIn: true, today: false, streakDayIfClaimed: 2, xpReward: 15 },
        { date: '2026-10-21', checkedIn: false, today: true, streakDayIfClaimed: 3, xpReward: 20 },
    ],
};

function renderWith(node, { creditValue = null } = {}) {
    if (creditValue) {
        return render(
            <CreditContext.Provider value={creditValue}>
                <MemoryRouter>{node}</MemoryRouter>
            </CreditContext.Provider>
        );
    }
    return render(<MemoryRouter>{node}</MemoryRouter>);
}

beforeEach(() => {
    getXpHistory.mockResolvedValue(envelope({ totalXP: 0, weeklyXP: 0, history: [], page: { totalElements: 0, totalPages: 0 } }));
    getMissions.mockResolvedValue(envelope([]));
    getAllMilestones.mockResolvedValue(envelope([]));
    getCheckInStatus.mockResolvedValue(envelope(DEFAULT_CHECK_IN));
    claimCheckInToday.mockResolvedValue(envelope({ date: '2026-10-21', streakDay: 4, xpAwarded: 20, alreadyClaimed: false }));
    getInventory.mockResolvedValue(envelope({ page: 0, size: 8, totalElements: 0, totalPages: 0, items: [] }));
    equipInventory.mockResolvedValue(envelope({ id: 'eq-1', equipped: true }));
    unequipInventory.mockResolvedValue(envelope(null));
    useInventoryItem.mockResolvedValue(envelope({ id: 'use-1', used: true }));
    getEquippedItemsByUserIds.mockResolvedValue(envelope([]));
    claimMilestone.mockResolvedValue(envelope({ code: 'XP_REWARD_1000', grantedItems: [] }));
});

describe('pure gamification helpers', () => {
    it('derives milestone state as `claimed` first, because eligible stays TRUE after claiming', () => {
        expect(milestoneState({ eligible: true, claimed: true })).toBe('claimed');
        expect(milestoneState({ eligible: true, claimed: false })).toBe('claimable');
        expect(milestoneState({ eligible: false, claimed: false })).toBe('locked');
        expect(milestoneState(null)).toBe('locked');
    });

    it('names the grant with the item the backend names, not a code', () => {
        expect(milestoneRewardNames({ rewardItems: [{ name: 'Bronze Avatar Frame' }, { name: '' }, {}] })).toEqual([
            'Bronze Avatar Frame',
        ]);
        expect(milestoneRewardNames({})).toEqual([]);
    });

    it('refuses a type label for a type the locale does not know', () => {
        expect(inventoryTypeLabelKey('REWARD_CARD')).toBe('rewards.inventory.types.REWARD_CARD');
        expect(inventoryTypeLabelKey('CREDIT_PACK')).toBe('rewards.inventory.types.CREDIT_PACK');
        expect(inventoryTypeLabelKey('MYSTERY_BOX')).toBeNull();
    });

    it('normalizes mixed mission rewardDefinitions and resolves item previews', () => {
        const mission = {
            rewardDefinitions: [
                { type: 'CREDIT', amount: 45, expiryDays: 30 },
                { type: 'INVENTORY_ITEM', itemCode: 'daily_reward', quantity: 2 },
            ],
            rewardItems: [{ code: 'daily_reward', name: 'Thẻ thưởng ngày', assetUrl: 'https://cdn.example/a.png' }],
        };
        const defs = missionRewardDefinitions(mission);
        expect(defs).toEqual([
            { type: 'CREDIT', amount: 45, expiryDays: 30 },
            { type: 'INVENTORY_ITEM', itemCode: 'daily_reward', quantity: 2 },
        ]);
        expect(missionInventoryPreview(mission, defs[1])).toMatchObject({
            code: 'daily_reward',
            name: 'Thẻ thưởng ngày',
            quantity: 2,
        });
    });

    it('extracts IELTS skill & band conditions cleanly', () => {
        expect(
            missionCondition({
                trigger: 'IELTS_SKILL_COMPLETED',
                conditions: { skill: 'Reading', minBandScore: 6.5 },
            })
        ).toEqual({ kind: 'ielts', skill: 'Reading', minBandScore: 6.5 });
    });

    it('extracts creditPackMetadata and inventoryUseEffect safely', () => {
        expect(
            creditPackMetadata({ type: 'CREDIT_PACK', metadata: { creditAmount: 10, expiryDays: 30 } })
        ).toEqual({ creditAmount: 10, expiryDays: 30 });
        expect(creditPackMetadata({ type: 'BADGE', metadata: { creditAmount: 10 } })).toBeNull();
        expect(
            inventoryUseEffect({ item: { metadata: { useEffect: { title: 'Guide', instructions: ['Step 1'] } } } })
        ).toEqual({ title: 'Guide', instructions: ['Step 1'] });
    });

    it('builds the horizontal milestone track sorted by XP and centers claimable first, then active, then last', () => {
        const unsorted = [
            { code: 'M5000', requiredTotalXp: 5000, eligible: false, claimed: false, rewardItems: [] },
            { code: 'M500', requiredTotalXp: 500, eligible: true, claimed: true, rewardItems: [] },
            { code: 'M2000', requiredTotalXp: 2000, eligible: true, claimed: false, rewardItems: [] },
            { code: 'M10000', requiredTotalXp: 10000, eligible: false, claimed: false, rewardItems: [] },
        ];
        const withClaimable = buildMilestoneTrack(unsorted, 2500);
        expect(withClaimable.nodes.map((n) => [n.milestone.code, n.state])).toEqual([
            ['M500', 'claimed'],
            ['M2000', 'claimable'],
            ['M5000', 'active'],
            ['M10000', 'locked'],
        ]);
        expect(withClaimable.focusIndex).toBe(1);
        expect(withClaimable.nodes[1].isFocus).toBe(true);
        expect(withClaimable.nodes[2].pct).toBe(50);

        const noClaimable = buildMilestoneTrack(
            unsorted.map((m) => (m.code === 'M2000' ? { ...m, claimed: true } : m)),
            2500
        );
        expect(noClaimable.focusIndex).toBe(2);
        expect(noClaimable.nodes[2].state).toBe('active');

        const allClaimed = buildMilestoneTrack(
            unsorted.map((m) => ({ ...m, eligible: true, claimed: true })),
            12000
        );
        expect(allClaimed.focusIndex).toBe(3);
    });

    it('computes honest Top % and parses equipped-items batch response', () => {
        expect(computeTopPercent(7, 42)).toBe(17);
        expect(computeTopPercent(1, 100)).toBe(1);
        expect(computeTopPercent(0, 42)).toBeNull();
        expect(computeTopPercent(5, 0)).toBeNull();

        expect(
            parseEquippedBatch([
                {
                    userId: 'u-a',
                    equippedItems: [
                        { type: 'AVATAR_FRAME', item: { assetUrl: 'https://cdn.example/frame.png' } },
                        { type: 'TITLE', item: { name: 'Kiên trì' } },
                    ],
                },
            ])
        ).toEqual({
            'u-a': { frameUrl: 'https://cdn.example/frame.png', titleName: 'Kiên trì' },
        });
    });
});

describe('creditValueOf / xpValueOf — only stated values', () => {
    it('sums CREDIT entries', () => {
        expect(
            creditValueOf({
                rewardDefinitions: [
                    { type: 'CREDIT', amount: 45, expiryDays: 30 },
                    { type: 'CREDIT', amount: 5 },
                ],
            })
        ).toBe(50);
    });

    it('IGNORES inventory items rather than guessing their worth', () => {
        expect(
            creditValueOf({
                rewardDefinitions: [
                    { type: 'INVENTORY_ITEM', itemCode: 'daily_learning_reward', quantity: 1 },
                ],
            })
        ).toBeNull();
    });

    it('returns null rather than 0 when there is no credit reward', () => {
        expect(creditValueOf({ rewardDefinitions: [] })).toBeNull();
        expect(creditValueOf({})).toBeNull();
    });

    it('reads XP rewards separately', () => {
        expect(xpValueOf({ rewardDefinitions: [{ type: 'XP', amount: 40 }] })).toBe(40);
        expect(xpValueOf({ rewardDefinitions: [{ type: 'CREDIT', amount: 40 }] })).toBeNull();
    });
});

describe('LeaderboardPage', () => {
    const SIX_ENTRIES = [
        ...TIED_ENTRIES,
        { rank: 4, userId: 'u-d', displayName: 'Nam', xp: 12, currentStreak: 0, rankChange: 2, rankChangeDirection: 'UP' },
        { rank: 5, userId: 'u-e', displayName: 'Hanh', xp: 10, currentStreak: 0, rankChange: 0, rankChangeDirection: 'STABLE' },
        { rank: 5, userId: 'u-f', displayName: 'Khang', xp: 10, currentStreak: 0, rankChange: -1, rankChangeDirection: 'DOWN' },
    ];

    it('says UNRANKED when myRank is null, instead of showing rank #0', async () => {
        getLeaderboard.mockResolvedValue(leaderboardPage(null));
        renderWith(<LeaderboardPage />);

        expect(await screen.findByText('Chưa có hạng')).toBeInTheDocument();
        expect(screen.queryByText('#0')).not.toBeInTheDocument();
    });

    it('renders the 2-tier standing card, Top 3 Podium, Rank 4+ list, and batch equipped titles', async () => {
        getLeaderboard.mockResolvedValue(
            envelope({
                myRank: { rank: 7, totalParticipants: 42, xp: 120, rankChange: 3, rankChangeDirection: 'UP' },
                topUsers: SIX_ENTRIES,
                page: { page: 0, size: 20, totalElements: 42, totalPages: 3 },
            })
        );
        getEquippedItemsByUserIds.mockResolvedValue(
            envelope([
                {
                    userId: 'u-a',
                    equippedItems: [{ type: 'TITLE', item: { name: 'Bậc thầy' } }],
                },
                {
                    userId: 'u-d',
                    equippedItems: [
                        { type: 'AVATAR_FRAME', item: { assetUrl: 'https://cdn.example/f.png' } },
                        { type: 'TITLE', item: { name: 'Vững nhịp' } },
                    ],
                },
            ])
        );
        renderWith(<LeaderboardPage />);

        expect(await screen.findByText('#7')).toBeInTheDocument();
        expect(screen.getByText(/Top 17% · 42 người/)).toBeInTheDocument();
        expect(screen.getByText('+3')).toBeInTheDocument();
        expect(screen.getByText('+2')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Top 3' })).toBeInTheDocument();
        expect(screen.getByText('Nam')).toBeInTheDocument();
        expect(await screen.findByText('Bậc thầy')).toBeInTheDocument();
        expect(screen.getByText('Vững nhịp')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tải thêm (6 / 42)' })).toBeInTheDocument();
    });

    it('renders ties honestly as ties rather than breaking them arbitrarily', async () => {
        getLeaderboard.mockResolvedValue(
            envelope({
                myRank: { rank: 3, xp: 15, rankChange: 0 },
                topUsers: SIX_ENTRIES,
                page: { page: 0, size: 20, totalElements: SIX_ENTRIES.length, totalPages: 1 },
            })
        );
        renderWith(<LeaderboardPage />);

        expect(await screen.findByText('Flow')).toBeInTheDocument();
        expect(screen.getByText('VF')).toBeInTheDocument();
        expect(screen.getByText('Khang')).toBeInTheDocument();
        expect(screen.getAllByTitle('đồng hạng').length).toBeGreaterThanOrEqual(2);
    });

    it('switches period cleanly via the 3-period segmented bar', async () => {
        getLeaderboard.mockResolvedValue(leaderboardPage({ rank: 3, xp: 10, rankChange: 0 }));
        const user = userEvent.setup();
        renderWith(<LeaderboardPage />);

        await screen.findByText('Flow');
        await user.click(screen.getByRole('button', { name: 'Tháng' }));
        await waitFor(() =>
            expect(getLeaderboard).toHaveBeenLastCalledWith(expect.objectContaining({ period: 'MONTHLY' }))
        );
    });

    it('carries the concise ethics commitment without fake opt-out claims', async () => {
        getLeaderboard.mockResolvedValue(leaderboardPage({ rank: 3, xp: 10, rankChange: 0 }));
        renderWith(<LeaderboardPage />);
        expect(await screen.findByText(/không khóa phần thưởng/)).toBeInTheDocument();
    });
});

describe('RewardsPage — 3 tabs: Phần thưởng · Nhiệm vụ · Vật phẩm', () => {
    const MILESTONE = {
        code: 'XP_REWARD_1000',
        requiredTotalXp: 1000,
        rewardItemCodes: ['bronze_frame'],
        rewardItems: [
            {
                id: 'd7fcfe82-1d09-4d6e-90ea-91310b412d34',
                code: 'bronze_frame',
                type: 'AVATAR_FRAME',
                usageType: 'EQUIPPABLE',
                name: 'Bronze Avatar Frame',
                description: 'Achieved upon accumulating 1000 xp',
                assetUrl: 'https://cdn.swpts.site/files/inventory/bronze-frame.png',
                rarity: 'COMMON',
                active: true,
                metadata: {},
            },
        ],
        eligible: false,
        claimed: false,
        grantedItems: [],
    };

    const MISSION = {
        code: 'daily_plan_finisher',
        name: 'Complete Today’s Learning Plan',
        active: true,
        trigger: 'DAILY_TASK_PLAN_COMPLETED',
        repeatPolicy: 'ONCE_PER_DAY',
        status: 'LOCKED',
        rewardDefinitions: [
            { type: 'INVENTORY_ITEM', itemCode: 'daily_learning_reward', quantity: 1 },
            { type: 'CREDIT', amount: 45, expiryDays: 30 },
        ],
        rewardItems: [
            {
                id: 'item-1',
                code: 'daily_learning_reward',
                type: 'REWARD_CARD',
                usageType: 'CONSUMABLE',
                name: 'Thẻ thưởng ngày',
                assetUrl: 'https://cdn.swpts.site/files/inventory/daily.png',
            },
        ],
        progress: { current: 1, target: 3, label: '1/3 daily tasks completed' },
    };

    const IELTS_MISSION = {
        code: 'ielts_reading_65',
        name: 'Đạt band Reading 6.5',
        active: true,
        trigger: 'IELTS_SKILL_COMPLETED',
        repeatPolicy: 'ONCE_PER_USER',
        conditions: { skill: 'Reading', minBandScore: 6.5 },
        status: 'CLAIMED',
        claimedAt: '2026-10-11T00:00:00Z',
        rewardDefinitions: [{ type: 'INVENTORY_ITEM', itemCode: 'reading_badge', quantity: 1 }],
        rewardItems: [{ code: 'reading_badge', name: 'Huy hiệu Reading' }],
        progress: null,
    };

    const INVENTORY_ITEM = {
        id: 'ee0367ba-2426-4032-a824-7a426042a38c',
        item: {
            id: '530ef5de-a4eb-4d57-8c04-b43478fbd81f',
            code: 'reward_card_50k',
            type: 'REWARD_CARD',
            usageType: 'CONSUMABLE',
            name: '50K Reward Card',
            description: 'Redeemable reward card worth 50,000 VND',
            assetUrl: 'https://cdn.swpts.site/files/inventory/reward-card-50k.png',
            rarity: 'COMMON',
            active: true,
            metadata: {
                useEffect: {
                    title: 'Đã kích hoạt thẻ 50K',
                    description: 'Liên hệ hỗ trợ để nhận mã.',
                    instructions: ['Chụp màn hình xác nhận', 'Gửi cho bộ phận hỗ trợ'],
                },
            },
        },
        grantSource: 'ADMIN_GRANT',
        grantSourceId: 'probe',
        grantedAt: '2026-10-11T13:30:52.078672Z',
        equipped: false,
        used: false,
        usedAt: null,
    };

    const CREDIT_PACK_ITEM = {
        id: 'pack-1',
        item: {
            id: 'cat-pack-1',
            code: 'credit_pack_10',
            type: 'CREDIT_PACK',
            usageType: 'CONSUMABLE',
            name: 'Gói 10 credit',
            description: 'Cộng 10 credit vào ví',
            rarity: 'RARE',
            active: true,
            metadata: { creditAmount: 10, expiryDays: 30 },
        },
        grantSource: 'REWARD_MISSION',
        grantedAt: '2026-10-22T08:00:00Z',
        equipped: false,
        used: false,
        usedAt: null,
    };

    const inventoryPage = (items, totalElements = items.length, page = 0) =>
        envelope({ page, size: 8, totalElements, totalPages: Math.ceil(totalElements / 8), items });

    it('uses tabs as request boundaries: loads check-in, milestones and XP history on mount; missions & inventory only on click', async () => {
        getAllMilestones.mockResolvedValue(envelope([MILESTONE]));
        getMissions.mockResolvedValue(envelope([MISSION]));
        getInventory.mockResolvedValue(inventoryPage([INVENTORY_ITEM]));
        const user = userEvent.setup();

        const missionsBefore = getMissions.mock.calls.length;
        const inventoryBefore = getInventory.mock.calls.length;
        renderWith(<RewardsPage />);

        expect(await screen.findByRole('heading', { name: 'Mốc thưởng XP' })).toBeInTheDocument();
        expect(screen.getByText(/1[.,]000 XP/)).toBeInTheDocument();
        expect(getCheckInStatus).toHaveBeenCalled();
        expect(getAllMilestones).toHaveBeenCalled();
        expect(getXpHistory).toHaveBeenCalled();
        expect(getMissions.mock.calls.length).toBe(missionsBefore);
        expect(getInventory.mock.calls.length).toBe(inventoryBefore);

        await user.click(screen.getByRole('tab', { name: 'Nhiệm vụ' }));
        await waitFor(() => expect(getMissions.mock.calls.length).toBeGreaterThan(missionsBefore));
        expect(getInventory.mock.calls.length).toBe(inventoryBefore);

        await user.click(screen.getByRole('tab', { name: 'Vật phẩm' }));
        await waitFor(() => expect(getInventory.mock.calls.length).toBeGreaterThan(inventoryBefore));
    });

    it('lets the learner check in today and displays the earned XP', async () => {
        const user = userEvent.setup();
        renderWith(<RewardsPage />);

        const btn = await screen.findByRole('button', { name: /Điểm danh \+20 XP/ });
        await user.click(btn);

        await waitFor(() => expect(claimCheckInToday).toHaveBeenCalled());
        expect(await screen.findByText('+20 XP cho điểm danh hôm nay.')).toBeInTheDocument();
    });

    it('shows a calm status chip instead of a bare disabled button when already checked in today', async () => {
        getCheckInStatus.mockResolvedValue(envelope({ ...DEFAULT_CHECK_IN, checkedInToday: true }));
        renderWith(<RewardsPage />);

        expect(await screen.findByText('Đã điểm danh hôm nay')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Điểm danh/ })).not.toBeInTheDocument();
    });

    it('opens the milestone detail popup on node click, claims in-place, and offers immediate equip', async () => {
        const grantedRow = {
            id: 'granted-frame-1',
            item: MILESTONE.rewardItems[0],
            equipped: false,
            used: false,
        };
        const multiRewardMilestone = {
            ...MILESTONE,
            eligible: true,
            rewardItems: [
                MILESTONE.rewardItems[0],
                { id: 'i2', code: 'b2', type: 'BADGE', name: 'Huy hiệu Bền bỉ', description: 'Mốc 1000 XP' },
                { id: 'i3', code: 't3', type: 'TITLE', name: 'Danh hiệu Kiên trì', description: 'Danh hiệu' },
            ],
        };
        getAllMilestones.mockResolvedValue(envelope([multiRewardMilestone]));
        claimMilestone.mockResolvedValue(envelope({ code: 'XP_REWARD_1000', grantedItems: [grantedRow] }));
        const user = userEvent.setup();
        renderWith(<RewardsPage />);

        /* Node face stays icon-first: shows "+1" extra count badge and opens popup on click. */
        const nodeBtn = await screen.findByRole('button', { name: /Mốc 1[.,]000 XP · Có thể nhận/ });
        expect(within(nodeBtn).getByText('+1')).toBeInTheDocument();
        await user.click(nodeBtn);

        const dialog = await screen.findByRole('dialog', { name: /Mốc 1[.,]000 XP/ });
        expect(within(dialog).getByText('Bronze Avatar Frame')).toBeInTheDocument();
        expect(within(dialog).getByText('Huy hiệu Bền bỉ')).toBeInTheDocument();
        expect(within(dialog).getByText('Danh hiệu Kiên trì')).toBeInTheDocument();

        await user.click(within(dialog).getByRole('button', { name: 'Nhận phần thưởng' }));
        await waitFor(() => expect(claimMilestone).toHaveBeenCalledWith('XP_REWARD_1000'));

        const equipBtn = await within(dialog).findByRole('button', { name: 'Trang bị ngay' });
        await user.click(equipBtn);
        await waitFor(() => expect(equipInventory).toHaveBeenCalledWith('granted-frame-1'));
    });

    it('does NOT offer claim on active/locked or already-claimed milestones in the detail popup', async () => {
        getXpHistory.mockResolvedValue(
            envelope({ totalXP: 600, weeklyXP: 100, history: [], page: { totalElements: 0, totalPages: 0 } })
        );
        getAllMilestones.mockResolvedValue(
            envelope([
                { ...MILESTONE, code: 'XP_REWARD_500', requiredTotalXp: 500, eligible: true, claimed: true },
                MILESTONE,
                { ...MILESTONE, code: 'XP_REWARD_5000', requiredTotalXp: 5000, eligible: false, claimed: false },
            ])
        );
        const user = userEvent.setup();
        renderWith(<RewardsPage />);

        /* Active node carries compact progress percent (600 / 1000 = 60%). */
        const activeNode = await screen.findByRole('button', { name: /Mốc 1[.,]000 XP · Đang thực hiện/ });
        expect(within(activeNode).getByText('60%')).toBeInTheDocument();
        await user.click(activeNode);

        const activeDialog = await screen.findByRole('dialog', { name: /Mốc 1[.,]000 XP/ });
        expect(within(activeDialog).getByText(/Còn 400 XP/)).toBeInTheDocument();
        expect(within(activeDialog).queryByRole('button', { name: 'Nhận phần thưởng' })).not.toBeInTheDocument();
        await user.click(within(activeDialog).getAllByRole('button', { name: 'Đóng' })[0]);

        /* Claimed node is greyed and opens popup with "Xem trong kho", no Claim button. */
        const claimedNode = screen.getByRole('button', { name: /Mốc 500 XP · Đã nhận/ });
        await user.click(claimedNode);
        const claimedDialog = await screen.findByRole('dialog', { name: 'Mốc 500 XP' });
        expect(within(claimedDialog).getByRole('button', { name: 'Xem trong kho' })).toBeInTheDocument();
        expect(within(claimedDialog).queryByRole('button', { name: 'Nhận phần thưởng' })).not.toBeInTheDocument();
    });

    it('reports a failed milestone claim via role="alert" inside the detail popup', async () => {
        getAllMilestones.mockResolvedValue(envelope([{ ...MILESTONE, eligible: true }]));
        claimMilestone.mockRejectedValue(new Error('boom'));
        const user = userEvent.setup();
        renderWith(<RewardsPage />);

        await user.click(await screen.findByRole('button', { name: /Mốc 1[.,]000 XP · Có thể nhận/ }));
        const dialog = await screen.findByRole('dialog', { name: /Mốc 1[.,]000 XP/ });
        await user.click(within(dialog).getByRole('button', { name: 'Nhận phần thưởng' }));
        await waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent(/mốc XP|milestone/i));
    });

    it('renders recent XP history using real backend fields (description, xp, earnedAt) and states XP cannot be bought', async () => {
        getXpHistory.mockResolvedValue(
            envelope({
                totalXP: 420,
                weeklyXP: 85,
                history: [
                    { id: 'h1', source: 'IELTS_COMPLETION', description: 'Hoàn thành IELTS Reading', xp: 40, earnedAt: '2026-10-22 10:00:00' },
                ],
                page: { totalElements: 1, totalPages: 1 },
            })
        );
        renderWith(<RewardsPage />);

        expect(await screen.findByText('Hoàn thành IELTS Reading')).toBeInTheDocument();
        expect(screen.getByText('+40 XP')).toBeInTheDocument();
        expect(screen.getByText(/không thể mua/)).toBeInTheDocument();
    });

    it('renders Tab 2 (Nhiệm vụ) icon-first with compact rewards/progress and opens MissionDetailModal on click', async () => {
        getMissions.mockResolvedValue(envelope([MISSION, IELTS_MISSION]));
        const user = userEvent.setup();
        renderWith(<RewardsPage />);

        await user.click(screen.getByRole('tab', { name: 'Nhiệm vụ' }));

        expect(await screen.findByText(/Complete Today/)).toBeInTheDocument();
        expect(screen.getByText('+45')).toBeInTheDocument();
        expect(screen.getByText('1/3')).toBeInTheDocument();
        expect(screen.getByText('Reading ≥ 6.5')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Làm/ })).toHaveAttribute('href', '/home');
        expect(screen.getByRole('button', { name: /Xem kho/ })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Nhận phần thưởng|Claim/i })).not.toBeInTheDocument();
        expect(screen.getByText(/tự động cộng/)).toBeInTheDocument();

        const bar = screen.getByRole('progressbar', { name: /Learning Plan: 1 trên 3/ });
        expect(bar).toHaveAttribute('aria-valuenow', '33');

        /* Clicking the mission header opens the detail popup with full credit expiry & item name. */
        await user.click(screen.getByRole('button', { name: /Xem chi tiết nhiệm vụ Complete Today/ }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('HSD 30 ngày')).toBeInTheDocument();
        expect(within(dialog).getByText(/Thẻ thưởng ngày/)).toBeInTheDocument();
        await user.click(within(dialog).getAllByRole('button', { name: 'Đóng' })[0]);

        await user.click(screen.getByRole('button', { name: 'IELTS' }));
        await waitFor(() =>
            expect(getMissions).toHaveBeenLastCalledWith(
                expect.objectContaining({ trigger: 'IELTS_SKILL_COMPLETED' })
            )
        );
        expect(screen.getByRole('button', { name: 'Mọi loại' })).toBeInTheDocument();
    });

    it('renders Tab 3 (Vật phẩm) artwork-first with ItemDetailModal, append-style Load More, and CreditPack use + balance refresh', async () => {
        const refreshBalance = vi.fn().mockResolvedValue(null);
        getInventory
            .mockResolvedValueOnce(inventoryPage([CREDIT_PACK_ITEM], 2, 0))
            .mockResolvedValueOnce(inventoryPage([INVENTORY_ITEM], 2, 1))
            .mockResolvedValue(inventoryPage([{ ...CREDIT_PACK_ITEM, used: true }, INVENTORY_ITEM], 2, 0));

        useInventoryItem.mockResolvedValue(envelope({ ...CREDIT_PACK_ITEM, used: true }));

        const user = userEvent.setup();
        renderWith(<RewardsPage />, {
            creditValue: { availableBalance: 240, refreshBalance },
        });

        await user.click(screen.getByRole('tab', { name: 'Vật phẩm' }));

        expect(await screen.findByText('Gói 10 credit')).toBeInTheDocument();
        expect(screen.getByText('+10')).toBeInTheDocument();

        /* Clicking the item artwork opens ItemDetailModal with full description, rarity & credit expiry. */
        await user.click(screen.getByRole('button', { name: 'Xem chi tiết Gói 10 credit' }));
        const detailDialog = await screen.findByRole('dialog', { name: 'Gói 10 credit' });
        expect(within(detailDialog).getByText('+10 credit · HSD 30 ngày')).toBeInTheDocument();
        expect(within(detailDialog).getByText('Cộng 10 credit vào ví')).toBeInTheDocument();
        await user.click(within(detailDialog).getAllByRole('button', { name: 'Đóng' })[0]);

        /* True append paging: loading page 1 keeps page 0 item on screen. */
        await user.click(screen.getByRole('button', { name: 'Tải thêm (1 / 2)' }));
        expect(await screen.findByText('50K Reward Card')).toBeInTheDocument();
        expect(screen.getByText('Gói 10 credit')).toBeInTheDocument();
        expect(screen.queryByText('REWARD_CARD')).not.toBeInTheDocument();

        /* Using a CREDIT_PACK refreshes credit balance and opens ItemUsedModal. */
        const useButtons = screen.getAllByRole('button', { name: 'Dùng ngay' });
        await user.click(useButtons[0]);

        await waitFor(() => expect(useInventoryItem).toHaveBeenCalledWith('pack-1'));
        await waitFor(() => expect(refreshBalance).toHaveBeenCalled());
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText(/Đã cộng \+10 credit vào ví/)).toBeInTheDocument();
    });

    it('uses the dedicated inventory empty state when no items match the filter', async () => {
        getInventory.mockResolvedValue(inventoryPage([], 0, 0));
        const user = userEvent.setup();
        renderWith(<RewardsPage />);

        await user.click(screen.getByRole('tab', { name: 'Vật phẩm' }));
        expect(await screen.findByText('Chưa có vật phẩm trong bộ lọc này.')).toBeInTheDocument();
    });
});

describe('weekly challenge pure helpers', () => {
    it('maps each BE ruleType to its destination route and falls back safely', () => {
        expect(getChallengeRuleMeta('SPEAKING_DAYS').to).toBe('/speaking');
        expect(getChallengeRuleMeta('VOCAB_REVIEWS').to).toBe('/review');
        expect(getChallengeRuleMeta('STREAK_GOAL').to).toBe('/home');
        expect(getChallengeRuleMeta('LEARNING_COMPLETIONS').to).toBe('/home');
        expect(getChallengeRuleMeta(undefined).to).toBe('/home');
    });

    it('computes totals, earned XP, and picks the nearest incomplete spotlight', () => {
        const summary = computeWeeklyChallengeSummary([
            { code: 'A', progressPercent: 20, remainingValue: 8, rewardXp: 100, completed: false },
            { code: 'B', progressPercent: 100, remainingValue: 0, rewardXp: 120, completed: true, status: 'REWARDED' },
            { code: 'C', progressPercent: 75, remainingValue: 1, rewardXp: 200, completed: false },
        ]);
        expect(summary.completedCount).toBe(1);
        expect(summary.earnedXp).toBe(120);
        expect(summary.totalXpAvailable).toBe(420);
        expect(summary.spotlight?.code).toBe('C');
        expect(summary.orderedChallenges.map((c) => c.code)).toEqual(['C', 'A', 'B']);
    });
});

describe('ChallengesPage', () => {
    const WEEK = {
        weekStart: '2026-10-04T17:00:00Z',
        weekEnd: '2026-10-11T17:00:00Z',
        challenges: [
            {
                definitionId: 'd1',
                code: 'WEEKLY_SPEAKING_3',
                title: 'Luyện Speaking 3 ngày trong tuần',
                description: 'Hoàn thành ít nhất 1 lượt Speaking trong 3 ngày khác nhau.',
                ruleType: 'SPEAKING_DAYS',
                currentValue: 2,
                targetValue: 3,
                progressPercent: 67,
                remainingValue: 1,
                rewardXp: 200,
                status: 'IN_PROGRESS',
                completed: false,
            },
            {
                definitionId: 'd2',
                code: 'WEEKLY_VOCAB_50',
                title: 'Ôn 50 lượt từ vựng',
                description: 'Ôn tập tổng cộng 50 lượt từ trong tuần.',
                ruleType: 'VOCAB_REVIEWS',
                currentValue: 0,
                targetValue: 50,
                progressPercent: 0,
                remainingValue: 50,
                rewardXp: 150,
                status: 'NOT_STARTED',
                completed: false,
            },
            {
                definitionId: 'd3',
                code: 'WEEKLY_LEARN_3',
                title: 'Hoàn thành bài học 3 ngày',
                description: 'Hoàn thành bài học trong 3 ngày khác nhau.',
                ruleType: 'LEARNING_COMPLETIONS',
                currentValue: 3,
                targetValue: 3,
                progressPercent: 100,
                remainingValue: 0,
                rewardXp: 120,
                status: 'REWARDED',
                completed: true,
                completedAt: '2026-10-09T08:00:00Z',
                rewardGrantedAt: '2026-10-09T08:01:00Z',
            },
        ],
    };

    it('renders the 2-column overview, nearest spotlight with ruleType CTA, and calm footer', async () => {
        getCurrentWeekly.mockResolvedValue(envelope(WEEK));
        renderWith(<ChallengesPage />);

        expect(await screen.findByText('1 / 3 thử thách')).toBeInTheDocument();
        expect(screen.getByText('120 / 470')).toBeInTheDocument();
        expect(screen.getByText('Gần đạt nhất')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Luyện Speaking/ })).toHaveAttribute('href', '/speaking');
        expect(screen.getByText(/không ảnh hưởng band hay lộ trình/)).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Tắt trong cài đặt/ })).not.toBeInTheDocument();
    });

    it('filters challenges between All, In Progress, and Done', async () => {
        getCurrentWeekly.mockResolvedValue(envelope(WEEK));
        const user = userEvent.setup();
        renderWith(<ChallengesPage />);

        await screen.findByText('Ôn 50 lượt từ vựng');

        await user.click(screen.getByRole('button', { name: 'Đã xong' }));
        expect(screen.queryByText('Ôn 50 lượt từ vựng')).not.toBeInTheDocument();
        expect(screen.getByText('Hoàn thành bài học 3 ngày')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Đang làm' }));
        expect(screen.getByText('Ôn 50 lượt từ vựng')).toBeInTheDocument();
        expect(screen.queryByText('Hoàn thành bài học 3 ngày')).not.toBeInTheDocument();
    });

    it('opens and closes the icon-first 2-metric detail popup when clicking a challenge', async () => {
        getCurrentWeekly.mockResolvedValue(envelope(WEEK));
        const user = userEvent.setup();
        renderWith(<ChallengesPage />);

        await screen.findByText('Ôn 50 lượt từ vựng');
        await user.click(screen.getByRole('button', { name: /Ôn 50 lượt từ vựng/ }));

        const dialog = screen.getByRole('dialog');
        expect(dialog).toBeInTheDocument();
        expect(dialog).toHaveTextContent('Ôn tập tổng cộng 50 lượt từ trong tuần.');
        expect(dialog).toHaveTextContent('Tự động cộng');
        expect(screen.getByRole('link', { name: /Ôn từ vựng/ })).toHaveAttribute('href', '/review');

        await user.click(screen.getAllByRole('button', { name: 'Đóng' })[0]);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows a rewarded challenge in the modal with its granted state and link to Rewards', async () => {
        getCurrentWeekly.mockResolvedValue(envelope(WEEK));
        const user = userEvent.setup();
        renderWith(<ChallengesPage />);

        await screen.findByText('Hoàn thành bài học 3 ngày');
        await user.click(screen.getByRole('button', { name: /Hoàn thành bài học 3 ngày/ }));

        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveTextContent('Đã cộng XP');
        expect(screen.getByRole('link', { name: /Xem Phần thưởng/ })).toHaveAttribute('href', '/rewards');
        expect(screen.queryByRole('button', { name: /Nhận phần thưởng/i })).not.toBeInTheDocument();
    });

    it('shows an empty state instead of an error when the week has none', async () => {
        getCurrentWeekly.mockResolvedValue(envelope({ weekStart: null, weekEnd: null, challenges: [] }));
        renderWith(<ChallengesPage />);

        expect(await screen.findByText('Tuần này chưa có thử thách nào')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
