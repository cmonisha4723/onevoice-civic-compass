import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Building2, Check, MapPin, Mic, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StepIndicator } from "@/components/app/StepIndicator";
import { PageIntro } from "@/components/app/PageIntro";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { useApp } from "@/lib/store";
import {
  CATEGORY_IDS,
  STATES,
  categoryDescKey,
  categoryLabelKey,
  citiesFor,
  emptyDraft,
  missingFields,
  suggestDepartment,
  type Draft,
} from "@/lib/complaint";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/complaint")({
  head: () => ({
    meta: [
      { title: "Complaint details — OneVoice India" },
      {
        name: "description",
        content: "Choose a category, describe the problem and add the exact location of your civic complaint.",
      },
      { property: "og:title", content: "Complaint details — OneVoice India" },
      { property: "og:description", content: "Add category, description and location for your civic complaint." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ComplaintPage,
});

function ComplaintPage() {
  const { t, draft: stored, updateDraft, hydrated, lang } = useApp();
  const navigate = useNavigate();
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    if (hydrated && !stored) updateDraft({ language: lang });
  }, [hydrated, stored, updateDraft, lang]);

  const draft: Draft = stored ?? emptyDraft(lang);
  const missing = attempted ? missingFields(draft) : [];
  const department = suggestDepartment(draft.category, draft.city);
  const err = (f: keyof Draft) => missing.includes(f);

  const onContinue = () => {
    setAttempted(true);
    if (missingFields(draft).length === 0) navigate({ to: "/confirm" });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-8 sm:px-6">
      <StepIndicator current={1} />
      <PageIntro className="mt-8" title={t("details.title")} subtitle={t("details.subtitle")} />

      {draft.aiFilled && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary">
          <Sparkles className="size-3.5" /> {t("details.autoFilled")}
        </p>
      )}
      {missing.length > 0 && (
        <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          {t("details.required")}
        </p>
      )}

      {/* Category */}
      <section className="mt-6 rounded-3xl border bg-card p-5 shadow-card sm:p-7">
        <h2 className="text-lg font-bold text-primary">
          {t("details.category")} <span className="text-destructive">*</span>
        </h2>
        <div role="radiogroup" aria-label={t("details.category")} className="mt-4 grid gap-3 sm:grid-cols-2">
          {CATEGORY_IDS.map((id) => {
            const active = draft.category === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => updateDraft({ category: id })}
                className={cn(
                  "relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40",
                  err("category") && "border-destructive/50",
                )}
              >
                <CategoryIcon id={id} />
                <span className="flex-1">
                  <span className="block font-semibold text-foreground">{t(categoryLabelKey(id))}</span>
                  <span className="block text-sm text-muted-foreground">{t(categoryDescKey(id))}</span>
                </span>
                {active && (
                  <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {err("category") && <FieldError>{t("details.err.category")}</FieldError>}
      </section>

      {/* Description */}
      <section className="mt-5 rounded-3xl border bg-card p-5 shadow-card sm:p-7">
        <Label htmlFor="description" className="text-lg font-bold text-primary">
          {t("details.description")} <span className="text-destructive">*</span>
        </Label>
        <p className="mt-1 text-sm text-muted-foreground">{t("details.descriptionHint")}</p>
        <Textarea
          id="description"
          lang={draft.language}
          value={draft.description}
          onChange={(e) => updateDraft({ description: e.target.value })}
          aria-invalid={err("description")}
          className={cn("mt-3 min-h-32 rounded-2xl text-base leading-relaxed", err("description") && "border-destructive")}
        />
        {err("description") && <FieldError>{t("details.err.description")}</FieldError>}
      </section>

      {/* Location */}
      <section className="mt-5 rounded-3xl border bg-card p-5 shadow-card sm:p-7">
        <h2 className="flex items-center gap-2 text-lg font-bold text-primary">
          <MapPin className="size-5 text-saffron" /> {t("details.location")}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={t("details.state")} required>
            <Select
              value={draft.state}
              onValueChange={(v) => updateDraft({ state: v, city: citiesFor(v)[0] ?? "" })}
            >
              <SelectTrigger className="h-12 rounded-xl" aria-label={t("details.state")}>
                <SelectValue placeholder={t("details.select")} />
              </SelectTrigger>
              <SelectContent>
                {STATES.map((s) => (
                  <SelectItem key={s.name} value={s.name}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("details.city")} required>
            <Select value={draft.city} onValueChange={(v) => updateDraft({ city: v })}>
              <SelectTrigger className="h-12 rounded-xl" aria-label={t("details.city")}>
                <SelectValue placeholder={t("details.select")} />
              </SelectTrigger>
              <SelectContent>
                {citiesFor(draft.state).map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("details.locality")} required htmlFor="locality">
            <Input
              id="locality"
              value={draft.locality}
              onChange={(e) => updateDraft({ locality: e.target.value })}
              placeholder={t("details.localityPh")}
              aria-invalid={err("locality")}
              className={cn("h-12 rounded-xl text-base", err("locality") && "border-destructive")}
            />
            {err("locality") && <FieldError>{t("details.err.locality")}</FieldError>}
          </Field>
          <Field label={t("details.duration")} htmlFor="duration">
            <Input
              id="duration"
              value={draft.duration}
              onChange={(e) => updateDraft({ duration: e.target.value })}
              placeholder={t("details.durationPh")}
              className="h-12 rounded-xl text-base"
            />
          </Field>
          <Field label={t("details.exact")} htmlFor="exact">
            <Input
              id="exact"
              value={draft.location}
              onChange={(e) => updateDraft({ location: e.target.value })}
              placeholder={t("details.exactPh")}
              className="h-12 rounded-xl text-base"
            />
          </Field>
        </div>
      </section>

      {/* Department */}
      <section className="mt-5 flex gap-4 rounded-3xl border-2 border-dashed border-green/40 bg-green-soft p-5 sm:p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-green text-green-foreground">
          <Building2 className="size-6" />
        </span>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-green">{t("ai.deptLabel")}</h2>
          <p className="mt-1 font-display text-lg font-bold text-foreground">
            {department ?? <span className="font-sans text-base font-medium text-muted-foreground">{t("details.pickCategory")}</span>}
          </p>
          {department && <p className="mt-1 text-sm text-muted-foreground">{t("details.departmentHint")}</p>}
        </div>
      </section>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="outline" size="lg" onClick={() => navigate({ to: "/speak" })}>
          <Mic /> {t("details.editVoice")}
        </Button>
        <Button variant="hero" size="lg" onClick={onContinue}>
          {t("details.continue")} <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  htmlFor,
  children,
}: {
  label: string;
  required?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}

function FieldError({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 text-sm font-medium text-destructive">{children}</p>;
}
