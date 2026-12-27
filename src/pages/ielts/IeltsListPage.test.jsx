import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

/** The api module is mocked so the states can be asserted deterministically. */
const getTests = vi.fn();
const getHighestScores = vi.fn();
vi.mock('../../api', () => ({
    ieltsApi: {
        getTests: (...a) => getTests(...a),
        getHighestScores: (...a) => getHighestScores(...a),
    },
    ApiError: class ApiError extends Error {
        constructor(message, status) {
            super(message);
            this.status = status;
        }
    },
}));

vi.mock('../writing/WritingListPage', () => ({
    default: () => <div data-testid="writing-tab-panel">Writing tasks stub</div>,
}));

vi.mock('../speaking/SpeakingListPage', () => ({
    default: () => <div data-testid="speaking-tab-panel">Speaking topics stub</div>,
}));

const { i18nReady } = await import('../../i18n');
const { default: IeltsListPage } = await import('./IeltsListPage');

beforeAll(async () => {
    await i18nReady;
});
beforeEach(() => {
    vi.clearAllMocks();
    /* Nobody has sat anything unless a test says so — which is also what the real endpoint answers
       with an empty list. */
    getHighestScores.mockResolvedValue({ data: { success: true, message: 'OK', data: [] } });
});

function renderList(path = '/ielts') {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <IeltsListPage />
        </MemoryRouter>
    );
}

/** The real paginated envelope, captured from the backend on 2026-10-11. */
const page = (items, extra = {}) => ({
    data: {
        success: true,
        message: 'OK',
        data: { page: 0, size: 24, totalElements: items.length, totalPages: 1, items, ...extra },
    },
});

describe('IeltsListPage', () => {
    it('unwraps the envelope and links each card to the take route with the id', async () => {
        getTests.mockResolvedValue(
            page([
                {
                    id: '3b093e0d-2bd1-401a-9ad6-5c354c4ca06a',
                    title: 'IELTS Academic 19 Reading Test 3',
                    skill: 'READING',
                    timeLimitMinutes: 60,
                    difficulty: 'MEDIUM',
                    totalQuestions: 40,
                },
                {
                    id: 'c960997c-aba6-4466-a9ca-e4ad8dda1c75',
                    title: 'IELTS Academic 19 Listening Test 3',
                    skill: 'LISTENING',
                    timeLimitMinutes: 60,
                    difficulty: 'MEDIUM',
                    totalQuestions: 38,
                },
            ])
        );

        renderList();

        expect(await screen.findByText('IELTS Academic 19 Reading Test 3')).toBeInTheDocument();
        expect(screen.getByText('IELTS Academic 19 Listening Test 3')).toBeInTheDocument();

        /* The visible label is only "Bat dau", so the test title is folded into
           the accessible name — otherwise a grid gives a screen reader that many
           identical targets. The target is the DETAIL screen: frame 16 sends every
           card to `17-ielts-detail.html`, because that is where the attempt mode,
           the scope and the credit cost are chosen. */
        const link = screen.getByRole('link', {
            name: /^Bắt đầu: IELTS Academic 19 Reading Test 3$/,
        });
        expect(link.getAttribute('href')).toBe('/ielts/test/3b093e0d-2bd1-401a-9ad6-5c354c4ca06a');
    });

    it('shows the skill, question count and time limit from the real fields', async () => {
        getTests.mockResolvedValue(
            page([
                {
                    id: 'x',
                    title: 'Reading Test',
                    skill: 'READING',
                    timeLimitMinutes: 60,
                    difficulty: 'HARD',
                    totalQuestions: 40,
                },
            ])
        );

        renderList();

        expect(await screen.findByText('Reading')).toBeInTheDocument();
        expect(screen.getByText('40 câu')).toBeInTheDocument();
        expect(screen.getByText('60 phút')).toBeInTheDocument();
        expect(screen.getByText('Khó')).toBeInTheDocument();
    });

    it('falls back to a generic skill chip for a code it does not know', async () => {
        getTests.mockResolvedValue(page([{ id: 'y', title: 'Mystery', skill: 'GRAMMAR' }]));

        renderList();

        // must render something, and must not leak a raw i18n key
        expect(await screen.findByText('Tất cả')).toBeInTheDocument();
        expect(screen.queryByText(/ielts\.skill/)).not.toBeInTheDocument();
    });

    it('shows a real empty state, not an error, when the active skill has no tests', async () => {
        getTests.mockResolvedValue(page([]));

        renderList();

        expect(await screen.findByText('Không có đề nào khớp bộ lọc')).toBeInTheDocument();
        expect(screen.getByText('Chưa tìm thấy đề phù hợp. Hãy thử đổi bộ lọc nhé.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /test từ vựng/i })).toHaveAttribute('href', '/vocabulary?tab=test');
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('shows the network error with a retry when the backend is unreachable', async () => {
        getTests.mockRejectedValue(new Error('Network Error'));

        renderList();

        await waitFor(() => {
            expect(screen.getByText('Không kết nối được tới máy chủ')).toBeInTheDocument();
        });
        expect(screen.getByRole('button', { name: /thử lại/i })).toBeInTheDocument();
    });

    it('does not offer a login action for a 500 — retry is the right offer', async () => {
        getTests.mockRejectedValue(Object.assign(new Error('boom'), { status: 500 }));

        renderList();

        await waitFor(() => {
            expect(screen.getByText('Máy chủ đang gặp sự cố')).toBeInTheDocument();
        });
        expect(screen.queryByRole('link', { name: /^đăng nhập$/i })).not.toBeInTheDocument();
    });
});

/**
 * The Listening/Reading switch shipped doing nothing: all three pills pointed at
 * `/ielts`, no `skill` reached the request, and the list was hard-coded to
 * `{ page, size }`. The value the backend actually accepts is asserted here
 * because the failure mode is invisible in a render — the screen looks identical
 * either way, which is exactly why it survived review.
 *
 * Verified against the running backend:
 *   ?skill=LISTENING -> 200 (7 items, all LISTENING)   ?skill=READING -> 200 (8 items)
 *   ?skill=listening -> 400 "No enum constant ...Skill.listening"
 *   ?skill=SPEAKING  -> 400, no such enum member
 */
describe('IeltsListPage — the 4-skill IELTS hub', () => {
    it('defaults to LISTENING with no "Tất cả" pill', async () => {
        getTests.mockResolvedValue(page([{ id: 'l', title: 'Listening Test', skill: 'LISTENING' }]));

        renderList('/ielts');
        await screen.findByText('Listening Test');

        expect(getTests).toHaveBeenCalledWith({ page: 0, size: 24, skill: 'LISTENING' });
        expect(screen.queryByRole('link', { name: 'Tất cả' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Listening' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Reading' })).toHaveAttribute('href', '/ielts?skill=READING');
        expect(screen.getByRole('link', { name: 'Writing' })).toHaveAttribute('href', '/ielts?skill=WRITING');
        expect(screen.getByRole('link', { name: 'Speaking' })).toHaveAttribute('href', '/ielts?skill=SPEAKING');
    });

    it('sends the skill the backend enum accepts, not the lowercase route key', async () => {
        getTests.mockResolvedValue(page([{ id: 'r', title: 'Reading Test', skill: 'READING' }]));

        renderList('/ielts?skill=READING');
        await screen.findByText('Reading Test');

        expect(getTests).toHaveBeenCalledWith({ page: 0, size: 24, skill: 'READING' });
        expect(screen.getByRole('link', { name: 'Reading' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Listening' })).not.toHaveAttribute('aria-current');
    });

    it('normalises a hand-edited URL instead of turning the list into a 400', async () => {
        getTests.mockResolvedValue(page([{ id: 'l', title: 'Listening Test', skill: 'LISTENING' }]));

        renderList('/ielts?skill=listening');
        await screen.findByText('Listening Test');

        expect(getTests).toHaveBeenCalledWith({ page: 0, size: 24, skill: 'LISTENING' });
    });

    it('falls back to LISTENING for an unknown skill value', async () => {
        getTests.mockResolvedValue(page([{ id: 'l', title: 'Listening Test', skill: 'LISTENING' }]));

        renderList('/ielts?skill=GRAMMAR');
        await screen.findByText('Listening Test');

        expect(getTests).toHaveBeenCalledWith({ page: 0, size: 24, skill: 'LISTENING' });
        expect(screen.getByRole('link', { name: 'Listening' })).toHaveAttribute('aria-current', 'page');
    });

    it('renders the Writing library inline on ?skill=WRITING without calling ieltsApi.getTests', async () => {
        renderList('/ielts?skill=WRITING');

        expect(await screen.findByTestId('writing-tab-panel')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Writing' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Listening' })).not.toHaveAttribute('aria-current');
        expect(getTests).not.toHaveBeenCalled();
    });

    it('renders the Speaking library inline on ?skill=SPEAKING without calling ieltsApi.getTests', async () => {
        renderList('/ielts?skill=SPEAKING');

        expect(await screen.findByTestId('speaking-tab-panel')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Speaking' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Listening' })).not.toHaveAttribute('aria-current');
        expect(getTests).not.toHaveBeenCalled();
    });
});

describe('IeltsListPage — the card', () => {
    it('tells the skill and the difficulty apart by tone, not only by text', async () => {
        getTests.mockResolvedValue(
            page([
                {
                    id: 'r',
                    title: 'Reading Test',
                    skill: 'READING',
                    difficulty: 'EASY',
                    totalQuestions: 40,
                    timeLimitMinutes: 60,
                },
                {
                    id: 'l',
                    title: 'Listening Test',
                    skill: 'LISTENING',
                    difficulty: 'HARD',
                    totalQuestions: 38,
                    timeLimitMinutes: 30,
                },
            ])
        );

        renderList();
        await screen.findByText('Reading Test');

        /* Scoped to a card: "Reading"/"Listening" also name the filter pills. */
        const reading = within(screen.getByText('Reading Test').closest('li'));
        const listening = within(screen.getByText('Listening Test').closest('li'));

        const readingTag = reading.getByText('Reading');
        const listeningTag = listening.getByText('Listening');
        const easyTag = reading.getByText('Dễ');
        const hardTag = listening.getByText('Khó');

        /* Only Chip tones that already have a measured pair in tokens.css are used
           (`npm run verify:contrast`): skill-reading, skill-listening,
           correct/correct-soft, wrong/wrong-soft. */
        expect(readingTag.className).toContain('--skill-reading-soft');
        expect(listeningTag.className).toContain('--skill-listening-soft');
        expect(easyTag.className).toContain('--correct-soft');
        expect(hardTag.className).toContain('--wrong-soft');

        // four tags, four different looks — the point of the report item
        expect(new Set([readingTag.className, listeningTag.className, easyTag.className, hardTag.className]).size).toBe(4);
    });

    it('reserves 2 lines for the title and places metrics in the inset strip above the action', async () => {
        getTests.mockResolvedValue(
            page([
                {
                    id: 'r',
                    title: 'Reading Test',
                    skill: 'READING',
                    difficulty: 'EASY',
                    totalQuestions: 40,
                    timeLimitMinutes: 60,
                },
            ])
        );

        renderList();
        const heading = await screen.findByRole('heading', { level: 3, name: 'Reading Test' });

        expect(heading.className).toContain('line-clamp-2');
        expect(heading.className).toContain('min-h-[2.75em]');
        expect(screen.getByText('40 câu')).toBeInTheDocument();
        expect(screen.getByText('60 phút')).toBeInTheDocument();

        const action = screen.getByRole('link', { name: /^Bắt đầu: Reading Test$/ });
        expect(action.parentElement.className).toContain('mt-auto');
    });
});

/* ==================================================================== the attempted card ==== */

describe('IeltsListPage — a test that has already been sat', () => {
    const SAT = {
        id: 'sat',
        title: 'Cambridge 19 — Test 2',
        skill: 'LISTENING',
        difficulty: 'MEDIUM',
        totalQuestions: 40,
        timeLimitMinutes: 80,
    };
    const FRESH = {
        id: 'fresh',
        title: 'Cambridge 19 — Test 1',
        skill: 'READING',
        difficulty: 'MEDIUM',
        totalQuestions: 40,
        timeLimitMinutes: 80,
    };

    /** The real shape of `POST /ielts/tests/highest-scores`, captured from the DTO. */
    const scores = (rows) => ({ data: { success: true, message: 'OK', data: rows } });

    it('asks for the scores of exactly the tests on screen, and never for none', async () => {
        /* `testIds` is `@NotEmpty` on the request DTO, so asking with an empty array is a 400 —
           the list must not issue that request at all. */
        getTests.mockResolvedValue(page([]));
        renderList();
        await waitFor(() => expect(getTests).toHaveBeenCalled());

        expect(getHighestScores).not.toHaveBeenCalled();
    });

    it('shows the band, compact best-accuracy tag inside metrics strip, and offers a retake instead of a start', async () => {
        getTests.mockResolvedValue(page([SAT]));
        /* 35 of 40 is 87.5%, which rounds to 88%. */
        getHighestScores.mockResolvedValue(
            scores([
                { testId: 'sat', attempted: true, attemptId: 'a1', highestBandScore: 6.5, correctCount: 35, totalQuestions: 40 },
            ])
        );

        renderList();
        await screen.findByText('Cambridge 19 — Test 2');

        expect(getHighestScores).toHaveBeenCalledWith(['sat']);
        expect(screen.getByText('6.5')).toBeInTheDocument();
        expect(screen.queryByRole('progressbar')).toBeNull();
        expect(screen.getByLabelText('Cao nhất 88%')).toHaveTextContent('88%');
        expect(screen.queryByText(/Lần trước/)).toBeNull();

        const action = screen.getByRole('link', { name: /^Làm lại: Cambridge 19 — Test 2$/ });
        expect(action).toHaveAttribute('href', '/ielts/test/sat');
        expect(action.className).not.toContain('bg-transparent');
        expect(action.className).toContain('var(--edge)');

        const viewResult = screen.getByRole('link', { name: /^Xem kết quả: Cambridge 19 — Test 2$/ });
        expect(viewResult).toHaveAttribute('href', '/ielts/result?attemptId=a1');
        expect(viewResult.className).toContain('bg-transparent');
    });

    it('leaves an untouched card alone: no band, no bar, a primary "Bắt đầu"', async () => {
        getTests.mockResolvedValue(page([FRESH]));
        getHighestScores.mockResolvedValue(scores([{ testId: 'fresh', attempted: false }]));

        renderList();
        await screen.findByText('Cambridge 19 — Test 1');

        expect(screen.queryByRole('progressbar')).toBeNull();
        expect(screen.queryByText(/Cao nhất/)).toBeNull();

        const action = screen.getByRole('link', { name: /^Bắt đầu: Cambridge 19 — Test 1$/ });
        expect(action).toHaveAttribute('href', '/ielts/test/fresh');
        expect(action.className).not.toContain('bg-transparent');
        expect(action.className).toContain('var(--edge)');
    });

    it('renders no accuracy tag for a band with no denominator instead of a false 0%', async () => {
        /* `0%` and "we cannot measure this" are different statements. */
        getTests.mockResolvedValue(page([SAT]));
        getHighestScores.mockResolvedValue(
            scores([{ testId: 'sat', attempted: true, highestBandScore: 6.5, correctCount: null, totalQuestions: 0 }])
        );

        renderList();
        await screen.findByText('Cambridge 19 — Test 2');

        expect(screen.getByText('6.5')).toBeInTheDocument();
        expect(screen.queryByLabelText(/Cao nhất/)).toBeNull();
        expect(screen.getByRole('link', { name: /^Làm lại: Cambridge 19 — Test 2$/ })).toBeInTheDocument();
    });

    it('still lists the tests when the scores request fails', async () => {
        /* The library is what the learner came for. Failing the whole screen because a BADGE failed
           would trade a list they can use for a list they cannot; the cost is that every card falls
           back to "Bắt đầu", and both buttons lead to the same detail screen. */
        getTests.mockResolvedValue(page([SAT, FRESH]));
        getHighestScores.mockRejectedValue(new Error('boom'));

        renderList();
        await screen.findByText('Cambridge 19 — Test 2');

        expect(screen.getByText('Cambridge 19 — Test 1')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /^Bắt đầu: Cambridge 19 — Test 2$/ })).toBeInTheDocument();
        expect(screen.queryByText(/Không tải được/)).toBeNull();
    });
});
