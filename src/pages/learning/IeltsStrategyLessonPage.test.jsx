import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const getStrategyLesson = vi.fn();
const completeStrategyLesson = vi.fn();

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    ieltsPathApi: {
        getStrategyLesson: (...a) => getStrategyLesson(...a),
        completeStrategyLesson: (...a) => completeStrategyLesson(...a),
    },
}));

const { i18nReady } = await import('../../i18n');
const { default: IeltsStrategyLessonPage } = await import('./IeltsStrategyLessonPage');

beforeAll(async () => {
    await i18nReady;
});

beforeEach(() => {
    getStrategyLesson.mockReset();
    completeStrategyLesson.mockReset();
});

const OK = (data) => ({ data: { success: true, message: 'OK', data } });

const LESSON = {
    id: 'lesson-1',
    slug: 'reading-tfng-core',
    skill: 'READING',
    focusCode: 'TRUE_FALSE_NOT_GIVEN',
    title: 'Chiến thuật TFNG',
    estimatedMinutes: 3,
    xpReward: 15,
    nodeId: 'node-1',
    completed: false,
    cards: {
        ruleTitle: '3 bước xử lý TFNG',
        rules: [
            { title: 'Gạch từ khoá', body: 'Tìm tên riêng và con số.' },
            { title: 'Đọc câu chứa ý', body: 'So sánh nghĩa paraphrase.' },
        ],
        exampleTitle: 'Bẫy từ tuyệt đối',
        exampleExcerpt: 'Solar panels were installed on schools and hospitals.',
        exampleStatement: 'Solar panels were installed only on schools.',
        trapWrongLabel: 'Hay nhầm: NOT GIVEN',
        trapWrongBody: 'Bỏ qua từ only.',
        trapRightLabel: 'Đáp án đúng: FALSE',
        trapRightBody: 'Bài nhắc cả hospitals.',
        quickCheck: {
            passage: 'The city expanded cycling lanes by 40%.',
            question: 'Most commuters prefer cycling lanes to buses.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'],
            correctIndex: 2,
            explanation: 'Bài không so sánh với xe buýt.',
        },
    },
    nextNode: {
        id: 'node-2',
        title: 'Reading Drill',
        actionUrl: '/ielts/take?testId=t1&pathNodeId=node-2',
    },
};

describe('IeltsStrategyLessonPage', () => {
    it('steps through rules, trap example, quick check, and posts completion payload', async () => {
        getStrategyLesson.mockResolvedValue(OK(LESSON));
        completeStrategyLesson.mockResolvedValue(
            OK({
                lessonId: 'lesson-1',
                nodeId: 'node-1',
                completed: true,
                xpAwarded: 15,
                nextNode: LESSON.nextNode,
            })
        );
        const user = userEvent.setup();

        render(
            <MemoryRouter initialEntries={['/path/ielts/lesson/lesson-1?nodeId=node-1']}>
                <Routes>
                    <Route path="/path/ielts/lesson/:lessonId" element={<IeltsStrategyLessonPage />} />
                    <Route path="/ielts/take" element={<div>next drill screen</div>} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText('3 bước xử lý TFNG')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Tiếp theo/ }));
        expect(screen.getByText('Bẫy từ tuyệt đối')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Tiếp theo/ }));
        expect(screen.getByText('Most commuters prefer cycling lanes to buses.')).toBeInTheDocument();

        const completeBtn = screen.getByRole('button', { name: /Hoàn thành \(\+15 XP\)/ });
        expect(completeBtn).toBeDisabled();

        await user.click(screen.getByRole('button', { name: /NOT GIVEN/ }));
        expect(screen.getByText('Bài không so sánh với xe buýt.')).toBeInTheDocument();
        expect(completeBtn).toBeEnabled();

        await user.click(completeBtn);
        expect(completeStrategyLesson).toHaveBeenCalledWith(
            'lesson-1',
            expect.objectContaining({
                nodeId: 'node-1',
                quickCheckCorrect: 1,
                quickCheckTotal: 1,
            })
        );
        expect(await screen.findByText('next drill screen')).toBeInTheDocument();
    });
});
