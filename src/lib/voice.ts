// Voice — browser Web Speech API (speechSynthesis + SpeechRecognition).
// This is the MVP voice layer. In Phase 2 it is replaced by Bhashini
// TTS/STT, which covers Assamese and other NER languages properly;
// the browser API is used here because it needs no account, no key
// and no network, so it works offline on the tablet. Every call fails
// gracefully: if the API is absent, the app simply shows text and
// the caller shows a "voice not available" note instead of crashing.
import type { Lang } from './types';
import { LANGS } from './i18n';

export function voiceSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function recognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

/** Speak text aloud in the current language. No-op if unsupported. */
export function speak(text: string, lang: Lang): void {
  if (!voiceSupported() || !text) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANGS.find((l) => l.code === lang)?.speech ?? 'en-IN';
    u.rate = 0.85; // slower than normal — easier for elderly listeners
    window.speechSynthesis.speak(u);
  } catch {
    // ignore — voice is an enhancement, never a blocker
  }
}

/** Play a short tone (WebAudio) — used by Sequence Recall so the game
 *  works even when speech synthesis is unavailable. */
export function tone(freq: number, ms = 350): void {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.value = 0.15;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000);
    osc.onended = () => void ctx.close();
  } catch {
    // ignore
  }
}

export type VoiceCommand = 'home' | 'reminders' | 'progress' | 'memory' | 'sequence' | 'routine' | 'pattern' | 'family' | 'story' | 'orientation';

/** Listen once and map a spoken phrase to a navigation command.
 *  Returns null (via onResult) when nothing was understood. */
export function listenOnce(
  onResult: (cmd: VoiceCommand | null, heard: string) => void,
  onError: () => void,
): (() => void) | null {
  const w = window as unknown as Record<string, unknown>;
  const Ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | (new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: { transcript: string }[][] }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      })
    | undefined;
  if (!Ctor) {
    onError();
    return null;
  }
  const rec = new Ctor();
  rec.lang = 'en-IN';
  rec.interimResults = false;
  rec.onresult = (e) => {
    const heard = (e.results[0]?.[0]?.transcript ?? '').toLowerCase();
    let cmd: VoiceCommand | null = null;
    if (/home|ghar|ghor/.test(heard)) cmd = 'home';
    else if (/remind/.test(heard)) cmd = 'reminders';
    else if (/progress|score/.test(heard)) cmd = 'progress';
    else if (/memory|match/.test(heard)) cmd = 'memory';
    else if (/sequence|colour|color|pattern/.test(heard)) cmd = 'sequence';
    else if (/routine|day/.test(heard)) cmd = 'routine';
    else if (/family|photo/.test(heard)) cmd = 'family';
    else if (/story/.test(heard)) cmd = 'story';
    else if (/orientation|today|date|time/.test(heard)) cmd = 'orientation';
    onResult(cmd, heard);
  };
  rec.onerror = () => onError();
  rec.onend = () => undefined;
  try {
    rec.start();
  } catch {
    onError();
    return null;
  }
  return () => {
    try {
      rec.stop();
    } catch {
      // ignore
    }
  };
}
