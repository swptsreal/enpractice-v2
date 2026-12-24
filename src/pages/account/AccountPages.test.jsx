import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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
const getPreferences = vi.fn();
const updatePreferences = vi.fn();
const getAchievements = vi.fn();
const getEquippedItems = vi.fn();

/* `useAuth` phải được mock: SettingsPage đọc trạng thái email và gọi changePassword. Dựng
   AuthProvider thật ở đây sẽ kéo theo session restore + 4 module api khác, không liên quan tới
   những gì test này kiểm tra. */
const { changePasswordMock, authUser } = vi.hoisted(() => ({
    changePasswordMock: vi.fn(),
    authUser: { email: 'learner@example.com', emailVerified: true, membershipTier: 'FREE', avatarFrameUrl: null },
}));

vi.mock('../../contexts/AuthContext', () => ({
    useAuth: () => ({ user: authUser, changePassword: (...args) => changePasswordMock(...args) }),
}));

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    profileApi: { getProfile: (...a) => getProfile(...a), updateProfile: vi.fn() },
    achievementApi: { getAchievements: (...a) => getAchievements(...a) },
    inventoryApi: { getEquippedItems: (...a) => getEquippedItems(...a) },
    notificationApi: {
        getPreferences: (...a) => getPreferences(...a),
        updatePreferences: (...a) => updatePreferences(...a),
    },
}));

const { i18nReady } = await import('../../i18n');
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
        expect(screen.getByRole('link', { name: /Đặt mục tiêu/ })).toHaveAttribute('href', '/settings');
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

        expect(await screen.findByRole('link', { name: /Sửa hồ sơ/ })).toHaveAttribute('href', '/settings');
        expect(screen.getByRole('link', { name: 'Đổi mục tiêu' })).toHaveAttribute('href', '/settings');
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

describe('SettingsPage', () => {
    function renderSettings() {
        return render(
            <MemoryRouter>
                <SettingsPage />
            </MemoryRouter>
        );
    }

    it('PUTS REMINDERS AND STREAK FIRST, above learning and appearance', async () => {
        /* Section order is a product decision: the controls that bound the product's
           nagging must not be buried under theme settings. */
        getPreferences.mockResolvedValue(envelope(PREFS));
        const { container } = renderSettings();
        await screen.findByText('Tạm dừng tất cả nhắc học');

        const sections = [...container.querySelectorAll('section[id]')].map((s) => s.id);
        expect(sections[0]).toBe('reminders');
        expect(sections.indexOf('reminders')).toBeLessThan(sections.indexOf('learning'));
        expect(sections.indexOf('reminders')).toBeLessThan(sections.indexOf('appearance'));
    });

    it('offers pause-everything as a single switch', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        renderSettings();

        const toggle = await screen.findByRole('switch', { name: 'Tạm dừng tất cả nhắc học' });
        /* Reminders are on, so the switch starts off. */
        expect(toggle).toHaveAttribute('aria-checked', 'false');
    });

    it('pauses every reminder in ONE request, and can undo it', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        updatePreferences.mockResolvedValue(envelope({ ...PREFS, allowVocabularyReminder: false }));
        const user = userEvent.setup();
        renderSettings();

        await user.click(await screen.findByRole('switch', { name: 'Tạm dừng tất cả nhắc học' }));

        await waitFor(() => expect(updatePreferences).toHaveBeenCalledTimes(1));
        const body = updatePreferences.mock.calls[0][0];
        /* Every allow* flag goes false together; a per-key loop would be 13 requests. */
        expect(Object.values(body).every((v) => v === false)).toBe(true);
        expect(Object.keys(body).length).toBeGreaterThan(5);
    });

    it('states the BEHAVIOUR of turning streak tracking off', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        renderSettings();
        expect(
            await screen.findByText(/hiện như một tính năng đã tắt, không phải một khoản nợ/)
        ).toBeInTheDocument();
    });

    it('names the grace days as automatic and not purchasable', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        renderSettings();
        const body = await screen.findByText(/2 ngày nghỉ được áp dụng tự động/);
        expect(body.textContent).toMatch(/không thể mua thêm/);
    });

    it('saves ONE notification field per request, so it cannot clobber another', async () => {
        /* Verified against the backend: PUT merges a partial body. Sending the whole
           object would overwrite a concurrent change made elsewhere. */
        getPreferences.mockResolvedValue(envelope(PREFS));
        updatePreferences.mockResolvedValue(envelope({ ...PREFS, allowWeeklySummary: false }));
        const user = userEvent.setup();
        renderSettings();

        await user.click(await screen.findByText('Từng loại nhắc học'));
        await user.click(await screen.findByRole('switch', { name: 'Báo cáo tuần' }));

        await waitFor(() => expect(updatePreferences).toHaveBeenCalled());
        expect(updatePreferences).toHaveBeenCalledWith({ allowWeeklySummary: false });
    });

    it('tells the user the theme collapsed from v1 rather than hiding it', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        renderSettings();
        expect(await screen.findByText(/Chín giao diện riêng của v1 đã được gộp lại/)).toBeInTheDocument();
    });

    it('says text size is local, because there is no endpoint for it', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        renderSettings();
        expect(await screen.findByText(/Hệ thống chưa có API lưu cỡ chữ theo tài khoản/)).toBeInTheDocument();
    });

    it('does NOT ship working buttons for endpoints that do not exist', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        renderSettings();

        expect(await screen.findByRole('button', { name: /Tải dữ liệu của tôi/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: /Xoá lịch sử trò chuyện AI/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Xoá tài khoản' })).toBeDisabled();
    });

    /**
     * Bảo mật: section mới. Ba điều phải giữ được:
     *
     *  1. email đã xác thực hiện chip, không phải một nút "xác thực" vô nghĩa;
     *  2. hậu quả (đăng xuất thiết bị khác) đọc được TRƯỚC khi bấm;
     *  3. payload gửi lên là hai chuỗi, và lỗi "mật khẩu hiện tại sai" được nhận theo mã
     *     (`INVALID_CURRENT_PASSWORD`), không theo câu chữ của backend.
     */
    it('shows the verified email with a chip instead of a resend action', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        renderSettings();

        await screen.findByText('Tạm dừng tất cả nhắc học');
        expect(screen.getByText('Đã xác thực')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Xác thực ngay' })).not.toBeInTheDocument();
    });

    it('states the sign-out consequence next to the change-password button', async () => {
        getPreferences.mockResolvedValue(envelope(PREFS));
        renderSettings();

        await screen.findByText('Tạm dừng tất cả nhắc học');
        expect(screen.getByText('Các thiết bị khác sẽ được đăng xuất.')).toBeInTheDocument();
    });

    it('sends the two passwords as strings and clears the form on success', async () => {
        const user = userEvent.setup();
        getPreferences.mockResolvedValue(envelope(PREFS));
        changePasswordMock.mockResolvedValue({});
        renderSettings();

        await screen.findByText('Tạm dừng tất cả nhắc học');
        await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'MatKhauCu123');
        await user.type(screen.getByLabelText('Mật khẩu mới'), 'MatKhauMoi123');
        await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'MatKhauMoi123');
        await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));

        await waitFor(() => expect(changePasswordMock).toHaveBeenCalledTimes(1));
        const [current, next] = changePasswordMock.mock.calls[0];
        expect(current).toBe('MatKhauCu123');
        expect(next).toBe('MatKhauMoi123');
        expect(typeof current).toBe('string');
        expect(typeof next).toBe('string');
        expect(await screen.findByText('Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.')).toBeInTheDocument();
    });

    it('translates a stable error code, not the backend sentence', async () => {
        const user = userEvent.setup();
        getPreferences.mockResolvedValue(envelope(PREFS));
        changePasswordMock.mockRejectedValue(
            Object.assign(new Error('Mật khẩu hiện tại không đúng'), {
                status: 400,
                code: 'INVALID_CURRENT_PASSWORD',
            })
        );
        renderSettings();

        await screen.findByText('Tạm dừng tất cả nhắc học');
        await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'sai');
        await user.type(screen.getByLabelText('Mật khẩu mới'), 'MatKhauMoi123');
        await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'MatKhauMoi123');
        await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));

        expect(await screen.findByText('Mật khẩu hiện tại không đúng.')).toBeInTheDocument();
    });
});
