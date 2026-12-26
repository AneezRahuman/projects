"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import { CheckCircle2, FolderKanban, Loader2, RefreshCw, TrendingUp } from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { formatRelativeDate, formatShortDate } from "@/lib/utils";

export default function ProgressTrackerPage() {
  const { analysis, history, progressLogs, loading, reanalyse } = useDashboard();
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
      <div className="careerly-card p-10 text-center text-sm text-[#4B525B]">
        Complete Onboarding to start tracking your career progress.
      </div>
    );
  }

  const completedSkills = analysis.skills.filter((s) => s.status === "completed").length;
  const learningSkills = analysis.skills.filter((s) => s.status === "learning").length;
  const remainingSkills = analysis.skills.filter((s) => s.status === "not_started").length;
  const completedProjects = analysis.projects.filter((p) => p.status === "completed").length;

  const weeklyChartData = analysis.roadmap.map((w) => ({
    week: `W${w.week}`,
    completed: w.modules.filter((m) => m.completed).length,
    remaining: w.modules.filter((m) => !m.completed).length,
  }));

  const trajectoryData = [...history]
    .reverse()
    .map((h) => ({
      date: formatShortDate(h.created_at),
      readiness: h.readiness_score,
      skillMatch: h.skill_match_score,
    }));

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
            Growth Analytics
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
            Progress Tracker
          </h1>
          <p className="mt-1 text-sm text-[#4B525B]">
            Monitor completed skills, active learning modules, portfolio projects, and assessment comparisons.
          </p>
        </div>
        <button
          onClick={handleReanalyse}
          disabled={reanalysing}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6B5B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B5649] disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${reanalysing ? "animate-spin" : ""}`} />
          Reanalyse & Save Snapshot
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Completed Skills", value: completedSkills, sub: `of ${analysis.skills.length} total`, color: "text-[#0F6B5B]" },
          { label: "Currently Learning", value: learningSkills, sub: "in progress", color: "text-indigo-700" },
          { label: "Remaining Skills", value: remainingSkills, sub: "not started", color: "text-amber-700" },
          { label: "Completed Projects", value: completedProjects, sub: `of ${analysis.projects.length} recommended`, color: "text-[#141619]" },
        ].map((card) => (
          <div key={card.label} className="careerly-card p-5 space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#707782]">
              {card.label}
            </div>
            <div className={`font-mono text-3xl font-bold ${card.color}`}>{card.value}</div>
            <div className="text-xs text-[#707782]">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="careerly-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4.5 w-4.5 text-[#0F6B5B]" />
            <h2 className="text-base font-bold text-[#141619]">Readiness Score Comparison</h2>
          </div>
          <p className="text-xs text-[#707782]">
            Estimated readiness across saved assessments (estimate only).
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trajectoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEECE7" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#707782" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#707782" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E7E5E0",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="readiness"
                  name="Readiness Estimate"
                  stroke="#0F6B5B"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#0F6B5B" }}
                />
                <Line
                  type="monotone"
                  dataKey="skillMatch"
                  name="Skill Match %"
                  stroke="#364FC7"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: "#364FC7" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="careerly-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-[#0F6B5B]" />
            <h2 className="text-base font-bold text-[#141619]">Weekly Learning Progress</h2>
          </div>
          <p className="text-xs text-[#707782]">
            Modules completed vs remaining per roadmap week.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEECE7" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#707782" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#707782" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E7E5E0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#0F6B5B" radius={[0, 0, 4, 4]} />
                <Bar dataKey="remaining" name="Remaining" stackId="a" fill="#E7E5E0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="careerly-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FolderKanban className="h-4.5 w-4.5 text-[#0F6B5B]" />
          <h2 className="text-base font-bold text-[#141619]">Recent Activity Log</h2>
        </div>
        {progressLogs.length > 0 ? (
          <div className="divide-y divide-[#F0EEE9]">
            {progressLogs.map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-semibold text-[#141619]">{log.item_name}</span>
                  <span className="text-[#707782]">
                    {" "}
                    marked as{" "}
                    <strong className="capitalize text-[#0F6B5B]">
                      {log.completion_status.replace("_", " ")}
                    </strong>
                  </span>
                </div>
                <span className="text-[#9CA3AF] shrink-0">
                  {formatRelativeDate(log.updated_at)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#707782]">
            Update a skill status or project milestone to see your activity history populate here.
          </p>
        )}
      </div>
    </div>
  );
}
