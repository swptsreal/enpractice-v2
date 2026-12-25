import { useSpeechRecording } from '../../hooks/useSpeechRecording';
import { useServerSpeechRecording } from '../../hooks/useServerSpeechRecording';

/**
 * The chat composer's microphone, with the same live recording behaviour as the custom
 * conversation screen:
 *
 *   - browsers with the Web Speech API stream interim words into the recognition popover
 *     (and still record the microphone stream for the waveform);
 *   - browsers without live recognition keep the existing server-STT fallback and only
 *     produce the final transcript after the learner presses send (or cancels).
 *
 * Both underlying hooks are called unconditionally so the hook order stays stable; only
 * the selected branch is started/stopped.
 */
export function useChatVoiceRecorder({ onError } = {}) {
    const live = useSpeechRecording({
        onError: (_message, code) => onError?.(code || 'STT_FAILED'),
    });
    const server = useServerSpeechRecording({ onError });

    const liveSupported = live.sttSupported;
    const recording = liveSupported ? live.recording : server.recording;
    const transcribing = liveSupported ? false : server.transcribing;
    const transcript = liveSupported ? live.transcript : server.transcript;
    const mediaStream = liveSupported ? live.mediaStream : server.mediaStream;
    const sttSupported = liveSupported || server.sttSupported;

    function start() {
        if (liveSupported) {
            live.startRecording();
        } else {
            server.startRecording();
        }
    }

    function cancel() {
        if (liveSupported) {
            live.cancelRecording();
        } else {
            server.cancelRecording();
        }
    }

    async function stopAndGetTranscript() {
        if (liveSupported) {
            const text = String(live.stopRecording() || '').trim();
            live.cancelRecording();
            return text;
        }
        return String((await server.stopRecording()) || '').trim();
    }

    return {
        liveSupported,
        recording,
        transcribing,
        transcript,
        mediaStream,
        sttSupported,
        start,
        cancel,
        stopAndGetTranscript,
    };
}

export default useChatVoiceRecorder;
