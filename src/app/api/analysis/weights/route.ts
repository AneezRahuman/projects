import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import {
  getLatestAnalysis,
  recomputeWeightsForAnalysis,
  updateUserProfile,
} from "@/lib/db/store";
import { ScoringWeightsSchema } from "@/lib/types";

const BodySchema = z.object({
  analysisId: z.string().optional(),
  weights: ScoringWeightsSchema,
});

export async function PATCH(req: Request) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid scoring weights." }, { status: 400 });
    }

    const latest = await getLatestAnalysis(session.userId);
    const targetId = parsed.data.analysisId || latest?.id;
    if (!targetId) {
      return NextResponse.json({ error: "No analysis found." }, { status: 404 });
    }

    await updateUserProfile(session.userId, { scoring_weights: parsed.data.weights });
    const updated = await recomputeWeightsForAnalysis(session.userId, targetId, parsed.data.weights);
    if (!updated) {
      return NextResponse.json({ error: "Analysis not found." }, { status: 404 });
    }

    return NextResponse.json({ analysis: updated });
  } catch {
    return NextResponse.json({ error: "Could not recalculate weights." }, { status: 500 });
  }
}
