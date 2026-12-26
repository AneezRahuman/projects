"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  Layers,
  Loader2,
  Map,
  Sparkles,
  Upload,
  AlertCircle,
  Info,
} from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { EvidenceBadge, PriorityBadge } from "@/components/ui/Badges";
import { getExperienceLabel, getReadinessLabel, getTimelineLabel } from "@/lib/utils";

export default function DashboardOverviewPage() {
  const { loading, error, user, analysis, history } = useDashboard();

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F6B5B]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="careerly-card p-8 text-center space-y-3">
        <AlertCircle className="h-8 w-8 text-rose-600 mx-auto" />
        <h2 className="text-lg font-bold text-[#141619]">Unable to load dashboard</h2>
        <p className="text-sm text-[#4B525B]">{error}</p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="careerly-card p-10 text-center space-y-5 max-w-2xl mx-auto mt-10">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-[#E6F4F1] text-[#0F6B5B] flex items-center justify-center">
          <Upload className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-[#141619]">
            Welcome to Careerly, {user?.full_name.split(" ")[0] || "there"}
          </h1>
          <p className="text-sm text-[#4B525B] max-w-md mx-auto">
            Upload your PDF or DOCX resume and choose your target job role to unlock your transparent skill gap analysis and weekly roadmap.
          </p>
        </div>
        <Link
          href="/onboarding"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F6B5B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0B5649]"
        >
          Start Career Onboarding
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const totalSkills = analysis.skills.length;
  const completedSkills = analysis.skills.filter((s) => s.status === "completed").length;
  const learningSkills = analysis.skills.filter((s) => s.status === "learning").length;
  const learningProgressPct = totalSkills > 0 ? Math.round((completedSkills / totalSkills) * 100) : 0;

  const missingSkills = analysis.skills
    .filter((s) => s.category === "missing_essential" || s.category === "needs_improvement")
    .slice(0, 4);

  const upcomingModules = analysis.roadmap
    .flatMap((w) => w.modules.map((m) => ({ ...m, week: w.week })))
    .filter((m) => !m.completed)
    .slice(0, 4);

  const readinessMeta = getReadinessLabel(analysis.readiness_score);
  const previousScore = history.length > 1 ? history[1].readiness_score : null;
  const delta = previousScore !== null ? analysis.readiness_score - previousScore : null;

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
            Career Overview
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
            Welcome back, {user?.full_name.split(" ")[0] || "Explorer"}
          </h1>
          <p className="text-sm text-[#4B525B]">
            Dream role:{" "}
            <span className="font-semibold text-[#141619]">{analysis.target_role}</span> ·{" "}
            {getExperienceLabel(analysis.experience_level)} ·{" "}
            {getTimelineLabel(analysis.preparation_timeline)}
          </p>
        </div>

        <Link
          href="/dashboard/roadmap"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F6B5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5649] transition-colors shrink-0 self-start sm:self-auto"
        >
          <Map className="h-4 w-4" />
          Open Weekly Roadmap
        </Link>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Career Readiness Estimate */}
        <div className="careerly-card p-5 flex items-center gap-4 md:col-span-2">
          <ScoreRing score={analysis.readiness_score} size={104} strokeWidth={9} sublabel="Estimate" />
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${readinessMeta.bg} ${readinessMeta.color}`}
              >
                {readinessMeta.label}
              </span>
              {delta !== null && (
                <span
                  className={`font-mono text-xs font-semibold ${
                    delta >= 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {delta >= 0 ? `+${delta}` : delta} pts vs prior
                </span>
              )}
            </div>
            <h2 className="text-base font-bold text-[#141619]">Career Readiness Score</h2>
            <p className="text-xs text-[#5A6069] leading-relaxed">
              {analysis.executive_summary}
            </p>
          </div>
        </div>

        {/* Skill Match */}
        <div className="careerly-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#707782]">
              Skill Match
            </span>
            <Layers className="h-4 w-4 text-[#0F6B5B]" />
          </div>
          <div className="mt-3">
            <div className="font-mono text-3xl font-bold text-[#141619]">
              {analysis.skill_match_score}%
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-[#EEECE7] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F6B5B]"
                style={{ width: `${analysis.skill_match_score}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#707782]">
              {analysis.skills.filter((s) => s.evidence_source === "explicit").length} explicit ·{" "}
              {analysis.skills.filter((s) => s.evidence_source === "inferred").length} inferred
            </p>
          </div>
        </div>

        {/* Learning Progress */}
        <div className="careerly-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#707782]">
              Learning Progress
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#0F6B5B]" />
          </div>
          <div className="mt-3">
            <div className="font-mono text-3xl font-bold text-[#141619]">
              {learningProgressPct}%
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-[#EEECE7] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#138570]"
                style={{ width: `${learningProgressPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#707782]">
              {completedSkills}/{totalSkills} completed · {learningSkills} learning
            </p>
          </div>
        </div>
      </div>

      {/* Transparency Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#E7E5E0] bg-white px-4 py-3 text-xs text-[#5A6069]">
        <Info className="h-4 w-4 text-[#0F6B5B] shrink-0 mt-0.5" />
        <span>{analysis.score_disclaimer}</span>
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Top Missing Skills */}
        <div className="lg:col-span-7 careerly-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#141619]">Top Missing & Priority Skills</h2>
              <p className="text-xs text-[#707782]">
                What you are missing, why it matters, and your exact next step.
              </p>
            </div>
            <Link
              href="/dashboard/skills"
              className="text-xs font-semibold text-[#0F6B5B] hover:underline inline-flex items-center gap-1"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {missingSkills.length > 0 ? (
              missingSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-xl border border-[#EEECE7] bg-[#FAF9F6]/70 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#141619]">{skill.skill_name}</span>
                      <EvidenceBadge source={skill.evidence_source} />
                    </div>
                    <PriorityBadge priority={skill.priority} />
                  </div>
                  <p className="text-xs text-[#4B525B]">
                    <strong className="text-[#141619]">Why it matters:</strong> {skill.why_it_matters}
                  </p>
                  <p className="text-xs text-[#0F6B5B]">
                    <strong>Next action:</strong> {skill.what_to_do_next}
                  </p>
                  <div className="flex items-center gap-3 pt-1">
                    <div className="flex-1 h-1.5 rounded-full bg-[#E7E5E0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0F6B5B]"
                        style={{ width: `${skill.current_level}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-[#707782]">
                      {skill.current_level}% → {skill.required_level}%
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
                No essential missing skills found! Explore advanced projects or mock interview prep.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Next Actions + Upcoming Milestones */}
        <div className="lg:col-span-5 space-y-6">
          {/* Recommended Next Actions */}
          <div className="careerly-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#0F6B5B]" />
              <h2 className="text-base font-bold text-[#141619]">Recommended Next Actions</h2>
            </div>
            <div className="space-y-3">
              {analysis.next_actions.map((act) => (
                <Link
                  key={act.title}
                  href={act.href}
                  className="block rounded-xl border border-[#EEECE7] bg-[#FAF9F6]/70 p-3.5 hover:border-[#0F6B5B] transition-colors group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-[#141619] group-hover:text-[#0F6B5B]">
                      {act.title}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#9CA3AF] group-hover:text-[#0F6B5B] shrink-0 mt-0.5" />
                  </div>
                  <p className="mt-1 text-xs text-[#5A6069]">{act.action}</p>
                </Link>
              ))}
            </div>
          </div>

          {/* Upcoming Learning Milestones */}
          <div className="careerly-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#0F6B5B]" />
                <h2 className="text-base font-bold text-[#141619]">Upcoming Milestones</h2>
              </div>
              <Link href="/dashboard/projects" className="text-xs font-semibold text-[#0F6B5B] hover:underline">
                Projects
              </Link>
            </div>
            <div className="space-y-2.5">
              {upcomingModules.length > 0 ? (
                upcomingModules.map((mod) => (
                  <div
                    key={mod.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#EEECE7] bg-white px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#141619] truncate">
                        {mod.skill_name}
                      </div>
                      <div className="text-[11px] text-[#707782]">
                        Week {mod.week} · {mod.estimated_duration}
                      </div>
                    </div>
                    <PriorityBadge priority={mod.priority} />
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#707782]">
                  All roadmap modules marked complete! Reanalyse an updated resume to reassess.
                </p>
              )}
            </div>
          </div>

          {/* Quick Project Highlight */}
          {analysis.projects[0] && (
            <div className="careerly-card p-5 bg-[#141619] text-white space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#A5E0D4]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <FolderKanban className="h-3.5 w-3.5" />
                  Featured Portfolio Project
                </span>
                <span className="uppercase tracking-wider text-[10px]">
                  {analysis.projects[0].difficulty}
                </span>
              </div>
              <h3 className="text-sm font-bold">{analysis.projects[0].title}</h3>
              <p className="text-xs text-[#B8BDC4] leading-relaxed">
                {analysis.projects[0].expected_outcome}
              </p>
              <Link
                href="/dashboard/projects"
                className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-[#7AD9C7] hover:underline"
              >
                View milestones
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
