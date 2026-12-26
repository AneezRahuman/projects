"use client";

import { useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";

export default function ResumeImprovementsPage() {
  const { analysis, loading } = useDashboard();
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
        Upload a resume in Onboarding to get honest ATS and bullet improvements.
      </div>
    );
  }

  const imp = analysis.resume_improvements;
  const passedCount = imp.ats_checklist.filter((c) => c.passed).length;

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
          Honest Resume Polish
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
          Resume Builder & Improvements
        </h1>
        <p className="mt-1 text-sm text-[#4B525B]">
          Stronger phrasing, ATS readability checks, and keyword alignment grounded strictly in your real experience.
        </p>
      </div>

      {/* Honesty Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#B7DDD5] bg-[#E6F4F1]/60 p-4 text-xs text-[#141619]">
        <ShieldCheck className="h-4.5 w-4.5 text-[#0F6B5B] shrink-0 mt-0.5" />
        <span>
          <strong>No Fabricated Claims:</strong> {imp.honesty_notice}
        </span>
      </div>

      {/* Bullet Rewrites */}
      <div className="careerly-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-[#0F6B5B]" />
          <h2 className="text-base font-bold text-[#141619]">Stronger Bullet Point Suggestions</h2>
        </div>

        {imp.bullet_rewrites.length > 0 ? (
          <div className="space-y-4">
            {imp.bullet_rewrites.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-[#EEECE7] bg-[#FAF9F6]/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-white border border-[#E7E5E0] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#707782]">
                    Verb upgrade: {b.action_verb}
                  </span>
                  <button
                    onClick={() => copyText(b.id, b.improved_text)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D6D3CB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141619] hover:border-[#0F6B5B]"
                  >
                    {copiedId === b.id ? (
                      <>
                        <Check className="h-3 w-3 text-[#0F6B5B]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy suggestion
                      </>
                    )}
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-stone-200 bg-white p-3 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-[#707782]">
                      Original (from your resume)
                    </div>
                    <p className="text-[#5A6069]">{b.original_text}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-1">
                    <div className="text-[10px] font-semibold uppercase text-emerald-800">
                      Sharper Phrasing
                    </div>
                    <p className="text-[#141619] font-medium">{b.improved_text}</p>
                  </div>
                </div>

                <div className="text-[11px] text-[#5A6069] space-y-0.5">
                  <p>
                    <strong className="text-[#141619]">Why:</strong> {b.rationale}
                  </p>
                  <p className="text-[#707782] italic">{b.note}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#707782]">
            No bullet points were automatically extracted. Use crisp bullet lists starting with action verbs in your resume.
          </p>
        )}
      </div>

      {/* ATS Readability + Keywords */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 careerly-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#141619]">ATS Readability Checklist</h2>
            <span className="font-mono text-xs font-semibold text-[#0F6B5B]">
              {passedCount}/{imp.ats_checklist.length} passed
            </span>
          </div>
          <div className="space-y-2.5">
            {imp.ats_checklist.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-[#EEECE7] bg-[#FAF9F6]/70 p-3.5 text-xs"
              >
                {item.passed ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#0F6B5B] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <div className="font-semibold text-[#141619]">{item.label}</div>
                  <p className="text-[#5A6069]">{item.detail}</p>
                  {item.fix && (
                    <p className="text-[#0F6B5B] font-medium">Fix: {item.fix}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Keywords */}
          <div className="careerly-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[#141619]">Target Role Keywords</h2>
            <p className="text-xs text-[#707782]">
              Only add missing keywords after building genuine hands-on experience with them.
            </p>
            <div className="flex flex-wrap gap-2">
              {imp.keyword_suggestions.map((kw) => (
                <span
                  key={kw.keyword}
                  title={kw.context}
                  className={
                    kw.status === "present"
                      ? "rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                      : "rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-600"
                  }
                >
                  {kw.status === "present" ? "✓ " : "+ "}
                  {kw.keyword}
                </span>
              ))}
            </div>
          </div>

          {/* Stronger Verbs Bank */}
          <div className="careerly-card p-6 space-y-3">
            <h2 className="text-base font-bold text-[#141619]">Stronger Action Verbs</h2>
            <div className="flex flex-wrap gap-1.5">
              {imp.stronger_action_verbs.map((verb) => (
                <span
                  key={verb}
                  className="rounded-md border border-[#E7E5E0] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#141619]"
                >
                  {verb}
                </span>
              ))}
            </div>
          </div>

          {/* Missing Sections */}
          {imp.missing_sections.length > 0 && (
            <div className="careerly-card p-6 space-y-3">
              <h2 className="text-base font-bold text-[#141619]">Recommended Sections to Consider</h2>
              <div className="space-y-2.5">
                {imp.missing_sections.map((sec) => (
                  <div
                    key={sec.section}
                    className="rounded-xl border border-[#EEECE7] bg-[#FAF9F6] p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-[#141619]">{sec.section}</div>
                    <p className="text-[#5A6069]">{sec.why_it_matters}</p>
                    <p className="text-[#0F6B5B]">Include: {sec.what_to_include}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
