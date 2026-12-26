"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { type AIProvider } from "@/lib/types";

export default function SettingsPage() {
  const router = useRouter();
  const { user, resume, analysis, externalAiConfigured, refresh, loading } = useDashboard();

  const [consent, setConsent] = useState(Boolean(user?.ai_consent_given));
  const [provider, setProvider] = useState<AIProvider>(user?.preferred_ai_provider || "local-intelligent");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F6B5B]" />
      </div>
    );
  }

  const handleSavePrivacy = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ai_consent_given: consent,
          preferred_ai_provider: provider,
        }),
      });
      if (res.ok) {
        await refresh();
        setSavedMsg("Privacy & AI preferences updated.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExportReport = () => {
    if (!analysis) return;
    const blob = new Blob([JSON.stringify(analysis, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `careerly-analysis-${analysis.target_role.toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteResume = async () => {
    if (!resume) return;
    if (!confirm("Delete your uploaded resume file? Your historical summaries remain until you clear all career data.")) {
      return;
    }
    setDeleting(true);
    try {
      await fetch(`/api/resumes?id=${resume.id}`, { method: "DELETE" });
      await refresh();
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteAllData = async () => {
    if (!confirm("Permanently delete ALL uploaded resumes, analyses, roadmaps, and progress data?")) {
      return;
    }
    setDeleting(true);
    try {
      await fetch("/api/data/delete", { method: "DELETE" });
      await refresh();
      router.push("/onboarding");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
          Privacy & Preferences
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#4B525B]">
          Manage your external AI consent, provider configuration, exports, and permanent data deletion controls.
        </p>
      </div>

      {/* AI Provider & Consent */}
      <div className="careerly-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#0F6B5B]" />
          <h2 className="text-base font-bold text-[#141619]">AI Provider & Data Consent</h2>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#141619]">Analysis Engine Provider</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as AIProvider)}
            className="w-full rounded-xl border border-[#D6D3CB] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F6B5B] focus:outline-none"
          >
            <option value="local-intelligent">Local Intelligent Engine (100% Private, On-Server)</option>
            <option value="openai">
              OpenAI {externalAiConfigured.openai ? "(Server Key Configured)" : "(Key not configured — falls back locally)"}
            </option>
            <option value="gemini">
              Google Gemini {externalAiConfigured.gemini ? "(Server Key Configured)" : "(Key not configured — falls back locally)"}
            </option>
            <option value="anthropic">
              Anthropic Claude {externalAiConfigured.anthropic ? "(Server Key Configured)" : "(Key not configured — falls back locally)"}
            </option>
          </select>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 cursor-pointer text-xs">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#0F6B5B]"
          />
          <div className="space-y-1">
            <div className="font-semibold text-[#141619]">
              Explicit consent for external AI processing
            </div>
            <p className="text-[#5A6069] leading-relaxed">
              Only when checked (and when a server API key is set) will Careerly send extracted resume evidence to the selected external LLM provider. API keys remain strictly server-side.
            </p>
          </div>
        </label>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSavePrivacy}
            disabled={saving}
            className="rounded-xl bg-[#0F6B5B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0B5649] disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save Preferences"}
          </button>
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {savedMsg}
            </span>
          )}
        </div>
      </div>

      {/* Export */}
      <div className="careerly-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#141619]">Export Career Analysis</h2>
          <p className="text-xs text-[#5A6069]">
            Download your latest structured analysis, roadmap, and projects as JSON.
          </p>
        </div>
        <button
          onClick={handleExportReport}
          disabled={!analysis}
          className="inline-flex items-center gap-2 rounded-xl border border-[#D6D3CB] bg-white px-4 py-2 text-xs font-semibold text-[#141619] hover:border-[#0F6B5B] disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          Download JSON
        </button>
      </div>

      {/* Data Deletion Controls */}
      <div className="careerly-card p-6 border-rose-200 space-y-4">
        <div className="flex items-center gap-2 text-rose-700">
          <AlertTriangle className="h-5 w-5" />
          <h2 className="text-base font-bold">Data & Privacy Controls</h2>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-4">
          <div className="text-xs">
            <div className="font-semibold text-[#141619]">Delete uploaded resume</div>
            <div className="text-[#5A6069]">
              {resume ? `Current file: ${resume.file_name}` : "No resume currently stored."}
            </div>
          </div>
          <button
            onClick={handleDeleteResume}
            disabled={!resume || deleting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove Resume
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-rose-50/60 border border-rose-200 p-4">
          <div className="text-xs">
            <div className="font-semibold text-rose-900">Delete all career data</div>
            <div className="text-rose-700">
              Permanently wipes resumes, goals, analyses, roadmaps, projects, and chat history.
            </div>
          </div>
          <button
            onClick={handleDeleteAllData}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Wipe All Data
          </button>
        </div>
      </div>
    </div>
  );
}
