/**
 * Deterministic browser speech recognition for the recording e2e specs.
 * Native Chromium SpeechRecognition exists in headless but cannot produce results
 * without a speech service, so the live transcript is emitted explicitly by the test.
 */
export async function stubLiveSpeech(page) {
    await page.addInitScript(() => {
        class FakeRecognition {
            constructor() {
                window.__recognition = this;
            }

            start() {
                window.__recognitionStarted = true;
            }

            stop() {
                this.onend?.();
            }
        }

        window.SpeechRecognition = FakeRecognition;
        window.webkitSpeechRecognition = FakeRecognition;
        window.__emitSpeech = (text, isFinal = true) => {
            const alternative = [{ transcript: text }];
            const result = Object.assign(alternative, { isFinal });
            window.__recognition?.onresult?.({
                resultIndex: 0,
                results: [result],
            });
        };
    });
}

export async function stubNoSpeechRecognition(page) {
    await page.addInitScript(() => {
        for (const key of ['SpeechRecognition', 'webkitSpeechRecognition']) {
            try {
                Object.defineProperty(window, key, {
                    value: undefined,
                    configurable: true,
                    writable: true,
                });
            } catch {
                /* ignore */
            }
        }
    });
}
