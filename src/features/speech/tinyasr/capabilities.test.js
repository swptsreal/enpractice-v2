import { describe, expect, it } from 'vitest';
import {
    clearSessionFallback,
    detectTinyAsrSupport,
    hasSessionFallbackFlag,
    markSessionFallback,
    supportsWasmSimd,
} from './capabilities';

function makeStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
    };
}

function fullBrowserEnv() {
    return {
        env: {
            VITE_TINYASR_ENABLED: 'true',
            VITE_TINYASR_BASE_URL: 'https://assets.example.com/tinyasr/v1/',
        },
        win: {
            Worker: function FakeWorker() {},
            AudioContext: function FakeAudioContext() {},
            AudioWorkletNode: function FakeWorklet() {},
            DecompressionStream: function FakeDecompression() {},
        },
        nav: {
            mediaDevices: { getUserMedia: async () => ({}) },
            deviceMemory: 4,
        },
        wasm: { validate: () => true },
        storage: makeStorage(),
    };
}

describe('TinyASR capabilities', () => {
    it('returns supported with normalised baseUrl when all browser capabilities exist', () => {
        const result = detectTinyAsrSupport(fullBrowserEnv());
        expect(result).toEqual({
            supported: true,
            reason: null,
            baseUrl: 'https://assets.example.com/tinyasr/v1',
        });
    });

    it('falls back when VITE_TINYASR_BASE_URL is missing or VITE_TINYASR_ENABLED is false', () => {
        const base = fullBrowserEnv();
        expect(
            detectTinyAsrSupport({ ...base, env: { VITE_TINYASR_ENABLED: 'true', VITE_TINYASR_BASE_URL: '' } })
        ).toMatchObject({ supported: false, reason: 'DISABLED_OR_UNCONFIGURED' });

        expect(
            detectTinyAsrSupport({
                ...base,
                env: { VITE_TINYASR_ENABLED: 'false', VITE_TINYASR_BASE_URL: 'https://assets.example.com' },
            })
        ).toMatchObject({ supported: false, reason: 'DISABLED_OR_UNCONFIGURED' });
    });

    it('respects the per-session fallback flag and allows clearing it', () => {
        const base = fullBrowserEnv();
        expect(hasSessionFallbackFlag(base.storage)).toBe(false);

        markSessionFallback('download_timeout', base.storage);
        expect(hasSessionFallbackFlag(base.storage)).toBe(true);
        expect(detectTinyAsrSupport(base)).toMatchObject({
            supported: false,
            reason: 'SESSION_FALLBACK',
        });

        clearSessionFallback(base.storage);
        expect(hasSessionFallbackFlag(base.storage)).toBe(false);
        expect(detectTinyAsrSupport(base)).toMatchObject({ supported: true });
    });

    it('detects missing AudioWorklet, DecompressionStream, low deviceMemory, or missing WASM SIMD', () => {
        const base = fullBrowserEnv();

        expect(
            detectTinyAsrSupport({ ...base, win: { ...base.win, AudioWorkletNode: undefined } })
        ).toMatchObject({ supported: false, reason: 'NO_AUDIO_WORKLET' });

        expect(
            detectTinyAsrSupport({ ...base, win: { ...base.win, DecompressionStream: undefined } })
        ).toMatchObject({ supported: false, reason: 'NO_DECOMPRESSION_STREAM' });

        expect(
            detectTinyAsrSupport({ ...base, nav: { ...base.nav, deviceMemory: 1 } })
        ).toMatchObject({ supported: false, reason: 'LOW_MEMORY' });

        expect(
            detectTinyAsrSupport({ ...base, wasm: { validate: () => false } })
        ).toMatchObject({ supported: false, reason: 'NO_WASM_SIMD' });
    });

    it('supportsWasmSimd safely handles missing or throwing WebAssembly.validate', () => {
        expect(supportsWasmSimd(null)).toBe(false);
        expect(
            supportsWasmSimd({
                validate: () => {
                    throw new Error('boom');
                },
            })
        ).toBe(false);
        expect(supportsWasmSimd({ validate: () => true })).toBe(true);
        /* Verify our embedded SIMD128 probe bytecode actually validates against real WebAssembly. */
        expect(supportsWasmSimd(WebAssembly)).toBe(true);
    });
});
