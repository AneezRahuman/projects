"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  type CareerAnalysisResult,
  type CareerGoal,
  type ProgressLogEntry,
  type ResumeRecord,
  type ScoringWeights,
  type UserProfile,
} from "@/lib/types";

export interface AnalysisHistoryItem {
  id: string;
  target_role: string;
  readiness_score: number;
  skill_match_score: number;
  analysis_provider: string;
  created_at: string;
}

interface DashboardContextValue {
  loading: boolean;
  error: string | null;
  user: Omit<UserProfile, "password_hash"> | null;
  goal: CareerGoal | null;
  resume: ResumeRecord | null;
  analysis: CareerAnalysisResult | null;
  history: AnalysisHistoryItem[];
  progressLogs: ProgressLogEntry[];
  externalAiConfigured: { openai: boolean; gemini: boolean; anthropic: boolean };
  refresh: () => Promise<void>;
  updateSkillStatus: (skillId: string, status: "not_started" | "learning" | "completed") => Promise<void>;
  updateProject: (
    projectId: string,
    patch: { status?: "not_started" | "in_progress" | "completed"; milestoneId?: string; milestoneCompleted?: boolean }
  ) => Promise<void>;
  toggleRoadmapModule: (moduleId: string, completed: boolean) => Promise<void>;
  updateScoringWeights: (weights: ScoringWeights) => Promise<void>;
  reanalyse: () => Promise<void>;
  logout: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<Omit<UserProfile, "password_hash"> | null>(null);
  const [goal, setGoal] = useState<CareerGoal | null>(null);
  const [resume, setResume] = useState<ResumeRecord | null>(null);
  const [analysis, setAnalysis] = useState<CareerAnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const [progressLogs, setProgressLogs] = useState<ProgressLogEntry[]>([]);
  const [externalAiConfigured, setExternalAiConfigured] = useState({
    openai: false,
    gemini: false,
    anthropic: false,
  });

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/me", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        throw new Error("Could not load your career workspace.");
      }
      const data = await res.json();
      setUser(data.user);
      setGoal(data.goal);
      setResume(data.resume);
      setAnalysis(data.latestAnalysis);
      setHistory(data.analysisHistory || []);
      setProgressLogs(data.progressLogs || []);
      setExternalAiConfigured(data.externalAiConfigured || { openai: false, gemini: false, anthropic: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateSkillStatus = useCallback(
    async (skillId: string, status: "not_started" | "learning" | "completed") => {
      if (!analysis) return;
      const res = await fetch(`/api/skills/${skillId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId: analysis.id, status }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data.analysis);
        // Refresh progress logs quietly
        const me = await fetch("/api/me", { cache: "no-store" });
        if (me.ok) {
          const meData = await me.json();
          setProgressLogs(meData.progressLogs || []);
        }
      }
    },
    [analysis]
  );

  const updateProject = useCallback(
    async (
      projectId: string,
      patch: { status?: "not_started" | "in_progress" | "completed"; milestoneId?: string; milestoneCompleted?: boolean }
    ) => {
      if (!analysis) return;
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId: analysis.id, ...patch }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data.analysis);
        const me = await fetch("/api/me", { cache: "no-store" });
        if (me.ok) {
          const meData = await me.json();
          setProgressLogs(meData.progressLogs || []);
        }
      }
    },
    [analysis]
  );

  const toggleRoadmapModule = useCallback(
    async (moduleId: string, completed: boolean) => {
      if (!analysis) return;
      const res = await fetch("/api/roadmap", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId: analysis.id, moduleId, completed }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data.analysis);
      }
    },
    [analysis]
  );

  const updateScoringWeights = useCallback(
    async (weights: ScoringWeights) => {
      if (!analysis) return;
      const res = await fetch("/api/analysis/weights", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId: analysis.id, weights }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data.analysis);
        setUser((prev) => (prev ? { ...prev, scoring_weights: weights } : prev));
      }
    },
    [analysis]
  );

  const reanalyse = useCallback(async () => {
    const res = await fetch("/api/analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || "Could not reanalyse resume.");
    }
    await refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }, [router]);

  return (
    <DashboardContext.Provider
      value={{
        loading,
        error,
        user,
        goal,
        resume,
        analysis,
        history,
        progressLogs,
        externalAiConfigured,
        refresh,
        updateSkillStatus,
        updateProject,
        toggleRoadmapModule,
        updateScoringWeights,
        reanalyse,
        logout,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return ctx;
}
