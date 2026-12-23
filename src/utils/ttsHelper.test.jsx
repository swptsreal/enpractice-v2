import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const postMock = vi.fn();
const streamTtsMock = vi.fn();

vi.mock('../api/axiosClient', () => ({
    default: { post: postMock },
}));

vi.mock('../api/speechApi', () => ({
    speechApi: { streamTts: streamTtsMock },
}));

const { speak, speakStreaming, speakWithVoice, splitTextForTts, stopSpeaking } = await import('./ttsHelper');

describe('ttsHelper.speak', () => {
    const createdAudios = [];
    const OriginalAudio = globalThis.Audio;

    beforeEach(() => {
        postMock.mockReset();
        streamTtsMock.mockReset();
        createdAudios.length = 0;

        globalThis.Audio = class MockAudio {
            constructor(src) {
                this.src = src;
                this.playbackRate = 1;
                this.defaultPlaybackRate = 1;
                this.paused = false;
                createdAudios.push(this);
            }

            play() {
                queueMicrotask(() => this.onended?.());
                return Promise.resolve();
            }

            pause() {
                this.paused = true;
            }
        };
    });

    afterEach(() => {
        stopSpeaking();
        globalThis.Audio = OriginalAudio;
    });

    it('calls POST /tts/synthesize-vocabulary, applies playbackRate, and caches repeat word plays', async () => {
        postMock.mockResolvedValueOnce({ audioBase64: 'ZmFrZS1tcDM=' });

        await speak('  routine  ', 'en', 1.0);
        expect(postMock).toHaveBeenCalledTimes(1);
        expect(postMock).toHaveBeenCalledWith('/tts/synthesize-vocabulary', { text: 'routine' });
        expect(createdAudios[0].src).toBe('data:audio/mp3;base64,ZmFrZS1tcDM=');
        expect(createdAudios[0].playbackRate).toBe(1.0);

        await speak('Routine', 'en', 0.75);
        expect(postMock).toHaveBeenCalledTimes(1);
        expect(createdAudios[1].playbackRate).toBe(0.75);
    });
});

describe('splitTextForTts & speakStreaming for long AI Chat answers', () => {
    const OriginalAudioContext = window.AudioContext;
    const OriginalFetch = window.fetch;
    const OriginalReadableStream = window.ReadableStream;

    beforeEach(() => {
        postMock.mockReset();
        streamTtsMock.mockReset();
    });

    afterEach(() => {
        stopSpeaking();
        window.AudioContext = OriginalAudioContext;
        window.fetch = OriginalFetch;
        window.ReadableStream = OriginalReadableStream;
    });

    it('splits long text on sentence boundaries under 1500 chars without losing words', () => {
        const sentence = 'Đây là một câu giải thích chi tiết về cấu trúc IELTS Writing Task 2.';
        const longText = Array.from({ length: 50 }, (_, i) => `${i + 1}. ${sentence}`).join(' ');
        expect(longText.length).toBeGreaterThan(3000);

        const segments = splitTextForTts(longText);
        expect(segments.length).toBeGreaterThanOrEqual(3);
        for (const seg of segments) {
            expect(seg.length).toBeLessThanOrEqual(1500);
        }
        expect(segments.join(' ')).toBe(longText);
    });

    it('streams long >2000-char answers across multiple /tts/stream calls on one AudioContext without falling back', async () => {
        const scheduledStarts = [];
        window.fetch = vi.fn();
        window.ReadableStream = class {};
        window.AudioContext = class MockAudioContext {
            constructor() {
                this.currentTime = 0;
                this.destination = {};
            }
            resume() {
                return Promise.resolve();
            }
            decodeAudioData() {
                return Promise.resolve({ duration: 1.25 });
            }
            createBufferSource() {
                const src = {
                    buffer: null,
                    connect: vi.fn(),
                    start: (when) => {
                        scheduledStarts.push(when);
                        queueMicrotask(() => src.onended?.());
                    },
                    stop: vi.fn(),
                };
                return src;
            }
            close() {
                return Promise.resolve();
            }
        };

        const seenSegments = [];
        streamTtsMock.mockImplementation(async function* (segment) {
            seenSegments.push(segment);
            yield { type: 'start', total: 1 };
            yield { type: 'chunk', index: 0, total: 1, audioBase64: 'ZmFrZS1tcDM=' };
            yield { type: 'done' };
        });

        const longAnswer = Array.from(
            { length: 45 },
            (_, i) => `Sentence ${i + 1} explains an important grammar rule clearly for Vietnamese learners.`
        ).join(' ');
        expect(longAnswer.length).toBeGreaterThan(3000);

        await speakStreaming(longAnswer);

        expect(seenSegments.length).toBeGreaterThanOrEqual(3);
        for (const seg of seenSegments) {
            expect(seg.length).toBeLessThanOrEqual(1500);
        }
        expect(scheduledStarts).toHaveLength(seenSegments.length);
        // Never fell back to one-shot /tts/synthesize or browser speech
        expect(postMock).not.toHaveBeenCalled();
    });

    it('plays all segments sequentially in speakWithVoice fallback without stopping after segment 1', async () => {
        const OriginalAudio = globalThis.Audio;
        const played = [];
        globalThis.Audio = class MockAudio {
            constructor(src) {
                this.src = src;
                played.push(src);
            }
            play() {
                queueMicrotask(() => this.onended?.());
                return Promise.resolve();
            }
            pause() {}
        };
        try {
            postMock
                .mockResolvedValueOnce({ audioBase64: 'c2VnMQ==' })
                .mockResolvedValueOnce({ audioBase64: 'c2VnMg==' })
                .mockResolvedValueOnce({ audioBase64: 'c2VnMw==' });

            const longAnswer = Array.from(
                { length: 45 },
                (_, i) => `Sentence ${i + 1} explains an important grammar rule clearly for Vietnamese learners.`
            ).join(' ');

            await speakWithVoice(longAnswer);

            expect(postMock).toHaveBeenCalledTimes(3);
            expect(played).toEqual([
                'data:audio/mp3;base64,c2VnMQ==',
                'data:audio/mp3;base64,c2VnMg==',
                'data:audio/mp3;base64,c2VnMw==',
            ]);
        } finally {
            globalThis.Audio = OriginalAudio;
        }
    });
});
