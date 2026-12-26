import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { getLatestAnalysis, updateAnalysisSkillStatus } from "@/lib/db/store";

const SkillStatusSchema = z.object({
  analysisId: z.string().optional(),
  status: z.enum(["not_started", "learning", "completed"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id: skillId } = await context.params;
    const body = await req.json();
    const parsed = SkillStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const latest = await getLatestAnalysis(session.userId);
    const analysisId = parsed.data.analysisId || latest?.id;
    if (!analysisId) {
      return NextResponse.json({ error: "No analysis found." }, { status: 404 });
    }

    const updated = await updateAnalysisSkillStatus(session.userId, analysisId, skillId, parsed.data.status);
    if (!updated) {
      return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    }

    return NextResponse.json({ analysis: updated });
  } catch {
    return NextResponse.json({ error: "Could not update skill status." }, { status: 500 });
  }
}
