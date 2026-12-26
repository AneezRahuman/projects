"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Target,
  Layers,
  Map,
  FolderKanban,
  FileText,
  MessageSquareText,
  TrendingUp,
  Settings,
  LogOut,
  Menu,
  X,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/analysis", label: "My Career Analysis", icon: Target },
  { href: "/dashboard/skills", label: "Skill Gap", icon: Layers },
  { href: "/dashboard/roadmap", label: "Learning Roadmap", icon: Map },
  { href: "/dashboard/projects", label: "Recommended Projects", icon: FolderKanban },
  { href: "/dashboard/resume", label: "Resume Builder", icon: FileText },
  { href: "/dashboard/assistant", label: "AI Career Assistant", icon: MessageSquareText },
  { href: "/dashboard/progress", label: "Progress Tracker", icon: TrendingUp },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, goal, resume, logout, reanalyse, loading } = useDashboard();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reanalysing, setReanalysing] = useState(false);

  const handleReanalyse = async () => {
    try {
      setReanalysing(true);
      await reanalyse();
    } catch {
      // handled in views if needed
    } finally {
      setReanalysing(false);
    }
  };

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E7E5E0]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#F0EEE9]">
        <Logo href="/dashboard" size="md" />
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-[#5A6069] hover:bg-[#F4F2ED]"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Active Goal Chip */}
      <div className="px-4 pt-4 pb-2">
        <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#707782]">
            Target Career
          </div>
          <div className="mt-0.5 text-sm font-semibold text-[#141619] truncate">
            {goal?.target_role || "Not selected yet"}
          </div>
          {resume?.is_sample && (
            <span className="mt-1.5 inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
              Sample Resume Mode
            </span>
          )}
        </div>
      </div>

      {/* 9 Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5" aria-label="Dashboard navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-[#E6F4F1] text-[#0F6B5B]"
                  : "text-[#4B525B] hover:bg-[#F4F2ED] hover:text-[#141619]"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-[#0F6B5B]" : "text-[#707782]")} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="border-t border-[#F0EEE9] p-3 space-y-2">
        <Link
          href="/onboarding"
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#141619] hover:border-[#C7C3B9] transition-colors"
        >
          <Upload className="h-3.5 w-3.5 text-[#0F6B5B]" />
          Upload / Switch Resume
        </Link>
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#141619] truncate">
              {user?.full_name || "Careerly User"}
            </div>
            <div className="text-[11px] text-[#707782] truncate">
              {user?.email || ""}
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="rounded-lg p-1.5 text-[#707782] hover:bg-[#FEE4E2] hover:text-[#B42318] transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF9F6]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#E7E5E0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#4B525B] hover:bg-[#F0EEE9]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#707782] min-w-0">
              <span className="truncate font-medium text-[#4B525B]">
                {NAV_ITEMS.find((n) => isActive(n.href))?.label || "Dashboard"}
              </span>
              {resume && (
                <>
                  <span>·</span>
                  <span className="truncate">Resume: {resume.file_name}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {resume && (
              <button
                onClick={handleReanalyse}
                disabled={reanalysing || loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#141619] hover:border-[#0F6B5B] hover:text-[#0F6B5B] disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", reanalysing && "animate-spin")} />
                {reanalysing ? "Reanalysing…" : "Reanalyse"}
              </button>
            )}
            <Link
              href="/dashboard/assistant"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6B5B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0B5649] transition-colors"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ask Assistant</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
