import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

const liveHook = vi.fn();
const serverHook = vi.fn();

vi.mock('../../hooks/useSpeechRecording', () => ({
    useSpeechRecording: (options) => liveHook(options),
}));
vi.mock('../../hooks/useServerSpeechRecording', () => ({
    useServerSpeechRecording: (options) => serverHook(options),
}));

const { useChatVoiceRecorder } = await import('./useChatVoiceRecorder');

describe('useChatVoiceRecorder', () => {
    beforeEach(() => {
        liveHook.mockReset();
        serverHook.mockReset();
    });

    it('uses browser live recognition when available and stops/cancels it for sending', async () => {
        const live = {
            sttSupported: true,
            recording: true,
            transcript: 'live text',
            mediaStream: { id: 'stream' },
            startRecording: vi.fn(),
            stopRecording: vi.fn(() => ' live text '),
            cancelRecording: vi.fn(),
        };
        const server = {
            sttSupported: true,
            recording: false,
            transcribing: false,
            transcript: '',
            mediaStream: null,
            startRecording: vi.fn(),
            stopRecording: vi.fn(),
            cancelRecording: vi.fn(),
        };
        liveHook.mockReturnValue(live);
        serverHook.mockReturnValue(server);

        const { result } = renderHook(() => useChatVoiceRecorder());

        expect(result.current.liveSupported).toBe(true);
        expect(result.current.recording).toBe(true);
        expect(result.current.transcript).toBe('live text');
        expect(result.current.mediaStream).toBe(live.mediaStream);

        act(() => result.current.start());
        expect(live.startRecording).toHaveBeenCalled();
        expect(server.startRecording).not.toHaveBeenCalled();

        let spoken;
        await act(async () => {
            spoken = await result.current.stopAndGetTranscript();
        });
        expect(spoken).toBe('live text');
        expect(live.stopRecording).toHaveBeenCalled();
        expect(live.cancelRecording).toHaveBeenCalled();
        expect(server.stopRecording).not.toHaveBeenCalled();

        live.cancelRecording.mockClear();
        act(() => result.current.cancel());
        expect(live.cancelRecording).toHaveBeenCalled();
    });

    it('falls back to server transcription where live recognition is unavailable', async () => {
        const live = {
            sttSupported: false,
            recording: false,
            transcript: '',
            mediaStream: null,
            startRecording: vi.fn(),
            stopRecording: vi.fn(),
            cancelRecording: vi.fn(),
        };
        const server = {
            sttSupported: true,
            recording: true,
            transcribing: false,
            transcript: 'server text',
            mediaStream: { id: 'server-stream' },
            startRecording: vi.fn(),
            stopRecording: vi.fn(async () => ' server text '),
            cancelRecording: vi.fn(),
        };
        liveHook.mockReturnValue(live);
        serverHook.mockReturnValue(server);

        const { result } = renderHook(() => useChatVoiceRecorder());

        expect(result.current.liveSupported).toBe(false);
        expect(result.current.recording).toBe(true);
        expect(result.current.mediaStream).toBe(server.mediaStream);

        act(() => result.current.start());
        expect(server.startRecording).toHaveBeenCalled();
        expect(live.startRecording).not.toHaveBeenCalled();

        let spoken;
        await act(async () => {
            spoken = await result.current.stopAndGetTranscript();
        });
        expect(spoken).toBe('server text');
        expect(server.stopRecording).toHaveBeenCalled();
    });

    it('forwards live microphone error codes to the caller', () => {
        liveHook.mockImplementation(({ onError }) => {
            onError('Quyền microphone bị từ chối', 'MIC_PERMISSION_DENIED');
            return {
                sttSupported: true,
                recording: false,
                transcript: '',
                startRecording: vi.fn(),
                stopRecording: vi.fn(() => ''),
                cancelRecording: vi.fn(),
            };
        });
        serverHook.mockReturnValue({
            sttSupported: false,
            recording: false,
            transcribing: false,
            transcript: '',
            startRecording: vi.fn(),
            stopRecording: vi.fn(),
            cancelRecording: vi.fn(),
        });
        const onError = vi.fn();
        renderHook(() => useChatVoiceRecorder({ onError }));
        expect(onError).toHaveBeenCalledWith('MIC_PERMISSION_DENIED');
    });
});
