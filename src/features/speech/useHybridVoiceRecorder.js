import { useCallback, useState } from 'react';
import { useServerSpeechRecording } from '../../hooks/useServerSpeechRecording';
import { useTinyAsrRecording } from './tinyasr/useTinyAsrRecording';

/**
 * 2-tier voice recorder shared by `ai-chat` (`AiChatPage`, `LexiPanel`) and `custom-speaking`:
 *
 *   1. **Primary — TinyASR WASM (`useTinyAsrRecording`):** mandatory one-time download into
 *      Cache API when the browser supports WASM SIMD + AudioWorklet + DecompressionStream.
 *      While downloading/loading, recording is unavailable (`micPreparing: true`) and tapping the
 *      mic re-opens the non-blocking download popup (which only has a Hide button, no Cancel).
 *   2. **Fallback — Server STT (`useServerSpeechRecording` → `POST /api/speech/transcriptions`):**
 *      used automatically whenever TinyASR is unsupported or fails to download/run.
 *
 * Both underlying hooks are called unconditionally so React hook order never shifts.
 */
export function useHybridVoiceRecorder({ language = 'en', onError } = {}) {
    const [fallbackToServer, setFallbackToServer] = useState(false);

    const handleWasmFallback = useCallback(() => {
        setFallbackToServer(true);
    }, []);

    const wasm = useTinyAsrRecording({
        language,
        onError,
        onFallback: handleWasmFallback,
    });
    const server = useServerSpeechRecording({ onError });

    const useServer = !wasm.supported || wasm.failed || fallbackToServer;
    const micPreparing = !useServer && wasm.preparing;
    const useWasmLive = !useServer && wasm.ready;

    const engineMode = useServer ? 'server' : micPreparing ? 'wasm-preparing' : 'wasm';
    const liveSupported = useWasmLive;
    const recording = useWasmLive ? wasm.recording : useServer ? server.recording : false;
    const transcribing = useServer ? server.transcribing : false;
    const transcript = useWasmLive ? wasm.transcript : useServer ? server.transcript : '';
    const timer = useWasmLive ? wasm.timer : useServer ? server.timer : 0;
    const mediaStream = useWasmLive ? wasm.mediaStream : useServer ? server.mediaStream : null;
    const sttSupported = useServer ? server.sttSupported : wasm.supported;

    const start = useCallback(() => {
        if (micPreparing) {
            wasm.showPopup();
            return;
        }
        if (useWasmLive) {
            wasm.startRecording();
            return;
        }
        server.startRecording();
    }, [micPreparing, server, useWasmLive, wasm]);

    const cancel = useCallback(() => {
        if (useWasmLive) {
            wasm.cancelRecording();
        } else if (useServer) {
            server.cancelRecording();
        }
    }, [server, useServer, useWasmLive, wasm]);

    const stopAndGetTranscript = useCallback(async () => {
        if (useWasmLive) {
            return String((await wasm.stopRecording()) || '').trim();
        }
        if (useServer) {
            return String((await server.stopRecording()) || '').trim();
        }
        return '';
    }, [server, useServer, useWasmLive, wasm]);

    return {
        engineMode,
        liveSupported,
        micPreparing,
        recording,
        transcribing,
        transcript,
        timer,
        mediaStream,
        sttSupported,
        download: {
            visible: !useServer && wasm.popupVisible,
            progress: wasm.downloadProgress,
            downloadedMb: wasm.downloadedMb,
            totalMb: wasm.totalMb,
            phase: wasm.phase,
            hide: wasm.hidePopup,
            show: wasm.showPopup,
        },
        start,
        cancel,
        stopAndGetTranscript,
    };
}

export default useHybridVoiceRecorder;
