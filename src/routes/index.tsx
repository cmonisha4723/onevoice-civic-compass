import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ClipboardCheck, FilePlus2, MessageSquareText, Mic, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/app/LanguageToggle";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { DemoNotice } from "@/components/app/DemoNotice";
import { useApp } from "@/lib/store";
import { CATEGORY_IDS, categoryDescKey, categoryLabelKey } from "@/lib/complaint";
import heroImg from "@/assets/hero-civic.webp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OneVoice India — Report civic issues by voice in Kannada or English" },
      {
        name: "description",
        content:
          "Speak in Kannada or English to report potholes, garbage, water supply and streetlight problems. A voice-first civic assistant by Vaani Labs.",
      },
      { property: "og:title", content: "OneVoice India — Speak. Connect. Get Things Done." },
      {
        property: "og:description",
        content: "Report civic problems in your own language, just by speaking. By Vaani Labs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { t, updateDraft, draft, lang } = useApp();
  const navigate = useNavigate();

  const steps = [
    { icon: Mic, title: t("home.how1t"), desc: t("home.how1d") },
    { icon: MessageSquareText, title: t("home.how2t"), desc: t("home.how2d") },
    { icon: ShieldCheck, title: t("home.how3t"), desc: t("home.how3d") },
    { icon: ClipboardCheck, title: t("home.how4t"), desc: t("home.how4d") },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="bg-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-8 sm:px-6 md:grid-cols-[1.1fr_1fr] md:pb-20 md:pt-14">
          <div className="space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-semibold text-primary shadow-card">
              <span className="size-2 rounded-full bg-green" aria-hidden />
              {t("home.eyebrow")}
            </span>
            <div className="space-y-4">
              <p className="font-display text-sm font-bold uppercase tracking-[0.18em] text-saffron">
                {t("brand.tagline")}
              </p>
              <h1 className="text-balance text-4xl font-extrabold leading-[1.08] text-primary sm:text-5xl">
                {t("home.title")}
              </h1>
              <p className="max-w-xl text-pretty text-lg text-muted-foreground">{t("home.subtitle")}</p>
            </div>

            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-foreground">{t("home.chooseLang")}</p>
              <LanguageToggle size="lg" />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button variant="hero" size="xl" asChild>
                <Link to="/speak">
                  <Mic />
                  {t("home.start")}
                </Link>
              </Button>
              <span className="text-sm text-muted-foreground">{t("demo.badge")}</span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-3 -z-0 rounded-[2rem] dot-grid" aria-hidden />
            <img
              src={heroImg}
              alt="A woman and a young man on a Bengaluru street, one speaking into a phone to report a problem"
              width={1000}
              height={914}
              className="relative aspect-[1000/914] w-full rounded-[1.75rem] border object-cover shadow-lift"
            />
            <div className="absolute -bottom-5 left-4 right-4 flex items-center gap-3 rounded-2xl border bg-card p-3.5 shadow-lift sm:left-auto sm:right-6 sm:w-72">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-gradient text-primary-foreground">
                <Mic className="size-5" />
              </span>
              <p lang={lang} className="text-sm leading-snug text-foreground">
                {lang === "kn" ? "“ಜಯನಗರದಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಇದೆ…”" : "“There's a big pothole in Jayanagar…”"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Primary actions */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <ActionCard
            onClick={() => {
              if (!draft) updateDraft({ inputMode: "text" });
              navigate({ to: "/complaint" });
            }}
            icon={<FilePlus2 className="size-6" />}
            tone="saffron"
            title={t("home.registerTitle")}
            desc={t("home.registerDesc")}
          />
          <ActionCard
            onClick={() => navigate({ to: "/track" })}
            icon={<Search className="size-6" />}
            tone="green"
            title={t("home.trackTitle")}
            desc={t("home.trackDesc")}
          />
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <h2 className="text-2xl font-bold text-primary sm:text-3xl">{t("home.howTitle")}</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border bg-card p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary">
                  <s.icon className="size-5" />
                </span>
                <span className="font-display text-3xl font-extrabold text-border">0{i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-foreground">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="overflow-hidden rounded-3xl bg-navy-gradient p-6 text-primary-foreground sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <div className="space-y-5">
              <h2 className="text-2xl font-bold sm:text-3xl">{t("home.issuesTitle")}</h2>
              <dl className="grid grid-cols-3 gap-3">
                {[
                  ["2", t("home.stat1")],
                  ["4", t("home.stat2")],
                  ["3", t("home.stat3")],
                ].map(([n, l]) => (
                  <div key={l} className="rounded-xl bg-primary-foreground/10 p-3">
                    <dt className="sr-only">{l}</dt>
                    <dd className="font-display text-3xl font-extrabold text-saffron">{n}</dd>
                    <dd className="mt-1 text-xs leading-snug text-primary-foreground/80">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {CATEGORY_IDS.map((id) => (
                <li key={id} className="flex items-center gap-3 rounded-2xl bg-card p-4 text-card-foreground">
                  <CategoryIcon id={id} />
                  <div>
                    <p className="font-semibold">{t(categoryLabelKey(id))}</p>
                    <p className="text-sm text-muted-foreground">{t(categoryDescKey(id))}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <DemoNotice className="mt-6">{t("demo.banner")}</DemoNotice>
      </section>
    </div>
  );
}

function ActionCard({
  icon,
  title,
  desc,
  tone,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  tone: "saffron" | "green";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full cursor-pointer items-center gap-4 rounded-2xl border bg-card p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
    >
      <span
        className={
          tone === "saffron"
            ? "grid size-14 shrink-0 place-items-center rounded-2xl bg-saffron-soft text-saffron-foreground"
            : "grid size-14 shrink-0 place-items-center rounded-2xl bg-green-soft text-green"
        }
      >
        {icon}
      </span>
      <span className="flex-1">
        <span className="block font-display text-lg font-bold text-primary">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{desc}</span>
      </span>
      <ArrowRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
    </button>
  );
}

