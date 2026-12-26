"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  FileText,
  CheckCircle2,
  Trash2,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { POPULAR_ROLES } from "@/lib/ai/role-catalog";
import { type ExperienceLevel, type ResumeRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXPERIENCE_LEVELS: Array<{ value: ExperienceLevel; label: string; desc: string }> = [
  { value: "student", label: "College Student", desc: "Pursuing degree or coursework" },
  { value: "fresh_graduate", label: "Fresh Graduate", desc: "Recently graduated, 0–1 yrs" },
  { value: "entry", label: "Entry-Level", desc: "0–2 years practical experience" },
  { value: "mid", label: "Mid-Level", desc: "2–5 years in role" },
  { value: "senior", label: "Senior", desc: "5+ years leadership/depth" },
  { value: "career_switcher", label: "Career Switcher", desc: "Transitioning from another field" },
];

const TIMELINES = [
  { value: "4_weeks", label: "4 Weeks", desc: "Intensive sprint" },
  { value: "8_weeks", label: "8 Weeks", desc: "Focused prep" },
  { value: "12_weeks", label: "12 Weeks", desc: "Balanced plan" },
  { value: "16_weeks", label: "16 Weeks", desc: "Steady pace" },
  { value: "24_weeks", label: "24 Weeks", desc: "Part-time learning" },
];

const ANALYSIS_STEPS = [
  "Parsing resume sections strictly from document text…",
  "Mapping target-role competency requirements…",
  "Separating explicit evidence vs AI inference vs gaps…",
  "Calculating transparent weighted readiness estimate…",
  "Building weekly roadmap & practical project milestones…",
];

export default function OnboardingPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [authChecked, setAuthChecked] = useState(false);

  // Step 1: Career Goal
  const [targetRole, setTargetRole] = useState("Frontend Developer");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("fresh_graduate");
  const [preferredIndustry, setPreferredIndustry] = useState("");
  const [targetCountry, setTargetCountry] = useState("");
  const [preparationTimeline, setPreparationTimeline] = useState("12_weeks");

  // Step 2: Resume Upload
  const [resume, setResume] = useState<ResumeRecord | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Step 3: Consent & Analysis
  const [consentGiven, setConsentGiven] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [analysisStepIdx, setAnalysisStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((res) => {
        if (res.status === 401) {
          router.push("/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          if (data.goal) {
            setTargetRole(data.goal.target_role);
            setExperienceLevel(data.goal.experience_level);
            setPreferredIndustry(data.goal.preferred_industry || "");
            setTargetCountry(data.goal.target_country || "");
            setPreparationTimeline(data.goal.preparation_timeline || "12_weeks");
          }
          if (data.resume) {
            setResume(data.resume);
          }
          if (data.user?.ai_consent_given) {
            setConsentGiven(true);
          }
        }
      })
      .finally(() => setAuthChecked(true));
  }, [router]);

  const handleSaveGoal = async () => {
    setError(null);
    if (targetRole.trim().length < 2) {
      setError("Please select or enter a desired job role.");
      return;
    }
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target_role: targetRole.trim(),
        experience_level: experienceLevel,
        preferred_industry: preferredIndustry.trim() || null,
        target_country: targetCountry.trim() || null,
        preparation_timeline: preparationTimeline,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not save career goal.");
      return;
    }
    setStep(2);
  };

  const uploadFile = async (file: File) => {
    setUploadError(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
      setUploadError("Please upload a PDF (.pdf) or Word (.docx) file only.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("File exceeds 10 MB limit.");
      return;
    }

    setUploading(true);
    setUploadProgress(20);

    try {
      const timer = setInterval(() => {
        setUploadProgress((p) => (p < 85 ? p + 12 : p));
      }, 220);

      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/resumes/upload", {
        method: "POST",
        body: formData,
      });

      clearInterval(timer);
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Could not extract text from resume.");
        setUploadProgress(0);
        return;
      }

      setUploadProgress(100);
      setResume(data.resume);
    } catch {
      setUploadError("Upload failed. Please try again.");
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleLoadSample = async (sampleKey: string) => {
    setUploadError(null);
    setUploading(true);
    setUploadProgress(40);
    try {
      const res = await fetch("/api/resumes/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sampleKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Could not load sample resume.");
        return;
      }
      setUploadProgress(100);
      setResume(data.resume);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveResume = async () => {
    if (!resume) return;
    await fetch(`/api/resumes?id=${resume.id}`, { method: "DELETE" });
    setResume(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRunAnalysis = async () => {
    setError(null);
    setAnalysing(true);
    setAnalysisStepIdx(0);

    const stepInterval = setInterval(() => {
      setAnalysisStepIdx((idx) => (idx < ANALYSIS_STEPS.length - 1 ? idx + 1 : idx));
    }, 550);

    try {
      const res = await fetch("/api/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_role: targetRole.trim(),
          experience_level: experienceLevel,
          preferred_industry: preferredIndustry.trim() || null,
          target_country: targetCountry.trim() || null,
          preparation_timeline: preparationTimeline,
          consent_given: consentGiven,
        }),
      });
      const data = await res.json();
      clearInterval(stepInterval);

      if (!res.ok) {
        setError(data.error || "Analysis failed.");
        setAnalysing(false);
        return;
      }

      setAnalysisStepIdx(ANALYSIS_STEPS.length - 1);
      setTimeout(() => {
        router.push("/dashboard");
      }, 450);
    } catch {
      clearInterval(stepInterval);
      setError("Network error while running analysis.");
      setAnalysing(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F6B5B]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col">
      {/* Header */}
      <header className="border-b border-[#E7E5E0] bg-white">
        <div className="mx-auto max-w-4xl px-5 h-16 flex items-center justify-between">
          <Logo href="/dashboard" size="md" />
          <div className="flex items-center gap-2 text-xs font-medium text-[#707782]">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                    step === s
                      ? "bg-[#0F6B5B] text-white"
                      : step > s
                        ? "bg-[#E6F4F1] text-[#0F6B5B]"
                        : "bg-[#EEECE7] text-[#707782]"
                  )}
                >
                  {step > s ? <CheckCircle2 className="h-3.5 w-3.5" /> : s}
                </span>
                <span className={cn("hidden sm:inline", step === s && "text-[#141619] font-semibold")}>
                  {s === 1 ? "Career Goal" : s === 2 ? "Upload Resume" : "Run Analysis"}
                </span>
                {s < 3 && <span className="h-px w-5 bg-[#E7E5E0]" />}
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-4xl w-full px-5 py-10">
        {error && (
          <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* STEP 1: CAREER GOAL */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-6"
            >
              <div>
                <h1 className="font-display text-3xl font-bold text-[#141619]">
                  What is your target career role?
                </h1>
                <p className="mt-2 text-sm text-[#4B525B]">
                  Pick a popular track or type any custom job title. Careerly adapts required skills and projects to your goal.
                </p>
              </div>

              <div className="careerly-card p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#707782]">
                    Desired Job Role
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Frontend Developer, Product Manager, DevOps Engineer…"
                    className="w-full rounded-xl border border-[#D6D3CB] bg-white px-4 py-3 text-sm font-medium text-[#141619] focus:border-[#0F6B5B] focus:outline-none focus:ring-2 focus:ring-[#0F6B5B]/15"
                  />
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
                    {POPULAR_ROLES.map((r) => {
                      const selected = targetRole.toLowerCase() === r.title.toLowerCase();
                      return (
                        <button
                          key={r.title}
                          type="button"
                          onClick={() => setTargetRole(r.title)}
                          className={cn(
                            "text-left rounded-xl border p-3 transition-all",
                            selected
                              ? "border-[#0F6B5B] bg-[#E6F4F1]/70 shadow-xs"
                              : "border-[#E7E5E0] bg-[#FAF9F6]/60 hover:border-[#C7C3B9]"
                          )}
                        >
                          <div className="text-sm font-semibold text-[#141619]">{r.title}</div>
                          <div className="text-[11px] text-[#707782] mt-0.5">{r.subtitle}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#707782]">
                    Experience Level
                  </label>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {EXPERIENCE_LEVELS.map((lvl) => (
                      <button
                        key={lvl.value}
                        type="button"
                        onClick={() => setExperienceLevel(lvl.value)}
                        className={cn(
                          "text-left rounded-xl border p-3 transition-colors",
                          experienceLevel === lvl.value
                            ? "border-[#0F6B5B] bg-[#E6F4F1]/70"
                            : "border-[#E7E5E0] hover:border-[#C7C3B9]"
                        )}
                      >
                        <div className="text-xs font-semibold text-[#141619]">{lvl.label}</div>
                        <div className="text-[11px] text-[#707782]">{lvl.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#141619]">
                      Preferred Industry <span className="text-[#9CA3AF] font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={preferredIndustry}
                      onChange={(e) => setPreferredIndustry(e.target.value)}
                      placeholder="e.g. FinTech, SaaS, Healthcare"
                      className="w-full rounded-xl border border-[#D6D3CB] px-3.5 py-2.5 text-sm focus:border-[#0F6B5B] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#141619]">
                      Target Country <span className="text-[#9CA3AF] font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={targetCountry}
                      onChange={(e) => setTargetCountry(e.target.value)}
                      placeholder="e.g. United States, India, Remote"
                      className="w-full rounded-xl border border-[#D6D3CB] px-3.5 py-2.5 text-sm focus:border-[#0F6B5B] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#707782]">
                    Expected Preparation Timeline
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {TIMELINES.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setPreparationTimeline(t.value)}
                        className={cn(
                          "rounded-xl border px-3 py-2 text-center transition-colors",
                          preparationTimeline === t.value
                            ? "border-[#0F6B5B] bg-[#E6F4F1] text-[#0F6B5B]"
                            : "border-[#E7E5E0] text-[#4B525B] hover:border-[#C7C3B9]"
                        )}
                      >
                        <div className="text-xs font-bold">{t.label}</div>
                        <div className="text-[10px] opacity-80">{t.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleSaveGoal}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F6B5B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0B5649] transition-colors"
                  >
                    Continue to Resume Upload
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: RESUME UPLOAD */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-6"
            >
              <div>
                <h1 className="font-display text-3xl font-bold text-[#141619]">
                  Upload your resume
                </h1>
                <p className="mt-2 text-sm text-[#4B525B]">
                  Supports PDF and DOCX up to 10 MB. Careerly extracts only real content present in your file — we never invent skills or metrics.
                </p>
              </div>

              <div className="careerly-card p-6 space-y-5">
                {uploadError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {!resume ? (
                  <>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) uploadFile(file);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all",
                        dragActive
                          ? "border-[#0F6B5B] bg-[#E6F4F1]/50"
                          : "border-[#D6D3CB] bg-[#FAF9F6] hover:border-[#0F6B5B]"
                      )}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadFile(file);
                        }}
                      />
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-[#E7E5E0] text-[#0F6B5B] shadow-xs">
                        {uploading ? (
                          <Loader2 className="h-6 w-6 animate-spin" />
                        ) : (
                          <UploadCloud className="h-6 w-6" />
                        )}
                      </div>
                      <div className="mt-4 text-sm font-semibold text-[#141619]">
                        {uploading ? "Extracting text & validating…" : "Drop your PDF or DOCX resume here"}
                      </div>
                      <div className="mt-1 text-xs text-[#707782]">
                        or click to browse from your device (max 10 MB)
                      </div>

                      {uploading && (
                        <div className="mt-5 mx-auto max-w-xs h-2 rounded-full bg-[#E7E5E0] overflow-hidden">
                          <div
                            className="h-full bg-[#0F6B5B] transition-all duration-200"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-[#EEECE7] bg-[#FAF9F6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-[#4B525B]">
                        <span className="font-semibold text-[#141619]">Don&apos;t have a resume handy?</span>{" "}
                        Load a clearly labeled sample resume to test the analysis immediately.
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadSample("Frontend Developer")}
                          disabled={uploading}
                          className="rounded-lg border border-[#D6D3CB] bg-white px-3 py-1.5 text-xs font-medium text-[#141619] hover:border-[#0F6B5B] hover:text-[#0F6B5B]"
                        >
                          Frontend Sample
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadSample("Data Analyst")}
                          disabled={uploading}
                          className="rounded-lg border border-[#D6D3CB] bg-white px-3 py-1.5 text-xs font-medium text-[#141619] hover:border-[#0F6B5B] hover:text-[#0F6B5B]"
                        >
                          Data Sample
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-5">
                    {/* Uploaded file header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-[#0F6B5B]">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#141619] truncate">
                            {resume.file_name}
                          </div>
                          <div className="text-xs text-emerald-800">
                            Extracted {resume.parsed_profile.word_count} words ·{" "}
                            {resume.parsed_profile.technical_skills.length} technical skills found
                            {resume.is_sample && " · Sample Resume"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D6D3CB] bg-white px-3 py-1.5 text-xs font-medium text-[#141619] hover:border-[#0F6B5B]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Replace
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.docx"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) uploadFile(file);
                          }}
                        />
                        <button
                          type="button"
                          onClick={handleRemoveResume}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>

                    {/* Extracted Preview */}
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wider text-[#707782]">
                          Extracted Technical Skills
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {resume.parsed_profile.technical_skills.length > 0 ? (
                            resume.parsed_profile.technical_skills.map((s) => (
                              <span
                                key={s}
                                className="rounded-md bg-white border border-[#E7E5E0] px-2 py-0.5 text-xs font-medium text-[#141619]"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-[#707782]">No technical skills detected automatically.</span>
                          )}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wider text-[#707782]">
                          Detected Sections
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {resume.parsed_profile.detected_sections.map((sec) => (
                            <span
                              key={sec}
                              className="rounded-md bg-[#E6F4F1] border border-[#B7DDD5] px-2 py-0.5 text-xs font-medium text-[#0F6B5B] capitalize"
                            >
                              {sec.replace("_", " ")}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#707782] mb-2">
                        Resume Text Preview
                      </div>
                      <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] text-[#4B525B] leading-relaxed">
                        {resume.extracted_text.slice(0, 1200)}
                        {resume.extracted_text.length > 1200 ? "\n…" : ""}
                      </pre>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5E0] px-4 py-2.5 text-sm font-medium text-[#4B525B] hover:text-[#141619]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    disabled={!resume}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F6B5B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5649] disabled:opacity-40 transition-colors"
                  >
                    Continue to Analysis
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: CONSENT & LAUNCH */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-6"
            >
              <div>
                <h1 className="font-display text-3xl font-bold text-[#141619]">
                  Ready to generate your career plan
                </h1>
                <p className="mt-2 text-sm text-[#4B525B]">
                  Review your analysis settings and data privacy preference before Careerly builds your personalised roadmap.
                </p>
              </div>

              <div className="careerly-card p-6 space-y-6">
                {!analysing ? (
                  <>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#707782]">
                          Target Role
                        </div>
                        <div className="mt-1 text-sm font-bold text-[#141619]">{targetRole}</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#707782]">
                          Resume File
                        </div>
                        <div className="mt-1 text-sm font-bold text-[#141619] truncate">
                          {resume?.file_name}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#707782]">
                          Timeline
                        </div>
                        <div className="mt-1 text-sm font-bold text-[#141619]">
                          {preparationTimeline.replace("_", " ")}
                        </div>
                      </div>
                    </div>

                    {/* Explicit External AI Consent Gate */}
                    <label className="flex items-start gap-3 rounded-xl border border-[#B7DDD5] bg-[#E6F4F1]/50 p-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentGiven}
                        onChange={(e) => setConsentGiven(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-[#0F6B5B] text-[#0F6B5B] accent-[#0F6B5B]"
                      />
                      <div className="text-xs leading-relaxed text-[#141619]">
                        <div className="font-semibold flex items-center gap-1.5">
                          <ShieldCheck className="h-4 w-4 text-[#0F6B5B]" />
                          Optional External AI Consent
                        </div>
                        <p className="mt-1 text-[#4B525B]">
                          Allow Careerly to send extracted resume evidence to the configured external LLM provider (if server API keys are enabled) solely to enrich narrative feedback. If unchecked, Careerly runs 100% locally on the server with our structured deterministic engine — your resume never leaves this server.
                        </p>
                      </div>
                    </label>

                    <div className="rounded-xl border border-[#EEECE7] bg-[#FAF9F6] p-4 text-xs text-[#4B525B] space-y-1.5">
                      <div className="font-semibold text-[#141619]">Transparent scoring weights applied:</div>
                      <p>
                        Skill Coverage (40%) · Practical Experience (25%) · Relevant Projects (20%) · Education (8%) · Role-Specific Readiness (7%). You can customize these weights anytime in your dashboard.
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5E0] px-4 py-2.5 text-sm font-medium text-[#4B525B] hover:text-[#141619]"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                      </button>
                      <button
                        onClick={handleRunAnalysis}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#0F6B5B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0B5649] shadow-sm transition-colors"
                      >
                        <Sparkles className="h-4 w-4" />
                        Analyse My Career Readiness
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-10 text-center space-y-5">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F4F1] text-[#0F6B5B]">
                      <Loader2 className="h-7 w-7 animate-spin" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-lg font-bold text-[#141619]">
                        Analysing against {targetRole}
                      </h2>
                      <p className="text-sm text-[#4B525B]">
                        {ANALYSIS_STEPS[analysisStepIdx]}
                      </p>
                    </div>
                    <div className="mx-auto max-w-md space-y-2 text-left pt-2">
                      {ANALYSIS_STEPS.map((label, idx) => (
                        <div key={label} className="flex items-center gap-2.5 text-xs">
                          <CheckCircle2
                            className={cn(
                              "h-4 w-4 shrink-0 transition-colors",
                              idx <= analysisStepIdx ? "text-[#0F6B5B]" : "text-[#D6D3CB]"
                            )}
                          />
                          <span className={idx <= analysisStepIdx ? "text-[#141619]" : "text-[#9CA3AF]"}>
                            {label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
