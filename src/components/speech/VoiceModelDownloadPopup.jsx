import { useTranslation } from 'react-i18next';
import { Mic } from 'lucide-react';
import { Button } from '../ui/Button';
import { ProgressBar } from '../ui/Primitives';

/**
 * Compact, non-blocking floating popup shown during the mandatory first-run download of
 * TinyASR WASM voice models (~71 MB, cached once in Cache API).
 *
 * By design, this popup ONLY offers a "Hide" (`Ẩn`) action — never Cancel — so the download
 * finishes cleanly in the background while the learner keeps typing normally.
 */
export function VoiceModelDownloadPopup({
    visible,
    progress = 0,
    downloadedMb = 0,
    totalMb = 71,
    phase = 'downloading',
    onHide,
}) {
    const { t } = useTranslation();

    if (!visible) return null;

    const pct = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
    const isInitializing = phase === 'unpacking' || phase === 'loading';

    return (
        <aside
            role="status"
            aria-live="polite"
            aria-label={t('voiceModel.title')}
            className="fixed right-3 left-3 bottom-[calc(var(--shell-tabbar)+84px)] z-50 rounded-[var(--r-card)] border-2 border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3.5 shadow-[0_6px_0_-2px_var(--border),0_16px_32px_-18px_rgb(20_35_43/0.38)] sm:left-auto sm:right-4 sm:bottom-[84px] sm:w-[360px]"
        >
            <div className="flex items-start gap-3">
                <span
                    aria-hidden="true"
                    className="grid size-10 shrink-0 place-items-center rounded-[var(--r-control)] bg-[var(--teal-soft)] text-[var(--teal)]"
                >
                    <Mic size={18} />
                </span>
                <div className="min-w-0 flex-1">
                    <strong className="t-label block text-[var(--ink)]">{t('voiceModel.title')}</strong>
                    <span className="t-micro muted block">
                        {isInitializing ? t('voiceModel.initializing') : t('voiceModel.description')}
                    </span>
                </div>
                <Button size="sm" variant="ghost" onClick={onHide} className="shrink-0">
                    {t('voiceModel.hide')}
                </Button>
            </div>

            <div className="mt-2.5 flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                    <span className="font-mono tabular-nums">
                        {t('voiceModel.sizeProgress', {
                            loaded: Number(downloadedMb).toFixed(1),
                            total: Number(totalMb).toFixed(1),
                        })}
                    </span>
                    <span className="font-mono tabular-nums">{pct}%</span>
                </div>
                <ProgressBar value={pct} thin label={t('voiceModel.progressAria', { percent: pct })} />
            </div>
        </aside>
    );
}

export default VoiceModelDownloadPopup;
