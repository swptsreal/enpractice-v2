import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

/**
 * Account screens, and the honesty rules they exist to hold:
 *
 *  PROFILE — a new account has `goals.targetIeltsBand: null` and NO exam date
 *  (verified live). Rendering a progress bar against a null target would show 0%
 *  towards nothing, so the screen must ASK for a goal instead. And the Lexi level
 *  must be explained without implying anything is locked: the design says level is
 *  cosmetic, and `levelInfo` starts at level 1 with 100 XP needed.
 *
 *  THE SAME RULE COVERS THE FOUR BLOCKS CAPTURED FROM THE LIVE PAYLOAD:
 *
 *    - `avatarUrl` is null for a new account, and a null must render the initials
 *      rather than `<img src={null}>` (the broken-image glyph).
 *    - `bandProgress` is ALL ZERO for a new account, and 0 there means CHƯA ĐO, not
 *      band 0.0 — so the screen shows "—" plus a reason, never `0.0`, and draws no bar
 *      toward a target that does not exist.
 *    - `weakSkills` arrives PRE-FILLED with a default (`["Academic Vocabulary",
 *      "Map Labeling"]`), so it must be presented as suggested focus areas and never as
 *      measured from the learner's own work.
 *    - `vocabProgress` / `dictionaryStats` are real counts and are shown with labels;
 *      a mastery RATE is omitted when there is no denominator, because 0 of 0 words is
 *      not 0% mastery.
 *
 *  SETTINGS — "Nhắc học & chuỗi" comes FIRST, above learning and theme, because the
 *  controls that bound the product's nagging are the ones most likely to harm a user if
 *  buried. Notification switches write to the server (verified partial-body merge);
 *  theme and text size have NO endpoint, so the screen says they are local rather than
 *  presenting them as account settings.
 */
const getProfile = vi.fn();
const updateProfile = vi.fn();
const uploadAvatar = vi.fn();
const getPreferences = vi.fn();
const updatePreferences = vi.fn();
const getAchievements = vi.fn();
const getEquippedItems = vi.fn();

/* `useAuth` phải được mock: SettingsPage đọc trạng thái email, gọi changePassword, logoutAll, patchUser. */
const { changePasswordMock, logoutAllMock, patchUserMock, authUser } = vi.hoisted(() => ({
    changePasswordMock: vi.fn(),
    logoutAllMock: vi.fn(),
    patchUserMock: vi.fn(),
    authUser: {
        email: 'learner@example.com',
        displayName: 'New Learner',
        emailVerified: true,
        membershipTier: 'FREE',
        avatarFrameUrl: null,
        avatarUrl: null,
    },
}));

vi.mock('../../contexts/AuthContext', () => ({
    useAuth: () => ({
        user: authUser,
        changePassword: (...args) => changePasswordMock(...args),
        logoutAll: (...args) => logoutAllMock(...args),
        patchUser: (...args) => patchUserMock(...args),
    }),
}));

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    profileApi: {
        getProfile: (...a) => getProfile(...a),
        updateProfile: (...a) => updateProfile(...a),
        uploadAvatar: (...a) => uploadAvatar(...a),
    },
    achievementApi: { getAchievements: (...a) => getAchievements(...a) },
    inventoryApi: { getEquippedItems: (...a) => getEquippedItems(...a) },
    notificationApi: {
        getPreferences: (...a) => getPreferences(...a),
        updatePreferences: (...a) => updatePreferences(...a),
    },
}));

const { default: i18n, i18nReady } = await import('../../i18n');
const { default: ProfilePage } = await import('./ProfilePage');
const { default: SettingsPage } = await import('./SettingsPage');
const {
    hasTarget,
    daysUntil,
    readLevel,
    isMeasuredBand,
    readBandProgress,
    readOverallBand,
    readVocabulary,
    readWeakSkills,
    avatarInitials,
} = await import('../../features/profile/useProfile');

beforeAll(async () => {
    await i18nReady;
});

const envelope = (data) => ({ data: { success: true, message: 'OK', data } });

/** The real shape of a brand-new account, captured from the running backend. */
const NEW_PROFILE = {
    id: 'u1',
    email: 'new@enpractice.test',
    displayName: 'New Learner',
    avatarUrl: null,
    goals: { targetIeltsBand: null, targetExamDate: null, dailyGoalMinutes: 30, weeklyWordGoal: null, preferredSkill: null, preferredLanguage: null },
    levelInfo: { totalXp: 0, currentLevel: 1, currentLevelMinXp: 0, nextLevel: 2, nextLevelMinXp: 100, xpIntoCurrentLevel: 0, xpNeededForNextLevel: 100, progressPercentage: 0 },
    onboarding: { status: 'NOT_STARTED', version: null, requiredVersion: 1, required: true, completedAt: null },
    overview: { weeklyXp: 0, totalLessonsCompleted: 0, totalWordsLearned: 0, totalStudyMinutes: 0, wordsToReviewToday: 0, currentStreak: 0, longestStreak: 0 },
    streak: { currentStreak: 0, longestStreak: 0, activeDaysLast30: 0, heatmap: [] },
    todayGoal: { targetMinutes: 30, studiedMinutes: 0, percentage: 0 },
    /* All zero, all meaning "nothing graded yet" — NOT band 0.0. */
    bandProgress: {
        listening: { current: 0.0, previous: 0.0 },
        reading: { current: 0.0, previous: 0.0 },
        writing: { current: 0.0, previous: 0.0 },
        speaking: { current: 0.0, previous: 0.0 },
        overall: { current: 0.0, previous: 0.0 },
    },
    vocabProgress: { totalWords: 0, masteredWords: 0, reviewingWords: 0 },
    dictionaryStats: { totalWords: 0, favoriteWords: 0, wordsToReviewToday: 0, newWords: 0, learningWords: 0, masteredWords: 0 },
    /* The backend's default for an account with no practice history. */
    weakSkills: ['Academic Vocabulary', 'Map Labeling'],
    recentActivities: [],
    leaderboardSummary: { period: 'WEEKLY', myRank: null, topThree: [] },
};

const PREFS = {
    userId: 'u1',
    allowPush: true,
    allowEmail: false,
    allowVocabularyReminder: true,
    allowGradingResult: true,
    allowAdminBroadcast: true,
    allowNewContentNotification: true,
    allowWeeklySummary: true,
    allowXpRewardNotification: true,
    allowProgressReminder: true,
    allowBandImprovementNotification: true,
    allowPersonalizedRecommendation: true,
    allowReengagementNotification: true,
    allowLeaderboardNotification: true,
};

describe('profile helpers', () => {
    it('hasTarget is false when nothing is set, which is the new-account case', () => {
        expect(hasTarget(null)).toBe(false);
        expect(hasTarget({ targetIeltsBand: null, targetExamDate: null })).toBe(false);
    });

    it('hasTarget is true when either a band or a date is set', () => {
        expect(hasTarget({ targetIeltsBand: 7 })).toBe(true);
        expect(hasTarget({ targetExamDate: '2026-12-01' })).toBe(true);
    });

    it('daysUntil counts forward and refuses a past date', () => {
        const now = new Date('2026-10-11T00:00:00');
        expect(daysUntil('2026-10-21', now)).toBe(10);
        expect(daysUntil('2026-10-01', now)).toBeNull();
        expect(daysUntil(null, now)).toBeNull();
        expect(daysUntil('not-a-date', now)).toBeNull();
    });

    it('readLevel falls back to sane level-1 defaults', () => {
        /* A missing levelInfo must not crash the hero. */
        const level = readLevel(null);
        expect(level.currentLevel).toBe(1);
        expect(level.nextLevel).toBe(2);
        expect(level.xpNeededForNextLevel).toBe(100);
    });
});

describe('the four blocks the profile payload already carried', () => {
    it('treats band 0 as NOT MEASURED, because that is what the backend means', () => {
        expect(isMeasuredBand(0)).toBe(false);
        expect(isMeasuredBand(0.0)).toBe(false);
        expect(isMeasuredBand(null)).toBe(false);
        expect(isMeasuredBand(undefined)).toBe(false);
        expect(isMeasuredBand('')).toBe(false);
        expect(isMeasuredBand(6)).toBe(true);
        expect(isMeasuredBand(6.5)).toBe(true);
    });

    it('reads the all-zero new-account bandProgress as four unmeasured skills', () => {
        const band = readBandProgress(NEW_PROFILE.bandProgress);
        expect(band.anyMeasured).toBe(false);
        expect(band.overall).toBeNull();
        expect(band.rows).toHaveLength(4);
        for (const row of band.rows) {
            expect(row.measured).toBe(false);
            expect(row.current).toBeNull();
            expect(row.previous).toBeNull();
        }
        /* Static label keys, so the i18n audit can see every one of them. */
        expect(band.rows.map((r) => r.labelKey)).toEqual([
            'profilePage.skills.listening',
            'profilePage.skills.reading',
            'profilePage.skills.writing',
            'profilePage.skills.speaking',
        ]);
    });

    it('reads a measured band, and keeps `previous` only when it is real too', () => {
        const band = readBandProgress({
            ...NEW_PROFILE.bandProgress,
            reading: { current: 6.5, previous: 5.5 },
            writing: { current: 6, previous: 0 },
        });
        expect(band.anyMeasured).toBe(true);
        expect(band.rows.find((r) => r.skill === 'reading')).toMatchObject({ measured: true, current: 6.5, previous: 5.5 });
        expect(band.rows.find((r) => r.skill === 'writing')).toMatchObject({ measured: true, current: 6, previous: null });
    });

    it('falls back to bandProgress.overall, because /user/profile has no overallBand field', () => {
        expect(readOverallBand(NEW_PROFILE)).toBeNull();
        expect(readOverallBand({ bandProgress: { overall: { current: 6 } } })).toBe(6);
        /* A zero overallBand is "chưa đo", so the progress value wins. */
        expect(readOverallBand({ overallBand: 0, bandProgress: { overall: { current: 6.5 } } })).toBe(6.5);
        /* …and a real one still wins over the fallback. */
        expect(readOverallBand({ overallBand: 7, bandProgress: { overall: { current: 6.5 } } })).toBe(7);
    });

    it('uses the initials when there is no avatar url', () => {
        expect(avatarInitials('New Learner')).toBe('NE');
        expect(avatarInitials('  an  ')).toBe('AN');
        expect(avatarInitials(null)).toBe('?');
        expect(avatarInitials('   ')).toBe('?');
    });

    it('refuses a mastery rate without a denominator', () => {
        expect(readVocabulary({ totalWords: 0, masteredWords: 0 }, {}).masteryPercentage).toBeNull();
        expect(readVocabulary({ totalWords: 10, masteredWords: 4 }, {}).masteryPercentage).toBe(40);
    });

    it('merges vocabProgress with dictionaryStats without inventing a value', () => {
        const vocabulary = readVocabulary(
            { totalWords: 12, masteredWords: 4, reviewingWords: 5 },
            { totalWords: 12, favoriteWords: 1, wordsToReviewToday: 2, newWords: 3, learningWords: 5, masteredWords: 4 }
        );
        expect(vocabulary).toMatchObject({
            totalWords: 12,
            masteredWords: 4,
            reviewingWords: 5,
            wordsToReviewToday: 2,
            favoriteWords: 1,
            newWords: 3,
            learningWords: 5,
            masteryPercentage: 33,
        });
    });

    it('keeps only real skill strings from weakSkills', () => {
        expect(readWeakSkills(['Map Labeling'])).toEqual(['Map Labeling']);
        expect(readWeakSkills(null)).toEqual([]);
        expect(readWeakSkills('Map Labeling')).toEqual([]);
        expect(readWeakSkills(['  ', null, 3, 'Reading'])).toEqual(['Reading']);
    });
});

describe('ProfilePage', () => {
    function renderProfile() {
        return render(
            <MemoryRouter>
                <ProfilePage />
            </MemoryRouter>
        );
    }

    beforeEach(() => {
        getAchievements.mockResolvedValue(envelope([]));
        getEquippedItems.mockResolvedValue(envelope([]));
        authUser.membershipTier = 'FREE';
        authUser.avatarFrameUrl = null;
    });

    it('asks for a goal instead of drawing a bar toward nothing', async () => {
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        expect(await screen.findByText(/chưa đặt band mục tiêu hay ngày thi/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Đặt mục tiêu/ })).toHaveAttribute('href', '/settings?tab=learning');
        expect(screen.queryByText('Tiến độ tới mục tiêu')).not.toBeInTheDocument();
    });

    it('renders when the api hands back the PAYLOAD, which is what the real client does', async () => {
        /* Every other test in this file mocks the response WRAPPER `{ data: { success, data } }`
           — and `axiosClient` strips that wrapper in its response interceptor, so no screen
           ever sees it. This case uses the real shape. */
        getProfile.mockResolvedValue(NEW_PROFILE);
        renderProfile();

        expect(await screen.findByText(/chưa đặt band mục tiêu hay ngày thi/)).toBeInTheDocument();
        expect(screen.getByText('New Learner')).toBeInTheDocument();
    });

    it('shows the membership tier as a TAG beside the name', async () => {
        authUser.membershipTier = 'PREMIUM';
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        const name = await screen.findByRole('heading', { name: 'New Learner' });
        expect(name.parentElement).toContainElement(screen.getByText('Premium'));
        /* The email line no longer carries the plan. */
        expect(screen.getByText('new@enpractice.test').textContent).toBe('new@enpractice.test');
    });

    it('sends "Sửa hồ sơ" and "Đổi mục tiêu" to settings instead of editing here', async () => {
        getProfile.mockResolvedValue(
            envelope({ ...NEW_PROFILE, goals: { ...NEW_PROFILE.goals, targetIeltsBand: 7 } })
        );
        renderProfile();

        expect(await screen.findByRole('link', { name: /Sửa hồ sơ/ })).toHaveAttribute('href', '/settings?tab=profile');
        expect(screen.getByRole('link', { name: 'Đổi mục tiêu' })).toHaveAttribute('href', '/settings?tab=learning');
    });

    it('shows the target band and a progress bar once there is a target AND a measured band', async () => {
        getProfile.mockResolvedValue(
            envelope({
                ...NEW_PROFILE,
                goals: { ...NEW_PROFILE.goals, targetIeltsBand: 7, targetExamDate: '2026-12-01' },
                bandProgress: { ...NEW_PROFILE.bandProgress, overall: { current: 6, previous: 5.5 } },
            })
        );
        renderProfile();

        expect(await screen.findByText('Band mục tiêu')).toBeInTheDocument();
        const bar = screen.getByRole('progressbar', { name: 'Tiến độ tới mục tiêu 86%' });
        expect(bar).toHaveAttribute('aria-valuenow', '86');
        expect(screen.getByText('Band hiện tại 6.0 → mục tiêu 7.0')).toBeInTheDocument();
        /* The trend is measured, never a promise about reaching the target. */
        expect(screen.queryByText(/sẽ đạt|chắc chắn đạt/i)).not.toBeInTheDocument();
    });

    it('draws no goal progress when a target is set but nothing has been measured', async () => {
        getProfile.mockResolvedValue(
            envelope({ ...NEW_PROFILE, goals: { ...NEW_PROFILE.goals, targetIeltsBand: 7 } })
        );
        renderProfile();

        await screen.findByText('Band mục tiêu');
        expect(screen.queryByRole('progressbar', { name: /Tiến độ tới mục tiêu/ })).not.toBeInTheDocument();
    });

    it('states the daily study time as a row of the goals card', async () => {
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        expect(await screen.findByText('Thời gian học mỗi ngày')).toBeInTheDocument();
        expect(screen.getByText('30 phút')).toBeInTheDocument();
    });

    it('explains what earns XP rather than implying a locked feature', async () => {
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        expect(await screen.findByText(/XP đến từ việc học thật/)).toBeInTheDocument();
        expect(screen.getByText(/Không có tính năng nào bị khoá sau cấp/)).toBeInTheDocument();
        expect(screen.getByText('Còn 100 XP nữa để lên cấp (đã có 0)')).toBeInTheDocument();
    });

    it('renders the level as an accessible progressbar', async () => {
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        const bar = await screen.findByRole('progressbar', { name: /Tiến độ lên cấp: 0 trên 100 XP/ });
        expect(bar).toHaveAttribute('aria-valuemax', '100');
    });

    it('names the streak in the hero and in Lexi, and leaves Lexi quiet at 0', async () => {
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        const { unmount } = renderProfile();
        expect(await screen.findByText('Chuỗi 0 ngày')).toBeInTheDocument();
        /* No claim about a streak that is not there. */
        expect(screen.queryByText(/giữ nhịp học/)).not.toBeInTheDocument();
        unmount();

        getProfile.mockResolvedValue(
            envelope({ ...NEW_PROFILE, overview: { ...NEW_PROFILE.overview, currentStreak: 12 } })
        );
        renderProfile();
        expect(await screen.findByText('Chuỗi 12 ngày')).toBeInTheDocument();
        expect(screen.getByText('Lexi đang cùng bạn giữ nhịp học 12 ngày liên tiếp.')).toBeInTheDocument();
    });

    it('no longer carries the rank card, the streak card or the weak-skills list', async () => {
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        await screen.findByText(/chưa đặt band mục tiêu/);
        expect(screen.queryByText(/chưa có điểm xếp hạng/)).not.toBeInTheDocument();
        expect(screen.queryByText(/chuỗi không phải một khoản nợ/)).not.toBeInTheDocument();
        /* `weakSkills` is a backend DEFAULT list, not a measurement; /evaluation owns it. */
        expect(screen.queryByText('Academic Vocabulary')).not.toBeInTheDocument();
    });

    it('renders the INITIALS when avatarUrl is null, which is the new-account state', async () => {
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        expect(await screen.findByText('NE')).toBeInTheDocument();
        /* `<img src={null}>` renders the browser's broken-image glyph, so there must be
           no image element at all in this state. */
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });

    it('renders the AVATAR IMAGE when avatarUrl is present', async () => {
        const avatarUrl = 'https://cdn.swpts.site/files/avatars/ec67d7d1.png';
        getProfile.mockResolvedValue(envelope({ ...NEW_PROFILE, avatarUrl }));
        renderProfile();

        const avatar = await screen.findByRole('img', { name: 'New Learner' });
        expect(avatar).toHaveAttribute('src', avatarUrl);
        expect(screen.queryByText('NE')).not.toBeInTheDocument();
    });

    it('lays the equipped frame over the avatar as decoration, not as a second image', async () => {
        authUser.avatarFrameUrl = 'https://cdn.swpts.site/frames/leaf.png';
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        const { container } = renderProfile();

        await screen.findByText('NE');
        const frame = container.querySelector('img[src="https://cdn.swpts.site/frames/leaf.png"]');
        expect(frame).not.toBeNull();
        expect(frame).toHaveAttribute('aria-hidden', 'true');
        expect(frame).toHaveAttribute('alt', '');
    });

    it('says "Chưa đo" for every unmeasured skill and NEVER 0.0', async () => {
        /* Verified live: bandProgress is all zeroes for a new account, and zero there
           means "chưa đo" — printing 0.0 would state a band the backend never measured. */
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        await screen.findByText(/chưa đặt band mục tiêu/);
        expect(screen.getAllByText('Chưa đo')).toHaveLength(4);
        expect(screen.queryByText('0.0')).not.toBeInTheDocument();
        /* The estimated-band tile says "—" too, rather than a score. */
        expect(screen.getByText('Band ước tính').parentElement.nextElementSibling?.textContent).toBe('—');
    });

    it('shows a measured band to one decimal, and only for the skills that have one', async () => {
        getProfile.mockResolvedValue(
            envelope({
                ...NEW_PROFILE,
                bandProgress: { ...NEW_PROFILE.bandProgress, reading: { current: 6.5, previous: 5.5 } },
            })
        );
        renderProfile();

        expect(await screen.findByText('6.5')).toBeInTheDocument();
        expect(screen.getAllByText('Chưa đo')).toHaveLength(3);
    });

    it('shows ONE vocabulary card with the split, and the total only as the notebook tile', async () => {
        getProfile.mockResolvedValue(
            envelope({
                ...NEW_PROFILE,
                vocabProgress: { totalWords: 12, masteredWords: 4, reviewingWords: 5 },
                dictionaryStats: { totalWords: 12, favoriteWords: 1, wordsToReviewToday: 2, newWords: 3, learningWords: 5, masteredWords: 4 },
            })
        );
        renderProfile();

        expect(await screen.findByText('Từ trong sổ tay')).toBeInTheDocument();
        /* The total appears once, in its tile — the cards used to repeat it. */
        expect(screen.getAllByText('12')).toHaveLength(1);
        expect(screen.getByText('Đã thuộc')).toBeInTheDocument();
        expect(screen.getByText('Đang học')).toBeInTheDocument();
        expect(screen.getByText('Cần ôn hôm nay')).toBeInTheDocument();
        expect(screen.getByText('Yêu thích')).toBeInTheDocument();
        /* 4 of 12 words is a real rate, so it is drawn with an accessible value. */
        expect(screen.getByRole('progressbar', { name: 'Mức thuộc 33%' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sổ tay' })).toHaveAttribute('href', '/dictionary');
    });

    it('omits the mastery rate entirely when no word has been saved', async () => {
        /* 0 of 0 words is not 0% mastery — it is no data. */
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        await screen.findByText(/chưa đặt band mục tiêu/);
        expect(screen.queryByRole('progressbar', { name: /Mức thuộc/ })).not.toBeInTheDocument();
        expect(screen.getAllByText('Chưa có dữ liệu hiển thị').length).toBeGreaterThan(0);
    });

    it('counts only UNLOCKED badges and lists the four most recent, newest first', async () => {
        getAchievements.mockResolvedValue(
            envelope([
                { code: 'a', title: 'Chuỗi 7 ngày', unlocked: true, unlockedAt: '2026-12-20T00:00:00Z' },
                { code: 'b', title: '100 từ', unlocked: true, unlockedAt: '2026-12-23T00:00:00Z' },
                { code: 'c', title: 'Reading 7.0', unlocked: false, unlockedAt: null },
                { code: 'd', title: '10,000 XP', unlocked: true, unlockedAt: '2026-12-01T00:00:00Z' },
            ])
        );
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        expect(await screen.findByText('100 từ')).toBeInTheDocument();
        expect(screen.queryByText('Reading 7.0')).not.toBeInTheDocument();
        expect(screen.getByText('Huy hiệu').parentElement.nextElementSibling?.textContent).toBe('3');
        const chips = ['100 từ', 'Chuỗi 7 ngày', '10,000 XP'].map((name) => screen.getByText(name));
        expect(chips[0].compareDocumentPosition(chips[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('says so, in one line, when there are no badges yet', async () => {
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        expect(await screen.findByText(/Chưa có huy hiệu nào/)).toBeInTheDocument();
    });

    it('keeps the profile when the badge request fails, with "—" in the tile', async () => {
        getAchievements.mockRejectedValue(new Error('boom'));
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        expect(await screen.findByText('New Learner')).toBeInTheDocument();
        expect(await screen.findByText(/Chưa có huy hiệu nào/)).toBeInTheDocument();
        expect(screen.getByText('Huy hiệu').parentElement.nextElementSibling?.textContent).toBe('—');
    });

    it('names the equipped frame and title, and says "Chưa dùng" for an empty slot', async () => {
        getEquippedItems.mockResolvedValue(
            envelope([{ type: 'AVATAR_FRAME', item: { name: 'Lá', type: 'AVATAR_FRAME' } }])
        );
        getProfile.mockResolvedValue(envelope(NEW_PROFILE));
        renderProfile();

        expect(await screen.findByText('Lá')).toBeInTheDocument();
        expect(screen.getByText('Khung avatar')).toBeInTheDocument();
        expect(screen.getByText('Danh hiệu')).toBeInTheDocument();
        expect(screen.getByText('Chưa dùng')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Đổi' })).toHaveAttribute('href', '/rewards');
    });
});

describe('SettingsPage (5 tabs)', () => {
    function renderSettings(initialEntry = '/settings') {
        return render(
            <MemoryRouter initialEntries={[initialEntry]}>
                <SettingsPage />
            </MemoryRouter>
        );
    }

    beforeEach(() => {
        window.localStorage.clear();
        getProfile.mockReset().mockResolvedValue(envelope({ ...NEW_PROFILE, bio: 'Ôn IELTS 6.5' }));
        updateProfile.mockReset().mockResolvedValue(envelope({ ...NEW_PROFILE, displayName: 'Minh Anh', bio: 'Mục tiêu mới' }));
        uploadAvatar.mockReset().mockResolvedValue(envelope({ avatarUrl: 'https://cdn.swpts.site/files/avatars/new.png' }));
        getPreferences.mockReset().mockResolvedValue(envelope(PREFS));
        updatePreferences.mockReset().mockResolvedValue(envelope(PREFS));
        changePasswordMock.mockReset();
        logoutAllMock.mockReset();
        patchUserMock.mockReset();
        authUser.emailVerified = true;
    });

    afterEach(async () => {
        await i18n.changeLanguage('vi');
        document.documentElement.removeAttribute('data-theme');
        document.documentElement.removeAttribute('data-text-size');
    });

    it('renders the 5 tabs in the approved order and opens Profile by default', async () => {
        renderSettings();

        const tabs = screen.getAllByRole('tab').map((tab) => tab.textContent);
        expect(tabs).toEqual(['Hồ sơ', 'Mục tiêu học', 'Thông báo', 'Giao diện', 'Bảo mật']);
        expect(screen.getByRole('tab', { name: 'Hồ sơ' })).toHaveAttribute('aria-selected', 'true');
        expect(await screen.findByRole('heading', { name: 'Hồ sơ cá nhân' })).toBeInTheDocument();

        /* Removed placeholder/virtual features must not appear anywhere on Settings. */
        expect(screen.queryByText(/Ngày nghỉ tự động/)).not.toBeInTheDocument();
        expect(screen.queryByText(/Tắt theo dõi chuỗi ngày/)).not.toBeInTheDocument();
        expect(screen.queryByText(/Xoá tài khoản/)).not.toBeInTheDocument();
    });

    it('saves displayName and bio on the Profile tab and updates auth user', async () => {
        const user = userEvent.setup();
        renderSettings('/settings?tab=profile');

        const nameInput = await screen.findByLabelText('Tên hiển thị');
        const bioInput = screen.getByLabelText('Giới thiệu ngắn');
        await user.clear(nameInput);
        await user.type(nameInput, 'Minh Anh');
        await user.clear(bioInput);
        await user.type(bioInput, 'Mục tiêu mới');
        await user.click(screen.getByRole('button', { name: 'Lưu hồ sơ' }));

        await waitFor(() => expect(updateProfile).toHaveBeenCalled());
        for (const [body] of updateProfile.mock.calls) {
            expect(body).toEqual({ displayName: 'Minh Anh', bio: 'Mục tiêu mới' });
        }
        expect(patchUserMock).toHaveBeenCalledWith(expect.objectContaining({ displayName: 'Minh Anh' }));
        expect(await screen.findByText('Đã lưu hồ sơ.')).toBeInTheDocument();
    });

    it('uploads an avatar and persists avatarUrl via updateProfile', async () => {
        const user = userEvent.setup();
        renderSettings('/settings?tab=profile');
        await screen.findByRole('heading', { name: 'Hồ sơ cá nhân' });

        const file = new File(['png-bytes'], 'avatar.png', { type: 'image/png' });
        const input = screen.getByLabelText('Đổi ảnh');
        await user.upload(input, file);

        await waitFor(() => expect(uploadAvatar).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(updateProfile).toHaveBeenCalled());
        for (const [body] of updateProfile.mock.calls) {
            expect(body).toEqual({ avatarUrl: 'https://cdn.swpts.site/files/avatars/new.png' });
        }
        expect(patchUserMock).toHaveBeenCalledWith({
            avatarUrl: 'https://cdn.swpts.site/files/avatars/new.png',
        });
        expect(await screen.findByText('Đã cập nhật ảnh đại diện.')).toBeInTheDocument();
    });

    it('deep-links to Learning tab and saves target band, daily minutes, skill, weekly words and exam date', async () => {
        const user = userEvent.setup();
        renderSettings('/settings?tab=learning');

        expect(await screen.findByRole('heading', { name: 'Mục tiêu học' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: '7.0' }));
        await user.click(screen.getByRole('button', { name: '45 phút' }));
        await user.click(screen.getByRole('button', { name: 'Reading' }));
        await user.type(screen.getByLabelText('Từ mới mỗi tuần'), '80');
        await user.click(screen.getByRole('button', { name: 'Lưu mục tiêu' }));

        await waitFor(() => expect(updateProfile).toHaveBeenCalled());
        for (const [body] of updateProfile.mock.calls) {
            expect(body).toEqual({
                targetIeltsBand: 7,
                dailyGoalMinutes: 45,
                preferredSkill: 'READING',
                weeklyWordGoal: 80,
            });
        }
        expect(await screen.findByText('Đã lưu mục tiêu học.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Làm lại/ })).toHaveAttribute('href', '/onboarding');
    });

    it('shows Push/Email channels and 3 open notification groups, pausing all 13 flags in ONE request', async () => {
        const user = userEvent.setup();
        updatePreferences.mockResolvedValue(
            envelope(Object.fromEntries(Object.keys(PREFS).map((k) => [k, false])))
        );
        renderSettings('/settings?tab=notifications');

        const pauseToggle = await screen.findByRole('switch', { name: 'Tạm dừng tất cả thông báo' });
        expect(pauseToggle).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByRole('switch', { name: 'Thông báo đẩy' })).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: 'Email' })).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: 'Báo cáo tuần' })).toBeInTheDocument();

        await user.click(pauseToggle);

        await waitFor(() => expect(updatePreferences).toHaveBeenCalled());
        for (const [body] of updatePreferences.mock.calls) {
            expect(Object.keys(body)).toHaveLength(13);
            expect(Object.values(body).every((v) => v === false)).toBe(true);
        }
    });

    it('saves ONE notification field per request (including Push channel)', async () => {
        const user = userEvent.setup();
        updatePreferences.mockResolvedValue(envelope({ ...PREFS, allowPush: false }));
        renderSettings('/settings#reminders');

        const pushSwitch = await screen.findByRole('switch', { name: 'Thông báo đẩy' });
        await user.click(pushSwitch);

        await waitFor(() => expect(updatePreferences).toHaveBeenCalled());
        for (const [body] of updatePreferences.mock.calls) {
            expect(body).toEqual({ allowPush: false });
        }
    });

    it('syncs language to profile and updates theme/text-size attributes on html', async () => {
        const user = userEvent.setup();
        renderSettings('/settings?tab=appearance');

        expect(await screen.findByRole('heading', { name: 'Giao diện & Ngôn ngữ' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Lớn' }));
        expect(document.documentElement.getAttribute('data-text-size')).toBe('large');

        await user.click(screen.getByRole('button', { name: 'Tối' }));
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

        await user.click(screen.getByRole('button', { name: 'English' }));
        await waitFor(() => expect(updateProfile).toHaveBeenCalled());
        for (const [body] of updateProfile.mock.calls) {
            expect(body).toEqual({ preferredLanguage: 'en' });
        }
    });

    it('shows verified email, changes password with stable error code, and confirms logout-all', async () => {
        const user = userEvent.setup();
        changePasswordMock.mockResolvedValue({});
        logoutAllMock.mockResolvedValue();
        renderSettings('/settings?tab=security');

        expect(await screen.findByText('Đã xác thực')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Xác thực ngay' })).not.toBeInTheDocument();
        expect(screen.getByText('Các thiết bị khác sẽ được đăng xuất.')).toBeInTheDocument();

        await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'MatKhauCu123');
        await user.type(screen.getByLabelText('Mật khẩu mới'), 'MatKhauMoi123');
        await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'MatKhauMoi123');
        await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));

        await waitFor(() => expect(changePasswordMock).toHaveBeenCalled());
        for (const [current, next] of changePasswordMock.mock.calls) {
            expect(current).toBe('MatKhauCu123');
            expect(next).toBe('MatKhauMoi123');
        }
        expect(await screen.findByText('Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.')).toBeInTheDocument();

        /* Logout-all requires inline confirmation before calling API */
        await user.click(screen.getByRole('button', { name: 'Đăng xuất tất cả' }));
        expect(logoutAllMock).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: 'Xác nhận' }));
        await waitFor(() => expect(logoutAllMock).toHaveBeenCalledTimes(1));
    });

    it('translates INVALID_CURRENT_PASSWORD by code on the Security tab', async () => {
        const user = userEvent.setup();
        changePasswordMock.mockRejectedValue(
            Object.assign(new Error('Wrong password'), {
                status: 400,
                code: 'INVALID_CURRENT_PASSWORD',
            })
        );
        renderSettings('/settings?tab=security');

        await user.type(await screen.findByLabelText('Mật khẩu hiện tại'), 'sai');
        await user.type(screen.getByLabelText('Mật khẩu mới'), 'MatKhauMoi123');
        await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'MatKhauMoi123');
        await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));

        expect(await screen.findByText('Mật khẩu hiện tại không đúng.')).toBeInTheDocument();
    });
});
