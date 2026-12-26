"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, Loader2, User } from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardContext";
import { type AssistantMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS = [
  "What should I learn first this week?",
  "Explain my readiness score breakdown",
  "Which project should I build next?",
  "How can I improve my resume honestly?",
  "What are my top missing skills?",
  "How should I prepare for interviews?",
];

export default function AssistantPage() {
  const { analysis } = useDashboard();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/assistant", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput("");

    // Optimistic user bubble
    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, role: "user", content: trimmed, created_at: new Date().toISOString() },
    ]);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[540px] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F6B5B]">
            Context-Grounded Advisor
          </p>
          <h1 className="font-display text-2xl font-bold text-[#141619]">
            AI Career Assistant
          </h1>
          <p className="text-xs text-[#5A6069]">
            Answers using your actual{" "}
            <strong className="text-[#141619]">{analysis?.target_role || "target role"}</strong>{" "}
            analysis, resume evidence, gaps, and roadmap.
          </p>
        </div>
      </div>

      {/* Chat Container */}
      <div className="careerly-card flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[#0F6B5B]" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-[#E6F4F1] text-[#0F6B5B] flex items-center justify-center">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-[#141619]">Ask about your career plan</h2>
              <p className="text-xs text-[#5A6069]">
                Pick a starter question below or ask anything about your missing skills, readiness score, projects, or roadmap.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex gap-3 max-w-3xl",
                  msg.role === "user" ? "ml-auto flex-row-reverse" : ""
                )}
              >
                <div
                  className={cn(
                    "h-8 w-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5",
                    msg.role === "user"
                      ? "bg-[#141619] text-white"
                      : "bg-[#E6F4F1] text-[#0F6B5B]"
                  )}
                >
                  {msg.role === "user" ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                </div>
                <div
                  className={cn(
                    "rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 whitespace-pre-wrap",
                    msg.role === "user"
                      ? "bg-[#141619] text-white"
                      : "bg-[#FAF9F6] border border-[#EEECE7] text-[#141619]"
                  )}
                >
                  <div>{msg.content}</div>
                  {msg.references && msg.references.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.references.map((ref) => (
                        <span
                          key={ref}
                          className="rounded-md bg-white border border-[#E7E5E0] px-2 py-0.5 text-[10px] font-medium text-[#707782]"
                        >
                          {ref}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-[#707782] pl-11">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F6B5B]" />
              Reviewing your career analysis…
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Prompts + Composer */}
        <div className="border-t border-[#EEECE7] bg-[#FAF9F6] p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(prompt)}
                className="rounded-full border border-[#D6D3CB] bg-white px-3 py-1 text-[11px] font-medium text-[#4B525B] hover:border-[#0F6B5B] hover:text-[#0F6B5B] transition-colors disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your skill gaps, next project, or roadmap…"
              className="flex-1 rounded-xl border border-[#D6D3CB] bg-white px-4 py-2.5 text-sm text-[#141619] focus:border-[#0F6B5B] focus:outline-none focus:ring-2 focus:ring-[#0F6B5B]/15"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6B5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5649] disabled:opacity-50 transition-colors"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
