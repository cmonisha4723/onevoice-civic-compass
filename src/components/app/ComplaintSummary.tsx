import { Building2, Clock, FileText, Languages, MapPin } from "lucide-react";
import { useApp } from "@/lib/store";
import { categoryLabelKey, suggestDepartment, type CategoryId } from "@/lib/complaint";
import { languageName, type Lang } from "@/lib/i18n";
import { CategoryIcon } from "./CategoryIcon";

export interface SummaryData {
  category: CategoryId | null;
  description: string;
  state: string;
  city: string;
  locality: string;
  location: string;
  duration?: string;
  language: Lang;
  department?: string;
}

export function ComplaintSummary({ data }: { data: SummaryData }) {
  const { t } = useApp();
  const department = data.department ?? suggestDepartment(data.category, data.city) ?? "—";
  const address = [data.location, data.locality, data.city, data.state].filter(Boolean).join(", ");
  return (
    <dl className="divide-y">
      {data.category && (
        <div className="flex items-center gap-3 pb-4">
          <CategoryIcon id={data.category} />
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("details.category")}</dt>
            <dd className="font-display text-lg font-bold text-foreground">{t(categoryLabelKey(data.category))}</dd>
          </div>
        </div>
      )}
      <Row icon={<FileText className="size-4" />} label={t("details.description")}>
        <span lang={data.language} className="leading-relaxed">{data.description}</span>
      </Row>
      <Row icon={<MapPin className="size-4" />} label={t("details.location")}>
        {address}
      </Row>
      {data.duration && (
        <Row icon={<Clock className="size-4" />} label={t("details.duration")}>
          <span lang={data.language}>{data.duration}</span>
        </Row>
      )}
      <Row icon={<Building2 className="size-4" />} label={t("ai.deptLabel")}>
        {department}
      </Row>
      <Row icon={<Languages className="size-4" />} label={t("confirm.language")}>
        {languageName(data.language)}
      </Row>
    </dl>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-4 last:pb-0">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-base text-foreground">{children}</dd>
      </div>
    </div>
  );
}
