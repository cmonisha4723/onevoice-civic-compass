import { cn } from "@/lib/utils";

export function PageIntro({ title, subtitle, className }: { title: string; subtitle?: string; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <h1 className="text-balance text-3xl font-bold text-primary sm:text-4xl">{title}</h1>
      {subtitle && <p className="max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">{subtitle}</p>}
    </div>
  );
}
