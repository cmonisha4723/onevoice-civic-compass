import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Mic, Pencil, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { ReadAloudButton } from "@/components/app/ReadAloudButton";
import { StepIndicator } from "@/components/app/StepIndicator";
import { PageIntro } from "@/components/app/PageIntro";
import { DemoNotice } from "@/components/app/DemoNotice";
import { ComplaintSummary } from "@/components/app/ComplaintSummary";
import { useApp } from "@/lib/store";
import { canRegister, categoryLabelKey, missingFields, registerDraft, suggestDepartment } from "@/lib/complaint";

export const Route = createFileRoute("/confirm")({
  head: () => ({
    meta: [
      { title: "Review and confirm — OneVoice India" },
      { name: "description", content: "Check your complaint summary and confirm before it is registered." },
      { property: "og:title", content: "Review and confirm — OneVoice India" },
      { property: "og:description", content: "Nothing is registered until you check the summary and confirm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ConfirmPage,
});

function ConfirmPage() {
  const { t, draft, hydrated, clearDraft, addComplaint } = useApp();
  const navigate = useNavigate();
  const [confirmed, setConfirmed] = useState(false);

  if (!hydrated) {
    return <div className="mx-auto h-96 max-w-3xl animate-pulse px-4 pt-8 sm:px-6" />;
  }

  if (!draft || missingFields(draft).length > 0) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-primary">{t("confirm.empty")}</h1>
        <p className="mt-2 text-muted-foreground">{t("confirm.emptyDesc")}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button variant="hero" size="lg" asChild>
            <Link to="/speak">
              <Mic /> {t("home.start")}
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link to="/complaint">{t("home.registerTitle")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const register = () => {
    if (!canRegister(draft, confirmed)) return;
    const complaint = registerDraft(draft);
    addComplaint(complaint);
    clearDraft();
    navigate({ to: "/track", search: { ref: complaint.reference, created: true } });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-8 sm:px-6">
      <StepIndicator current={2} />
      <PageIntro className="mt-8" title={t("confirm.title")} subtitle={t("confirm.subtitle")} />

      <section className="mt-6 overflow-hidden rounded-3xl border bg-card shadow-card">
        <div className="flex items-center justify-between border-b bg-muted px-5 py-3.5 sm:px-7">
          <h2 className="font-display text-base font-bold text-primary">{t("confirm.summary")}</h2>
          <div className="flex items-center gap-1">
          <ReadAloudButton
            variant="ghost"
            text={[
              t("confirm.summary"),
              draft.category ? t(categoryLabelKey(draft.category)) : "",
              draft.description,
              [draft.location, draft.locality, draft.city].filter(Boolean).join(", "),
              suggestDepartment(draft.category, draft.city) ?? "",
            ]
              .filter(Boolean)
              .join(". ")}
          />
          <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/complaint" })}>
            <Pencil /> {t("confirm.edit")}
          </Button>
          </div>
        </div>
        <div className="p-5 sm:p-7">
          <ComplaintSummary data={draft} />
          <p className="mt-4 text-sm text-muted-foreground">
            {t("confirm.inputMode")}:{" "}
            <span className="font-semibold text-foreground">
              {draft.inputMode === "voice" ? t("confirm.mode.voice") : t("confirm.mode.text")}
            </span>
          </p>
        </div>
      </section>

      <DemoNotice className="mt-5">{t("confirm.demoNote")}</DemoNotice>

      <label
        htmlFor="confirm-check"
        className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-primary/20 bg-primary-soft p-4 sm:p-5"
      >
        <Checkbox
          id="confirm-check"
          checked={confirmed}
          onCheckedChange={(v) => setConfirmed(v === true)}
          className="mt-0.5 size-5"
        />
        <span className="text-base font-medium text-foreground">{t("confirm.check")}</span>
      </label>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <Button variant="outline" size="lg" className="flex-1" onClick={() => navigate({ to: "/complaint" })}>
            <ArrowLeft /> {t("confirm.edit")}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="lg" className="flex-1 text-destructive hover:bg-destructive/10 hover:text-destructive">
                <X /> {t("confirm.cancel")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-2xl">
              <AlertDialogHeader>
                <AlertDialogTitle>{t("confirm.cancelTitle")}</AlertDialogTitle>
                <AlertDialogDescription>{t("confirm.cancelDesc")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("confirm.cancelKeep")}</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => {
                    clearDraft();
                    toast.success(t("confirm.cancelled"));
                    navigate({ to: "/" });
                  }}
                >
                  {t("confirm.cancelYes")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <Button variant="green" size="xl" onClick={register} disabled={!canRegister(draft, confirmed)}>
          <ShieldCheck /> {t("confirm.register")}
        </Button>
      </div>
    </div>
  );
}
