import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gunzipBuffer, isTinyAsrBundleCached, loadTinyAsrBundle } from './modelCache';

function createMemoryCacheStorage() {
    const stores = new Map();
    return {
        open: async (name) => {
            if (!stores.has(name)) stores.set(name, new Map());
            const map = stores.get(name);
            return {
                match: async (url) => {
                    const entry = map.get(url);
                    return entry ? entry.clone() : undefined;
                },
                put: async (url, response) => {
                    map.set(url, response.clone());
                },
            };
        },
    };
}

describe('TinyASR modelCache', () => {
    const originalCaches = globalThis.caches;
    const originalFetch = globalThis.fetch;
    const originalWasmValidate = WebAssembly.validate;

    beforeEach(() => {
        globalThis.caches = createMemoryCacheStorage();
        WebAssembly.validate = vi.fn(() => true);
    });

    afterEach(() => {
        globalThis.caches = originalCaches;
        globalThis.fetch = originalFetch;
        WebAssembly.validate = originalWasmValidate;
        vi.restoreAllMocks();
    });

    it('gunzipBuffer passes non-gzip buffers through unchanged', async () => {
        const plain = new Uint8Array([0x00, 0x61, 0x73, 0x6d]).buffer;
        const result = await gunzipBuffer(plain);
        expect(new Uint8Array(result)).toEqual(new Uint8Array([0x00, 0x61, 0x73, 0x6d]));
    });

    it('downloads all assets once, reports progress, caches them, and hits cache on second load', async () => {
        const payload = new Uint8Array([1, 2, 3, 4]);
        const fetchMock = vi.fn(async () => new Response(payload, { status: 200 }));
        globalThis.fetch = fetchMock;

        const baseUrl = 'https://cdn.example.com/tinyasr/v1';
        expect(await isTinyAsrBundleCached(baseUrl)).toBe(false);

        const updates = [];
        const first = await loadTinyAsrBundle(baseUrl, (info) => updates.push(info));
        expect(first.wasm.byteLength).toBe(4);
        expect(first.vad.byteLength).toBe(4);
        expect(first.enModel.byteLength).toBe(4);
        expect(first.viModel.byteLength).toBe(4);
        expect(first.lidModel.byteLength).toBe(4);
        expect(updates.some((u) => u.phase === 'downloading')).toBe(true);
        expect(updates.some((u) => u.phase === 'unpacking')).toBe(true);
        expect(fetchMock).toHaveBeenCalledTimes(5);

        expect(await isTinyAsrBundleCached(baseUrl)).toBe(true);

        fetchMock.mockClear();
        const second = await loadTinyAsrBundle(baseUrl);
        expect(fetchMock).not.toHaveBeenCalled();
        expect(second.enModel.byteLength).toBe(4);
    });

    it('falls back to plain tinyasr.wasm when tinyasr-relaxed.wasm fails to fetch', async () => {
        const payload = new Uint8Array([9, 8, 7, 6]);
        const fetchMock = vi.fn(async (url) => {
            if (String(url).endsWith('tinyasr-relaxed.wasm')) {
                return new Response('not found', { status: 404 });
            }
            return new Response(payload, { status: 200 });
        });
        globalThis.fetch = fetchMock;

        const bundle = await loadTinyAsrBundle('https://cdn.example.com/tinyasr/v1');
        expect(bundle.wasm.byteLength).toBe(4);
        expect(fetchMock).toHaveBeenCalledWith(
            'https://cdn.example.com/tinyasr/v1/tinyasr.wasm',
            expect.objectContaining({ mode: 'cors', credentials: 'omit' })
        );
    });
});
