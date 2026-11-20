import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Keyboard, Lightbulb, Mic, Pencil, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LanguageToggle } from "@/components/app/LanguageToggle";
import { StepIndicator } from "@/components/app/StepIndicator";
import { PageIntro } from "@/components/app/PageIntro";
import { DemoNotice } from "@/components/app/DemoNotice";
import { useApp } from "@/lib/store";
import { SAMPLE_TRANSCRIPTS, suggestCategory, suggestLocality } from "@/lib/complaint";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/speak")({
  head: () => ({
    meta: [
      { title: "Speak your complaint — OneVoice India" },
      {
        name: "description",
        content: "Describe a civic problem by voice in Kannada or English, or type it instead.",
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

type Phase = "idle" | "listening" | "stopped";

function SpeakPage() {
  const { t, lang, draft, updateDraft, hydrated } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const [phase, setPhase] = useState<Phase>("idle");
  const [transcript, setTranscript] = useState("");
  const [editing, setEditing] = useState(false);
  const [typed, setTyped] = useState("");
  const [seconds, setSeconds] = useState(0);
  const sampleIdx = useRef(0);
  const timers = useRef<number[]>([]);

  // Restore previous text when returning to edit
  useEffect(() => {
    if (!hydrated || !draft?.description) return;
    if (draft.inputMode === "text") {
      setMode("text");
      setTyped(draft.description);
    } else {
      setTranscript(draft.description);
      setPhase("stopped");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearInterval(id));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const start = () => {
    clearTimers();
    setEditing(false);
    setTranscript("");
    setSeconds(0);
    setPhase("listening");
    const sample = SAMPLE_TRANSCRIPTS[lang][sampleIdx.current % SAMPLE_TRANSCRIPTS[lang].length] ?? "";
    const words = sample.split(" ");
    let i = 0;
    const wordTimer = window.setInterval(() => {
      i += 1;
      setTranscript(words.slice(0, i).join(" "));
      if (i >= words.length) {
        clearTimers();
        setPhase("stopped");
      }
    }, 240);
    const clock = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    timers.current.push(wordTimer, clock);
  };

  const stop = () => {
    clearTimers();
    setPhase("stopped");
  };

  const retry = () => {
    sampleIdx.current += 1;
    start();
  };

  const text = mode === "voice" ? transcript : typed;
  const canContinue = text.trim().length >= 10 && phase !== "listening";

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

      {/* Mode tabs */}
      <div role="tablist" aria-label="Input method" className="mt-8 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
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
              if (phase === "listening") stop();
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
              {phase === "listening" && (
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
                onClick={phase === "listening" ? stop : start}
                aria-label={phase === "listening" ? t("voice.stop") : t("voice.start")}
                aria-pressed={phase === "listening"}
                className={cn(
                  "relative grid size-32 cursor-pointer place-items-center rounded-full text-primary-foreground shadow-mic transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-4 active:scale-95",
                  phase === "listening" ? "bg-saffron text-saffron-foreground" : "bg-navy-gradient",
                )}
              >
                {phase === "listening" ? (
                  <Square className="size-10 fill-current" />
                ) : (
                  <Mic className="size-14" strokeWidth={2} />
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
              {phase === "listening" && (
                <>
                  {t("voice.listening")} <span className="tabular-nums text-muted-foreground">{mm}:{ss}</span>
                </>
              )}
              {phase === "stopped" && t("voice.stopped")}
            </p>
          </div>

          {/* Controls */}
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Button variant="default" onClick={start} disabled={phase === "listening"}>
              <Mic /> {t("voice.start")}
            </Button>
            <Button variant="saffron" onClick={stop} disabled={phase !== "listening"}>
              <Square /> {t("voice.stop")}
            </Button>
            <Button variant="outline" onClick={retry} disabled={phase === "idle"}>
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
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                {lang === "kn" ? "ಕನ್ನಡ" : "English"}
              </span>
            </div>
            {editing ? (
              <Textarea
                autoFocus
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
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
                    {transcript}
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
          <DemoNotice className="mt-4">{t("voice.demoNote")}</DemoNotice>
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
