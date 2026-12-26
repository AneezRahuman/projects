import { CheckCircle2, Sparkles, AlertCircle, CircleDashed } from "lucide-react";
import { cn } from "@/lib/utils";

export function EvidenceBadge({ source }: { source: "explicit" | "inferred" | "missing" }) {
  if (source === "explicit") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
        <CheckCircle2 className="h-3 w-3" />
        Resume Evidence
      </span>
    );
  }
  if (source === "inferred") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-800">
        <Sparkles className="h-3 w-3" />
        AI Inferred
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
      <CircleDashed className="h-3 w-3" />
      Not in Resume
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: "critical" | "high" | "medium" | "low" }) {
  const styles = {
    critical: "border-rose-200 bg-rose-50 text-rose-800",
    high: "border-amber-200 bg-amber-50 text-amber-800",
    medium: "border-indigo-200 bg-indigo-50 text-indigo-800",
    low: "border-stone-200 bg-stone-100 text-stone-600",
  };
  const labels = {
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Desirable",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        styles[priority]
      )}
    >
      {priority === "critical" && <AlertCircle className="h-3 w-3" />}
      {labels[priority]}
    </span>
  );
}

export function CategoryBadge({
  category,
}: {
  category: "possessed" | "needs_improvement" | "missing_essential" | "desirable";
}) {
  const map = {
    possessed: { label: "Possessed", cls: "border-emerald-200 bg-emerald-50 text-emerald-800" },
    needs_improvement: { label: "Needs Improvement", cls: "border-amber-200 bg-amber-50 text-amber-800" },
    missing_essential: { label: "Missing Essential", cls: "border-rose-200 bg-rose-50 text-rose-800" },
    desirable: { label: "Additional Desirable", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  };
  const item = map[category];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        item.cls
      )}
    >
      {item.label}
    </span>
  );
}
