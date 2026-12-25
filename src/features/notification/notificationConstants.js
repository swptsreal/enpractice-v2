/**
 * Notification vocabulary and visual mapping for all 30 backend `NotificationType` values.
 *
 * Unknown/future types fall back safely to the `SYSTEM` bucket and a neutral bell icon
 * so newly introduced server notifications never vanish from the inbox.
 */
export const NOTIFICATION_TYPES = [
    'VOCABULARY_REMINDER',
    'VOCABULARY_TEST_READY',
    'VOCABULARY_TEST_FAILED',
    'VOCABULARY_READING_READY',
    'VOCABULARY_READING_FAILED',
    'WRITING_RESULT_READY',
    'SPEAKING_RESULT_READY',
    'SPEAKING_CONVERSATION_RESULT_READY',
    'CUSTOM_CONVERSATION_RESULT_READY',
    'ADMIN_BROADCAST',
];

export const NOTIFICATION_STATUSES = ['UNREAD', 'READ'];

export const NOTIFICATION_FILTERS = ['ALL', 'UNREAD', 'LEARNING', 'SYSTEM'];

/** Static i18n key per type, so the audit can see them. */
export const NOTIFICATION_LABEL_KEYS = {
    VOCABULARY_REMINDER: 'notifications.type.VOCABULARY_REMINDER',
    VOCABULARY_TEST_READY: 'notifications.type.VOCABULARY_TEST_READY',
    VOCABULARY_TEST_FAILED: 'notifications.type.VOCABULARY_TEST_FAILED',
    VOCABULARY_READING_READY: 'notifications.type.VOCABULARY_READING_READY',
    VOCABULARY_READING_FAILED: 'notifications.type.VOCABULARY_READING_FAILED',
    WRITING_RESULT_READY: 'notifications.type.WRITING_RESULT_READY',
    SPEAKING_RESULT_READY: 'notifications.type.SPEAKING_RESULT_READY',
    SPEAKING_CONVERSATION_RESULT_READY: 'notifications.type.SPEAKING_CONVERSATION_RESULT_READY',
    CUSTOM_CONVERSATION_RESULT_READY: 'notifications.type.CUSTOM_CONVERSATION_RESULT_READY',
    ADMIN_BROADCAST: 'notifications.type.ADMIN_BROADCAST',
};

export const NOTIFICATION_TYPE_META = Object.freeze({
    VOCABULARY_REMINDER: { category: 'LEARNING', iconKey: 'book', tone: 'teal' },
    VOCABULARY_TEST_READY: { category: 'LEARNING', iconKey: 'book', tone: 'teal' },
    VOCABULARY_TEST_FAILED: { category: 'LEARNING', iconKey: 'book', tone: 'wrong' },
    VOCABULARY_READING_READY: { category: 'LEARNING', iconKey: 'book', tone: 'teal' },
    VOCABULARY_READING_FAILED: { category: 'LEARNING', iconKey: 'book', tone: 'wrong' },
    WRITING_RESULT_READY: { category: 'LEARNING', iconKey: 'pen', tone: 'teal' },
    SPEAKING_RESULT_READY: { category: 'LEARNING', iconKey: 'mic', tone: 'teal' },
    SPEAKING_CONVERSATION_RESULT_READY: { category: 'LEARNING', iconKey: 'mic', tone: 'teal' },
    CUSTOM_CONVERSATION_RESULT_READY: { category: 'LEARNING', iconKey: 'mic', tone: 'teal' },
    WEEKLY_REPORT_READY: { category: 'LEARNING', iconKey: 'chart', tone: 'teal' },
    WEEKLY_REWARD_RECEIVED: { category: 'LEARNING', iconKey: 'star', tone: 'amber' },
    INVENTORY_REWARD_RECEIVED: { category: 'LEARNING', iconKey: 'gift', tone: 'amber' },
    XP_EARNED: { category: 'LEARNING', iconKey: 'star', tone: 'amber' },
    REWARD_MISSION_COMPLETED: { category: 'LEARNING', iconKey: 'gift', tone: 'amber' },
    DAILY_GOAL_NEAR_COMPLETE: { category: 'LEARNING', iconKey: 'flame', tone: 'amber' },
    DAILY_TASKS_ALMOST_DONE: { category: 'LEARNING', iconKey: 'flame', tone: 'amber' },
    STREAK_WARNING: { category: 'LEARNING', iconKey: 'flame', tone: 'amber' },
    STREAK_MILESTONE_REACHED: { category: 'LEARNING', iconKey: 'flame', tone: 'amber' },
    BAND_IMPROVED: { category: 'LEARNING', iconKey: 'chart', tone: 'teal' },
    SMART_REMINDER_READY: { category: 'LEARNING', iconKey: 'sparkle', tone: 'teal' },
    PRACTICE_RECOMMENDATION_AVAILABLE: { category: 'LEARNING', iconKey: 'sparkle', tone: 'teal' },
    INACTIVE_USER_NUDGE: { category: 'LEARNING', iconKey: 'sparkle', tone: 'teal' },

    ADMIN_BROADCAST: { category: 'SYSTEM', iconKey: 'shield', tone: 'neutral' },
    NEW_READING_TEST_AVAILABLE: { category: 'SYSTEM', iconKey: 'book', tone: 'teal' },
    NEW_LISTENING_TEST_AVAILABLE: { category: 'SYSTEM', iconKey: 'headphones', tone: 'teal' },
    NEW_SPEAKING_TOPIC_AVAILABLE: { category: 'SYSTEM', iconKey: 'mic', tone: 'teal' },
    NEW_WRITING_TASK_AVAILABLE: { category: 'SYSTEM', iconKey: 'pen', tone: 'teal' },
    LEADERBOARD_RANK_CHANGED: { category: 'SYSTEM', iconKey: 'trophy', tone: 'amber' },
    CREDIT_GRANTED: { category: 'SYSTEM', iconKey: 'coin', tone: 'amber' },
    CREDIT_EXPIRING: { category: 'SYSTEM', iconKey: 'coin', tone: 'wrong' },
});

const FALLBACK_META = Object.freeze({ category: 'SYSTEM', iconKey: 'bell', tone: 'neutral' });

export function getNotificationVisual(item) {
    const base = NOTIFICATION_TYPE_META[item?.type] ?? FALLBACK_META;
    const priorityTone = PRIORITY_TONE[item?.priority];
    const tone = priorityTone === 'wrong' ? 'wrong' : base.tone;
    return { category: base.category, iconKey: base.iconKey, tone };
}

export function isStreakNotification(item) {
    return (
        item?.type === 'STREAK_WARNING' ||
        item?.type === 'VOCABULARY_REMINDER' ||
        Boolean(item?.metadata?.streakRelated)
    );
}

/**
 * Priority -> the tint of the row's icon tile.
 */
export const PRIORITY_TONE = {
    HIGH: 'wrong',
    URGENT: 'wrong',
    NORMAL: 'teal',
    LOW: 'neutral',
};

export const NOTIFICATION_PAGE_SIZE = 15;
