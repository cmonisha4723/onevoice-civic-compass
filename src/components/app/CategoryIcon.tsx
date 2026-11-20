import { Construction, Droplets, Lightbulb, Trash2, type LucideIcon } from "lucide-react";
import type { CategoryId } from "@/lib/complaint";
import { cn } from "@/lib/utils";

const ICONS: Record<CategoryId, LucideIcon> = {
  pothole: Construction,
  garbage: Trash2,
  water: Droplets,
  streetlight: Lightbulb,
};

const TONES: Record<CategoryId, string> = {
  pothole: "bg-saffron-soft text-saffron-foreground",
  garbage: "bg-green-soft text-green",
  water: "bg-primary-soft text-primary",
  streetlight: "bg-saffron-soft text-saffron-foreground",
};

export function CategoryIcon({ id, className }: { id: CategoryId; className?: string }) {
  const Icon = ICONS[id];
  return (
    <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", TONES[id], className)}>
      <Icon className="size-5" strokeWidth={2.2} />
    </span>
  );
}
