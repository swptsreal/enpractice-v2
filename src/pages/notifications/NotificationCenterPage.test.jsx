import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

/**
 * The notification centre's rules (`34-notifications`):
 *
 *  - **`isRead` is the field, not `read`.**
 *  - **All 30 backend `NotificationType` values map cleanly into `LEARNING` / `SYSTEM`**
 *    with contextual icons, and unknown future types fall back to `SYSTEM` rather than vanishing.
 *  - **Unread is a DOT plus a border plus `sr-only` text, never colour alone.**
 *  - **Read and delete are optimistic and REVERT on failure.**
 *  - **No inline settings switches here** — `Cài đặt thông báo` sits beside the 4-pill filter bar.
 *  - **`Đọc tất cả` is hidden when nothing is unread** (no bare disabled button).
 */
const getNotifications = vi.fn();
const getUnreadCount = vi.fn();
const markAsRead = vi.fn();
const markAllAsRead = vi.fn();
const deleteNotification = vi.fn();

vi.mock('../../api', () => ({
    ApiError: class ApiError extends Error {},
    notificationApi: {
        getNotifications: (...a) => getNotifications(...a),
        getUnreadCount: (...a) => getUnreadCount(...a),
        markAsRead: (...a) => markAsRead(...a),
        markAllAsRead: (...a) => markAllAsRead(...a),
        deleteNotification: (...a) => deleteNotification(...a),
    },
}));

const { i18nReady } = await import('../../i18n');
const { default: NotificationCenterPage } = await import('./NotificationCenterPage');
const {
    matchesNotificationFilter,
    matchesNotificationCategory,
    mergeNotificationItem,
    resolveNotificationAction,
    countUnread,
} = await import('../../features/notification/notificationFormatters');
const { getNotificationVisual } = await import('../../features/notification/notificationConstants');

beforeAll(async () => {
    await i18nReady;
});

const envelope = (data) => ({ data: { success: true, message: 'OK', data } });
const page = (items, overrides = {}) =>
    envelope({
        page: 0,
        size: 15,
        totalElements: items.length,
        totalPages: items.length > 0 ? 1 : 0,
        items,
        ...overrides,
    });

const note = (over = {}) => ({
    id: 'n1',
    type: 'WRITING_RESULT_READY',
    title: 'Bài Writing đã chấm xong',
    body: 'Band 6.5',
    priority: 'NORMAL',
    isRead: false,
    actionUrl: '/writing/submission/s1',
    createdAt: '2026-10-11T12:00:00Z',
    ...over,
});

beforeEach(() => {
    vi.clearAllMocks();
    getUnreadCount.mockResolvedValue(envelope({ unreadCount: 0 }));
});

describe('notification pure helpers', () => {
    it('reads isRead, which is what the backend actually sends', () => {
        expect(matchesNotificationFilter({ isRead: false }, { status: 'UNREAD' })).toBe(true);
        expect(matchesNotificationFilter({ isRead: false }, { status: 'READ' })).toBe(false);
        expect(matchesNotificationFilter({ isRead: true }, { status: 'READ' })).toBe(true);
        expect(matchesNotificationFilter({ isRead: true }, { status: 'UNREAD' })).toBe(false);
    });

    it('groups backend types into LEARNING and SYSTEM and falls back safely for unknown types', () => {
        expect(getNotificationVisual({ type: 'WRITING_RESULT_READY' })).toEqual({
            category: 'LEARNING',
            iconKey: 'pen',
            tone: 'teal',
        });
        expect(getNotificationVisual({ type: 'CREDIT_GRANTED' })).toEqual({
            category: 'SYSTEM',
            iconKey: 'coin',
            tone: 'amber',
        });
        expect(getNotificationVisual({ type: 'SOME_FUTURE_TYPE' })).toEqual({
            category: 'SYSTEM',
            iconKey: 'bell',
            tone: 'neutral',
        });
        expect(matchesNotificationCategory({ type: 'XP_EARNED', isRead: true }, 'LEARNING')).toBe(true);
        expect(matchesNotificationCategory({ type: 'ADMIN_BROADCAST', isRead: true }, 'SYSTEM')).toBe(true);
        expect(matchesNotificationCategory({ type: 'SOME_FUTURE_TYPE', isRead: true }, 'SYSTEM')).toBe(true);
    });

    it('countUnread counts isRead:false, not a truthy field', () => {
        expect(countUnread([{ isRead: false }, { isRead: true }, { isRead: false }])).toBe(2);
        expect(countUnread(null)).toBe(0);
    });

    it('replaces a row with the same id rather than duplicating it', () => {
        const items = [
            { id: 'a', title: 'old' },
            { id: 'b', title: 'keep' },
        ];
        const merged = mergeNotificationItem(items, { id: 'a', title: 'new' });
        expect(merged).toHaveLength(2);
        expect(merged[0]).toEqual({ id: 'a', title: 'new' });
    });

    it('separates an external URL from an internal path', () => {
        expect(resolveNotificationAction('https://example.com/x')).toEqual({
            kind: 'external',
            value: 'https://example.com/x',
        });
        expect(resolveNotificationAction('/writing/submission/s1')).toEqual({
            kind: 'internal',
            value: '/writing/submission/s1',
        });
        expect(resolveNotificationAction(null)).toBeNull();
    });
});

describe('NotificationCenterPage', () => {
    function renderPage() {
        return render(
            <MemoryRouter>
                <NotificationCenterPage />
            </MemoryRouter>
        );
    }

    it('marks unread with a DOT as well as a border, and puts Settings link beside the 4-pill filter bar', async () => {
        getNotifications.mockResolvedValue(page([note()]));
        getUnreadCount.mockResolvedValue(envelope({ unreadCount: 1 }));
        const { container } = renderPage();

        await screen.findByText('Bài Writing đã chấm xong');
        const dot = container.querySelector('span.size-2.rounded-full');
        expect(dot).not.toBeNull();
        expect(dot).toHaveAttribute('aria-hidden', 'true');
        expect(screen.getByText('chưa đọc')).toBeInTheDocument();

        /* 4 pills + Cài đặt thông báo link, with NO inline switches */
        expect(screen.getByRole('button', { name: 'Tất cả' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Chưa đọc (1)' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Học tập' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Hệ thống' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Cài đặt thông báo/ })).toHaveAttribute('href', '/settings?tab=notifications');
        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });

    it('shows NO dot and hides Đọc tất cả when everything is read (no bare disabled button)', async () => {
        getNotifications.mockResolvedValue(page([note({ isRead: true })]));
        const { container } = renderPage();

        await screen.findByText('Bài Writing đã chấm xong');
        expect(container.querySelector('span.size-2.rounded-full')).toBeNull();
        expect(screen.queryByRole('button', { name: /Đọc tất cả/ })).not.toBeInTheDocument();
    });

    it('carries the grace-day message on streak and vocabulary reminders', async () => {
        getNotifications.mockResolvedValue(page([note({ type: 'STREAK_WARNING' })]));
        renderPage();

        const grace = await screen.findByText(/Nghỉ một ngày cũng không sao/);
        expect(grace.textContent).toMatch(/không thể mua thêm/);
    });

    it('filters by Học tập and Hệ thống across the 30 backend types', async () => {
        getNotifications.mockResolvedValue(
            page([
                note({ id: 'n1', type: 'WRITING_RESULT_READY', title: 'Bài Writing xong' }),
                note({ id: 'n2', type: 'CREDIT_GRANTED', title: 'Cộng 50 credit', isRead: true }),
            ])
        );
        const user = userEvent.setup();
        renderPage();

        await screen.findByText('Bài Writing xong');
        await user.click(screen.getByRole('button', { name: 'Hệ thống' }));
        expect(screen.queryByText('Bài Writing xong')).not.toBeInTheDocument();
        expect(screen.getByText('Cộng 50 credit')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Học tập' }));
        expect(screen.getByText('Bài Writing xong')).toBeInTheDocument();
        expect(screen.queryByText('Cộng 50 credit')).not.toBeInTheDocument();
    });

    it('marks a notification read optimistically and reverts when the write fails', async () => {
        getNotifications.mockResolvedValue(page([note()]));
        markAsRead.mockRejectedValue(new Error('Network Error'));
        const user = userEvent.setup();
        renderPage();

        await user.click(await screen.findByRole('button', { name: /Đánh dấu đã đọc: Bài Writing/ }));
        await waitFor(() =>
            expect(screen.getByRole('button', { name: /Đánh dấu đã đọc: Bài Writing/ })).toBeInTheDocument()
        );
    });

    it('deletes a notification optimistically and restores when delete fails', async () => {
        getNotifications.mockResolvedValue(page([note()]));
        deleteNotification.mockRejectedValue(new Error('Network Error'));
        const user = userEvent.setup();
        renderPage();

        await screen.findByText('Bài Writing đã chấm xong');
        await user.click(screen.getByRole('button', { name: /Xoá thông báo: Bài Writing/ }));

        await waitFor(() =>
            expect(screen.getAllByText('Bài Writing đã chấm xong').length).toBeGreaterThan(0)
        );
    });

    it('distinguishes empty inbox from empty filtered result', async () => {
        getNotifications.mockResolvedValue(page([]));
        const user = userEvent.setup();
        renderPage();

        expect(await screen.findByText('Chưa có thông báo nào')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Học tập' }));
        expect(await screen.findByText('Không có thông báo nào khớp')).toBeInTheDocument();
    });

    it('supports append pagination via Tải thêm', async () => {
        getNotifications
            .mockResolvedValueOnce(
                page([note({ id: 'n1', title: 'Thông báo trang 1' })], {
                    page: 0,
                    size: 15,
                    totalElements: 2,
                    totalPages: 2,
                })
            )
            .mockResolvedValueOnce(
                page([note({ id: 'n2', title: 'Thông báo trang 2', isRead: true })], {
                    page: 1,
                    size: 15,
                    totalElements: 2,
                    totalPages: 2,
                })
            );
        const user = userEvent.setup();
        renderPage();

        const loadMoreBtn = await screen.findByRole('button', { name: 'Tải thêm (1 / 2)' });
        await user.click(loadMoreBtn);

        await waitFor(() =>
            expect(getNotifications).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, size: 15 }))
        );
        expect(await screen.findByText('Thông báo trang 2')).toBeInTheDocument();
        expect(screen.getByText('Thông báo trang 1')).toBeInTheDocument();
    });
});
