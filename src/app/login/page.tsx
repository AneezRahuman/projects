"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Play, AlertCircle } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (res.ok) {
        router.push("/dashboard");
      } else {
        setError("Could not launch sample workspace.");
      }
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Logo size="lg" />
          <h1 className="pt-4 font-display text-2xl font-bold text-[#141619]">
            Welcome back
          </h1>
          <p className="text-sm text-[#4B525B]">
            Sign in to continue tracking your career roadmap.
          </p>
        </div>

        <div className="careerly-card p-7 space-y-5">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-[#141619]">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#D6D3CB] bg-white px-3.5 py-2.5 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F6B5B] focus:outline-none focus:ring-2 focus:ring-[#0F6B5B]/15"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-semibold text-[#141619]">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#D6D3CB] bg-white px-3.5 py-2.5 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F6B5B] focus:outline-none focus:ring-2 focus:ring-[#0F6B5B]/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F6B5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5649] disabled:opacity-60 transition-colors"
            >
              {loading ? "Signing in…" : "Sign in"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#EEECE7]" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-white px-2 text-[#9CA3AF]">Or explore first</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDemo}
            disabled={demoLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#D6D3CB] bg-[#FAF9F6] px-4 py-2.5 text-sm font-semibold text-[#141619] hover:border-[#0F6B5B] hover:text-[#0F6B5B] transition-colors disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {demoLoading ? "Loading sample…" : "Try Sample Frontend Demo"}
          </button>
        </div>

        <p className="text-center text-xs text-[#707782]">
          New to Careerly?{" "}
          <Link href="/signup" className="font-semibold text-[#0F6B5B] hover:underline">
            Build my career roadmap
          </Link>
        </p>
      </div>
    </div>
  );
}
