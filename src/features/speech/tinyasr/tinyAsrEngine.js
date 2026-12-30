import { TINYASR_ASSETS, TINYASR_TOTAL_APPROX_BYTES } from './constants';
import { markSessionFallback } from './capabilities';
import { isTinyAsrBundleCached, loadTinyAsrBundle } from './modelCache';

/**
 * Single-thread Web Worker script for `dkaraush/tinyasr` (`tinyasr.wasm`).
 * Matches the official C/WASM ABI from `dkaraush/tinyasr/web/index.html` without requiring
 * `SharedArrayBuffer` / `COOP` / `COEP` headers.
 */
const ASR_WORKER_SRC = `
let MEM, x = null;
const models = {};
/* 0 = library default beam width (4) for better accuracy on Vietnamese diacritics & English terms. */
const BEAM = 0;
let S = 0, M = 0;

const mem = () => new Uint8Array(MEM.buffer);
function str(p) {
    if (!p) return null;
    const m = mem();
    let e = p;
    while (m[e]) e++;
    return new TextDecoder().decode(m.slice(p, e));
}
function put(b) {
    const p = x.tinyasr_alloc(b.length);
    mem().set(b, p);
    return [p, b.length];
}
function cstr(s) { return put(new TextEncoder().encode(s + '\\0')); }
function free([p, n]) { x.tinyasr_dealloc(p, n); }
function withPcm(a, f) {
    const p = x.tinyasr_alloc(a.length * 4);
    new Float32Array(MEM.buffer, p, a.length).set(a);
    try { return f(p); } finally { x.tinyasr_dealloc(p, a.length * 4); }
}

let vad = null;

function loadModel(file, buf) {
    if (models[file]) return;
    const a = put(new Uint8Array(buf));
    const v = put(vad);
    const err = x.tinyasr_alloc(256);
    mem()[err] = 0;
    const m = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 256);
    free(a);
    free(v);
    const e = str(err);
    x.tinyasr_dealloc(err, 256);
    if (!m) throw new Error(e || ('Could not load model: ' + file));
    models[file] = m;
}

function createSession(lang) {
    const l = cstr(lang || '');
    const err = x.tinyasr_alloc(512);
    mem()[err] = 0;
    const p = x.tinyasr_session_new(M, l[0], x.tinyasr_clock(), BEAM, 0, err, 512);
    const e = str(err);
    free(l);
    x.tinyasr_dealloc(err, 512);
    if (!p) throw new Error(e || 'Could not start TinyASR session');
    return p;
}

function stopSession() {
    if (!S) return;
    const raw = str(x.tinyasr_session_finish(S));
    x.tinyasr_session_free(S);
    S = 0;
    postMessage({ type: 'events', ev: raw ? JSON.parse(raw) : [] });
}

onmessage = (ev) => {
    const m = ev.data;
    try {
        if (m.type === 'init') {
            vad = new Uint8Array(m.vad);
            const ex = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), {
                env: { now: () => performance.now() / 1000 },
            }).exports;
            x = ex;
            MEM = ex.memory;
            loadModel(m.enFile, m.enModel);
            loadModel(m.viFile, m.viModel);
            postMessage({ type: 'ready' });
        } else if (m.type === 'start') {
            if (S) { x.tinyasr_session_free(S); S = 0; }
            M = models[m.file];
            if (!M) throw new Error('Model not loaded: ' + m.file);
            S = createSession(m.lang);
        } else if (m.type === 'replay') {
            if (S) { x.tinyasr_session_free(S); S = 0; }
            M = models[m.file];
            if (!M) throw new Error('Model not loaded: ' + m.file);
            S = createSession(m.lang);
            const events = [];
            for (const c of m.chunks) {
                const raw = withPcm(c, (p) => str(x.tinyasr_session_push(S, p, c.length)));
                if (raw) events.push(...JSON.parse(raw));
            }
            postMessage({ type: 'events', reset: true, ev: events });
            if (m.finish) {
                stopSession();
                postMessage({ type: 'stopped' });
            }
        } else if (m.type === 'audio') {
            if (S) {
                const raw = withPcm(m.x, (p) => str(x.tinyasr_session_push(S, p, m.x.length)));
                if (raw) postMessage({ type: 'events', ev: JSON.parse(raw) });
            }
        } else if (m.type === 'stop') {
            stopSession();
            postMessage({ type: 'stopped' });
        } else if (m.type === 'cancel') {
            if (S) { x.tinyasr_session_free(S); S = 0; }
        }
    } catch (err) {
        postMessage({ type: 'error', text: String((err && err.message) || err) });
    }
};
`;

/**
 * Single-thread Web Worker for `tinylid` (spoken EN vs VI language detection).
 */
const LID_WORKER_SRC = `
let MEM, ex = null, h = 0, n = 0;
const mem = () => new Uint8Array(MEM.buffer);
function str(p) {
    if (!p) return null;
    const m = mem();
    let e = p;
    while (m[e]) e++;
    return new TextDecoder().decode(m.slice(p, e));
}

onmessage = (ev) => {
    const m = ev.data;
    try {
        if (m.type === 'init') {
            ex = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), {
                env: { now: () => performance.now() / 1000 },
            }).exports;
            MEM = ex.memory;
            const b = new Uint8Array(m.model);
            const p = ex.tinylid_alloc(b.length);
            mem().set(b, p);
            h = ex.tinylid_load(p, b.length);
            ex.tinylid_dealloc(p, b.length);
            if (!h) throw new Error('Could not load tinylid');
            n = ex.tinylid_num_languages(h);
            const langs = [];
            for (let i = 0; i < n; i++) langs.push(str(ex.tinylid_language(h, i)));
            postMessage({ type: 'ready', langs });
        } else if (m.type === 'predict') {
            const a = ex.tinylid_alloc(m.x.length * 4);
            const o = ex.tinylid_alloc(n * 4);
            new Float32Array(MEM.buffer, a, m.x.length).set(m.x);
            const rc = ex.tinylid_predict(h, a, m.x.length, 16000, 0, o);
            const probs = new Float32Array(MEM.buffer, o, n).slice();
            ex.tinylid_dealloc(a, m.x.length * 4);
            ex.tinylid_dealloc(o, n * 4);
            postMessage({ type: 'probs', id: m.id, probs: rc === 0 ? probs : null });
        }
    } catch (err) {
        postMessage({ type: 'error', text: String((err && err.message) || err) });
    }
};
`;

const WORKLET_SRC = `
class TinyAsrPcmProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.r = sampleRate / 16000;
        this.t = 0;
        this.p = 0;
        this.q = 0;
        this.o = [];
    }
    process(inputs) {
        const c = inputs[0]?.[0];
        if (!c || !c.length) return true;
        const r = this.r;
        const n = c.length;
        const x = new Float32Array(n);
        for (let j = 0; j < n; j++) {
            const a = j > 0 ? c[j - 1] : this.p;
            const b = c[j];
            const d = j + 1 < n ? c[j + 1] : c[j];
            x[j] = r >= 2 ? (a + b + d) / 3 : b;
        }
        let t = this.t;
        while (t < n - 1) {
            const k = Math.floor(t);
            const f = t - k;
            const a = k < 0 ? this.q : x[k];
            this.o.push(a + (x[k + 1] - a) * f);
            t += r;
        }
        this.t = t - n;
        this.p = c[n - 1];
        this.q = x[n - 1];
        if (this.o.length >= 640) {
            const out = Float32Array.from(this.o);
            this.o = [];
            this.port.postMessage(out, [out.buffer]);
        }
        return true;
    }
}
registerProcessor('tinyasr-pcm', TinyAsrPcmProcessor);
`;

const LID_CHECKPOINTS = [
    [1.5, 0.85],
    [3.0, 0.8],
];

const MODEL_BY_LANG = {
    en: TINYASR_ASSETS.en.modelKey,
    vi: TINYASR_ASSETS.vi.modelKey,
};

/** Formats TinyASR word token arrays cleanly into human-readable text. */
export function formatTinyAsrWords(words) {
    if (!Array.isArray(words) || words.length === 0) return '';
    return words
        .map((w, i) => {
            if (!w || typeof w.text !== 'string') return '';
            if (w.text === '\n' || w.text === '\n\n') return ' ';
            return (i > 0 && !w.join ? ' ' : '') + w.text;
        })
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
}

function extractSpeechOnly(samples) {
    const hop = 480;
    const nf = Math.floor(samples.length / hop);
    if (!nf) return samples.subarray(0, 0);
    const db = new Float32Array(nf);
    for (let f = 0; f < nf; f++) {
        let energy = 0;
        for (let i = f * hop; i < (f + 1) * hop; i++) energy += samples[i] * samples[i];
        db[f] = 10 * Math.log10(energy / hop + 1e-12);
    }
    const sorted = [...db].sort((a, b) => a - b);
    const floor = sorted[Math.floor(nf * 0.1)];
    const threshold = Math.max(floor + 12, -55);
    const pad = Math.round(0.2 / 0.03);
    const keep = new Uint8Array(nf);
    for (let f = 0; f < nf; f++) {
        if (db[f] > threshold) {
            for (let g = Math.max(0, f - pad); g <= Math.min(nf - 1, f + pad); g++) keep[g] = 1;
        }
    }
    const keptFrames = keep.reduce((sum, v) => sum + v, 0);
    const out = new Float32Array(keptFrames * hop);
    let offset = 0;
    for (let f = 0; f < nf; f++) {
        if (keep[f]) {
            out.set(samples.subarray(f * hop, (f + 1) * hop), offset);
            offset += hop;
        }
    }
    return out;
}

function createBlobWorker(source) {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    const worker = new Worker(url);
    const cleanup = () => URL.revokeObjectURL(url);
    worker.addEventListener('message', cleanup, { once: true });
    worker.addEventListener('error', cleanup, { once: true });
    return worker;
}

const DEFAULT_SNAPSHOT = Object.freeze({
    status: 'idle', // 'idle' | 'downloading' | 'loading' | 'ready' | 'failed'
    phase: 'downloading',
    percent: 0,
    downloadedMb: 0,
    totalMb: Number((TINYASR_TOTAL_APPROX_BYTES / 1_048_576).toFixed(1)),
    wasCached: false,
    error: null,
});

let snapshot = { ...DEFAULT_SNAPSHOT };
const listeners = new Set();
let bootPromise = null;
let asrWorker = null;
let lidWorker = null;
let lidLangs = null;
let lidSeq = 0;
const lidPending = new Map();
let activeSession = null;

function setSnapshot(patch) {
    snapshot = { ...snapshot, ...patch };
    for (const fn of listeners) fn(snapshot);
}

export function getEngineSnapshot() {
    return snapshot;
}

export function subscribeEngine(listener) {
    listeners.add(listener);
    listener(snapshot);
    return () => listeners.delete(listener);
}

function initWorkers({ wasm, vad, lidModel, enModel, viModel }) {
    const wasmForLid = wasm.slice(0);

    const asrReady = new Promise((resolve, reject) => {
        const w = createBlobWorker(ASR_WORKER_SRC);
        asrWorker = w;
        const onInit = (ev) => {
            if (ev.data?.type === 'ready') {
                w.removeEventListener('message', onInit);
                w.removeEventListener('error', onErr);
                resolve();
            } else if (ev.data?.type === 'error') {
                w.removeEventListener('message', onInit);
                w.removeEventListener('error', onErr);
                reject(new Error(ev.data.text || 'TinyASR init failed'));
            }
        };
        const onErr = (err) => {
            w.removeEventListener('message', onInit);
            w.removeEventListener('error', onErr);
            reject(new Error(err?.message || 'TinyASR worker crashed'));
        };
        w.addEventListener('message', onInit);
        w.addEventListener('error', onErr);
        w.postMessage(
            {
                type: 'init',
                wasm,
                vad,
                enFile: TINYASR_ASSETS.en.modelKey,
                enModel,
                viFile: TINYASR_ASSETS.vi.modelKey,
                viModel,
            },
            [wasm, vad, enModel, viModel]
        );
    });

    const lidReady = new Promise((resolve) => {
        const w = createBlobWorker(LID_WORKER_SRC);
        lidWorker = w;
        w.onmessage = (ev) => {
            const m = ev.data;
            if (m?.type === 'ready') {
                lidLangs = m.langs;
                resolve();
            } else if (m?.type === 'probs') {
                const cb = lidPending.get(m.id);
                if (cb) {
                    lidPending.delete(m.id);
                    cb(m.probs);
                }
            } else if (m?.type === 'error') {
                /* Non-fatal: ASR still works even if LID fails to boot. */
                resolve();
            }
        };
        w.onerror = () => resolve();
        w.postMessage({ type: 'init', wasm: wasmForLid, model: lidModel }, [wasmForLid, lidModel]);
    });

    return Promise.all([asrReady, lidReady]);
}

/**
 * Mandatory singleton boot: downloads missing assets (non-cancellable), caches in Cache API,
 * and initializes both ASR & LID Web Workers. On any failure, marks session fallback so
 * callers switch seamlessly to the server STT endpoint.
 */
export function ensureEngineReady(baseUrl) {
    if (snapshot.status === 'ready') return Promise.resolve(true);
    if (snapshot.status === 'failed') return Promise.resolve(false);
    if (bootPromise) return bootPromise;

    bootPromise = (async () => {
        try {
            const cached = await isTinyAsrBundleCached(baseUrl);
            setSnapshot({
                status: cached ? 'loading' : 'downloading',
                phase: cached ? 'loading' : 'downloading',
                percent: cached ? 100 : 0,
                wasCached: cached,
                error: null,
            });

            const bundle = await loadTinyAsrBundle(baseUrl, (prog) => {
                setSnapshot({
                    status: prog.phase === 'unpacking' ? 'loading' : 'downloading',
                    phase: prog.phase,
                    percent: prog.percent,
                    downloadedMb: prog.downloadedMb,
                    totalMb: prog.totalMb,
                });
            });

            setSnapshot({ status: 'loading', phase: 'loading', percent: 100 });
            await initWorkers(bundle);
            attachAsrDispatcher();
            setSnapshot({ status: 'ready', phase: 'ready', percent: 100, error: null });
            return true;
        } catch (err) {
            const message = err?.message || 'TinyASR initialization failed';
            console.warn('[TinyASR] initialization failed, falling back to server STT:', message);
            markSessionFallback(message);
            terminateWorkers();
            setSnapshot({ status: 'failed', phase: 'failed', error: message });
            return false;
        } finally {
            bootPromise = null;
        }
    })();

    return bootPromise;
}

function terminateWorkers() {
    if (asrWorker) {
        try { asrWorker.terminate(); } catch { /* ignore */ }
        asrWorker = null;
    }
    if (lidWorker) {
        try { lidWorker.terminate(); } catch { /* ignore */ }
        lidWorker = null;
    }
    lidLangs = null;
    lidPending.clear();
}

function attachAsrDispatcher() {
    if (!asrWorker) return;
    asrWorker.onmessage = (ev) => {
        const m = ev.data;
        const sess = activeSession;
        if (!sess) return;

        if (m?.type === 'events') {
            if (m.reset) {
                sess.committed = [];
                sess.open = [];
                sess.tail = [];
            }
            for (const item of m.ev ?? []) {
                if (item.type === 'commit') {
                    sess.committed.push(...(item.words ?? []));
                    sess.open = [];
                    sess.tail = [];
                } else if (item.type === 'replace') {
                    sess.committed = [...(item.words ?? [])];
                    sess.open = [];
                    sess.tail = [];
                } else if (item.type === 'partial') {
                    sess.open = item.open ?? [];
                    sess.tail = item.tail ?? [];
                }
            }
            const combined = formatTinyAsrWords([...sess.committed, ...sess.open, ...sess.tail]);
            sess.transcript = combined;
            sess.onTranscript?.(combined);
        } else if (m?.type === 'stopped') {
            sess.resolveStop?.(sess.transcript);
        } else if (m?.type === 'error') {
            console.warn('[TinyASR] worker runtime error, falling back to server STT:', m.text);
            markSessionFallback(m.text || 'TinyASR runtime error');
            setSnapshot({ status: 'failed', phase: 'failed', error: m.text || 'TinyASR runtime error' });
            sess.onError?.('TINYASR_RUNTIME_ERROR', m.text);
            sess.resolveStop?.(sess.transcript);
        }
    };
    asrWorker.onerror = (err) => {
        const msg = err?.message || 'TinyASR worker error';
        console.warn('[TinyASR] worker crashed, falling back to server STT:', msg);
        markSessionFallback(msg);
        setSnapshot({ status: 'failed', phase: 'failed', error: msg });
        activeSession?.onError?.('TINYASR_RUNTIME_ERROR', msg);
        activeSession?.resolveStop?.(activeSession?.transcript ?? '');
    };
}

function predictEnOrVi(samples) {
    if (!lidWorker || !lidLangs) return Promise.resolve(null);
    const id = ++lidSeq;
    return new Promise((resolve) => {
        lidPending.set(id, (probs) => {
            if (!probs) return resolve(null);
            const enIdx = lidLangs.indexOf('en');
            const viIdx = lidLangs.indexOf('vi');
            const enP = enIdx >= 0 ? probs[enIdx] : 0;
            const viP = viIdx >= 0 ? probs[viIdx] : 0;
            /* Use raw probabilities (not re-normalised): `vi.tzf` natively supports VI+EN
               code-switching, so only switch to `en-ru-uk.tzf` when speech is unmistakably
               pure English (`enP` high and `viP` negligible). */
            if (enP >= 0.8 && viP < 0.08) {
                return resolve({ lang: 'en', p: enP });
            }
            if (viP >= 0.5) {
                return resolve({ lang: 'vi', p: viP });
            }
            return resolve(null);
        });
        lidWorker.postMessage({ type: 'predict', id, x: samples }, [samples.buffer]);
    });
}

async function openMicPipeline(browserProcessed, onChunk) {
    const stream = await navigator.mediaDevices.getUserMedia({
        /* Disable noiseSuppression & echoCancellation by default so WebRTC does not clip soft
           voice or distort formants, while keeping autoGainControl enabled for Windows mics. */
        audio: browserProcessed
            ? true
            : { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
    });
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const workletUrl = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'text/javascript' }));
    try {
        await ctx.audioWorklet.addModule(workletUrl);
    } finally {
        URL.revokeObjectURL(workletUrl);
    }
    const source = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'tinyasr-pcm');
    const silentSink = ctx.createGain();
    silentSink.gain.value = 0;
    node.port.onmessage = (ev) => onChunk(ev.data);
    source.connect(node);
    node.connect(silentSink);
    silentSink.connect(ctx.destination);
    if (ctx.state === 'suspended') await ctx.resume();
    return { stream, ctx, node, source, silentSink };
}

function closeMicPipeline(mic) {
    if (!mic) return;
    try { mic.node?.disconnect(); } catch { /* ignore */ }
    try { mic.silentSink?.disconnect(); } catch { /* ignore */ }
    try { mic.source?.disconnect(); } catch { /* ignore */ }
    try { mic.stream?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
    try { mic.ctx?.close(); } catch { /* ignore */ }
}

/**
 * Starts a live microphone recognition session on the already-initialized TinyASR workers.
 * Supports `language: 'en'` (fixed English, e.g. Custom Speaking) and `language: 'auto'`
 * (EN/VI automatic switching via `tinylid`, e.g. AI Coach).
 */
export async function startTinyAsrSession({ language = 'en', onTranscript, onStream, onError } = {}) {
    if (snapshot.status !== 'ready' || !asrWorker) {
        throw new Error('TinyASR engine is not ready');
    }

    const auto = language === 'auto';
    const initialLang = language === 'vi' ? 'vi' : auto ? 'vi' : 'en';

    const sess = {
        lang: initialLang,
        file: MODEL_BY_LANG[initialLang],
        committed: [],
        open: [],
        tail: [],
        transcript: '',
        chunks: [],
        lidStep: 0,
        lidBusy: false,
        lidConfirmed: false,
        stopped: false,
        mic: null,
        onTranscript,
        onError,
        resolveStop: null,
    };

    let peak = 0;
    let heardSamples = 0;
    let triedFallbackMic = false;
    let loggedSilence = false;

    const runAutoLid = () => {
        if (!auto || sess.lidBusy || sess.lidConfirmed || sess.stopped || sess.lidStep >= LID_CHECKPOINTS.length) {
            return;
        }
        const [sec, minProb] = LID_CHECKPOINTS[sess.lidStep];
        const totalLen = sess.chunks.reduce((sum, c) => sum + c.length, 0);
        if (totalLen < sec * 16000) return;

        const merged = new Float32Array(totalLen);
        let offset = 0;
        for (const c of sess.chunks) {
            merged.set(c, offset);
            offset += c.length;
        }
        const speech = extractSpeechOnly(merged);
        if (speech.length < sec * 16000) return;

        sess.lidBusy = true;
        predictEnOrVi(speech.slice(0, sec * 16000))
            .then((verdict) => {
                sess.lidBusy = false;
                sess.lidStep += 1;
                if (!verdict || sess.stopped || activeSession !== sess) return;
                if (verdict.p < minProb) return;
                sess.lidConfirmed = true;
                if (verdict.lang !== sess.lang) {
                    sess.lang = verdict.lang;
                    sess.file = MODEL_BY_LANG[verdict.lang];
                    asrWorker?.postMessage({
                        type: 'replay',
                        file: sess.file,
                        lang: sess.lang,
                        chunks: sess.chunks.map((c) => c.slice()),
                        finish: false,
                    });
                }
            })
            .catch(() => {
                sess.lidBusy = false;
            });
    };

    const onChunk = (chunk) => {
        if (sess.stopped || activeSession !== sess) return;
        for (let i = 0; i < chunk.length; i++) {
            const abs = Math.abs(chunk[i]);
            if (abs > peak) peak = abs;
        }
        heardSamples += chunk.length;
        if (heardSamples >= 2 * 16000 && peak < 0.001) {
            if (!triedFallbackMic) {
                triedFallbackMic = true;
                heardSamples = 0;
                console.warn('[TinyASR] microphone silent for 2s, retrying default browser audio constraints');
                const prevMic = sess.mic;
                closeMicPipeline(prevMic);
                openMicPipeline(true, onChunk)
                    .then((nextMic) => {
                        if (sess.stopped || activeSession !== sess) {
                            closeMicPipeline(nextMic);
                            return;
                        }
                        sess.mic = nextMic;
                        onStream?.(nextMic.stream);
                    })
                    .catch(() => {});
            } else if (!loggedSilence) {
                loggedSilence = true;
                const track = sess.mic?.stream?.getAudioTracks?.()[0];
                console.warn('[TinyASR] microphone still silent (peak < 0.001)', {
                    label: track?.label,
                    muted: track?.muted,
                    readyState: track?.readyState,
                });
            }
        }
        sess.chunks.push(chunk.slice());
        asrWorker?.postMessage({ type: 'audio', x: chunk }, [chunk.buffer]);
        if (auto) runAutoLid();
    };

    const mic = await openMicPipeline(false, onChunk);
    sess.mic = mic;
    activeSession = sess;
    onStream?.(mic.stream);
    asrWorker.postMessage({ type: 'start', file: sess.file, lang: sess.lang });

    return {
        stream: mic.stream,
        stopAndGetTranscript() {
            if (sess.stopped) return Promise.resolve(sess.transcript);
            sess.stopped = true;
            closeMicPipeline(sess.mic);
            sess.mic = null;
            onStream?.(null);

            return new Promise((resolve) => {
                const timer = setTimeout(() => {
                    if (activeSession === sess) activeSession = null;
                    resolve(sess.transcript);
                }, 4000);
                sess.resolveStop = (finalText) => {
                    clearTimeout(timer);
                    if (activeSession === sess) activeSession = null;
                    resolve(String(finalText || sess.transcript || '').trim());
                };
                asrWorker?.postMessage({ type: 'stop' });
            });
        },
        cancel() {
            if (sess.stopped) return;
            sess.stopped = true;
            closeMicPipeline(sess.mic);
            sess.mic = null;
            onStream?.(null);
            if (activeSession === sess) activeSession = null;
            asrWorker?.postMessage({ type: 'cancel' });
        },
    };
}

/** Test-only reset hook. */
export function __resetTinyAsrEngineForTest() {
    terminateWorkers();
    activeSession = null;
    bootPromise = null;
    snapshot = { ...DEFAULT_SNAPSHOT };
}
