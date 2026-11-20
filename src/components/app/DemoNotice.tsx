import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export function DemoNotice({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-saffron/40 bg-saffron-soft px-3.5 py-3 text-sm text-saffron-foreground",
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p className="leading-relaxed">{children}</p>
    </div>
  );
}
