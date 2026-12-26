import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const getReadiness = vi.fn();
const getCost = vi.fn(() => null);

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    ieltsPathApi: {
        getReadiness: (...args) => getReadiness(...args),
    },
}));

vi.mock('../../contexts/CreditContextCore', () => ({
    useCredit: () => ({ getCost, availableBalance: 100 }),
}));

const { i18nReady } = await import('../../i18n');
const { default: IeltsReadinessPage } = await import('./IeltsReadinessPage');
const { PageHeaderProvider } = await import('../../app/PageHeaderContext');

beforeAll(async () => {
    await i18nReady;
});

beforeEach(() => {
    getReadiness.mockReset();
    getCost.mockReset();
    getCost.mockReturnValue(null);
});

const OK = (data) => ({ data: { success: true, message: 'OK', data } });

const READINESS_FIXTURE = {
    track: {
        id: 't-marathon',
        slug: 'ielts-marathon-8w',
        title: 'IELTS Marathon · 8 tuần',
        targetBandMin: 4.5,
        targetBandMax: 6.5,
        completedNodes: 16,
        totalNodes: 64,
        progressPercent: 25,
    },
    pacing: {
        dailyGoalMinutes: 30,
        daysUntilExam: 18,
        examSprintRecommended: true,
    },
    targetBand: 6.5,
    completedNodes: 16,
    totalNodes: 64,
    progressPercent: 25,
    checkpointsPassed: 2,
    totalCheckpoints: 8,
    measuredSkillsCount: 2,
    hasDiagnostic: true,
    skills: [
        { skill: 'READING', measuredBand: 6.0, targetBand: 6.5, status: 'CLOSE', actionUrl: '/ielts?skill=READING' },
        { skill: 'LISTENING', measuredBand: 5.5, targetBand: 6.5, status: 'NEEDS_WORK', actionUrl: '/ielts?skill=LISTENING' },
        { skill: 'WRITING', measuredBand: null, targetBand: 6.5, status: 'UNMEASURED', actionUrl: '/ielts?skill=WRITING' },
        { skill: 'SPEAKING', measuredBand: null, targetBand: 6.5, status: 'UNMEASURED', actionUrl: '/ielts?skill=SPEAKING' },
    ],
    beforeAfter: [
        {
            skill: 'READING',
            questionType: 'TRUE_FALSE_NOT_GIVEN',
            label: 'True / False / Not Given',
            baselinePercent: 40,
            currentPercent: 72,
            deltaPercent: 32,
            hasComparison: true,
            answeredCount: 18,
        },
    ],
    capstones: [
        {
            nodeId: 'cp-1',
            stageOrder: 1,
            stageTitle: 'Chặng 1',
            title: 'Capstone Tuần 1 · Mini-Mock Reading',
            skill: 'READING',
            state: 'DONE',
            bestScore: 82,
            freeInPath: true,
            estimatedMinutes: 18,
            actionUrl: '/ielts/take?testId=1',
        },
        {
            nodeId: 'cp-2',
            stageOrder: 2,
            stageTitle: 'Chặng 2',
            title: 'Capstone Tuần 2 · Mini-Mock Listening',
            skill: 'LISTENING',
            state: 'LOCKED',
            bestScore: null,
            freeInPath: true,
            estimatedMinutes: 18,
            actionUrl: '/ielts/take?testId=2',
        },
    ],
};

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/path/ielts/readiness']}>
            <PageHeaderProvider>
                <Routes>
                    <Route path="/path/ielts/readiness" element={<IeltsReadinessPage />} />
                </Routes>
            </PageHeaderProvider>
        </MemoryRouter>
    );
}

describe('IeltsReadinessPage (Phase C)', () => {
    it('renders honest 4-skill measurements (Chưa đo for unmeasured), before/after delta, and capstones', async () => {
        getReadiness.mockResolvedValue(OK(READINESS_FIXTURE));
        renderPage();

        expect(await screen.findByText('25% hoàn thành Track')).toBeInTheDocument();
        expect(screen.getByText('Band 6.0')).toBeInTheDocument();
        expect(screen.getByText('Band 5.5')).toBeInTheDocument();
        expect(screen.getAllByText('Chưa đo')).toHaveLength(2);
        expect(screen.getByText('True / False / Not Given')).toBeInTheDocument();
        expect(screen.getByText('40% → 72%')).toBeInTheDocument();
        expect(screen.getByText('+32%')).toBeInTheDocument();
        expect(screen.getByText('Capstone Tuần 1 · Mini-Mock Reading')).toBeInTheDocument();
        expect(screen.getByText('Capstone Tuần 2 · Mini-Mock Listening')).toBeInTheDocument();
        expect(document.body.textContent).not.toContain('{{');
    });

    it('shows honest empty comparison state when no diagnostic or drill data exists', async () => {
        getReadiness.mockResolvedValue(
            OK({
                ...READINESS_FIXTURE,
                beforeAfter: [],
                hasDiagnostic: false,
            })
        );
        renderPage();

        expect(await screen.findByText('Chưa có dữ liệu so sánh Trước / Sau')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Đánh giá ngay/ })).toHaveAttribute('href', '/path/ielts/diagnostic');
    });
});
