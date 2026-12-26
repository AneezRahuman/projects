"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
  CircleDashed,
  ShieldCheck,
  Target,
  Map,
  FolderKanban,
  FileSearch,
  MessageSquareText,
  TrendingUp,
  HelpCircle,
  Compass,
  Play,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ScoreRing } from "@/components/ui/ScoreRing";

const PREVIEW_TABS = [
  {
    id: "gap",
    label: "Skill Gap",
    role: "Frontend Developer",
    score: 64,
    items: [
      {
        name: "React & Component State",
        status: "explicit" as const,
        level: "76% / 80%",
        note: "Evidenced in BrightLeaf internship & Kanban project.",
      },
      {
        name: "REST API Integration",
        status: "inferred" as const,
        level: "32% / 75%",
        note: "Inferred from fetch() usage in WeatherPulse app.",
      },
      {
        name: "TypeScript (Strict)",
        status: "missing" as const,
        level: "0% / 75%",
        note: "Not detected in resume — top priority gap.",
      },
      {
        name: "Automated Testing (Vitest)",
        status: "missing" as const,
        level: "0% / 65%",
        note: "Not detected — bridge via Issue Tracker project.",
      },
    ],
  },
  {
    id: "roadmap",
    label: "Weekly Plan",
    role: "Frontend Developer",
    score: 64,
    items: [
      {
        name: "Week 1 · TypeScript Foundations",
        status: "missing" as const,
        level: "12 hrs",
        note: "Official TS Handbook + convert TaskFlow props to strict types.",
      },
      {
        name: "Week 2 · Testing with Vitest & RTL",
        status: "missing" as const,
        level: "10 hrs",
        note: "Add 6 user-flow tests + 1 Playwright E2E happy path.",
      },
      {
        name: "Week 3 · Web Accessibility (WCAG)",
        status: "inferred" as const,
        level: "8 hrs",
        note: "Keyboard audit, focus rings, and ARIA landmarks.",
      },
      {
        name: "Week 4 · Portfolio Proof & ATS Polish",
        status: "explicit" as const,
        level: "6 hrs",
        note: "Ship README benchmarks & tighten action verbs honestly.",
      },
    ],
  },
];

const THREE_QUESTIONS = [
  {
    num: "01",
    icon: HelpCircle,
    title: "What am I missing?",
    description:
      "Side-by-side comparison separating explicitly evidenced skills, AI-inferred signals, and genuine gaps — zero guesswork.",
  },
  {
    num: "02",
    icon: Compass,
    title: "Why do I need it?",
    description:
      "Every skill, project, and resume suggestion explains its exact role relevance, priority, and impact on real engineering work.",
  },
  {
    num: "03",
    icon: Map,
    title: "What exactly should I do next?",
    description:
      "Concrete weekly milestones, verified official docs (never fake links), and practical portfolio projects tailored to your timeline.",
  },
];

const FEATURES = [
  {
    icon: FileSearch,
    title: "Honest Resume Intelligence",
    desc: "Upload PDF or DOCX. Careerly extracts real sections and never invents experience, metrics, or credentials.",
  },
  {
    icon: Target,
    title: "Transparent Readiness Score",
    desc: "Configure scoring weights yourself. Every point traces directly to resume evidence, labeled as an estimate.",
  },
  {
    icon: FolderKanban,
    title: "Actionable Portfolio Projects",
    desc: "Targeted project blueprints with milestones covering your exact missing skills — turning reading into proof.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy & Explicit Consent",
    desc: "Resumes remain private. External AI API calls only run with your explicit opt-in consent, and you can delete all data anytime.",
  },
  {
    icon: MessageSquareText,
    title: "Context-Aware Assistant",
    desc: "Ask career questions grounded strictly in your own analysis, skill gaps, roadmap, and verified resume evidence.",
  },
  {
    icon: TrendingUp,
    title: "Progress & Reanalysis",
    desc: "Mark skills learning/completed, track project milestones, reanalyse updated resumes, and compare snapshots.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"gap" | "roadmap">("gap");
  const [demoLoading, setDemoLoading] = useState(false);

  const preview = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  const handleTryDemo = async () => {
    try {
      setDemoLoading(true);
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (res.ok) {
        router.push("/dashboard");
      }
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141619]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#FAF9F6]/85 backdrop-blur-md border-b border-[#E7E5E0]/80">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between">
          <Logo size="md" />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B525B]">
            <a href="#framework" className="hover:text-[#141619] transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-[#141619] transition-colors">
              Features
            </a>
            <a href="#principles" className="hover:text-[#141619] transition-colors">
              Scoring Principles
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-[#4B525B] hover:text-[#141619] px-3 py-1.5 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6B5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5649] transition-colors shadow-sm"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E7E5E0]">
        <div className="hero-grid-pattern absolute inset-0 opacity-45 pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#FAF9F6] to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#FAF9F6] to-transparent pointer-events-none" />

        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#B7DDD5] bg-[#E6F4F1] px-3.5 py-1 text-xs font-semibold text-[#0F6B5B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0F6B5B]" />
                AI-Powered Career Intelligence Platform
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] leading-[1.08] text-[#141619]">
                Turn your dream career into a{" "}
                <span className="text-[#0F6B5B]">clear, measurable</span> roadmap.
              </h1>

              <p className="text-base sm:text-lg text-[#4B525B] leading-relaxed max-w-xl">
                Stop guessing with generic resume scores. Careerly compares your actual resume evidence against your target role — separating proven skills, AI inferences, and real gaps — then builds your exact weekly plan to bridge them.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F6B5B] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#0B5649] transition-all shadow-sm hover:shadow-md"
                >
                  Build My Career Roadmap
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  onClick={handleTryDemo}
                  disabled={demoLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D6D3CB] bg-white px-5 py-3.5 text-sm font-semibold text-[#141619] hover:border-[#0F6B5B] hover:text-[#0F6B5B] transition-colors disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {demoLoading ? "Opening demo…" : "Explore Sample Dashboard"}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-[#707782]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F6B5B]" />
                  Zero fabricated metrics
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F6B5B]" />
                  Verified official resource links
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F6B5B]" />
                  PDF & DOCX extraction
                </span>
              </div>
            </motion.div>

            {/* Right Interactive Product Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <div className="careerly-card overflow-hidden shadow-[0_24px_60px_-20px_rgba(20,22,25,0.12)] border-[#DEDAD2]">
                {/* Window Bar */}
                <div className="flex items-center justify-between border-b border-[#F0EEE9] bg-[#FAF9F6] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#E0DDD5]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#E0DDD5]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#E0DDD5]" />
                    <span className="ml-2 text-xs font-medium text-[#707782]">
                      Sample Analysis · {preview.role}
                    </span>
                  </div>
                  <div className="flex rounded-lg bg-[#EEECE7] p-0.5">
                    {PREVIEW_TABS.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id as "gap" | "roadmap")}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          activeTab === t.id
                            ? "bg-white text-[#141619] shadow-xs"
                            : "text-[#707782] hover:text-[#141619]"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview Body */}
                <div className="p-6 space-y-5">
                  <div className="flex items-center gap-5">
                    <ScoreRing score={preview.score} size={96} strokeWidth={8} sublabel="Estimate" />
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
                        Career Readiness Estimate
                      </div>
                      <div className="text-lg font-bold text-[#141619] truncate">
                        Target: {preview.role}
                      </div>
                      <p className="text-xs text-[#707782] leading-relaxed">
                        Transparent weighted assessment of skills, experience, projects, and education — not a hiring prediction.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {preview.items.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#EEECE7] bg-[#FAF9F6]/70 p-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {item.status === "explicit" && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                          )}
                          {item.status === "inferred" && (
                            <Sparkles className="h-4 w-4 text-indigo-700 shrink-0 mt-0.5" />
                          )}
                          {item.status === "missing" && (
                            <CircleDashed className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#141619]">{item.name}</div>
                            <div className="text-[11px] text-[#707782] mt-0.5">{item.note}</div>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] font-medium text-[#4B525B] shrink-0 bg-white border border-[#E7E5E0] px-2 py-0.5 rounded-md">
                          {item.level}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3 Core Questions Section */}
      <section id="framework" className="mx-auto max-w-6xl px-5 sm:px-8 py-20">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
            Product Principle
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#141619]">
            Every recommendation answers three essential questions.
          </h2>
          <p className="mt-3 text-base text-[#4B525B]">
            Careerly is not a generic chatbot or arbitrary ATS grader. It works like a structured personal career development system.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {THREE_QUESTIONS.map((q) => {
            const Icon = q.icon;
            return (
              <div key={q.num} className="careerly-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-[#E6F4F1] text-[#0F6B5B] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#A09B91]">{q.num}</span>
                </div>
                <h3 className="text-lg font-bold text-[#141619]">{q.title}</h3>
                <p className="text-sm text-[#4B525B] leading-relaxed">{q.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-[#E7E5E0] bg-white py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
              Platform Capabilities
            </div>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#141619]">
              Built for students, graduates, and career switchers.
            </h2>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6]/60 p-6 space-y-3">
                  <div className="h-9 w-9 rounded-lg bg-white border border-[#E7E5E0] flex items-center justify-center text-[#0F6B5B]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="text-base font-bold text-[#141619]">{f.title}</h3>
                  <p className="text-sm text-[#4B525B] leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Scoring Transparency Principle */}
      <section id="principles" className="border-t border-[#E7E5E0] py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="careerly-card p-8 sm:p-10 bg-white">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
                  Transparent Scoring Formula
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
                  No black-box numbers. No empty promises.
                </h2>
                <p className="text-sm sm:text-base text-[#4B525B] leading-relaxed">
                  Every Careerly readiness score is computed from five configurable weights. You always see what came directly from your resume, what was inferred from projects, and what information is missing — and we clearly treat the score as a learning estimate, never a guarantee of hiring.
                </p>
              </div>
              <div className="lg:col-span-5 space-y-2.5">
                {[
                  { label: "Required Skill Coverage", pct: "40%" },
                  { label: "Practical Experience", pct: "25%" },
                  { label: "Relevant Projects", pct: "20%" },
                  { label: "Education & Qualifications", pct: "8%" },
                  { label: "Role-Specific Requirements", pct: "7%" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between rounded-xl border border-[#EEECE7] bg-[#FAF9F6] px-4 py-2.5">
                    <span className="text-sm font-medium text-[#141619]">{row.label}</span>
                    <span className="font-mono text-xs font-semibold text-[#0F6B5B]">{row.pct}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-[#E7E5E0] bg-[#141619] text-white py-20">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center space-y-6">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
            Ready to see your real skill gaps?
          </h2>
          <p className="text-base text-[#B8BDC4] max-w-xl mx-auto">
            Upload your PDF or DOCX resume, pick any target role (including custom titles), and get a grounded development roadmap in seconds.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F6B5B] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#138570] transition-colors"
            >
              Build My Career Roadmap
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              onClick={handleTryDemo}
              disabled={demoLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Explore Sample Dashboard
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E7E5E0] bg-[#FAF9F6] py-8">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#707782]">
          <Logo size="sm" />
          <p>
            Careerly — Honest career readiness estimates, never fabricated data or hiring guarantees.
          </p>
        </div>
      </footer>
    </div>
  );
}
