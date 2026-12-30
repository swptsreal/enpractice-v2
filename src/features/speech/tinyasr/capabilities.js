import {
    TINYASR_FALLBACK_SESSION_KEY,
    isTinyAsrEnabledFlag,
    resolveTinyAsrBaseUrl,
} from './constants';

/**
 * Minimal valid WebAssembly module containing a SIMD128 `v128.const` instruction.
 * Used to feature-detect SIMD128 support cleanly without throwing at runtime.
 */
const WASM_SIMD_PROBE = new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
    0x01, 0x05, 0x01, 0x60, 0x00, 0x01, 0x7b,
    0x03, 0x02, 0x01, 0x00,
    0x0a, 0x16, 0x01, 0x14, 0x00, 0xfd, 0x0c,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x0b,
]);

export function supportsWasmSimd(wasm = typeof WebAssembly !== 'undefined' ? WebAssembly : null) {
    if (!wasm || typeof wasm.validate !== 'function') return false;
    try {
        return wasm.validate(WASM_SIMD_PROBE);
    } catch {
        return false;
    }
}

export function hasSessionFallbackFlag(storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null) {
    if (!storage) return false;
    try {
        return storage.getItem(TINYASR_FALLBACK_SESSION_KEY) === '1';
    } catch {
        return false;
    }
}

export function markSessionFallback(reason = 'failed', storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null) {
    if (!storage) return;
    try {
        storage.setItem(TINYASR_FALLBACK_SESSION_KEY, '1');
        if (reason) storage.setItem(`${TINYASR_FALLBACK_SESSION_KEY}.reason`, String(reason));
    } catch {
        /* Private browsing or restricted storage: ignore safely. */
    }
}

export function clearSessionFallback(storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null) {
    if (!storage) return;
    try {
        storage.removeItem(TINYASR_FALLBACK_SESSION_KEY);
        storage.removeItem(`${TINYASR_FALLBACK_SESSION_KEY}.reason`);
    } catch {
        /* Ignore storage errors. */
    }
}

/**
 * Determines whether this browser & runtime environment can run TinyASR WASM cleanly.
 * Any missing capability routes the caller straight to the server-STT fallback.
 */
export function detectTinyAsrSupport({
    env = import.meta.env,
    win = typeof window !== 'undefined' ? window : null,
    nav = typeof navigator !== 'undefined' ? navigator : null,
    wasm = typeof WebAssembly !== 'undefined' ? WebAssembly : null,
    storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null,
} = {}) {
    if (!isTinyAsrEnabledFlag(env)) {
        return { supported: false, reason: 'DISABLED_OR_UNCONFIGURED', baseUrl: '' };
    }
    if (hasSessionFallbackFlag(storage)) {
        return { supported: false, reason: 'SESSION_FALLBACK', baseUrl: '' };
    }
    if (!win || !nav) {
        return { supported: false, reason: 'NO_BROWSER', baseUrl: '' };
    }
    if (!nav.mediaDevices?.getUserMedia) {
        return { supported: false, reason: 'NO_MIC_API', baseUrl: '' };
    }
    if (typeof win.Worker === 'undefined') {
        return { supported: false, reason: 'NO_WORKER', baseUrl: '' };
    }
    const AudioCtx = win.AudioContext || win.webkitAudioContext;
    if (!AudioCtx || typeof win.AudioWorkletNode === 'undefined') {
        return { supported: false, reason: 'NO_AUDIO_WORKLET', baseUrl: '' };
    }
    if (typeof win.DecompressionStream === 'undefined') {
        return { supported: false, reason: 'NO_DECOMPRESSION_STREAM', baseUrl: '' };
    }
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 2) {
        return { supported: false, reason: 'LOW_MEMORY', baseUrl: '' };
    }
    if (!supportsWasmSimd(wasm)) {
        return { supported: false, reason: 'NO_WASM_SIMD', baseUrl: '' };
    }

    return { supported: true, reason: null, baseUrl: resolveTinyAsrBaseUrl(env) };
}
