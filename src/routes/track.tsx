import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Circle, Copy, FilePlus2, PartyPopper, Search, SearchX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StepIndicator } from "@/components/app/StepIndicator";
import { PageIntro } from "@/components/app/PageIntro";
import { DemoNotice } from "@/components/app/DemoNotice";
import { ComplaintSummary } from "@/components/app/ComplaintSummary";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { useApp } from "@/lib/store";
import { localeFor, localize } from "@/lib/i18n";
import { ReadAloudButton } from "@/components/app/ReadAloudButton";
import {
  SAMPLE_COMPLAINTS,
  STATUS_FLOW,
  categoryLabelKey,
  findComplaint,
  normaliseReference,
  statusLabelKey,
  type Complaint,
  type StatusId,
} from "@/lib/complaint";
import { cn } from "@/lib/utils";

interface TrackSearch {
  ref?: string;
  created?: boolean;
}

export const Route = createFileRoute("/track")({
  validateSearch: (s: Record<string, unknown>): TrackSearch => {
    const ref = s["ref"];
    const created = s["created"];
    return {
      ...(typeof ref === "string" && ref ? { ref } : {}),
      ...(created === true || created === "true" ? { created: true } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Track complaint — OneVoice India" },
      { name: "description", content: "Check the status of a civic complaint using its OneVoice reference number." },
      { property: "og:title", content: "Track complaint — OneVoice India" },
      { property: "og:description", content: "Follow your complaint from registration to resolution." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrackPage,
});

function useFormatDate() {
  const { lang } = useApp();
  return (iso: string) =>
    new Intl.DateTimeFormat(localeFor(lang), {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
}

function TrackPage() {
  const { t, complaints, hydrated } = useApp();
  const { ref, created } = Route.useSearch();
  const navigate = useNavigate({ from: "/track" });
  const [query, setQuery] = useState(ref ?? "");
  const [emptyError, setEmptyError] = useState(false);

  useEffect(() => setQuery(ref ?? ""), [ref]);

  const result: Complaint | null = ref && hydrated ? findComplaint(ref, complaints) : null;
  const searched = !!ref && hydrated;

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const r = normaliseReference(query);
    setEmptyError(!r);
    if (r) navigate({ search: { ref: r } });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-8 sm:px-6">
      {created && <StepIndicator current={3} />}
      {created && result && (
        <section className="mt-8 overflow-hidden rounded-3xl bg-navy-gradient p-6 text-primary-foreground shadow-lift sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-saffron text-saffron-foreground">
              <PartyPopper className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold">{t("track.registered")}</h1>
              <p className="mt-1 text-primary-foreground/80">{t("track.registeredDesc")}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <code className="rounded-xl bg-primary-foreground/10 px-4 py-2.5 font-display text-xl font-bold tracking-wide">
                  {result.reference}
                </code>
                <Button
                  variant="saffron"
                  size="sm"
                  onClick={() => {
                    void navigator.clipboard?.writeText(result.reference);
                    toast.success(t("track.copied"));
                  }}
                >
                  <Copy /> {t("track.copy")}
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {!created && <PageIntro title={t("track.title")} subtitle={t("track.subtitle")} />}

      <form onSubmit={submit} className={cn("flex gap-2", created ? "mt-6" : "mt-6")} role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setEmptyError(false);
            }}
            aria-invalid={emptyError}
            placeholder={t("track.placeholder")}
            aria-label={t("track.placeholder")}
            className="h-14 rounded-2xl pl-12 font-display text-base uppercase tracking-wide placeholder:normal-case placeholder:tracking-normal"
          />
        </div>
        <Button type="submit" variant="hero" size="xl">
          <span className="hidden sm:inline">{t("track.search")}</span>
          <Search className="sm:hidden" />
        </Button>
      </form>
      {emptyError && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          {t("track.enterRef")}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">{t("track.try")}</span>
        {SAMPLE_COMPLAINTS.map((c) => (
          <button
            key={c.reference}
            type="button"
            onClick={() => navigate({ search: { ref: c.reference } })}
            className="cursor-pointer rounded-full border bg-card px-3 py-1 font-mono text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
          >
            {c.reference}
          </button>
        ))}
      </div>

      {searched && !result && (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed bg-muted/50 p-8 text-center">
          <SearchX className="size-10 text-muted-foreground" />
          <p className="mt-3 font-semibold text-foreground">{t("track.notFound")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("track.notFoundHint")}</p>
        </div>
      )}

      {result && <ComplaintResult complaint={result} />}

      {hydrated && complaints.length > 0 && !result && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-primary">{t("track.yours")}</h2>
          <ul className="mt-3 space-y-2">
            {complaints.map((c) => (
              <li key={c.reference}>
                <button
                  type="button"
                  onClick={() => navigate({ search: { ref: c.reference } })}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border bg-card p-3.5 text-left shadow-card transition-colors hover:bg-primary-soft"
                >
                  <CategoryIcon id={c.category} className="size-10" />
                  <span className="flex-1">
                    <span className="block font-mono text-sm font-bold text-primary">{c.reference}</span>
                    <span className="block text-sm text-muted-foreground">
                      {t(categoryLabelKey(c.category))} · {c.locality}
                    </span>
                  </span>
                  <StatusPill status={c.status} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {created && (
        <div className="mt-8">
          <Button variant="outline" size="lg" asChild>
            <Link to="/speak">
              <FilePlus2 /> {t("track.newComplaint")}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: StatusId }) {
  const { t } = useApp();
  const tone =
    status === "resolved"
      ? "bg-green-soft text-green"
      : status === "registered"
        ? "bg-primary-soft text-primary"
        : "bg-saffron-soft text-saffron-foreground";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", tone)}>
      <span className="size-1.5 rounded-full bg-current" />
      {t(statusLabelKey(status))}
    </span>
  );
}

function ComplaintResult({ complaint }: { complaint: Complaint }) {
  const { t, lang } = useApp();
  const fmt = useFormatDate();
  const reached = STATUS_FLOW.indexOf(complaint.status);

  return (
    <div className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <section className="rounded-3xl border bg-card p-5 shadow-card sm:p-7">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("track.status")}</p>
            <p className="mt-0.5 font-mono text-base font-bold text-primary">{complaint.reference}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("track.filed")}: {fmt(complaint.createdAt)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-saffron/40 bg-saffron-soft px-2.5 py-1 text-xs font-bold text-saffron-foreground">
              {t("track.demoTag")}
            </span>
            <StatusPill status={complaint.status} />
          </div>
        </div>
        <ComplaintSummary data={complaint} />
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-card sm:p-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-primary">{t("track.timeline")}</h2>
          <ReadAloudButton
            variant="ghost"
            text={t("track.spoken", {
              ref: complaint.reference.split("").join(" "),
              status: t(statusLabelKey(complaint.status)),
            })}
          />
        </div>
        <ol className="mt-5">
          {STATUS_FLOW.map((s, i) => {
            const event = complaint.timeline.find((e) => e.status === s);
            const done = i <= reached;
            const current = i === reached && s !== "resolved";
            return (
              <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                {i < STATUS_FLOW.length - 1 && (
                  <span
                    className={cn("absolute left-[0.6875rem] top-7 h-[calc(100%-1.75rem)] w-0.5", i < reached ? "bg-green" : "bg-border")}
                    aria-hidden
                  />
                )}
                <span className="relative z-10 mt-0.5">
                  {done ? (
                    <CheckCircle2 className={cn("size-6 fill-card", current ? "text-saffron" : "text-green")} />
                  ) : (
                    <Circle className="size-6 fill-card text-border" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className={cn("font-semibold", done ? "text-foreground" : "text-muted-foreground")}>
                    {t(statusLabelKey(s))}
                  </p>
                  {event ? (
                    <>
                      <p className="text-xs text-muted-foreground">{fmt(event.at)}</p>
                      <p className="mt-1 text-sm text-foreground/80">{localize(event.note, lang)}</p>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">{t("status.pending")}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <DemoNotice className="mt-6">{t("demo.banner")}</DemoNotice>
      </section>
    </div>
  );
}
