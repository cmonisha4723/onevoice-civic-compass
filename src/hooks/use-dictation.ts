import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { classifyRecognitionError, createRecognition, type Recognition, type RecognitionErrorKind } from "@/lib/speech";

/** One-shot dictation in the selected language; final words are passed to `onText`. */
export function useDictation(lang: Lang, onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<Exclude<RecognitionErrorKind, null> | "unsupported" | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* already stopped */
    }
  }, []);

  const abort = useCallback(() => {
    const r = recRef.current;
    recRef.current = null;
    if (r) {
      r.onresult = r.onerror = r.onend = r.onstart = null;
      try {
        r.abort();
      } catch {
        /* already stopped */
      }
    }
    setListening(false);
  }, []);

  useEffect(() => abort, [abort, lang]);

  const start = useCallback(() => {
    abort();
    setError(null);
    const rec = createRecognition(lang);
    if (!rec) {
      setError("unsupported");
      return;
    }
    rec.continuous = false;
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res?.isFinal) text += ` ${res[0].transcript}`;
      }
      if (text.trim()) onTextRef.current(text.trim());
    };
    rec.onerror = (e) => {
      const kind = classifyRecognitionError(e.error);
      if (kind) setError(kind);
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setError("generic");
    }
  }, [abort, lang]);

  return { listening, error, start, stop };
}
