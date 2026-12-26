"use client";

import { useState } from "react";
import {
  ExternalLink,
  CheckCircle2,
  BookOpen,
  Clock,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { CategoryBadge, EvidenceBadge, PriorityBadge } from "@/components/ui/Badges";
import { cn, safeExternalUrl } from "@/lib/utils";

type FilterKey = "all" | "missing_essential" | "needs_improvement" | "possessed" | "desirable";

export default function SkillGapPage() {
  const { analysis, loading, updateSkillStatus } = useDashboard();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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
        No skill gap analysis yet. Complete Onboarding to analyse your resume.
      </div>
    );
  }

  const counts = {
    all: analysis.skills.length,
    missing_essential: analysis.skills.filter((s) => s.category === "missing_essential").length,
    needs_improvement: analysis.skills.filter((s) => s.category === "needs_improvement").length,
    possessed: analysis.skills.filter((s) => s.category === "possessed").length,
    desirable: analysis.skills.filter((s) => s.category === "desirable").length,
  };

  const filtered =
    filter === "all"
      ? analysis.skills
      : analysis.skills.filter((s) => s.category === filter);

  const handleStatus = async (skillId: string, status: "not_started" | "learning" | "completed") => {
    setUpdatingId(skillId);
    try {
      await updateSkillStatus(skillId, status);
    } finally {
      setUpdatingId(null);
    }
  };

  const tabs: Array<{ key: FilterKey; label: string }> = [
    { key: "all", label: `All (${counts.all})` },
    { key: "missing_essential", label: `Missing Essential (${counts.missing_essential})` },
    { key: "needs_improvement", label: `Needs Improvement (${counts.needs_improvement})` },
    { key: "possessed", label: `Possessed (${counts.possessed})` },
    { key: "desirable", label: `Desirable (${counts.desirable})` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
          Competency Mapping
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
          Skill Gap Analysis
        </h1>
        <p className="mt-1 text-sm text-[#4B525B]">
          Comparing your evidenced abilities against <strong className="text-[#141619]">{analysis.target_role}</strong> expectations. Track your progress directly below.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={cn(
              "rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors",
              filter === tab.key
                ? "border-[#0F6B5B] bg-[#0F6B5B] text-white"
                : "border-[#E7E5E0] bg-white text-[#4B525B] hover:border-[#C7C3B9]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Skill Cards */}
      <div className="space-y-3">
        {filtered.map((skill) => {
          const isExpanded = expandedId === skill.id;
          return (
            <div key={skill.id} className="careerly-card overflow-hidden">
              <div className="p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[#141619]">{skill.skill_name}</h2>
                      <CategoryBadge category={skill.category} />
                      <EvidenceBadge source={skill.evidence_source} />
                      <PriorityBadge priority={skill.priority} />
                    </div>
                    {skill.evidence_excerpt && (
                      <p className="text-xs text-[#707782] italic truncate max-w-2xl">
                        “{skill.evidence_excerpt}”
                      </p>
                    )}
                  </div>

                  {/* Interactive Status Toggle */}
                  <div className="flex items-center gap-1 rounded-xl bg-[#F4F2ED] p-1 shrink-0 self-start">
                    {(["not_started", "learning", "completed"] as const).map((st) => (
                      <button
                        key={st}
                        disabled={updatingId === skill.id}
                        onClick={() => handleStatus(skill.id, st)}
                        className={cn(
                          "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                          skill.status === st
                            ? st === "completed"
                              ? "bg-[#0F6B5B] text-white"
                              : st === "learning"
                                ? "bg-indigo-600 text-white"
                                : "bg-white text-[#141619] shadow-xs"
                            : "text-[#5A6069] hover:text-[#141619]"
                        )}
                      >
                        {st === "not_started" ? "Not Started" : st === "learning" ? "Learning" : "Completed"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Proficiency Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5A6069]">
                      Current estimate vs target proficiency
                    </span>
                    <span className="font-mono font-semibold text-[#141619]">
                      {skill.current_level}% → {skill.required_level}%
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-[#EEECE7] overflow-hidden">
                    {/* Required marker */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#141619]/40 z-10"
                      style={{ left: `${skill.required_level}%` }}
                      title={`Target: ${skill.required_level}%`}
                    />
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        skill.status === "completed" || skill.category === "possessed"
                          ? "bg-[#0F6B5B]"
                          : skill.category === "needs_improvement"
                            ? "bg-amber-600"
                            : "bg-rose-500"
                      )}
                      style={{ width: `${skill.status === "completed" ? Math.max(skill.current_level, skill.required_level) : skill.current_level}%` }}
                    />
                  </div>
                </div>

                {/* 3 Core Questions Summary */}
                <div className="grid md:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3">
                    <div className="font-semibold text-[#141619] mb-1">Why do I need it?</div>
                    <p className="text-[#4B525B] leading-relaxed">{skill.why_it_matters}</p>
                  </div>
                  <div className="rounded-xl bg-[#E6F4F1]/45 border border-[#B7DDD5]/70 p-3">
                    <div className="font-semibold text-[#0F6B5B] mb-1">What exactly should I do next?</div>
                    <p className="text-[#141619] leading-relaxed">{skill.what_to_do_next}</p>
                  </div>
                </div>

                {/* Expand verified learning resources */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : skill.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6B5B] hover:underline"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {skill.resources.length} verified learning resource(s) · ~{skill.estimated_hours} hrs
                  {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>

              {isExpanded && (
                <div className="border-t border-[#EEECE7] bg-[#FAF9F6] px-5 py-4 space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#707782]">
                    Official & Free Learning Resources
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {skill.resources.map((res) => (
                      <a
                        key={res.url}
                        href={safeExternalUrl(res.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start justify-between gap-2 rounded-xl border border-[#E7E5E0] bg-white p-3 hover:border-[#0F6B5B] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#141619] truncate">
                            {res.title}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-[#707782]">
                            <span>{res.provider}</span>
                            <span>·</span>
                            <span className="capitalize">{res.type}</span>
                            {res.estimatedDuration && (
                              <>
                                <span>·</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Clock className="h-3 w-3" />
                                  {res.estimatedDuration}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 text-[#0F6B5B] shrink-0 mt-0.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="careerly-card p-8 text-center text-sm text-[#707782]">
            <CheckCircle2 className="h-6 w-6 text-[#0F6B5B] mx-auto mb-2" />
            No skills match this filter.
          </div>
        )}
      </div>
    </div>
  );
}
