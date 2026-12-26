import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { getLatestAnalysis, updateAnalysisProject } from "@/lib/db/store";

const ProjectPatchSchema = z.object({
  analysisId: z.string().optional(),
  status: z.enum(["not_started", "in_progress", "completed"]).optional(),
  milestoneId: z.string().optional(),
  milestoneCompleted: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id: projectId } = await context.params;
    const body = await req.json();
    const parsed = ProjectPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid project update." }, { status: 400 });
    }

    const latest = await getLatestAnalysis(session.userId);
    const analysisId = parsed.data.analysisId || latest?.id;
    if (!analysisId) {
      return NextResponse.json({ error: "No analysis found." }, { status: 404 });
    }

    const updated = await updateAnalysisProject(session.userId, analysisId, projectId, {
      status: parsed.data.status,
      milestoneId: parsed.data.milestoneId,
      milestoneCompleted: parsed.data.milestoneCompleted,
    });
    if (!updated) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    return NextResponse.json({ analysis: updated });
  } catch {
    return NextResponse.json({ error: "Could not update project." }, { status: 500 });
  }
}
