import { Languages } from "lucide-react";
import { LANGS, type Lang } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export function LanguageToggle({
  value,
  onChange,
  size = "sm",
  className,
}: {
  value?: Lang;
  onChange?: (l: Lang) => void;
  size?: "sm" | "lg";
  className?: string;
}) {
  const app = useApp();
  const current = value ?? app.lang;
  const set = onChange ?? app.setLang;
  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className={cn(
        "inline-flex items-center gap-1 rounded-full border bg-card p-1 shadow-card",
        className,
      )}
    >
      {size === "sm" && <Languages className="ml-1.5 size-4 text-muted-foreground" aria-hidden />}
      {LANGS.map((l) => {
        const active = current === l.id;
        return (
          <button
            key={l.id}
            type="button"
            role="radio"
            aria-checked={active}
            lang={l.id}
            onClick={() => set(l.id)}
            className={cn(
              "cursor-pointer rounded-full font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              size === "lg" ? "px-5 py-2.5 text-base" : "px-3 py-1.5 text-sm",
              active ? "bg-primary text-primary-foreground shadow-card" : "text-muted-foreground hover:text-primary",
            )}
          >
            {l.native}
          </button>
        );
      })}
    </div>
  );
}
