import {
    TINYASR_ASSETS,
    TINYASR_CACHE_NAME,
    TINYASR_TOTAL_APPROX_BYTES,
    assetUrl,
} from './constants';

/**
 * Unpacks gzipped bytes (`0x1f 0x8b`) via the browser's native `DecompressionStream`.
 * Passes plain buffers through untouched (e.g. if CDN already transparently decoded gzip).
 */
export async function gunzipBuffer(buffer) {
    const view = new Uint8Array(buffer, 0, Math.min(2, buffer.byteLength));
    if (view.length < 2 || view[0] !== 0x1f || view[1] !== 0x8b) {
        return buffer;
    }
    const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
}

async function openCache() {
    if (typeof caches === 'undefined') return null;
    try {
        return await caches.open(TINYASR_CACHE_NAME);
    } catch {
        return null;
    }
}

/**
 * Checks whether all mandatory voice assets are already present in Cache API.
 * Used to avoid flashing the download popup on repeat visits.
 */
export async function isTinyAsrBundleCached(baseUrl) {
    const cache = await openCache();
    if (!cache || !baseUrl) return false;
    try {
        const [wasmRelaxed, wasmPlain, vad, en, vi, lid] = await Promise.all([
            cache.match(assetUrl(baseUrl, TINYASR_ASSETS.wasmRelaxed.file)),
            cache.match(assetUrl(baseUrl, TINYASR_ASSETS.wasmPlain.file)),
            cache.match(assetUrl(baseUrl, TINYASR_ASSETS.vad.file)),
            cache.match(assetUrl(baseUrl, TINYASR_ASSETS.en.file)),
            cache.match(assetUrl(baseUrl, TINYASR_ASSETS.vi.file)),
            cache.match(assetUrl(baseUrl, TINYASR_ASSETS.lid.file)),
        ]);
        return Boolean((wasmRelaxed || wasmPlain) && vad && en && vi && lid);
    } catch {
        return false;
    }
}

async function fetchWithProgress(url, { cache, fallbackBytes, onBytes }) {
    if (cache) {
        const cached = await cache.match(url);
        if (cached) {
            const buf = await cached.arrayBuffer();
            onBytes?.(buf.byteLength, buf.byteLength);
            return buf;
        }
    }

    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) {
        throw new Error(`TinyASR asset fetch failed (${res.status}): ${url}`);
    }

    const headerLen = Number(res.headers.get('content-length') || 0);
    const expected = headerLen > 0 ? headerLen : fallbackBytes;

    let buf;
    if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        const chunks = [];
        let received = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.byteLength;
            onBytes?.(received, Math.max(expected, received));
        }
        buf = await new Blob(chunks).arrayBuffer();
    } else {
        buf = await res.arrayBuffer();
        onBytes?.(buf.byteLength, buf.byteLength);
    }

    if (cache) {
        try {
            const contentType = res.headers.get('content-type') || 'application/octet-stream';
            await cache.put(url, new Response(buf.slice(0), { headers: { 'Content-Type': contentType } }));
        } catch {
            /* Quota exceeded or opaque storage error — continue using in-memory buffer. */
        }
    }

    return buf;
}

async function fetchWasmBinary(baseUrl, cache, onBytes) {
    const relaxedUrl = assetUrl(baseUrl, TINYASR_ASSETS.wasmRelaxed.file);
    try {
        const relaxedBuf = await fetchWithProgress(relaxedUrl, {
            cache,
            fallbackBytes: TINYASR_ASSETS.wasmRelaxed.approxBytes,
            onBytes,
        });
        if (typeof WebAssembly !== 'undefined' && WebAssembly.validate(relaxedBuf)) {
            return relaxedBuf;
        }
    } catch {
        /* Relaxed-SIMD binary unavailable or invalid on this CPU — fall back to plain SIMD128. */
    }

    const plainUrl = assetUrl(baseUrl, TINYASR_ASSETS.wasmPlain.file);
    const plainBuf = await fetchWithProgress(plainUrl, {
        cache,
        fallbackBytes: TINYASR_ASSETS.wasmPlain.approxBytes,
        onBytes,
    });
    if (typeof WebAssembly !== 'undefined' && !WebAssembly.validate(plainBuf)) {
        throw new Error('TinyASR WASM validation failed on this browser');
    }
    return plainBuf;
}

/**
 * Downloads (or reads from Cache API) and decompresses the full mandatory TinyASR bundle
 * (`tinyasr.wasm`, `silero_vad.onnx.gz`, `en-ru-uk.tzf.gz`, `vi.tzf.gz`, `tinylid.bin.gz`).
 *
 * Download is intentionally non-cancellable so multiple mounts share one clean transfer.
 */
export async function loadTinyAsrBundle(baseUrl, onProgress) {
    if (!baseUrl) throw new Error('Missing VITE_TINYASR_BASE_URL');
    const cache = await openCache();

    const progressMap = {
        wasm: { loaded: 0, total: TINYASR_ASSETS.wasmPlain.approxBytes },
        vad: { loaded: 0, total: TINYASR_ASSETS.vad.approxBytes },
        en: { loaded: 0, total: TINYASR_ASSETS.en.approxBytes },
        vi: { loaded: 0, total: TINYASR_ASSETS.vi.approxBytes },
        lid: { loaded: 0, total: TINYASR_ASSETS.lid.approxBytes },
    };

    const emit = (phase) => {
        let loadedBytes = 0;
        let totalBytes = 0;
        for (const entry of Object.values(progressMap)) {
            loadedBytes += entry.loaded;
            totalBytes += entry.total;
        }
        const safeTotal = Math.max(totalBytes, TINYASR_TOTAL_APPROX_BYTES, 1);
        const percent = Math.min(100, Math.round((loadedBytes / safeTotal) * 100));
        onProgress?.({
            phase,
            loadedBytes,
            totalBytes: safeTotal,
            downloadedMb: Number((loadedBytes / 1_048_576).toFixed(1)),
            totalMb: Number((safeTotal / 1_048_576).toFixed(1)),
            percent,
        });
    };

    const track = (key) => (loaded, total) => {
        progressMap[key].loaded = loaded;
        if (total > 0) progressMap[key].total = total;
        emit('downloading');
    };

    emit('downloading');

    const wasm = await fetchWasmBinary(baseUrl, cache, track('wasm'));
    const [vadRaw, lidRaw, enRaw, viRaw] = await Promise.all([
        fetchWithProgress(assetUrl(baseUrl, TINYASR_ASSETS.vad.file), {
            cache,
            fallbackBytes: TINYASR_ASSETS.vad.approxBytes,
            onBytes: track('vad'),
        }),
        fetchWithProgress(assetUrl(baseUrl, TINYASR_ASSETS.lid.file), {
            cache,
            fallbackBytes: TINYASR_ASSETS.lid.approxBytes,
            onBytes: track('lid'),
        }),
        fetchWithProgress(assetUrl(baseUrl, TINYASR_ASSETS.en.file), {
            cache,
            fallbackBytes: TINYASR_ASSETS.en.approxBytes,
            onBytes: track('en'),
        }),
        fetchWithProgress(assetUrl(baseUrl, TINYASR_ASSETS.vi.file), {
            cache,
            fallbackBytes: TINYASR_ASSETS.vi.approxBytes,
            onBytes: track('vi'),
        }),
    ]);

    emit('unpacking');

    const [vad, lidModel, enModel, viModel] = await Promise.all([
        gunzipBuffer(vadRaw),
        gunzipBuffer(lidRaw),
        gunzipBuffer(enRaw),
        gunzipBuffer(viRaw),
    ]);

    return { wasm, vad, lidModel, enModel, viModel };
}
