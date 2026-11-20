import { useApp } from "@/lib/store";
import { Logo } from "./Logo";

export function SiteFooter() {
  const { t } = useApp();
  return (
    <footer className="mt-16 border-t bg-muted pb-24 md:pb-0">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-3">
          <Logo by={t("brand.by")} />
          <p className="max-w-md text-sm text-muted-foreground">{t("footer.note")}</p>
        </div>
        <div className="space-y-1 text-sm text-muted-foreground md:text-right">
          <p className="font-display font-semibold text-primary">{t("brand.tagline")}</p>
          <p>{t("footer.disclaimer")}</p>
          <p>© 2026 Vaani Labs</p>
        </div>
      </div>
    </footer>
  );
}
