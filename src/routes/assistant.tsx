import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  Loader2,
  Mic,
  PencilLine,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StepIndicator } from "@/components/app/StepIndicator";
import { PageIntro } from "@/components/app/PageIntro";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { ReadAloudButton } from "@/components/app/ReadAloudButton";
import { useApp } from "@/lib/store";
import { categoryLabelKey, type Draft } from "@/lib/complaint";
import type { TKey } from "@/lib/i18n";
import { understandComplaint } from "@/lib/understand.functions";
import type { UnderstandFailure } from "@/lib/understand.server";
import type { ComplaintFields, FieldId, Turn, Understanding } from "@/lib/understanding";
import { useDictation } from "@/hooks/use-dictation";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI complaint assistant — OneVoice India" },
      {
        name: "description",
        content: "An AI assistant that understands your civic complaint in Kannada, Hindi or English and asks only for missing details.",
      },
      { property: "og:title", content: "AI complaint assistant — OneVoice India" },
      { property: "og:description", content: "Speak naturally; the assistant picks out the details and asks only for what's missing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
});

const FIELD_LABEL: Record<FieldId, TKey> = {
  category: "details.category",
  description: "details.description",
  city: "details.city",
  locality: "details.locality",
  location: "details.exact",
  duration: "details.duration",
};

const FALLBACK_Q: Partial<Record<FieldId, TKey>> = {
  category: "ai.q.category",
  description: "ai.q.description",
  city: "ai.q.city",
  locality: "ai.q.locality",
};

function fieldsFromDraft(d: Draft): ComplaintFields {
  const s = (v: string) => (v.trim() ? v.trim() : null);
  return {
    category: d.category,
    description: s(d.description),
    state: s(d.state),
    city: s(d.city),
    locality: s(d.locality),
    location: s(d.location),
    duration: s(d.duration),
  };
}

function AssistantPage() {
  const { t, lang, draft, hydrated, updateDraft } = useApp();
  const navigate = useNavigate();
  const understand = useServerFn(understandComplaint);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<UnderstandFailure | null>(null);
  const [result, setResult] = useState<Understanding | null>(null);
  const [answer, setAnswer] = useState("");
  const inFlight = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  const dictation = useDictation(lang, (text) => setAnswer((a) => [a.trim(), text].filter(Boolean).join(" ")));

  const conversation = draft?.conversation ?? [];
  const last = conversation[conversation.length - 1];

  const analyse = useCallback(
    async (convo: Turn[], base: Draft) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setBusy(true);
      setFailure(null);
      try {
        const res = await understand({ data: { lang, conversation: convo, current: fieldsFromDraft(base) } });
        if (!res.ok) {
          setFailure(res.reason);
          return;
        }
        const r = res.result;
        setResult(r);
        const f = r.fields;
        const question =
          r.followUpQuestion ??
          (r.missingEssential[0] && FALLBACK_Q[r.missingEssential[0]] ? t(FALLBACK_Q[r.missingEssential[0]]!) : null);
        updateDraft({
          category: f.category,
          description: f.description ?? base.description,
          state: f.state ?? base.state,
          city: f.city ?? (r.unsupportedCity ? "" : base.city),
          locality: f.locality ?? "",
          location: f.location ?? "",
          duration: f.duration ?? "",
          aiFilled: true,
          conversation: question ? [...convo, { role: "assistant", text: question }] : convo,
        });
      } catch {
        setFailure("unavailable");
      } finally {
        inFlight.current = false;
        setBusy(false);
      }
    },
    [lang, t, understand, updateDraft],
  );

  // Run automatically whenever the citizen has the last word.
  useEffect(() => {
    if (hydrated && draft && last?.role === "user" && !failure) void analyse(draft.conversation, draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, last?.text, last?.role]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [conversation.length, busy]);

  if (!hydrated) return <div className="mx-auto h-96 max-w-5xl px-4 pt-8" />;

  if (!draft || conversation.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-primary">{t("ai.empty")}</h1>
        <p className="mt-2 text-muted-foreground">{t("ai.emptyDesc")}</p>
        <Button variant="hero" size="lg" className="mt-6" asChild>
          <Link to="/speak">
            <Mic /> {t("home.start")}
          </Link>
        </Button>
      </div>
    );
  }

  const send = () => {
    const text = answer.trim();
    if (!text || busy) return;
    dictation.stop();
    setAnswer("");
    updateDraft({ conversation: [...conversation, { role: "user", text }] });
  };

  const waitingForAnswer = last?.role === "assistant" && !busy;
  const complete = result?.complete ?? false;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <StepIndicator current={1} />
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
          <Sparkles className="size-3.5" /> {t("ai.badge")}
        </span>
      </div>
      <PageIntro className="mt-3" title={t("ai.title")} subtitle={t("ai.subtitle")} />

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Conversation */}
        <section className="flex flex-col rounded-3xl border bg-card shadow-card">
          <ol className="flex-1 space-y-4 p-5 sm:p-6" aria-live="polite">
            {conversation.map((turn, i) => (
              <li key={i} className={cn("flex gap-3", turn.role === "user" && "flex-row-reverse")}>
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold",
                    turn.role === "user" ? "bg-saffron-soft text-saffron-foreground" : "bg-navy-gradient text-primary-foreground",
                  )}
                  aria-hidden
                >
                  {turn.role === "user" ? t("ai.you").slice(0, 2) : <Bot className="size-4" />}
                </span>
                <div className={cn("max-w-[85%] space-y-1", turn.role === "user" && "text-right")}>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {turn.role === "user" ? t("ai.you") : t("ai.assistant")}
                  </p>
                  <div
                    lang={lang}
                    className={cn(
                      "rounded-2xl px-4 py-3 text-left text-base leading-relaxed",
                      turn.role === "user" ? "rounded-tr-sm bg-primary text-primary-foreground" : "rounded-tl-sm bg-muted text-foreground",
                    )}
                  >
                    {turn.text}
                  </div>
                  {turn.role === "assistant" && i === conversation.length - 1 && (
                    <ReadAloudButton text={turn.text} variant="ghost" />
                  )}
                </div>
              </li>
            ))}

            {busy && (
              <li className="flex items-center gap-3 text-sm font-medium text-muted-foreground">
                <span className="grid size-9 place-items-center rounded-full bg-navy-gradient text-primary-foreground">
                  <Loader2 className="size-4 animate-spin" />
                </span>
                {t("ai.thinking")}
              </li>
            )}

            {complete && !busy && last?.role === "user" && (
              <li className="flex items-start gap-3 rounded-2xl bg-green-soft p-4 text-sm font-medium text-foreground">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-green" /> {t("ai.complete")}
              </li>
            )}
            <div ref={endRef} />
          </ol>

          {failure && (
            <div role="alert" className="m-5 mt-0 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 sm:m-6 sm:mt-0">
              <p className="flex items-center gap-2 font-semibold text-destructive">
                <AlertTriangle className="size-4" /> {t("ai.unavailableTitle")}
              </p>
              <p className="mt-1 text-sm text-foreground">{t(`ai.err.${failure}` as TKey)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => void analyse(conversation, draft)}>
                  <RotateCcw /> {t("ai.retry")}
                </Button>
                <Button size="sm" variant="default" onClick={() => navigate({ to: "/complaint" })}>
                  <PencilLine /> {t("ai.manual")}
                </Button>
              </div>
            </div>
          )}

          {/* Answer box */}
          {waitingForAnswer && !failure && (
            <div className="border-t p-4 sm:p-5">
              <label htmlFor="answer" className="text-sm font-semibold text-foreground">
                {t("ai.answerLabel")}
              </label>
              <div className="mt-2 flex items-end gap-2">
                <Textarea
                  id="answer"
                  lang={lang}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder={t("ai.answerPh")}
                  className="min-h-14 flex-1 rounded-2xl text-base"
                  rows={2}
                />
                <Button
                  type="button"
                  size="icon"
                  variant={dictation.listening ? "saffron" : "soft"}
                  onClick={dictation.listening ? dictation.stop : dictation.start}
                  aria-label={dictation.listening ? t("ai.stopAnswer") : t("ai.speakAnswer")}
                  aria-pressed={dictation.listening}
                  className="size-12 rounded-2xl"
                >
                  {dictation.listening ? <Square className="fill-current" /> : <Mic />}
                </Button>
                <Button type="button" variant="hero" className="h-12 rounded-2xl" onClick={send} disabled={!answer.trim()}>
                  <Send /> <span className="hidden sm:inline">{t("ai.send")}</span>
                </Button>
              </div>
              {dictation.error && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  {t(dictation.error === "unsupported" ? "voice.unsupported" : (`voice.err.${dictation.error}` as TKey))}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Extracted details */}
        <aside className="space-y-4">
          <ExtractedCard draft={draft} result={result} />
          <div className="flex flex-col gap-2">
            <Button
              variant={complete ? "hero" : "outline"}
              size="lg"
              onClick={() => navigate({ to: "/complaint" })}
              disabled={busy}
            >
              {complete && waitingForAnswer ? t("ai.skip") : t("ai.review")} <ArrowRight />
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/speak">
                <RotateCcw /> {t("ai.restart")}
              </Link>
            </Button>
          </div>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-green" /> {t("ai.privacy")}
          </p>
        </aside>
      </div>
    </div>
  );
}

function ExtractedCard({ draft, result }: { draft: Draft; result: Understanding | null }) {
  const { t } = useApp();
  const missing = new Set<FieldId>(result ? [...result.missingEssential, ...result.missingOptional] : []);
  const rows: { id: FieldId; value: string }[] = [
    { id: "description", value: draft.description },
    { id: "city", value: draft.city ? `${draft.city}, ${draft.state}` : "" },
    { id: "locality", value: draft.locality },
    { id: "location", value: draft.location },
    { id: "duration", value: draft.duration },
  ];
  const department = result?.department;

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-card">
      <h2 className="font-display text-base font-bold text-primary">{t("ai.extracted")}</h2>
      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-muted p-3">
        {draft.category ? (
          <>
            <CategoryIcon id={draft.category} className="size-10" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("details.category")}</p>
              <p className="font-semibold text-foreground">{t(categoryLabelKey(draft.category))}</p>
            </div>
          </>
        ) : (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("details.category")}</p>
            <p className="text-sm text-muted-foreground">{t("ai.notYet")}</p>
          </div>
        )}
      </div>
      <dl className="mt-3 divide-y">
        {rows.map((r) => (
          <div key={r.id} className="py-2.5">
            <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t(FIELD_LABEL[r.id])}
              {missing.has(r.id) && result?.missingEssential.includes(r.id) && (
                <span className="rounded-full bg-saffron-soft px-2 py-0.5 text-[0.65rem] normal-case tracking-normal text-saffron-foreground">
                  {t("ai.stillNeeded")}
                </span>
              )}
            </dt>
            <dd lang={draft.language} className={cn("mt-0.5 text-sm", r.value ? "text-foreground" : "text-muted-foreground")}>
              {r.value || t("ai.notYet")}
            </dd>
          </div>
        ))}
      </dl>
      {result?.unsupportedCity && (
        <p className="mt-2 rounded-xl bg-saffron-soft p-3 text-sm text-saffron-foreground">
          {t("ai.cityUnsupported", { city: result.unsupportedCity })}
        </p>
      )}
      {department && (
        <div className="mt-3 flex gap-3 rounded-2xl border border-dashed border-green/40 bg-green-soft p-3">
          <Building2 className="mt-0.5 size-5 shrink-0 text-green" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-green">{t("ai.deptLabel")}</p>
            <p className="text-sm font-semibold text-foreground">{department}</p>
            {result?.departmentSource === "ai" && <p className="text-xs text-muted-foreground">{t("ai.deptFromAi")}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
