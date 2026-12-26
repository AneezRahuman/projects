"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Sparkles,
  CircleDashed,
  SlidersHorizontal,
  Info,
  Loader2,
  Briefcase,
  GraduationCap,
  Award,
  FolderGit2,
  RefreshCw,
} from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { type ScoringWeights } from "@/lib/types";
import { formatShortDate } from "@/lib/utils";

export default function CareerAnalysisPage() {
  const { analysis, history, loading, updateScoringWeights, reanalyse } = useDashboard();
  const [editingWeights, setEditingWeights] = useState(false);
  const [weightsDraft, setWeightsDraft] = useState<ScoringWeights | null>(null);
  const [savingWeights, setSavingWeights] = useState(false);
  const [reanalysing, setReanalysing] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F6B5B]" />
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="careerly-card p-10 text-center">
        <p className="text-sm text-[#4B525B]">Run an analysis in Onboarding to view your full career breakdown.</p>
      </div>
    );
  }

  const openWeights = () => {
    setWeightsDraft(analysis.scoring_weights_used);
    setEditingWeights(true);
  };

  const handleSaveWeights = async () => {
    if (!weightsDraft) return;
    setSavingWeights(true);
    try {
      await updateScoringWeights(weightsDraft);
      setEditingWeights(false);
    } finally {
      setSavingWeights(false);
    }
  };

  const handleReanalyse = async () => {
    setReanalysing(true);
    try {
      await reanalyse();
    } finally {
      setReanalysing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
            Deep Assessment
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
            My Career Analysis
          </h1>
          <p className="text-sm text-[#4B525B] mt-1">
            Full evidence breakdown for{" "}
            <strong className="text-[#141619]">{analysis.target_role}</strong> ·{" "}
            Generated {formatShortDate(analysis.created_at)} ({analysis.analysis_provider})
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={openWeights}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D6D3CB] bg-white px-3.5 py-2 text-xs font-semibold text-[#141619] hover:border-[#0F6B5B]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Customize Weights
          </button>
          <button
            onClick={handleReanalyse}
            disabled={reanalysing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6B5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B5649] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${reanalysing ? "animate-spin" : ""}`} />
            Reanalyse Now
          </button>
        </div>
      </div>

      {/* Live Configurable Weights Drawer */}
      {editingWeights && weightsDraft && (
        <div className="careerly-card p-6 border-[#0F6B5B]/40 bg-[#E6F4F1]/30 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#141619]">
                Configure Transparent Readiness Weights
              </h2>
              <p className="text-xs text-[#5A6069]">
                Adjust how each pillar contributes. Weights auto-normalize to 100% upon saving.
              </p>
            </div>
            <button
              onClick={() => setEditingWeights(false)}
              className="text-xs font-medium text-[#5A6069] hover:text-[#141619]"
            >
              Cancel
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { key: "skill_coverage", label: "Skill Coverage" },
              { key: "practical_experience", label: "Experience" },
              { key: "relevant_projects", label: "Projects" },
              { key: "education_qualifications", label: "Education" },
              { key: "role_specific_requirements", label: "Role Fit" },
            ].map((item) => {
              const val = Math.round(weightsDraft[item.key as keyof ScoringWeights] * 100);
              return (
                <div key={item.key} className="rounded-xl bg-white border border-[#E7E5E0] p-3 space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{item.label}</span>
                    <span className="font-mono text-[#0F6B5B]">{val}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={val}
                    onChange={(e) =>
                      setWeightsDraft({
                        ...weightsDraft,
                        [item.key]: Number(e.target.value) / 100,
                      })
                    }
                    className="w-full accent-[#0F6B5B]"
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSaveWeights}
              disabled={savingWeights}
              className="rounded-xl bg-[#0F6B5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5649] disabled:opacity-50"
            >
              {savingWeights ? "Recalculating…" : "Save & Recalculate Estimate"}
            </button>
          </div>
        </div>
      )}

      {/* Weighted Score Breakdown */}
      <div className="careerly-card p-6 space-y-5">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <ScoreRing score={analysis.readiness_score} size={116} strokeWidth={10} sublabel="Estimate" />
          <div className="space-y-2 flex-1">
            <h2 className="text-lg font-bold text-[#141619]">Transparent Score Breakdown</h2>
            <p className="text-sm text-[#4B525B]">{analysis.executive_summary}</p>
            <div className="flex items-start gap-2 text-xs text-[#707782] pt-1">
              <Info className="h-3.5 w-3.5 text-[#0F6B5B] shrink-0 mt-0.5" />
              <span>{analysis.score_disclaimer}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-3">
          {analysis.score_breakdown.map((comp) => (
            <div
              key={comp.key}
              className="rounded-xl border border-[#EEECE7] bg-[#FAF9F6]/70 p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#141619]">{comp.label}</div>
                <div className="flex items-center gap-3 font-mono text-xs">
                  <span className="text-[#707782]">
                    Weight: {Math.round(comp.weight * 100)}%
                  </span>
                  <span className="text-[#0F6B5B] font-semibold">
                    +{comp.weighted_contribution} pts
                  </span>
                  <span className="rounded-md bg-white border border-[#E7E5E0] px-2 py-0.5 font-bold text-[#141619]">
                    {comp.score}/100
                  </span>
                </div>
              </div>
              <div className="h-2 rounded-full bg-[#E7E5E0] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0F6B5B]"
                  style={{ width: `${comp.score}%` }}
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-2 text-xs text-[#4B525B] pt-1">
                <p>
                  <strong className="text-[#141619]">Evidence:</strong> {comp.evidence_summary}
                </p>
                <p>
                  <strong className="text-[#141619]">Missing info:</strong> {comp.missing_info}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Explicit vs Inferred vs Missing — 3-Column Separation */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="careerly-card p-5 space-y-3 border-emerald-200/80">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="h-4.5 w-4.5" />
            <h3 className="text-sm font-bold">Resume Evidence</h3>
          </div>
          <p className="text-[11px] text-[#707782]">
            Explicitly stated in your uploaded document.
          </p>
          <ul className="space-y-2 text-xs text-[#141619]">
            {analysis.evidence_summary.resume_evidence.map((line, i) => (
              <li key={i} className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-2.5">
                {line}
              </li>
            ))}
          </ul>
        </div>

        <div className="careerly-card p-5 space-y-3 border-indigo-200/80">
          <div className="flex items-center gap-2 text-indigo-800">
            <Sparkles className="h-4.5 w-4.5" />
            <h3 className="text-sm font-bold">AI Inference</h3>
          </div>
          <p className="text-[11px] text-[#707782]">
            Partially inferred from project/work context — verify & prove explicitly.
          </p>
          <ul className="space-y-2 text-xs text-[#141619]">
            {analysis.evidence_summary.ai_inference.length > 0 ? (
              analysis.evidence_summary.ai_inference.map((line, i) => (
                <li key={i} className="rounded-lg bg-indigo-50/70 border border-indigo-100 p-2.5">
                  {line}
                </li>
              ))
            ) : (
              <li className="text-[#707782]">No indirect inferences needed for this assessment.</li>
            )}
          </ul>
        </div>

        <div className="careerly-card p-5 space-y-3 border-stone-200">
          <div className="flex items-center gap-2 text-stone-700">
            <CircleDashed className="h-4.5 w-4.5" />
            <h3 className="text-sm font-bold">Missing Information</h3>
          </div>
          <p className="text-[11px] text-[#707782]">
            Not found anywhere in the uploaded resume text.
          </p>
          <ul className="space-y-2 text-xs text-[#141619]">
            {analysis.evidence_summary.missing_information.map((line, i) => (
              <li key={i} className="rounded-lg bg-stone-50 border border-stone-200 p-2.5">
                {line}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Experience Gap + Extracted Resume Profile */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 careerly-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4.5 w-4.5 text-[#0F6B5B]" />
            <h2 className="text-base font-bold text-[#141619]">Experience Gap Analysis</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3">
              <div className="text-[#707782] uppercase text-[10px] font-semibold">Current</div>
              <div className="mt-1 font-semibold text-[#141619]">
                {analysis.experience_gap.current_estimate}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3">
              <div className="text-[#707782] uppercase text-[10px] font-semibold">Target</div>
              <div className="mt-1 font-semibold text-[#141619]">
                {analysis.experience_gap.target_expectation}
              </div>
            </div>
          </div>
          <p className="text-xs text-[#4B525B] leading-relaxed">
            {analysis.experience_gap.gap_summary}
          </p>
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#141619]">How to bridge this gap:</div>
            <ul className="space-y-1.5 text-xs text-[#4B525B]">
              {analysis.experience_gap.actionable_bridges.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F6B5B] shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Extracted Profile Summary */}
        <div className="lg:col-span-7 careerly-card p-6 space-y-4">
          <h2 className="text-base font-bold text-[#141619]">Extracted Resume Profile</h2>
          <p className="text-xs text-[#707782]">
            Strict extraction — only items actually found inside your uploaded resume file.
          </p>
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#141619]">
                <GraduationCap className="h-3.5 w-3.5 text-[#0F6B5B]" />
                Education
              </div>
              {analysis.parsed_profile.education.length > 0 ? (
                <p className="text-[#4B525B]">{analysis.parsed_profile.education.slice(0, 2).join(" · ")}</p>
              ) : (
                <p className="text-[#9CA3AF]">Not listed</p>
              )}
            </div>
            <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#141619]">
                <Award className="h-3.5 w-3.5 text-[#0F6B5B]" />
                Certifications & Achievements
              </div>
              {analysis.parsed_profile.certifications.length > 0 || analysis.parsed_profile.achievements.length > 0 ? (
                <p className="text-[#4B525B]">
                  {[...analysis.parsed_profile.certifications, ...analysis.parsed_profile.achievements].slice(0, 2).join(" · ")}
                </p>
              ) : (
                <p className="text-[#9CA3AF]">Not listed</p>
              )}
            </div>
            <div className="rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3.5 space-y-2 sm:col-span-2">
              <div className="flex items-center gap-1.5 font-semibold text-[#141619]">
                <FolderGit2 className="h-3.5 w-3.5 text-[#0F6B5B]" />
                Extracted Technical & Soft Skills
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...analysis.parsed_profile.technical_skills, ...analysis.parsed_profile.soft_skills].map((sk) => (
                  <span
                    key={sk}
                    className="rounded-md bg-white border border-[#E7E5E0] px-2 py-0.5 text-[11px] font-medium text-[#141619]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Assessment History Comparison */}
      {history.length > 0 && (
        <div className="careerly-card p-6 space-y-4">
          <h2 className="text-base font-bold text-[#141619]">Assessment History Comparison</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EEECE7] text-[#707782] uppercase tracking-wider">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Target Role</th>
                  <th className="py-2.5 pr-4">Readiness Estimate</th>
                  <th className="py-2.5 pr-4">Skill Match</th>
                  <th className="py-2.5">Engine</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE9]">
                {history.map((h, i) => (
                  <tr key={h.id} className={i === 0 ? "bg-[#E6F4F1]/30" : ""}>
                    <td className="py-3 pr-4 font-medium text-[#141619]">
                      {formatShortDate(h.created_at)}
                      {i === 0 && (
                        <span className="ml-2 rounded-full bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-semibold text-[#0F6B5B]">
                          Latest
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-[#4B525B]">{h.target_role}</td>
                    <td className="py-3 pr-4 font-mono font-bold text-[#141619]">{h.readiness_score}/100</td>
                    <td className="py-3 pr-4 font-mono text-[#4B525B]">{h.skill_match_score}%</td>
                    <td className="py-3 text-[#707782]">{h.analysis_provider}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
