import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
    BarChart3,
    Bell,
    BookOpen,
    Check,
    CheckCheck,
    Coins,
    Flame,
    Gift,
    Headphones,
    Mic,
    PenLine,
    Settings,
    Shield,
    Sparkles,
    Star,
    Trash2,
    Trophy,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { SkeletonCard } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { cn } from '../../lib/cn';
import { useNotifications } from '../../features/notification/useNotifications';
import { formatNotificationTime, resolveNotificationAction } from '../../features/notification/notificationFormatters';
import {
    NOTIFICATION_FILTERS,
    getNotificationVisual,
    isStreakNotification,
} from '../../features/notification/notificationConstants';

const TYPE_ICONS = {
    bell: Bell,
    book: BookOpen,
    chart: BarChart3,
    coin: Coins,
    flame: Flame,
    gift: Gift,
    headphones: Headphones,
    mic: Mic,
    pen: PenLine,
    shield: Shield,
    sparkle: Sparkles,
    star: Star,
    trophy: Trophy,
};

function iconTileClass(tone, isRead) {
    if (isRead) {
        return 'bg-[var(--surface)] text-[var(--ink-muted)]';
    }
    if (tone === 'wrong') return 'bg-[var(--wrong-soft)] text-[var(--wrong)]';
    if (tone === 'amber') return 'bg-[var(--amber-soft)] text-[var(--attention)]';
    if (tone === 'teal') return 'bg-[var(--teal-soft)] text-[var(--teal)]';
    return 'bg-[var(--surface-alt)] text-[var(--ink-muted)]';
}

/**
 * Notification centre — `/notifications` (`34-notifications`).
 *
 * Matches `_design/mockup/34-notifications.html` and `_design/SCREENS-V2.md` §34:
 * - Focus 1-column inbox (`max-w-[820px]`), dynamic unread subtitle in the shell header.
 * - Single-row toolbar: 4 minimal filter pills (`Tất cả` · `Chưa đọc (N)` · `Học tập` · `Hệ thống`)
 *   on the left, `Đọc tất cả` (only when unread > 0) + `Cài đặt thông báo` (`/settings`) on the right.
 * - No inline preference switches here — Settings owns notification preferences.
 * - Unread rows carry a teal border + shape dot + sr-only label (never colour alone); read rows
 *   settle calmly onto `--surface-alt`. Row actions are siblings of the clickable body (never
 *   button-inside-button).
 */
export default function NotificationCenterPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [filter, setFilter] = useState('ALL');

    const {
        items,
        loadedCount,
        totalElements,
        unreadCount,
        loading,
        loadingMore,
        hasMore,
        error,
        busyId,
        markRead,
        markAllRead,
        remove,
        loadMore,
        reload,
    } = useNotifications({ filter });

    useSetPageHeaderSubtitle(
        unreadCount > 0 ? t('notifications.unreadSummary', { count: unreadCount }) : t('notifications.allRead')
    );

    async function open(item) {
        if (!item.isRead) markRead(item.id);
        const action = resolveNotificationAction(item.actionUrl);
        if (!action) return;
        if (action.kind === 'external') {
            window.open(action.value, '_blank', 'noopener,noreferrer');
        } else {
            navigate(action.value);
        }
    }

    function filterLabel(key) {
        if (key === 'UNREAD') {
            return unreadCount > 0
                ? t('notifications.filterUnreadCount', { count: unreadCount })
                : t('notifications.filterUnread');
        }
        if (key === 'LEARNING') return t('notifications.filterLearning');
        if (key === 'SYSTEM') return t('notifications.filterSystem');
        return t('notifications.filterAll');
    }

    return (
        <div className="mx-auto flex w-full max-w-[820px] flex-col gap-3.5">
            {/* --- Filter bar + right-aligned settings & mark-all-read --- */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div
                    role="group"
                    aria-label={t('notifications.filterLabel')}
                    className="no-scrollbar flex min-w-0 flex-1 flex-nowrap gap-2 overflow-x-auto pb-0.5"
                >
                    {NOTIFICATION_FILTERS.map((key) => {
                        const active = filter === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setFilter(key)}
                                className={cn(
                                    'inline-flex min-h-10 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[var(--r-chip)] border-2 px-3.5 text-sm font-bold transition-colors',
                                    active
                                        ? 'border-[var(--teal)] bg-[var(--teal)] text-[var(--on-teal)]'
                                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)] hover:bg-[var(--surface-alt)]'
                                )}
                            >
                                {filterLabel(key)}
                            </button>
                        );
                    })}
                </div>

                <div className="flex shrink-0 items-center justify-end gap-2">
                    {unreadCount > 0 ? (
                        <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === '__all__'}
                            onClick={markAllRead}
                        >
                            <CheckCheck size={15} aria-hidden="true" />
                            {t('notifications.markAllRead')}
                        </Button>
                    ) : null}
                    <ButtonLink to="/settings?tab=notifications" size="sm" variant="ghost">
                        <Settings size={15} aria-hidden="true" />
                        {t('notifications.preferences')}
                    </ButtonLink>
                </div>
            </div>

            <AsyncBoundary
                loading={loading}
                error={error}
                isEmpty={!loading && !error && items.length === 0}
                onRetry={reload}
                skeleton={
                    <div className="flex flex-col gap-2">
                        {Array.from({ length: 5 }, (_, i) => (
                            <SkeletonCard key={i} lines={2} />
                        ))}
                    </div>
                }
                emptyTitle={filter !== 'ALL' ? t('notifications.noMatchTitle') : t('notifications.emptyTitle')}
                emptyBody={filter !== 'ALL' ? t('notifications.noMatchBody') : t('notifications.emptyBody')}
                emptyAction={
                    filter !== 'ALL' ? (
                        <Button size="sm" variant="secondary" onClick={() => setFilter('ALL')}>
                            {t('dictionary.clearFilters')}
                        </Button>
                    ) : null
                }
            >
                <ul className="flex flex-col gap-2">
                    {items.map((item) => {
                        const action = resolveNotificationAction(item.actionUrl);
                        const visual = getNotificationVisual(item);
                        const Icon = TYPE_ICONS[visual.iconKey] ?? Bell;
                        const isStreak = isStreakNotification(item);
                        const unread = !item.isRead;

                        const content = (
                            <span className="flex min-w-0 flex-1 items-start gap-3">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'grid size-11 shrink-0 place-items-center rounded-[var(--r-control)]',
                                        iconTileClass(visual.tone, !unread)
                                    )}
                                >
                                    <Icon size={20} />
                                </span>

                                <span className="min-w-0 flex-1">
                                    <span className="flex items-center gap-2">
                                        {unread ? (
                                            <span
                                                aria-hidden="true"
                                                className="size-2 shrink-0 rounded-full bg-[var(--teal)]"
                                            />
                                        ) : null}
                                        <strong className="t-label truncate text-[var(--ink)]">{item.title}</strong>
                                        {unread ? (
                                            <span className="sr-only">{t('notifications.unread')}</span>
                                        ) : null}
                                    </span>

                                    {item.body ? (
                                        <span className="t-micro soft mt-0.5 line-clamp-2 block">{item.body}</span>
                                    ) : null}

                                    {isStreak ? (
                                        <span className="t-micro mt-1 block text-[var(--teal)]">
                                            {t('notifications.streakGrace')}
                                        </span>
                                    ) : null}

                                    <span className="t-micro muted mt-1 block">
                                        {formatNotificationTime(item.createdAt) ?? '—'}
                                    </span>
                                </span>
                            </span>
                        );

                        return (
                            <Card
                                key={item.id}
                                as="li"
                                level="edge"
                                padding="none"
                                className={cn(
                                    'flex items-center gap-2.5 px-3.5 py-3',
                                    unread
                                        ? 'border-[var(--teal)] bg-[var(--surface)]'
                                        : 'border-[var(--border)] bg-[var(--surface-alt)] shadow-[0_2px_0_0_var(--border)]',
                                    busyId === item.id && 'opacity-60'
                                )}
                            >
                                {action ? (
                                    <button
                                        type="button"
                                        onClick={() => open(item)}
                                        className="flex min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
                                        aria-label={`${item.title}${unread ? ` — ${t('notifications.unread')}` : ''}`}
                                    >
                                        {content}
                                    </button>
                                ) : (
                                    <div className="flex min-w-0 flex-1">{content}</div>
                                )}

                                <div className="flex shrink-0 items-center gap-1">
                                    {unread ? (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            iconOnly
                                            aria-label={`${t('notifications.markRead')}: ${item.title}`}
                                            disabled={busyId === item.id}
                                            onClick={() => markRead(item.id)}
                                        >
                                            <Check size={16} aria-hidden="true" />
                                        </Button>
                                    ) : null}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        iconOnly
                                        aria-label={`${t('notifications.deleteOne')}: ${item.title}`}
                                        disabled={busyId === item.id}
                                        onClick={() => remove(item.id)}
                                    >
                                        <Trash2 size={15} aria-hidden="true" />
                                    </Button>
                                </div>
                            </Card>
                        );
                    })}
                </ul>

                {hasMore ? (
                    <div className="mt-2 flex justify-center">
                        <Button size="sm" variant="ghost" disabled={loadingMore} onClick={loadMore}>
                            {t('notifications.loadMore', {
                                shown: loadedCount,
                                total: totalElements,
                            })}
                        </Button>
                    </div>
                ) : null}
            </AsyncBoundary>
        </div>
    );
}
