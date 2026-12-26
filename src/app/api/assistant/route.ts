import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import {
  appendAssistantMessages,
  getAssistantMessages,
  getLatestAnalysis,
  getUserProfileById,
} from "@/lib/db/store";
import { generateAssistantReply } from "@/lib/ai/assistant";

export async function GET() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ messages: await getAssistantMessages(session.userId) });
}

const ChatSchema = z.object({
  message: z.string().min(1, "Please enter a question.").max(1200),
});

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = ChatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid message." }, { status: 400 });
    }

    const profile = await getUserProfileById(session.userId);
    const analysis = await getLatestAnalysis(session.userId);
    const userMsg = {
      id: crypto.randomUUID(),
      role: "user" as const,
      content: parsed.data.message.trim(),
      created_at: new Date().toISOString(),
    };

    const reply = await generateAssistantReply(
      userMsg.content,
      analysis,
      Boolean(profile?.ai_consent_given),
      profile?.preferred_ai_provider
    );

    const assistantMsg = {
      id: crypto.randomUUID(),
      role: "assistant" as const,
      content: reply.content,
      references: reply.references,
      created_at: new Date().toISOString(),
    };

    const messages = await appendAssistantMessages(session.userId, [userMsg, assistantMsg]);
    return NextResponse.json({ messages, reply: assistantMsg });
  } catch {
    return NextResponse.json({ error: "Assistant is temporarily unavailable." }, { status: 500 });
  }
}
