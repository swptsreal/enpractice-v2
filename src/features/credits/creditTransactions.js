export function formatCreditNumber(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '0';
    return new Intl.NumberFormat().format(n);
}

/**
 * Static lookup tables for every credit enum returned by `en-practice-be`.
 * Kept static so `scripts/i18n-audit.mjs` verifies every key exists in both locales
 * without relying on inline `defaultValue` fallbacks.
 */
export const CREDIT_ACTION_LABEL_KEYS = Object.freeze({
    AI_CHAT: 'credits.action.AI_CHAT',
    AI_EXPLAIN: 'credits.action.AI_EXPLAIN',
    VOCABULARY_TEST_GENERATE: 'credits.action.VOCABULARY_TEST_GENERATE',
    VOCABULARY_READING_GENERATE: 'credits.action.VOCABULARY_READING_GENERATE',
    IELTS_START: 'credits.action.IELTS_START',
    WRITING_START: 'credits.action.WRITING_START',
    WRITING_PRACTICE_START: 'credits.action.WRITING_PRACTICE_START',
    WRITING_PRACTICE_GENERATE: 'credits.action.WRITING_PRACTICE_GENERATE',
    SPEAKING_START: 'credits.action.SPEAKING_START',
});

export const CREDIT_SOURCE_LABEL_KEYS = Object.freeze({
    PURCHASE: 'credits.source.PURCHASE',
    REWARD: 'credits.source.REWARD',
    MEMBERSHIP: 'credits.source.MEMBERSHIP',
    CREDIT_PACK: 'credits.source.CREDIT_PACK',
    ADMIN_GRANT: 'credits.source.ADMIN_GRANT',
    ADMIN_ADJUSTMENT: 'credits.source.ADMIN_ADJUSTMENT',
    LAUNCH_GRANT: 'credits.source.LAUNCH_GRANT',
    REFUND: 'credits.source.REFUND',
});

export const CREDIT_TX_TYPE_LABEL_KEYS = Object.freeze({
    GRANT: 'credits.txType.GRANT',
    RESERVE: 'credits.txType.RESERVE',
    CAPTURE: 'credits.txType.CAPTURE',
    RELEASE: 'credits.txType.RELEASE',
    SPEND: 'credits.txType.SPEND',
    REFUND: 'credits.txType.REFUND',
    EXPIRE: 'credits.txType.EXPIRE',
    ADJUSTMENT: 'credits.txType.ADJUSTMENT',
    OBSERVATION: 'credits.txType.OBSERVATION',
});

export function resolveCreditTransactionLabel(tx, t) {
    const type = tx?.transactionType;
    if (type === 'RELEASE' || type === 'REFUND' || type === 'EXPIRE') {
        return t(CREDIT_TX_TYPE_LABEL_KEYS[type]);
    }
    if (tx?.actionCode && CREDIT_ACTION_LABEL_KEYS[tx.actionCode]) {
        return t(CREDIT_ACTION_LABEL_KEYS[tx.actionCode]);
    }
    if (tx?.sourceType && CREDIT_SOURCE_LABEL_KEYS[tx.sourceType]) {
        return t(CREDIT_SOURCE_LABEL_KEYS[tx.sourceType]);
    }
    if (type && CREDIT_TX_TYPE_LABEL_KEYS[type]) {
        return t(CREDIT_TX_TYPE_LABEL_KEYS[type]);
    }
    return tx?.actionCode ?? tx?.sourceType ?? type ?? '—';
}

export function formatCreditTransactionAmount(tx) {
    const raw = Number(tx?.amount ?? 0);
    if (!Number.isFinite(raw) || raw === 0) {
        return { text: '0', positive: false };
    }
    if (raw > 0) {
        return { text: `+${formatCreditNumber(raw)}`, positive: true };
    }
    return { text: `−${formatCreditNumber(Math.abs(raw))}`, positive: false };
}

const TYPE_VIEW = {
    GRANT: { tone: 'positive', sign: '+', iconKey: 'gift' },
    SPEND: { tone: 'negative', sign: '-', iconKey: 'coins' },
    CAPTURE: { tone: 'negative', sign: '-', iconKey: 'coins' },
    RESERVE: { tone: 'warning', sign: '-', iconKey: 'lock' },
    RELEASE: { tone: 'positive', sign: '+', iconKey: 'rotate' },
    OBSERVATION: { tone: 'neutral', sign: null, iconKey: 'eye' },
};

export function getCreditTransactionView(transaction) {
    const type = transaction?.transactionType || 'UNKNOWN';
    const config = TYPE_VIEW[type];
    const amount = Math.abs(Number(transaction?.amount || 0));
    if (!config) {
        return {
            tone: 'neutral',
            iconKey: 'receipt',
            labelKey: 'credits.transactions.types.UNKNOWN',
            displayAmount: String(amount),
        };
    }
    return {
        tone: config.tone,
        iconKey: config.iconKey,
        labelKey: `credits.transactions.types.${type}`,
        displayAmount: config.sign ? `${config.sign}${amount}` : null,
    };
}

export function normalizeCreditTransactionPage(data, fallbackPage = 0) {
    const items = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.content)
          ? data.content
          : [];

    return {
        items,
        pageNumber: Number(data?.page ?? data?.pageNumber ?? fallbackPage),
        pageSize: Number(data?.size ?? data?.pageSize ?? 20),
        totalElements: Number(data?.totalElements || 0),
        totalPages: Number(data?.totalPages || 0),
    };
}
