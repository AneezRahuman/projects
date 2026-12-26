"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, AlertCircle, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account.");
        return;
      }
      router.push("/onboarding");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Logo size="lg" />
          <h1 className="pt-4 font-display text-2xl font-bold text-[#141619]">
            Build your career roadmap
          </h1>
          <p className="text-sm text-[#4B525B]">
            Create a private workspace to analyse your resume against your dream role.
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
              <label htmlFor="fullName" className="block text-xs font-semibold text-[#141619]">
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                className="w-full rounded-xl border border-[#D6D3CB] bg-white px-3.5 py-2.5 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F6B5B] focus:outline-none focus:ring-2 focus:ring-[#0F6B5B]/15"
              />
            </div>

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
                Password (min. 6 characters)
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a secure password"
                className="w-full rounded-xl border border-[#D6D3CB] bg-white px-3.5 py-2.5 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F6B5B] focus:outline-none focus:ring-2 focus:ring-[#0F6B5B]/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F6B5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5649] disabled:opacity-60 transition-colors"
            >
              {loading ? "Creating workspace…" : "Continue to Career Goal"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="flex items-start gap-2 rounded-xl bg-[#FAF9F6] border border-[#EEECE7] p-3 text-[11px] text-[#5A6069]">
            <ShieldCheck className="h-4 w-4 text-[#0F6B5B] shrink-0 mt-0.5" />
            <span>
              Your resume stays private and is never exposed publicly. You can permanently delete all uploaded files and data anytime in Settings.
            </span>
          </div>
        </div>

        <p className="text-center text-xs text-[#707782]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#0F6B5B] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
