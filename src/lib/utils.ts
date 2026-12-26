import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function getReadinessLabel(score: number): { label: string; color: string; bg: string } {
  if (score >= 80) return { label: "Strong Foundation", color: "text-emerald-800", bg: "bg-emerald-50 border-emerald-200" };
  if (score >= 60) return { label: "Progressing Well", color: "text-teal-800", bg: "bg-teal-50 border-teal-200" };
  if (score >= 40) return { label: "Developing Match", color: "text-amber-800", bg: "bg-amber-50 border-amber-200" };
  return { label: "Early Stage Gap", color: "text-rose-800", bg: "bg-rose-50 border-rose-200" };
}

export function getExperienceLabel(level: string): string {
  const map: Record<string, string> = {
    student: "College Student",
    fresh_graduate: "Fresh Graduate",
    entry: "Entry-Level (0–2 yrs)",
    mid: "Mid-Level (2–5 yrs)",
    senior: "Senior (5+ yrs)",
    career_switcher: "Career Switcher",
  };
  return map[level] || level;
}

export function getTimelineWeeks(timeline: string): number {
  const map: Record<string, number> = {
    "4_weeks": 4,
    "8_weeks": 8,
    "12_weeks": 12,
    "16_weeks": 16,
    "24_weeks": 24,
  };
  return map[timeline] || 12;
}

export function getTimelineLabel(timeline: string): string {
  const map: Record<string, string> = {
    "4_weeks": "4 Weeks (Intensive)",
    "8_weeks": "8 Weeks (Focused)",
    "12_weeks": "12 Weeks (Balanced)",
    "16_weeks": "16 Weeks (Steady)",
    "24_weeks": "24 Weeks (Part-time)",
  };
  return map[timeline] || timeline;
}

export function safeExternalUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "#";
  } catch {
    return "#";
  }
}
