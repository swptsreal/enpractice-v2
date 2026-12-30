import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const tinyAsrHook = vi.fn();
const serverHook = vi.fn();

vi.mock('./tinyasr/useTinyAsrRecording', () => ({
    useTinyAsrRecording: (options) => tinyAsrHook(options),
}));
vi.mock('../../hooks/useServerSpeechRecording', () => ({
    useServerSpeechRecording: (options) => serverHook(options),
}));

const { i18nReady } = await import('../../i18n');
const { useHybridVoiceRecorder } = await import('./useHybridVoiceRecorder');
const { VoiceModelDownloadPopup } = await import('../../components/speech/VoiceModelDownloadPopup');

beforeAll(async () => {
    await i18nReady;
});

function makeWasmState(over = {}) {
    return {
        supported: true,
        ready: false,
        preparing: true,
        failed: false,
        phase: 'downloading',
        downloadProgress: 42,
        downloadedMb: 30,
        totalMb: 71,
        popupVisible: true,
        hidePopup: vi.fn(),
        showPopup: vi.fn(),
        recording: false,
        transcript: '',
        timer: 0,
        mediaStream: null,
        sttSupported: false,
        startRecording: vi.fn(),
        stopRecording: vi.fn(async () => ''),
        cancelRecording: vi.fn(),
        ...over,
    };
}

function makeServerState(over = {}) {
    return {
        sttSupported: true,
        recording: false,
        transcribing: false,
        transcript: '',
        timer: 0,
        mediaStream: null,
        startRecording: vi.fn(),
        stopRecording: vi.fn(async () => 'server transcript'),
        cancelRecording: vi.fn(),
        ...over,
    };
}

describe('useHybridVoiceRecorder', () => {
    beforeEach(() => {
        tinyAsrHook.mockReset();
        serverHook.mockReset();
    });

    it('blocks recording while TinyASR is downloading and re-opens popup on mic click', () => {
        const wasm = makeWasmState({ preparing: true, ready: false, popupVisible: false });
        const server = makeServerState();
        tinyAsrHook.mockReturnValue(wasm);
        serverHook.mockReturnValue(server);

        const { result } = renderHook(() => useHybridVoiceRecorder({ language: 'auto' }));

        expect(result.current.engineMode).toBe('wasm-preparing');
        expect(result.current.micPreparing).toBe(true);
        expect(result.current.liveSupported).toBe(false);

        act(() => result.current.start());
        expect(wasm.showPopup).toHaveBeenCalledTimes(1);
        expect(wasm.startRecording).not.toHaveBeenCalled();
        expect(server.startRecording).not.toHaveBeenCalled();
    });

    it('uses TinyASR WASM directly once ready', async () => {
        const wasm = makeWasmState({
            preparing: false,
            ready: true,
            popupVisible: false,
            recording: true,
            transcript: 'Hello world',
            sttSupported: true,
            stopRecording: vi.fn(async () => ' Hello world '),
        });
        const server = makeServerState();
        tinyAsrHook.mockReturnValue(wasm);
        serverHook.mockReturnValue(server);

        const { result } = renderHook(() => useHybridVoiceRecorder({ language: 'en' }));

        expect(result.current.engineMode).toBe('wasm');
        expect(result.current.micPreparing).toBe(false);
        expect(result.current.liveSupported).toBe(true);
        expect(result.current.transcript).toBe('Hello world');

        act(() => result.current.start());
        expect(wasm.startRecording).toHaveBeenCalledTimes(1);
        expect(server.startRecording).not.toHaveBeenCalled();

        let text;
        await act(async () => {
            text = await result.current.stopAndGetTranscript();
        });
        expect(text).toBe('Hello world');
        expect(server.stopRecording).not.toHaveBeenCalled();
    });

    it('falls back seamlessly to server STT when WASM is unsupported or fails', async () => {
        const wasm = makeWasmState({ supported: false, preparing: false, ready: false });
        const server = makeServerState({ recording: true, transcript: '' });
        tinyAsrHook.mockReturnValue(wasm);
        serverHook.mockReturnValue(server);

        const { result } = renderHook(() => useHybridVoiceRecorder({ language: 'auto' }));

        expect(result.current.engineMode).toBe('server');
        expect(result.current.micPreparing).toBe(false);
        expect(result.current.download.visible).toBe(false);

        act(() => result.current.start());
        expect(server.startRecording).toHaveBeenCalledTimes(1);
        expect(wasm.startRecording).not.toHaveBeenCalled();

        let text;
        await act(async () => {
            text = await result.current.stopAndGetTranscript();
        });
        expect(text).toBe('server transcript');
    });

    it('switches to server fallback when TinyASR triggers onFallback at runtime', () => {
        let onFallbackCb;
        const wasm = makeWasmState({ preparing: false, ready: true, sttSupported: true });
        const server = makeServerState();
        tinyAsrHook.mockImplementation(({ onFallback }) => {
            onFallbackCb = onFallback;
            return wasm;
        });
        serverHook.mockReturnValue(server);

        const { result } = renderHook(() => useHybridVoiceRecorder({ language: 'en' }));
        expect(result.current.engineMode).toBe('wasm');

        act(() => onFallbackCb('TINYASR_RUNTIME_ERROR'));
        expect(result.current.engineMode).toBe('server');
    });
});

describe('VoiceModelDownloadPopup', () => {
    it('renders progress with ONLY a Hide (Ẩn) button and never a Cancel button', async () => {
        const onHide = vi.fn();
        const user = userEvent.setup();
        render(
            <VoiceModelDownloadPopup
                visible
                progress={42}
                downloadedMb={30}
                totalMb={71}
                phase="downloading"
                onHide={onHide}
            />
        );

        expect(screen.getByText('Đang chuẩn bị micro')).toBeInTheDocument();
        expect(screen.getByText('30.0 / 71.0 MB')).toBeInTheDocument();
        expect(screen.getByText('42%')).toBeInTheDocument();

        const buttons = screen.getAllByRole('button');
        expect(buttons).toHaveLength(1);
        expect(buttons[0]).toHaveAccessibleName('Ẩn');
        expect(screen.queryByRole('button', { name: /Hủy|Cancel/i })).not.toBeInTheDocument();

        await user.click(buttons[0]);
        expect(onHide).toHaveBeenCalledTimes(1);
    });
});
