let cachedVoice: SpeechSynthesisVoice | null = null;

function pickBestJapaneseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedVoice;

  const jpVoices = voices.filter(
    (v) => v.lang.toLowerCase().startsWith('ja') || v.name.toLowerCase().includes('japanese')
  );
  if (!jpVoices.length) return null;

  // Prefer natural neural voices available on Windows/Edge/Chrome/macOS
  const preferredOrder = ['nanami', 'keita', 'google 日本語', 'kyoko', 'o-ren', 'haruka', 'ayumi'];
  for (const key of preferredOrder) {
    const found = jpVoices.find((v) => v.name.toLowerCase().includes(key));
    if (found) {
      cachedVoice = found;
      return found;
    }
  }

  cachedVoice = jpVoices[0];
  return cachedVoice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickBestJapaneseVoice();
  };
  pickBestJapaneseVoice();
}

export function speakJapanese(text: string, rate: number = 0.95): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      utter.rate = rate;
      utter.pitch = 1.0;

      const voice = pickBestJapaneseVoice();
      if (voice) {
        utter.voice = voice;
      }

      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    } catch {
      resolve();
    }
  });
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function getJapaneseVoiceName(): string {
  const voice = pickBestJapaneseVoice();
  return voice ? voice.name : 'Giọng ja-JP mặc định hệ thống';
}
