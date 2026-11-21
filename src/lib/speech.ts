/**
 * Thin wrappers around the browser Web Speech API (recognition + synthesis).
 * Everything here runs only from event handlers / effects, never during render or SSR.
 */
import { localeFor, type Lang } from "./i18n";

/* ---------- Speech recognition ---------- */

export interface RecognitionAlternative {
  transcript: string;
}
export interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}
export interface RecognitionEvent {
  resultIndex: number;
  results: { length: number; [i: number]: RecognitionResult };
}
export interface RecognitionErrorEvent {
  error: string;
}
export interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

export function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function createRecognition(lang: Lang): Recognition | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;
  const r = new Ctor();
  r.lang = localeFor(lang);
  r.continuous = true;
  r.interimResults = true;
  r.maxAlternatives = 1;
  return r;
}

export type RecognitionErrorKind = "denied" | "noSpeech" | "noMic" | "network" | "lang" | "generic" | null;

/** Maps Web Speech API error codes to user-facing message kinds. `aborted` is ours, so it is silent. */
export function classifyRecognitionError(code: string): RecognitionErrorKind {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "denied";
    case "no-speech":
      return "noSpeech";
    case "audio-capture":
      return "noMic";
    case "network":
      return "network";
    case "language-not-supported":
      return "lang";
    case "aborted":
      return null;
    default:
      return "generic";
  }
}

/* ---------- Speech synthesis ---------- */

export function isSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      resolve(synth.getVoices());
    };
    synth.addEventListener("voiceschanged", done);
    window.setTimeout(done, 1200);
  });
}

/** Picks the best voice for a language: exact locale first, then any voice of the same language. */
export function pickVoice<V extends { lang: string }>(voices: V[], lang: Lang): V | null {
  const locale = localeFor(lang).toLowerCase();
  const norm = (s: string) => s.toLowerCase().replace("_", "-");
  return (
    voices.find((v) => norm(v.lang) === locale) ??
    voices.find((v) => norm(v.lang).split("-")[0] === lang) ??
    null
  );
}

export type SpeakOutcome = "ok" | "unsupported" | "noVoice";

export async function speakText(text: string, lang: Lang, onEnd?: () => void): Promise<SpeakOutcome> {
  if (!isSynthesisSupported()) return "unsupported";
  const voice = pickVoice(await loadVoices(), lang);
  if (!voice) return "noVoice";
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.95;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  synth.speak(u);
  return "ok";
}

export function stopSpeaking() {
  if (isSynthesisSupported()) window.speechSynthesis.cancel();
}
