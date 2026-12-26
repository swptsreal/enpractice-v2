import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const getActivePath = vi.fn();
const activateTrack = vi.fn();
const getCost = vi.fn(() => null);

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    ieltsPathApi: {
        getActivePath: (...args) => getActivePath(...args),
        activateTrack: (...args) => activateTrack(...args),
    },
    vocabCurriculumApi: {
        getLatestPlacement: vi.fn().mockResolvedValue({ data: { data: null } }),
    },
}));

vi.mock('../../contexts/CreditContextCore', () => ({
    useCredit: () => ({ getCost, availableBalance: 100 }),
}));

const { i18nReady } = await import('../../i18n');
const { default: LearningPathPage } = await import('./LearningPathPage');
const { PageHeaderProvider } = await import('../../app/PageHeaderContext');
const { usePageHeaderSubtitle } = await import('../../app/PageHeaderContextCore');

function HeaderProbe() {
    const subtitle = usePageHeaderSubtitle();
    return subtitle ? <p data-testid="header-subtitle">{subtitle}</p> : null;
}

beforeAll(async () => {
    await i18nReady;
});

beforeEach(() => {
    getActivePath.mockReset();
    activateTrack.mockReset();
    getCost.mockReset();
    getCost.mockReturnValue(null);
});

const OK = (data) => ({ data: { success: true, message: 'OK', data } });

const ACTIVE_PATH = {
    track: {
        id: 't-core',
        slug: 'ielts-core-55-65',
        title: 'IELTS Core',
        subtitle: 'Làm chủ 4 kỹ năng',
        targetBandMin: 5.5,
        targetBandMax: 6.5,
        estimatedWeeks: 5,
        active: true,
        recommended: true,
        completedNodes: 5,
        totalNodes: 20,
        progressPercent: 25,
    },
    tracks: [
        {
            id: 't-found',
            slug: 'ielts-foundation-45-55',
            title: 'IELTS Foundation',
            subtitle: 'Nền tảng',
            targetBandMin: 4.5,
            targetBandMax: 5.5,
            estimatedWeeks: 4,
            active: false,
            recommended: false,
            completedNodes: 0,
            totalNodes: 20,
            progressPercent: 0,
        },
        {
            id: 't-core',
            slug: 'ielts-core-55-65',
            title: 'IELTS Core',
            subtitle: 'Làm chủ 4 kỹ năng',
            trackType: 'BAND_COMPREHENSIVE',
            targetBandMin: 5.5,
            targetBandMax: 6.5,
            estimatedWeeks: 5,
            active: true,
            recommended: true,
            completedNodes: 5,
            totalNodes: 20,
            progressPercent: 25,
        },
        {
            id: 't-booster-w',
            slug: 'ielts-booster-writing',
            title: 'Writing Booster',
            subtitle: 'Tập trung Task 1 & Task 2',
            trackType: 'SKILL_BOOSTER',
            focusSkill: 'WRITING',
            targetBandMin: 6.0,
            targetBandMax: 7.0,
            estimatedWeeks: 3,
            active: false,
            recommended: false,
            completedNodes: 0,
            totalNodes: 15,
            progressPercent: 0,
        },
        {
            id: 't-marathon-8w',
            slug: 'ielts-marathon-8w',
            title: 'IELTS Marathon · 8 tuần',
            subtitle: '8 Chặng xoắn ốc · Capstone tổng hợp mỗi chặng',
            trackType: 'LONG_TERM_MARATHON',
            focusSkill: 'ALL',
            targetBandMin: 4.5,
            targetBandMax: 6.5,
            estimatedWeeks: 8,
            active: false,
            recommended: false,
            completedNodes: 0,
            totalNodes: 64,
            progressPercent: 0,
        },
    ],
    remedialDrills: [
        {
            id: 'rem-1',
            skill: 'READING',
            questionType: 'TRUE_FALSE_NOT_GIVEN',
            label: 'True / False / Not Given',
            accuracyPercent: 42,
            answeredCount: 7,
            estimatedMinutes: 6,
            freeInPath: true,
            actionUrl: '/ielts/take?attemptMode=QUICK&scopeType=QUESTION_TYPE&questionType=TRUE_FALSE_NOT_GIVEN&skill=READING&remedial=true',
        },
    ],
    weakCriteria: [
        {
            skill: 'WRITING',
            criterionCode: 'TR',
            label: 'Task Response',
            averageScore: 5.0,
            targetScore: 6.5,
        },
    ],
    pacing: {
        dailyGoalMinutes: 30,
        targetExamDate: '2027-02-01',
        daysUntilExam: 62,
        remainingMinutes: 200,
        estimatedWeeksRemaining: 4,
    },
    hasDiagnostic: false,
    activeStageOrder: 2,
    stages: [
        {
            id: 's1',
            stageOrder: 1,
            code: 'c1',
            title: 'Chặng 1 · Đọc & Nghe',
            shortTitle: 'Đọc & Nghe',
            status: 'COMPLETED',
            completedNodes: 5,
            totalNodes: 5,
            nodes: [
                {
                    id: 'n1',
                    nodeOrder: 1,
                    nodeKind: 'STRATEGY_LESSON',
                    title: 'Chiến thuật · Skimming',
                    skill: 'READING',
                    estimatedMinutes: 3,
                    xpReward: 15,
                    checkpoint: false,
                    freeInPath: true,
                    costActionCode: null,
                    state: 'DONE',
                    recommendedNext: false,
                    bestScore: 100,
                    actionUrl: '/path/ielts/lesson/l1?nodeId=n1',
                },
            ],
        },
        {
            id: 's2',
            stageOrder: 2,
            code: 'c2',
            title: 'Chặng 2 · Writing & R/L',
            shortTitle: 'Writing & R/L',
            status: 'ACTIVE',
            completedNodes: 1,
            totalNodes: 5,
            nodes: [
                {
                    id: 'n2',
                    nodeOrder: 1,
                    nodeKind: 'STRATEGY_LESSON',
                    title: 'Chiến thuật · True / False / Not Given',
                    skill: 'READING',
                    estimatedMinutes: 3,
                    xpReward: 15,
                    checkpoint: false,
                    freeInPath: true,
                    costActionCode: null,
                    state: 'CURRENT',
                    recommendedNext: true,
                    priorityFix: true,
                    priorityReason: 'Đúng 42% · Ưu tiên sửa',
                    actionUrl: '/path/ielts/lesson/l2?nodeId=n2',
                },
                {
                    id: 'n3',
                    nodeOrder: 2,
                    nodeKind: 'WRITING_TASK',
                    title: 'Writing Task 1 · Biểu đồ cột',
                    skill: 'WRITING',
                    estimatedMinutes: 20,
                    xpReward: 45,
                    checkpoint: false,
                    freeInPath: false,
                    costActionCode: 'WRITING_START',
                    state: 'OPEN',
                    recommendedNext: false,
                    actionUrl: '/writing/task/w1?from=ielts-path&nodeId=n3',
                },
            ],
        },
        {
            id: 's3',
            stageOrder: 3,
            code: 'c3',
            title: 'Chặng 3 · Speaking',
            shortTitle: 'Speaking',
            status: 'LOCKED',
            completedNodes: 0,
            totalNodes: 5,
            nodes: [
                {
                    id: 'n4',
                    nodeOrder: 1,
                    nodeKind: 'SPEAKING_PRACTICE',
                    title: 'Speaking Part 2 · Cue Card',
                    skill: 'SPEAKING',
                    estimatedMinutes: 8,
                    xpReward: 40,
                    checkpoint: false,
                    freeInPath: false,
                    costActionCode: 'SPEAKING_START',
                    state: 'LOCKED',
                    recommendedNext: false,
                    actionUrl: '/speaking/practice/sp1',
                },
            ],
        },
    ],
};

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/path']}>
            <PageHeaderProvider>
                <HeaderProbe />
                <Routes>
                    <Route path="/path" element={<LearningPathPage />} />
                    <Route path="/path/ielts/lesson/:lessonId" element={<div>strategy lesson screen</div>} />
                    <Route path="/path/ielts/diagnostic" element={<div>diagnostic screen</div>} />
                </Routes>
            </PageHeaderProvider>
        </MemoryRouter>
    );
}

describe('LearningPathPage — Hybrid IELTS Path (2-Panel Icon-First)', () => {
    it('renders 2-panel track overview, pacing tiles, diagnostic slot, and active stage nodes', async () => {
        getActivePath.mockResolvedValue(OK(ACTIVE_PATH));
        renderPage();

        expect(await screen.findByRole('heading', { level: 2, name: 'IELTS Core' })).toBeInTheDocument();
        expect(await screen.findByTestId('header-subtitle')).toHaveTextContent('IELTS Core 5.5–6.5 · Chặng 2 / 3');
        expect(screen.getByText('30p/ngày')).toBeInTheDocument();
        expect(screen.getByText('62 ngày')).toBeInTheDocument();
        expect(screen.getByText('Đo đầu vào')).toBeInTheDocument();
        expect(document.body.textContent).not.toContain('{{');
    });

    it('lets user tap any open node in active stage, hides 0-credit, and keeps credit out of CTA button', async () => {
        getActivePath.mockResolvedValue(OK(ACTIVE_PATH));
        getCost.mockImplementation((code) => (code === 'WRITING_START' ? { cost: 2, mode: 'CHARGE' } : null));
        const user = userEvent.setup();
        renderPage();

        /* Free nodes and Remedial card omit 0 credit completely */
        expect(await screen.findByRole('heading', { level: 2, name: 'IELTS Core' })).toBeInTheDocument();
        expect(screen.queryByLabelText('0 credit')).not.toBeInTheDocument();

        const writingNodeBtn = screen.getByRole('button', { name: 'Writing Task 1 · Biểu đồ cột' });
        await user.click(writingNodeBtn);

        /* Paid node shows coin chip in card/meta, but NOT inside the CTA button */
        expect(screen.getAllByLabelText('2 credit').length).toBeGreaterThan(0);
        const writeLink = screen.getByRole('link', { name: /Viết bài/ });
        expect(writeLink).toHaveAttribute('href', '/writing/task/w1?from=ielts-path&nodeId=n3');
        expect(writeLink.textContent).not.toContain('2');
    });

    it('switches tracks via the 3-column collapsible picker and previews locked stages', async () => {
        getActivePath.mockResolvedValue(OK(ACTIVE_PATH));
        activateTrack.mockResolvedValue(
            OK({ ...ACTIVE_PATH, track: { ...ACTIVE_PATH.tracks[0], active: true } })
        );
        const user = userEvent.setup();
        renderPage();

        await user.click(await screen.findByRole('tab', { name: /Chặng 3/ }));
        expect(screen.getByText('≥75% + Checkpoint')).toBeInTheDocument();
        expect(screen.getByText('Speaking Part 2 · Cue Card')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /IELTS Core 5\.5–6\.5/ }));
        expect(screen.getByText('Chuyên sâu kỹ năng (Skill Boosters)')).toBeInTheDocument();
        expect(screen.getByText('Writing Booster')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /IELTS Foundation/ }));
        expect(activateTrack).toHaveBeenCalledWith('t-found');
    });

    it('renders Adaptive Remedial card with compact icon weak-criteria chips and priority fix chip', async () => {
        getActivePath.mockResolvedValue(OK(ACTIVE_PATH));
        renderPage();

        expect(await screen.findByText('Ưu tiên sửa')).toBeInTheDocument();
        expect(screen.getByText('READING · True / False / Not Given')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Sửa lỗi ngay READING/ })).toHaveAttribute(
            'href',
            expect.stringContaining('remedial=true')
        );
        expect(screen.getByLabelText('WRITING TR 5/6.5')).toHaveTextContent('TR 5/6.5');
        expect(screen.getByText('Đúng 42% · Ưu tiên sửa')).toBeInTheDocument();
    });

    it('renders Marathon group in picker, integrated Exam Sprint toggle, readiness link, and progression slot', async () => {
        const sprintAndDone = {
            ...ACTIVE_PATH,
            trackCompleted: true,
            nextRecommendedTrack: ACTIVE_PATH.tracks[3],
            pacing: {
                ...ACTIVE_PATH.pacing,
                daysUntilExam: 14,
                examSprintRecommended: true,
            },
        };
        getActivePath.mockResolvedValue(OK(sprintAndDone));
        activateTrack.mockResolvedValue(
            OK({ ...sprintAndDone, track: ACTIVE_PATH.tracks[3], trackCompleted: false, nextRecommendedTrack: null })
        );
        const user = userEvent.setup();
        renderPage();

        /* Exam readiness link in Right Panel */
        expect(await screen.findByRole('link', { name: /Độ sẵn sàng/ })).toHaveAttribute(
            'href',
            '/path/ielts/readiness'
        );

        /* Integrated Exam Sprint toggle filters non-priority open node out */
        expect(screen.getByText('Chế độ Nước rút')).toBeInTheDocument();
        expect(screen.getByText('Writing Task 1 · Biểu đồ cột')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Bật' }));
        expect(screen.queryByText('Writing Task 1 · Biểu đồ cột')).not.toBeInTheDocument();
        expect(screen.getAllByText('Chiến thuật · True / False / Not Given').length).toBeGreaterThan(0);

        /* Track completed progression slot switches directly to Marathon */
        await user.click(screen.getByRole('button', { name: /Chuyển sang IELTS Marathon/ }));
        expect(activateTrack).toHaveBeenCalledWith('t-marathon-8w');

        /* Picker shows 3rd Long-Term Marathon group */
        await user.click(screen.getByRole('button', { name: /IELTS Marathon/ }));
        expect(screen.getByText('Chặng dài hạn · Bộ bài tập lớn')).toBeInTheDocument();
        expect(screen.getByText('8 tuần')).toBeInTheDocument();
    });
});
