import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { detectTinyAsrSupport } from './capabilities';
import {
    ensureEngineReady,
    getEngineSnapshot,
    startTinyAsrSession,
    subscribeEngine,
} from './tinyAsrEngine';

/**
 * React hook for on-device TinyASR WASM recording (`ai-chat`, `LexiPanel`, `custom-speaking`).
 *
 * - Mandatory download: whenever the browser supports TinyASR WASM, mounting this hook
 *   automatically initiates the one-time background download into Cache API.
 * - The popup has ONLY a Hide button (never cancels the download).
 * - Recording is usable only once `engine.status === 'ready'`.
 * - If unsupported or if download/runtime fails, `failedOrUnsupported` flips to `true` so
 *   `useHybridVoiceRecorder` hands over seamlessly to `POST /api/speech/transcriptions`.
 */
export function useTinyAsrRecording({ language = 'en', onError, onFallback } = {}) {
    const support = useMemo(() => detectTinyAsrSupport(), []);
    const [engine, setEngine] = useState(() => getEngineSnapshot());
    const [popupHidden, setPopupHidden] = useState(false);

    const [recording, setRecording] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [timer, setTimer] = useState(0);
    const [mediaStream, setMediaStream] = useState(null);

    const sessionRef = useRef(null);
    const timerRef = useRef(null);
    const transcriptRef = useRef('');
    const notifiedFallbackRef = useRef(false);

    const clearTimer = useCallback(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    useEffect(() => {
        if (!support.supported) {
            if (support.reason && support.reason !== 'DISABLED_OR_UNCONFIGURED') {
                console.warn('[TinyASR] using server STT fallback:', support.reason);
            }
            return undefined;
        }
        const unsubscribe = subscribeEngine(setEngine);
        ensureEngineReady(support.baseUrl);
        return unsubscribe;
    }, [support.baseUrl, support.reason, support.supported]);

    useEffect(() => {
        if (support.supported && engine.status === 'failed' && !notifiedFallbackRef.current) {
            notifiedFallbackRef.current = true;
            onFallback?.(engine.error || 'TINYASR_FAILED');
        }
    }, [engine.error, engine.status, onFallback, support.supported]);

    useEffect(
        () => () => {
            clearTimer();
            sessionRef.current?.cancel();
            sessionRef.current = null;
        },
        [clearTimer]
    );

    const preparing =
        support.supported &&
        (engine.status === 'idle' || engine.status === 'downloading' || engine.status === 'loading');
    const ready = support.supported && engine.status === 'ready';
    const failed = support.supported && engine.status === 'failed';
    const popupVisible = preparing && !engine.wasCached && !popupHidden;

    const hidePopup = useCallback(() => setPopupHidden(true), []);
    const showPopup = useCallback(() => setPopupHidden(false), []);

    const startRecording = useCallback(async () => {
        if (!ready) {
            if (preparing) setPopupHidden(false);
            return false;
        }
        try {
            transcriptRef.current = '';
            setTranscript('');
            const session = await startTinyAsrSession({
                language,
                onTranscript: (text) => {
                    transcriptRef.current = text;
                    setTranscript(text);
                },
                onStream: (stream) => setMediaStream(stream),
                onError: (code) => {
                    setRecording(false);
                    clearTimer();
                    setMediaStream(null);
                    if (code === 'TINYASR_RUNTIME_ERROR') {
                        onFallback?.(code);
                    } else {
                        onError?.(code || 'STT_FAILED');
                    }
                },
            });
            sessionRef.current = session;
            setRecording(true);
            setTimer(0);
            clearTimer();
            timerRef.current = setInterval(() => setTimer((v) => v + 1), 1000);
            return true;
        } catch (err) {
            setRecording(false);
            clearTimer();
            setMediaStream(null);
            if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
                onError?.('MIC_PERMISSION_DENIED');
            } else if (err?.name === 'NotFoundError') {
                onError?.('MIC_NOT_FOUND');
            } else {
                onFallback?.(err?.message || 'TINYASR_START_FAILED');
            }
            return false;
        }
    }, [clearTimer, language, onError, onFallback, preparing, ready]);

    const stopRecording = useCallback(async () => {
        clearTimer();
        setRecording(false);
        const sess = sessionRef.current;
        sessionRef.current = null;
        if (!sess) return transcriptRef.current;
        const finalText = await sess.stopAndGetTranscript();
        transcriptRef.current = finalText;
        setTranscript(finalText);
        return finalText;
    }, [clearTimer]);

    const cancelRecording = useCallback(() => {
        clearTimer();
        setRecording(false);
        setMediaStream(null);
        transcriptRef.current = '';
        setTranscript('');
        const sess = sessionRef.current;
        sessionRef.current = null;
        sess?.cancel();
    }, [clearTimer]);

    return {
        supported: support.supported,
        ready,
        preparing,
        failed,
        phase: engine.phase,
        downloadProgress: engine.percent,
        downloadedMb: engine.downloadedMb,
        totalMb: engine.totalMb,
        popupVisible,
        hidePopup,
        showPopup,
        recording,
        transcript,
        timer,
        mediaStream,
        sttSupported: ready,
        startRecording,
        stopRecording,
        cancelRecording,
    };
}
