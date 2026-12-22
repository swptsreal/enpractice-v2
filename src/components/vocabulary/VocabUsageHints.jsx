import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { RowBox } from '../ui/Card';
import { Chip } from '../ui/Primitives';
import { isWordUsedInText } from '../../features/vocabulary/useVocabCurriculum';

/**
 * Compact "Thử dùng từ vừa học" strip for Writing (22) and Speaking (25).
 *
 * - `variant="panel"` fits inside the Writing prompt pane (separated by a top divider).
 * - `variant="strip"` fits inside the Speaking cue card as a flat `RowBox` (zero nested cards).
 * - Renders nothing when the learner has no learned curriculum words yet.
 */
export function VocabUsageHints({ hints = [], text = '', variant = 'panel' }) {
    const { t } = useTranslation();

    const items = useMemo(
        () =>
            (Array.isArray(hints) ? hints : [])
                .filter((h) => h && h.word)
                .map((h) => ({
                    ...h,
                    used: isWordUsedInText(h.word, text),
                })),
        [hints, text]
    );

    if (items.length === 0) return null;

    const usedCount = items.filter((i) => i.used).length;

    const chips = (
        <div className="flex flex-wrap gap-2">
            {items.map((item) => {
                const tooltip = [item.phonetic, item.meaningVi].filter(Boolean).join(' · ');
                return (
                    <Chip
                        key={item.wordId ?? item.word}
                        tone={item.used ? 'correct' : 'teal'}
                        icon={item.used ? Check : null}
                        title={tooltip || undefined}
                        aria-label={
                            item.used
                                ? t('vocabCurriculum.usageHintsUsedAria', { word: item.word })
                                : item.word
                        }
                    >
                        {item.word}
                    </Chip>
                );
            })}
        </div>
    );

    if (variant === 'strip') {
        return (
            <RowBox center wrap className="justify-between gap-2.5">
                <span className="t-micro muted">
                    {t('vocabCurriculum.usageHintsTitle')} ·{' '}
                    <span className="font-mono tabular-nums">
                        {usedCount}/{items.length}
                    </span>
                </span>
                {chips}
            </RowBox>
        );
    }

    return (
        <section className="mt-4 border-t-2 border-[var(--border)] pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="t-label">{t('vocabCurriculum.usageHintsTitle')}</h2>
                <span className="t-micro muted font-mono tabular-nums">
                    {usedCount}/{items.length}
                </span>
            </div>
            <div className="mt-2">{chips}</div>
        </section>
    );
}

export default VocabUsageHints;
