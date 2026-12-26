"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { PriorityBadge } from "@/components/ui/Badges";
import { cn, getTimelineLabel, safeExternalUrl } from "@/lib/utils";

export default function RoadmapPage() {
  const { analysis, loading, toggleRoadmapModule } = useDashboard();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F6B5B]" />
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="careerly-card p-10 text-center text-sm text-[#4B525B]">
        Complete Onboarding to generate your personalized weekly learning roadmap.
      </div>
    );
  }

  const allModules = analysis.roadmap.flatMap((w) => w.modules);
  const doneModules = allModules.filter((m) => m.completed).length;
  const pct = allModules.length > 0 ? Math.round((doneModules / allModules.length) * 100) : 0;

  const handleToggle = async (moduleId: string, current: boolean) => {
    setBusyId(moduleId);
    try {
      await toggleRoadmapModule(moduleId, !current);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
            Structured Plan
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
            Learning Roadmap
          </h1>
          <p className="mt-1 text-sm text-[#4B525B]">
            Sequenced weekly roadmap for <strong className="text-[#141619]">{analysis.target_role}</strong>{" "}
            ({getTimelineLabel(analysis.preparation_timeline)}).
          </p>
        </div>
        <div className="careerly-card px-4 py-3 flex items-center gap-4 self-start sm:self-auto">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#707782]">
              Completed
            </div>
            <div className="font-mono text-lg font-bold text-[#141619]">
              {doneModules}/{allModules.length} modules
            </div>
          </div>
          <div className="w-24 h-2 rounded-full bg-[#EEECE7] overflow-hidden">
            <div className="h-full bg-[#0F6B5B] transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* Weekly Timeline */}
      <div className="relative space-y-6">
        {analysis.roadmap.map((week) => {
          const weekDone = week.modules.every((m) => m.completed);
          return (
            <div key={week.week} className="careerly-card overflow-hidden">
              <div
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#EEECE7]",
                  weekDone ? "bg-emerald-50/60" : "bg-[#FAF9F6]"
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-xl font-mono text-xs font-bold",
                      weekDone ? "bg-[#0F6B5B] text-white" : "bg-white border border-[#D6D3CB] text-[#141619]"
                    )}
                  >
                    W{week.week}
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#141619]">{week.title}</h2>
                    <div className="text-xs text-[#707782]">
                      {week.focus_theme} · Estimated {week.estimated_hours} hrs this week
                    </div>
                  </div>
                </div>
                {weekDone && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Week Completed
                  </span>
                )}
              </div>

              <div className="divide-y divide-[#F0EEE9]">
                {week.modules.map((mod) => (
                  <div key={mod.id} className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          onClick={() => handleToggle(mod.id, mod.completed)}
                          disabled={busyId === mod.id}
                          className="mt-0.5 text-[#0F6B5B] hover:scale-110 transition-transform shrink-0 disabled:opacity-50"
                          aria-label={mod.completed ? "Mark incomplete" : "Mark completed"}
                        >
                          {mod.completed ? (
                            <CheckCircle2 className="h-5 w-5 fill-[#0F6B5B] text-white" />
                          ) : (
                            <Circle className="h-5 w-5 text-[#B8B4AA]" />
                          )}
                        </button>
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              className={cn(
                                "text-sm font-bold",
                                mod.completed ? "text-[#707782] line-through" : "text-[#141619]"
                              )}
                            >
                              {mod.skill_name}
                            </h3>
                            <PriorityBadge priority={mod.priority} />
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#707782]">
                              <Clock className="h-3 w-3" />
                              {mod.estimated_duration}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-[#5A6069]">
                            Proficiency goal: {mod.current_proficiency}% → {mod.target_proficiency}%
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pl-8 grid md:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3">
                        <div className="font-semibold text-[#141619] mb-1">Why it matters</div>
                        <p className="text-[#4B525B] leading-relaxed">{mod.why_it_matters}</p>
                      </div>
                      <div className="rounded-xl bg-[#E6F4F1]/45 border border-[#B7DDD5]/70 p-3">
                        <div className="font-semibold text-[#0F6B5B] mb-1 inline-flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          Practical assignment
                        </div>
                        <p className="text-[#141619] leading-relaxed">{mod.practical_assignment}</p>
                      </div>
                    </div>

                    {mod.resources.length > 0 && (
                      <div className="pl-8 flex flex-wrap gap-2">
                        {mod.resources.map((res) => (
                          <a
                            key={res.url}
                            href={safeExternalUrl(res.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#141619] hover:border-[#0F6B5B] hover:text-[#0F6B5B] transition-colors"
                          >
                            <span>{res.title}</span>
                            <span className="text-[10px] text-[#707782]">({res.provider})</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
