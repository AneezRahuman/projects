import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import {
  getActiveCareerGoal,
  getLatestResume,
  getUserAnalyses,
  getUserProfileById,
  saveCareerAnalysis,
  updateUserProfile,
} from "@/lib/db/store";
import { runCareerAnalysis } from "@/lib/ai/analyzer";
import { AIProviderSchema, ExperienceLevelSchema, ScoringWeightsSchema } from "@/lib/types";

export async function GET() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const analyses = await getUserAnalyses(session.userId);
  return NextResponse.json({ analyses, latest: analyses[0] || null });
}

const AnalyzeRequestSchema = z.object({
  target_role: z.string().min(2).max(100).optional(),
  experience_level: ExperienceLevelSchema.optional(),
  preferred_industry: z.string().max(100).nullable().optional(),
  target_country: z.string().max(100).nullable().optional(),
  preparation_timeline: z.string().optional(),
  resume_id: z.string().optional(),
  provider: AIProviderSchema.optional(),
  consent_given: z.boolean().optional(),
  scoring_weights: ScoringWeightsSchema.optional(),
});

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = AnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid analysis parameters." },
        { status: 400 }
      );
    }

    const profile = await getUserProfileById(session.userId);
    const goal = await getActiveCareerGoal(session.userId);
    const resume = await getLatestResume(session.userId);

    if (!resume || !resume.extracted_text) {
      return NextResponse.json(
        { error: "Please upload a PDF or DOCX resume (or load a sample resume) before running analysis." },
        { status: 400 }
      );
    }

    const targetRole = parsed.data.target_role || goal?.target_role;
    if (!targetRole) {
      return NextResponse.json(
        { error: "Please select or enter a target job role before running analysis." },
        { status: 400 }
      );
    }

    const consentGiven = parsed.data.consent_given ?? profile?.ai_consent_given ?? false;
    if (parsed.data.consent_given !== undefined && profile) {
      await updateUserProfile(session.userId, {
        ai_consent_given: consentGiven,
        ai_consent_at: consentGiven ? new Date().toISOString() : null,
      });
    }

    const configuredServerProvider = (process.env.AI_PROVIDER as "local-intelligent" | "openai" | "gemini" | "anthropic" | undefined) || "local-intelligent";
    const resolvedProvider =
      parsed.data.provider ||
      (profile?.preferred_ai_provider && profile.preferred_ai_provider !== "local-intelligent"
        ? profile.preferred_ai_provider
        : consentGiven
          ? configuredServerProvider
          : "local-intelligent");

    const analysis = await runCareerAnalysis({
      userId: session.userId,
      resumeId: resume.id,
      resumeText: resume.extracted_text,
      targetRole,
      experienceLevel: parsed.data.experience_level || goal?.experience_level || "entry",
      preferredIndustry: parsed.data.preferred_industry ?? goal?.preferred_industry ?? null,
      targetCountry: parsed.data.target_country ?? goal?.target_country ?? null,
      preparationTimeline: parsed.data.preparation_timeline || goal?.preparation_timeline || "12_weeks",
      scoringWeights: parsed.data.scoring_weights || profile?.scoring_weights,
      provider: resolvedProvider,
      consentGiven,
    });

    await saveCareerAnalysis(analysis);
    return NextResponse.json({ analysis }, { status: 201 });
  } catch (err) {
    console.error("Analysis error:", err);
    return NextResponse.json(
      { error: "Failed to complete career analysis. Please try again." },
      { status: 500 }
    );
  }
}
