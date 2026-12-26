import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
    formatCreditTransactionAmount,
    resolveCreditTransactionLabel,
} from '../../features/credits/creditTransactions';

/**
 * `/credits` (`32-credits`) makes the free/paid boundary legible and auditable:
 *
 *  1. Every action row shows its readable label AND internal `actionCode` in mono.
 *  2. FREE actions are labelled free; DISABLED actions are labelled unavailable
 *     (`Đang tắt`), never free even when `cost === 0`.
 *  3. Only backend-backed hero fields render (`availableBalance`, `reservedBalance`,
 *     `status`) — no invented expiry date or non-existent top-up button.
 *  4. Transactions map enum codes to human-readable labels, render signed `+`/`−`
 *     amounts, and support append-style `Tải thêm` pagination.
 */
const getBalance = vi.fn();
const getCosts = vi.fn();
const getTransactions = vi.fn();

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    creditApi: {
        getBalance: (...a) => getBalance(...a),
        getCosts: (...a) => getCosts(...a),
        getTransactions: (...a) => getTransactions(...a),
    },
}));

const { i18nReady, default: i18n } = await import('../../i18n');
const { default: CreditsPage } = await import('./CreditsPage');

beforeAll(async () => {
    await i18nReady;
});

const envelope = (data) => ({ data: { success: true, message: 'OK', data } });

const BALANCE = envelope({ availableBalance: 40, reservedBalance: 0, status: 'ACTIVE' });

const COSTS = envelope([
    { actionCode: 'AI_CHAT', cost: 0, mode: 'DISABLED' },
    { actionCode: 'AI_EXPLAIN', cost: 1, mode: 'ENFORCE' },
    { actionCode: 'IELTS_START', cost: 2, mode: 'ENFORCE' },
    { actionCode: 'VOCABULARY_TEST_GENERATE', cost: 5, mode: 'ENFORCE' },
    { actionCode: 'VOCABULARY_READING_GENERATE', cost: 1, mode: 'ENFORCE' },
]);

const page = (items, overrides = {}) =>
    envelope({
        page: 0,
        size: 10,
        totalElements: items.length,
        totalPages: items.length > 0 ? 1 : 0,
        items,
        ...overrides,
    });

function renderPage() {
    return render(
        <MemoryRouter>
            <CreditsPage />
        </MemoryRouter>
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    getBalance.mockResolvedValue(BALANCE);
    getCosts.mockResolvedValue(COSTS);
    getTransactions.mockResolvedValue(page([]));
});

describe('creditTransactions pure helpers', () => {
    it('formats signed transaction amounts cleanly', () => {
        expect(formatCreditTransactionAmount({ amount: 50 })).toEqual({ text: '+50', positive: true });
        expect(formatCreditTransactionAmount({ amount: -1 })).toEqual({ text: '−1', positive: false });
        expect(formatCreditTransactionAmount({ amount: 0 })).toEqual({ text: '0', positive: false });
    });

    it('resolves readable labels across actionCode, sourceType, and release/refund/expire types', () => {
        const t = i18n.t.bind(i18n);
        expect(
            resolveCreditTransactionLabel({ transactionType: 'SPEND', actionCode: 'AI_EXPLAIN' }, t)
        ).toBe('Giải thích từ bằng AI');
        expect(
            resolveCreditTransactionLabel({ transactionType: 'GRANT', sourceType: 'REWARD' }, t)
        ).toBe('Thưởng nhiệm vụ');
        expect(
            resolveCreditTransactionLabel({ transactionType: 'RELEASE', actionCode: 'WRITING_START' }, t)
        ).toBe('Hoàn credit tạm giữ');
        expect(resolveCreditTransactionLabel({ transactionType: 'EXPIRE' }, t)).toBe('Credit hết hạn');
    });
});

describe('CreditsPage — hero and free/paid boundary', () => {
    it('shows the available balance, earn CTA to /rewards, and held-credit explainer card', async () => {
        renderPage();
        expect(await screen.findByText('40')).toBeInTheDocument();
        expect(screen.getByText('Số dư hiện tại')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Nhận thêm credit/ })).toHaveAttribute('href', '/rewards');
        expect(screen.getByRole('heading', { name: 'Credit tạm giữ' })).toBeInTheDocument();
    });

    it('shows real reserved and frozen chips when present in balance', async () => {
        getBalance.mockResolvedValue(envelope({ availableBalance: 12, reservedBalance: 3, status: 'FROZEN' }));
        renderPage();

        expect(await screen.findByText('12')).toBeInTheDocument();
        expect(screen.getByText('Đang tạm giữ 3')).toBeInTheDocument();
        expect(screen.getByText('Ví đang bị tạm khóa')).toBeInTheDocument();
    });

    it('shows auditable action codes and renders a DISABLED action as unavailable rather than free', async () => {
        renderPage();

        expect(await screen.findByText('Hỏi AI Coach (mỗi tin nhắn)')).toBeInTheDocument();
        expect(screen.getByText('AI_CHAT')).toBeInTheDocument();
        expect(screen.getByText('VOCABULARY_READING_GENERATE')).toBeInTheDocument();
        expect(screen.getByText('Đang tắt')).toBeInTheDocument();
        expect(screen.queryByText('Đang tắt')).not.toHaveTextContent('Miễn phí');
    });

    it('labels a real zero-cost action as free and paid actions with their positive cost', async () => {
        getCosts.mockResolvedValue(
            envelope([
                { actionCode: 'AI_EXPLAIN', cost: 0, mode: 'ENFORCE' },
                { actionCode: 'IELTS_START', cost: 2, mode: 'ENFORCE' },
            ])
        );
        renderPage();

        expect(await screen.findByText('Miễn phí')).toBeInTheDocument();
        expect(screen.getByText('IELTS_START')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument();
    });

    it('states the free surface in words inside the positive verdict box', async () => {
        renderPage();
        expect(await screen.findByText(/không tốn credit/i)).toBeInTheDocument();
    });

    it('marks an OBSERVE action as not-yet-charged rather than pricing it', async () => {
        getCosts.mockResolvedValue(envelope([{ actionCode: 'WRITING_START', cost: 3, mode: 'OBSERVE' }]));
        renderPage();
        expect(await screen.findByText(/chỉ ghi nhận/i)).toBeInTheDocument();
    });
});

describe('CreditsPage — transactions and pagination', () => {
    it('shows an empty state before the first transaction', async () => {
        renderPage();
        expect(await screen.findByText('Chưa có giao dịch nào')).toBeInTheDocument();
    });

    it('renders human-readable labels and signed amounts for spend and grant rows', async () => {
        getTransactions.mockResolvedValue(
            page([
                {
                    id: 't1',
                    transactionType: 'SPEND',
                    actionCode: 'AI_EXPLAIN',
                    sourceType: null,
                    amount: -1,
                    availableBalanceAfter: 39,
                    createdAt: '2026-10-11T07:00:00Z',
                },
                {
                    id: 't2',
                    transactionType: 'GRANT',
                    actionCode: null,
                    sourceType: 'ADMIN_GRANT',
                    amount: 40,
                    availableBalanceAfter: 40,
                    createdAt: '2026-10-11T06:00:00Z',
                },
            ])
        );
        renderPage();

        expect(await screen.findByText('−1')).toBeInTheDocument();
        expect(screen.getByText('+40')).toBeInTheDocument();
        expect(screen.getByText('Cấp credit từ hệ thống')).toBeInTheDocument();
    });

    it('loads the next page and appends items when clicking Tải thêm', async () => {
        getTransactions
            .mockResolvedValueOnce(
                page(
                    [
                        {
                            id: 't1',
                            transactionType: 'GRANT',
                            actionCode: null,
                            sourceType: 'REWARD',
                            amount: 20,
                            availableBalanceAfter: 40,
                            createdAt: '2026-10-11T07:00:00Z',
                        },
                    ],
                    { page: 0, size: 10, totalElements: 2, totalPages: 2 }
                )
            )
            .mockResolvedValueOnce(
                page(
                    [
                        {
                            id: 't2',
                            transactionType: 'RELEASE',
                            actionCode: 'WRITING_START',
                            sourceType: null,
                            amount: 1,
                            availableBalanceAfter: 20,
                            createdAt: '2026-10-10T07:00:00Z',
                        },
                    ],
                    { page: 1, size: 10, totalElements: 2, totalPages: 2 }
                )
            );

        const user = userEvent.setup();
        renderPage();

        const loadMoreBtn = await screen.findByRole('button', { name: 'Tải thêm (1 / 2)' });
        await user.click(loadMoreBtn);

        await waitFor(() =>
            expect(getTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, size: 10 }))
        );
        expect(await screen.findByText('Hoàn credit tạm giữ')).toBeInTheDocument();
        expect(screen.getByText('Thưởng nhiệm vụ')).toBeInTheDocument();
    });
});
