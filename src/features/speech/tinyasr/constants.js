/**
 * Asset definitions for on-device TinyASR WASM (`dkaraush/tinyasr` + `TelegramMessenger/TinyASR`).
 *
 * The 6 official files live under `VITE_TINYASR_BASE_URL` (Cloudflare R2) and are cached once in
 * the browser's Cache API (`enpractice-tinyasr-v1`).
 */
export const TINYASR_CACHE_NAME = 'enpractice-tinyasr-v1';
export const TINYASR_FALLBACK_SESSION_KEY = 'enpractice.tinyasr.fallback.v1';

export const TINYASR_ASSETS = Object.freeze({
    wasmPlain: { file: 'tinyasr.wasm', approxBytes: 720_000, gzipped: false },
    wasmRelaxed: { file: 'tinyasr-relaxed.wasm', approxBytes: 720_000, gzipped: false },
    vad: { file: 'silero_vad.onnx.gz', approxBytes: 1_936_861, gzipped: true },
    en: { file: 'en-ru-uk.tzf.gz', modelKey: 'en-ru-uk.tzf', approxBytes: 33_400_935, gzipped: true },
    vi: { file: 'vi.tzf.gz', modelKey: 'vi.tzf', approxBytes: 34_192_838, gzipped: true },
    lid: { file: 'tinylid.bin.gz', approxBytes: 3_877_996, gzipped: true },
});

export const TINYASR_TOTAL_APPROX_BYTES =
    TINYASR_ASSETS.wasmPlain.approxBytes +
    TINYASR_ASSETS.vad.approxBytes +
    TINYASR_ASSETS.en.approxBytes +
    TINYASR_ASSETS.vi.approxBytes +
    TINYASR_ASSETS.lid.approxBytes;

export function resolveTinyAsrBaseUrl(env = import.meta.env) {
    const raw = String(env?.VITE_TINYASR_BASE_URL ?? '').trim();
    return raw ? raw.replace(/\/+$/, '') : '';
}

export function isTinyAsrEnabledFlag(env = import.meta.env) {
    const flag = String(env?.VITE_TINYASR_ENABLED ?? 'true').trim().toLowerCase();
    if (flag === 'false' || flag === '0' || flag === 'off') return false;
    return Boolean(resolveTinyAsrBaseUrl(env));
}

export function assetUrl(baseUrl, file) {
    return `${String(baseUrl).replace(/\/+$/, '')}/${file}`;
}
