import { useHybridVoiceRecorder } from '../speech/useHybridVoiceRecorder';

/**
 * The AI Coach composer's microphone (`AiChatPage` + `LexiPanel`).
 *
 * Uses the shared 2-tier recorder with `language: 'auto'` (TinyASR WASM with EN + VI + tinylid
 * hosted on Cloudflare R2, falling back automatically to `POST /api/speech/transcriptions` if
 * unsupported or if download/WASM fails).
 */
export function useChatVoiceRecorder({ onError } = {}) {
    return useHybridVoiceRecorder({ language: 'auto', onError });
}

export default useChatVoiceRecorder;
