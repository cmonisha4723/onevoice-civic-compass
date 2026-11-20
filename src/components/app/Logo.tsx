import { AudioLines } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, showBy = true, by }: { className?: string; showBy?: boolean; by?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className="relative grid size-10 place-items-center overflow-hidden rounded-xl bg-navy-gradient text-primary-foreground shadow-card">
        <AudioLines className="size-5" strokeWidth={2.4} />
        <span className="absolute inset-x-0 bottom-0 h-1 tricolor-bar" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.05rem] font-bold tracking-tight text-primary">
          OneVoice <span className="text-saffron">India</span>
        </span>
        {showBy && <span className="mt-1 text-[0.7rem] font-medium text-muted-foreground">{by ?? "by Vaani Labs"}</span>}
      </span>
    </span>
  );
}
