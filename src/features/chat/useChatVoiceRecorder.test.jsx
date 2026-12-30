import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

const hybridHook = vi.fn();

vi.mock('../speech/useHybridVoiceRecorder', () => ({
    useHybridVoiceRecorder: (options) => hybridHook(options),
}));

const { useChatVoiceRecorder } = await import('./useChatVoiceRecorder');

describe('useChatVoiceRecorder', () => {
    beforeEach(() => {
        hybridHook.mockReset();
    });

    it('delegates to useHybridVoiceRecorder with language auto and forwards onError', () => {
        const expected = {
            engineMode: 'wasm',
            liveSupported: true,
            micPreparing: false,
            recording: false,
            transcribing: false,
            transcript: '',
            timer: 0,
            mediaStream: null,
            sttSupported: true,
            download: { visible: false, progress: 100, downloadedMb: 71, totalMb: 71, phase: 'ready', hide: vi.fn(), show: vi.fn() },
            start: vi.fn(),
            cancel: vi.fn(),
            stopAndGetTranscript: vi.fn(),
        };
        hybridHook.mockReturnValue(expected);
        const onError = vi.fn();

        const { result } = renderHook(() => useChatVoiceRecorder({ onError }));

        expect(hybridHook).toHaveBeenCalledWith({ language: 'auto', onError });
        expect(result.current).toBe(expected);
    });
});
