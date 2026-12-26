"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  FolderKanban,
  Loader2,
  Target,
} from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { cn } from "@/lib/utils";

export default function RecommendedProjectsPage() {
  const { analysis, loading, updateProject } = useDashboard();
  const [difficulty, setDifficulty] = useState<"all" | "beginner" | "intermediate" | "advanced">("all");
  const [busyKey, setBusyKey] = useState<string | null>(null);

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
        Complete Onboarding to receive tailored portfolio project blueprints.
      </div>
    );
  }

  const projects =
    difficulty === "all"
      ? analysis.projects
      : analysis.projects.filter((p) => p.difficulty === difficulty);

  const handleMilestone = async (projectId: string, milestoneId: string, nextVal: boolean) => {
    setBusyKey(milestoneId);
    try {
      await updateProject(projectId, { milestoneId, milestoneCompleted: nextVal });
    } finally {
      setBusyKey(null);
    }
  };

  const handleStatus = async (projectId: string, status: "not_started" | "in_progress" | "completed") => {
    setBusyKey(projectId);
    try {
      await updateProject(projectId, { status });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
            Portfolio Proof
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
            Recommended Projects
          </h1>
          <p className="mt-1 text-sm text-[#4B525B]">
            Practical projects engineered specifically to demonstrate missing{" "}
            <strong className="text-[#141619]">{analysis.target_role}</strong> skills.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "beginner", "intermediate", "advanced"] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                difficulty === d
                  ? "border-[#0F6B5B] bg-[#0F6B5B] text-white"
                  : "border-[#E7E5E0] bg-white text-[#4B525B] hover:border-[#C7C3B9]"
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {projects.map((project) => {
          const doneCount = project.milestones.filter((m) => m.completed).length;
          const pct =
            project.milestones.length > 0
              ? Math.round((doneCount / project.milestones.length) * 100)
              : 0;

          const diffStyle =
            project.difficulty === "beginner"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : project.difficulty === "intermediate"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-indigo-50 text-indigo-800 border-indigo-200";

          return (
            <div key={project.id} className="careerly-card overflow-hidden">
              <div className="p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${diffStyle}`}
                      >
                        {project.difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#707782]">
                        <Clock className="h-3.5 w-3.5" />
                        ~{project.estimated_hours} hrs
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-[#141619]">{project.title}</h2>
                    <p className="text-sm text-[#4B525B] leading-relaxed">{project.description}</p>
                  </div>

                  {/* Status selector */}
                  <div className="flex items-center gap-1 rounded-xl bg-[#F4F2ED] p-1 shrink-0 self-start">
                    {(["not_started", "in_progress", "completed"] as const).map((st) => (
                      <button
                        key={st}
                        disabled={busyKey === project.id}
                        onClick={() => handleStatus(project.id, st)}
                        className={cn(
                          "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                          project.status === st
                            ? st === "completed"
                              ? "bg-[#0F6B5B] text-white"
                              : st === "in_progress"
                                ? "bg-indigo-600 text-white"
                                : "bg-white text-[#141619] shadow-xs"
                            : "text-[#5A6069] hover:text-[#141619]"
                        )}
                      >
                        {st === "not_started" ? "Planned" : st === "in_progress" ? "In Progress" : "Completed"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Skills & Tech */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3.5 space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#707782]">
                      Skills Covered
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {project.skills_covered.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-[#E6F4F1] border border-[#B7DDD5] px-2 py-0.5 text-xs font-medium text-[#0F6B5B]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3.5 space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#707782]">
                      Suggested Technologies
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {project.technologies.map((t) => (
                        <span
                          key={t}
                          className="rounded-md bg-white border border-[#E7E5E0] px-2 py-0.5 text-xs font-mono text-[#141619]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Expected outcome + Next Step */}
                <div className="grid md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-[#EEECE7] bg-white p-3.5 space-y-1">
                    <div className="font-semibold text-[#141619] inline-flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 text-[#0F6B5B]" />
                      Expected Outcome
                    </div>
                    <p className="text-[#4B525B] leading-relaxed">{project.expected_outcome}</p>
                  </div>
                  <div className="rounded-xl border border-[#B7DDD5]/70 bg-[#E6F4F1]/45 p-3.5 space-y-1">
                    <div className="font-semibold text-[#0F6B5B] inline-flex items-center gap-1.5">
                      <FolderKanban className="h-3.5 w-3.5" />
                      First Action Today
                    </div>
                    <p className="text-[#141619] leading-relaxed">{project.what_to_do_next}</p>
                  </div>
                </div>

                {/* Milestones Checklist */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#141619]">
                      Implementation Milestones ({doneCount}/{project.milestones.length})
                    </span>
                    <span className="font-mono font-semibold text-[#0F6B5B]">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#EEECE7] overflow-hidden">
                    <div className="h-full bg-[#0F6B5B] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="grid gap-2">
                    {project.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        disabled={busyKey === ms.id}
                        onClick={() => handleMilestone(project.id, ms.id, !ms.completed)}
                        className={cn(
                          "w-full text-left flex items-start gap-3 rounded-xl border p-3 transition-colors",
                          ms.completed
                            ? "border-emerald-200 bg-emerald-50/50"
                            : "border-[#EEECE7] bg-[#FAF9F6] hover:border-[#C7C3B9]"
                        )}
                      >
                        {ms.completed ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-[#0F6B5B] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-4.5 w-4.5 text-[#B8B4AA] shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div
                            className={cn(
                              "text-xs font-semibold",
                              ms.completed ? "text-[#707782] line-through" : "text-[#141619]"
                            )}
                          >
                            {ms.title}
                          </div>
                          <div className="text-[11px] text-[#5A6069] mt-0.5">{ms.description}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
