import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import {
  getActiveCareerGoal,
  getLatestAnalysis,
  getLatestResume,
  getProgressLogs,
  getUserAnalyses,
  getUserProfileById,
  sanitizeProfile,
  updateUserProfile,
} from "@/lib/db/store";
import { AIProviderSchema, ScoringWeightsSchema } from "@/lib/types";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await getUserProfileById(session.userId);
  if (!profile) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const goal = await getActiveCareerGoal(session.userId);
  const resume = await getLatestResume(session.userId);
  const analyses = await getUserAnalyses(session.userId);
  const latestAnalysis = await getLatestAnalysis(session.userId);
  const progressLogs = await getProgressLogs(session.userId);

  return NextResponse.json({
    user: sanitizeProfile(profile),
    goal,
    resume,
    latestAnalysis,
    analysisHistory: analyses.map((a) => ({
      id: a.id,
      target_role: a.target_role,
      readiness_score: a.readiness_score,
      skill_match_score: a.skill_match_score,
      analysis_provider: a.analysis_provider,
      created_at: a.created_at,
    })),
    progressLogs,
    externalAiConfigured: {
      openai: Boolean(process.env.OPENAI_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    },
  });
}

const UpdateProfileSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  ai_consent_given: z.boolean().optional(),
  preferred_ai_provider: AIProviderSchema.optional(),
  scoring_weights: ScoringWeightsSchema.optional(),
});

export async function PATCH(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const updated = await updateUserProfile(session.userId, {
      ...parsed.data,
      ...(parsed.data.ai_consent_given !== undefined
        ? { ai_consent_at: parsed.data.ai_consent_given ? new Date().toISOString() : null }
        : {}),
    });

    if (!updated) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    return NextResponse.json({ user: sanitizeProfile(updated) });
  } catch {
    return NextResponse.json({ error: "Could not update profile." }, { status: 500 });
  }
}
