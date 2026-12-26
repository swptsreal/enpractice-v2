import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const startDiagnostic = vi.fn();
const completeDiagnostic = vi.fn();

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    ieltsPathApi: {
        startDiagnostic: (...a) => startDiagnostic(...a),
        completeDiagnostic: (...a) => completeDiagnostic(...a),
    },
}));

const { i18nReady } = await import('../../i18n');
const { default: IeltsDiagnosticPage } = await import('./IeltsDiagnosticPage');

beforeAll(async () => {
    await i18nReady;
});

beforeEach(() => {
    startDiagnostic.mockReset();
    completeDiagnostic.mockReset();
});

const OK = (data) => ({ data: { success: true, message: 'OK', data } });

const SESSION = {
    attemptId: 'diag-1',
    estimatedMinutes: 10,
    free: true,
    reading: {
        testId: 'r1',
        title: 'Mini Reading',
        passageTitle: 'Vertical Farms',
        passageContent: 'Vertical farms use less water.',
        questions: [
            {
                id: 'rq-1',
                questionOrder: 1,
                questionType: 'TRUE_FALSE_NOT_GIVEN',
                questionText: 'Vertical farms save water.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
            },
        ],
    },
    listening: {
        testId: 'l1',
        title: 'Mini Listening',
        audioUrl: 'https://example.com/audio.mp3',
        questions: [
            {
                id: 'lq-1',
                questionOrder: 1,
                questionType: 'FORM_COMPLETION',
                questionText: 'Workshop starts at ____.',
                options: [],
            },
        ],
    },
    optionalWriting: { id: 'w1', title: 'Task 2', actionUrl: '/writing/task/w1' },
    optionalSpeaking: { id: 's1', title: 'Part 1', actionUrl: '/speaking/practice/s1' },
};

describe('IeltsDiagnosticPage', () => {
    it('completes Reading + Listening, allows explicit skip on step 3, and submits answers', async () => {
        startDiagnostic.mockResolvedValue(OK(SESSION));
        completeDiagnostic.mockResolvedValue(OK({ attemptId: 'diag-1' }));
        const user = userEvent.setup();

        render(
            <MemoryRouter initialEntries={['/path/ielts/diagnostic']}>
                <Routes>
                    <Route path="/path/ielts/diagnostic" element={<IeltsDiagnosticPage />} />
                    <Route path="/path/ielts/diagnostic/result/:attemptId" element={<div>diagnostic result</div>} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText('Vertical farms save water.')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /TRUE/ }));
        await user.click(screen.getByRole('button', { name: /Tiếp tục/ }));

        const input = await screen.findByPlaceholderText(/Điền câu trả lời ngắn/);
        await user.type(input, '10:15');
        await user.click(screen.getByRole('button', { name: /Tiếp tục/ }));

        expect(await screen.findByText('Thêm mẫu Writing hoặc Speaking?')).toBeInTheDocument();
        const skipButtons = screen.getAllByRole('button', { name: /Bỏ qua & xem kết quả ngay/ });
        await user.click(skipButtons[0]);

        expect(completeDiagnostic).toHaveBeenCalledWith(
            'diag-1',
            expect.objectContaining({
                skippedOptional: true,
                readingAnswers: [{ questionId: 'rq-1', userAnswer: ['TRUE'] }],
                listeningAnswers: [{ questionId: 'lq-1', userAnswer: ['10:15'] }],
            })
        );
        expect(await screen.findByText('diagnostic result')).toBeInTheDocument();
    });
});
