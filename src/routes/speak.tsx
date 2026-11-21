import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Check, Keyboard, Lightbulb, Mic, MicOff, Pencil, RotateCcw, ShieldCheck, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LanguageToggle } from "@/components/app/LanguageToggle";
import { StepIndicator } from "@/components/app/StepIndicator";
import { PageIntro } from "@/components/app/PageIntro";
import { ReadAloudButton } from "@/components/app/ReadAloudButton";
import { useApp } from "@/lib/store";
import { suggestCategory, suggestLocality } from "@/lib/complaint";
import { languageName, type TKey } from "@/lib/i18n";
import {
  classifyRecognitionError,
  createRecognition,
  getRecognitionCtor,
  type Recognition,
  type RecognitionErrorKind,
} from "@/lib/speech";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/speak")({
  head: () => ({
    meta: [
      { title: "Speak your complaint — OneVoice India" },
      {
        name: "description",
        content: "Describe a civic problem by voice in Kannada, Hindi or English, or type it instead.",
      },
      { property: "og:title", content: "Speak your complaint — OneVoice India" },
      {
        property: "og:description",
        content: "A voice-first way to describe potholes, garbage, water and streetlight issues.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SpeakPage,
});

type Phase = "idle" | "requesting" | "listening" | "stopped";
type VoiceError = Exclude<RecognitionErrorKind, null> | "unsupported";

const ERROR_KEYS: Record<VoiceError, TKey> = {
  unsupported: "voice.unsupported",
  denied: "voice.err.denied",
  noSpeech: "voice.err.noSpeech",
  noMic: "voice.err.noMic",
  network: "voice.err.network",
  lang: "voice.err.lang",
  generic: "voice.err.generic",
};

const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" ");

function SpeakPage() {
  const { t, lang, draft, updateDraft, hydrated } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const [phase, setPhase] = useState<Phase>("idle");
  const [committed, setCommitted] = useState("");
  const [interim, setInterim] = useState("");
  const [editing, setEditing] = useState(false);
  const [typed, setTyped] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState<VoiceError | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const interimRef = useRef("");

  const transcript = join(committed, interim);

  useEffect(() => {
    const ok = !!getRecognitionCtor();
    setSupported(ok);
    if (!ok) setError("unsupported");
  }, []);

  // Restore previous text when returning to edit
  useEffect(() => {
    if (!hydrated || !draft?.description) return;
    if (draft.inputMode === "text") {
      setMode("text");
      setTyped(draft.description);
    } else {
      setCommitted(draft.description);
      setPhase("stopped");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // Clock while listening
  useEffect(() => {
    if (phase !== "listening") return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const abort = () => {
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
  };

  // Stop listening on unmount or when the language changes (the locale is fixed per session)
  useEffect(() => abort, []);
  useEffect(() => {
    if (recRef.current) {
      abort();
      interimRef.current = "";
      setInterim("");
      setPhase((p) => (p === "idle" ? p : "stopped"));
    }
  }, [lang]);

  const start = (fresh = false) => {
    abort();
    setError(null);
    setEditing(false);
    interimRef.current = "";
    setInterim("");
    if (fresh) setCommitted("");
    const rec = createRecognition(lang);
    if (!rec) {
      setSupported(false);
      setError("unsupported");
      return;
    }
    recRef.current = rec;
    setSeconds(0);
    setPhase("requesting");
    rec.onstart = () => setPhase("listening");
    rec.onresult = (e) => {
      let finalText = "";
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (!res) continue;
        if (res.isFinal) finalText += ` ${res[0].transcript}`;
        else interimText += ` ${res[0].transcript}`;
      }
      if (finalText.trim()) setCommitted((prev) => join(prev, finalText));
      interimRef.current = interimText.trim();
      setInterim(interimRef.current);
    };
    rec.onerror = (e) => {
      const kind = classifyRecognitionError(e.error);
      if (kind) setError(kind);
    };
    rec.onend = () => {
      recRef.current = null;
      const last = interimRef.current;
      interimRef.current = "";
      setInterim("");
      if (last) setCommitted((prev) => join(prev, last));
      setPhase("stopped");
    };
    try {
      rec.start();
    } catch {
      setError("generic");
      setPhase("stopped");
    }
  };

  const stop = () => {
    const r = recRef.current;
    if (r) {
      try {
        r.stop(); // onend commits the last words and sets "stopped"
      } catch {
        setPhase("stopped");
      }
    } else setPhase("stopped");
  };

  const retry = () => start(true);
  const active = phase === "listening" || phase === "requesting";

  const text = mode === "voice" ? transcript : typed;
  const canContinue = text.trim().length >= 10 && !active;

  const proceed = () => {
    const category = suggestCategory(text);
    const locality = suggestLocality(text);
    const autoFilled = !!(category || locality);
    updateDraft({
      description: text.trim(),
      inputMode: mode,
      language: lang,
      ...(category && !draft?.category ? { category } : {}),
      ...(locality && !draft?.locality ? { locality, state: "Karnataka", city: "Bengaluru" } : {}),
      autoFilled,
    });
    navigate({ to: "/complaint" });
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-8 sm:px-6">
      <StepIndicator current={0} />
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageIntro title={t("voice.title")} subtitle={t("voice.subtitle")} />
        <LanguageToggle className="self-start sm:self-auto" />
      </div>
      <ReadAloudButton text={`${t("voice.title")}. ${t("voice.instructions")}`} label={t("voice.hear")} className="mt-4" />

      {/* Mode tabs */}
      <div role="tablist" aria-label={t("voice.inputMethod")} className="mt-8 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {(
          [
            ["voice", Mic, t("voice.tabVoice")],
            ["text", Keyboard, t("voice.tabText")],
          ] as const
        ).map(([id, Icon, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={mode === id}
            onClick={() => {
              if (active) stop();
              setMode(id);
            }}
            className={cn(
              "flex cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all",
              mode === id ? "bg-card text-primary shadow-card" : "text-muted-foreground hover:text-primary",
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      {mode === "voice" ? (
        <section className="mt-6 rounded-3xl border bg-card p-6 shadow-card sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="relative grid size-44 place-items-center">
              {active && (
                <>
                  <span className="absolute inset-4 rounded-full bg-primary/30 animate-mic-ring" aria-hidden />
                  <span
                    className="absolute inset-4 rounded-full bg-saffron/30 animate-mic-ring [animation-delay:0.6s]"
                    aria-hidden
                  />
                </>
              )}
              <button
                type="button"
                onClick={active ? stop : () => start()}
                aria-label={active ? t("voice.stop") : t("voice.start")}
                aria-pressed={active}
                className={cn(
                  "relative grid size-32 cursor-pointer place-items-center rounded-full text-primary-foreground shadow-mic transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-4 active:scale-95",
                  active ? "bg-saffron text-saffron-foreground" : "bg-navy-gradient",
                  !supported && "opacity-60",
                )}
              >
                {active ? (
                  <Square className="size-10 fill-current" />
                ) : supported ? (
                  <Mic className="size-14" strokeWidth={2} />
                ) : (
                  <MicOff className="size-14" strokeWidth={2} />
                )}
              </button>
            </div>

            <div className="mt-2 flex h-8 items-center gap-1" aria-hidden>
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-full w-1.5 rounded-full",
                    phase === "listening" ? "bg-primary animate-wave-bar" : "h-1.5 bg-border",
                  )}
                  style={phase === "listening" ? { animationDelay: `${(i % 7) * 0.09}s` } : undefined}
                />
              ))}
            </div>

            <p className="mt-3 font-display text-lg font-semibold text-primary" aria-live="polite">
              {phase === "idle" && t("voice.tapToStart")}
              {phase === "requesting" && t("voice.requesting")}
              {phase === "listening" && (
                <>
                  {t("voice.listening")} <span className="tabular-nums text-muted-foreground">{mm}:{ss}</span>
                </>
              )}
              {phase === "stopped" && t("voice.stopped")}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive sm:flex-row sm:items-center"
            >
              <AlertTriangle className="size-5 shrink-0" aria-hidden />
              <p className="flex-1 font-medium">{t(ERROR_KEYS[error])}</p>
              <Button variant="outline" size="sm" onClick={() => setMode("text")}>
                <Keyboard /> {t("voice.tabText")}
              </Button>
            </div>
          )}

          {/* Controls */}
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Button variant="default" onClick={() => start()} disabled={active || !supported}>
              <Mic /> {t("voice.start")}
            </Button>
            <Button variant="saffron" onClick={stop} disabled={!active}>
              <Square /> {t("voice.stop")}
            </Button>
            <Button variant="outline" onClick={retry} disabled={phase === "idle" || active || !supported}>
              <RotateCcw /> {t("voice.retry")}
            </Button>
            <Button
              variant="outline"
              onClick={() => setEditing((e) => !e)}
              disabled={phase !== "stopped" || !transcript}
            >
              {editing ? <Check /> : <Pencil />} {editing ? t("voice.doneEdit") : t("voice.edit")}
            </Button>
          </div>

          {/* Transcript */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                {t("voice.transcript")}
              </h2>
              <span className="flex items-center gap-2">
                {transcript && !active && <ReadAloudButton text={transcript} variant="ghost" />}
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  {languageName(lang)}
                </span>
              </span>
            </div>
            {editing ? (
              <Textarea
                autoFocus
                value={committed}
                onChange={(e) => setCommitted(e.target.value)}
                lang={lang}
                className="min-h-32 rounded-2xl text-base leading-relaxed"
                aria-label={t("voice.transcript")}
              />
            ) : (
              <div
                lang={lang}
                aria-live="polite"
                className="min-h-32 rounded-2xl border border-dashed bg-muted/60 p-4 text-base leading-relaxed text-foreground"
              >
                {transcript ? (
                  <>
                    {committed}
                    {interim && <span className="text-muted-foreground"> {interim}</span>}
                    {phase === "listening" && (
                      <span className="ml-0.5 inline-block h-5 w-0.5 translate-y-1 bg-primary animate-caret" />
                    )}
                  </>
                ) : (
                  <span className="text-muted-foreground">{t("voice.transcriptEmpty")}</span>
                )}
              </div>
            )}
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-green" aria-hidden />
            {t("voice.privacyNote")}
          </p>
        </section>
      ) : (
        <section className="mt-6 rounded-3xl border bg-card p-6 shadow-card sm:p-8">
          <label htmlFor="typed" className="text-sm font-semibold text-foreground">
            {t("voice.textLabel")}
          </label>
          <Textarea
            id="typed"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={t("voice.textPlaceholder")}
            lang={lang}
            className="mt-2 min-h-44 rounded-2xl text-base leading-relaxed"
          />
          <p className="mt-2 text-right text-xs text-muted-foreground">{typed.length} / 1000</p>
        </section>
      )}

      {/* Tips */}
      <aside className="mt-6 rounded-2xl bg-green-soft p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-green">
          <Lightbulb className="size-4" /> {t("voice.tipsTitle")}
        </h2>
        <ul className="mt-2 grid gap-1.5 text-sm text-foreground sm:grid-cols-3">
          {[t("voice.tip1"), t("voice.tip2"), t("voice.tip3")].map((tip) => (
            <li key={tip} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-green" /> {tip}
            </li>
          ))}
        </ul>
      </aside>

      <div className="sticky bottom-20 z-10 mt-6 md:static">
        <Button variant="hero" size="xl" className="w-full" onClick={proceed} disabled={!canContinue}>
          {t("voice.continue")} <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
