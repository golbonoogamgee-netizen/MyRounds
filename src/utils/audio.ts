let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio(): void {
  getAudioContext();
}

export function playBeep(frequency: number, enabled = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Audio playback unavailable
  }
}

export function stopSpeech(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore
  }
}

export function speakCue(mainText: string, jokeText?: string, enabled = true): void {
  if (!enabled) return;
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const allEnglish = window.speechSynthesis
      .getVoices()
      .filter((v) => v.lang.toLowerCase().startsWith('en'));
    const maleVoices = allEnglish.filter((v) =>
      /\bmale\b|\b(guy|ryan|andrew|brian|christopher|eric|daniel|alex|aaron|arthur|david|mark|george)\b/i.test(
        v.name
      )
    );
    const pool = maleVoices.length > 0 ? maleVoices : allEnglish;
    const voice =
      pool.find((v) => /natural|neural|online|google/i.test(v.name)) || pool[0];
    const pitchBase = maleVoices.length > 0 ? 1 : 0.75;

    const enqueue = (text: string, pitch: number, rate: number) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = voice?.lang || 'en-US';
      if (voice) utterance.voice = voice;
      utterance.pitch = pitch;
      utterance.rate = rate;
      window.speechSynthesis.speak(utterance);
    };

    enqueue(mainText, pitchBase * 1.1, 1.15);
    if (jokeText) {
      enqueue(jokeText, pitchBase * 1.25, 1.1);
    }
  } catch {
    // SpeechSynthesis unavailable
  }
}

export interface WakeLockController {
  release: () => Promise<void>;
}

export async function requestWakeLock(): Promise<WakeLockController | null> {
  try {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      const nav = navigator as Navigator & {
        wakeLock: { request: (type: 'screen') => Promise<WakeLockController> };
      };
      return await nav.wakeLock.request('screen');
    }
  } catch {
    // Wake lock not permitted or unsupported
  }
  return null;
}
