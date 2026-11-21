import { Check } from "lucide-react";
import { useApp } from "@/lib/store";
import type { TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STEPS: TKey[] = ["steps.speak", "steps.details", "steps.confirm", "steps.track"];

export function StepIndicator({ current }: { current: 0 | 1 | 2 | 3 }) {
  const { t } = useApp();
  return (
    <ol className="flex items-center gap-1.5 sm:gap-2" aria-label={t("steps.label")}>
      {STEPS.map((k, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={k} className="flex flex-1 items-center gap-1.5 sm:gap-2">
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors",
                done && "bg-green text-green-foreground",
                active && "bg-primary text-primary-foreground ring-4 ring-primary-soft",
                !done && !active && "bg-muted text-muted-foreground",
              )}
            >
              {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <span
              className={cn(
                "hidden text-sm font-medium sm:inline",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              {t(k)}
            </span>
            {i < STEPS.length - 1 && (
              <span className={cn("h-0.5 flex-1 rounded-full", done ? "bg-green" : "bg-border")} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
