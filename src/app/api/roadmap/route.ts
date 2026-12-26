import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { getLatestAnalysis, toggleRoadmapModule } from "@/lib/db/store";

const RoadmapPatchSchema = z.object({
  analysisId: z.string().optional(),
  moduleId: z.string().min(1),
  completed: z.boolean(),
});

export async function PATCH(req: Request) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = RoadmapPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid roadmap update." }, { status: 400 });
    }

    const latest = await getLatestAnalysis(session.userId);
    const analysisId = parsed.data.analysisId || latest?.id;
    if (!analysisId) {
      return NextResponse.json({ error: "No analysis found." }, { status: 404 });
    }

    const updated = await toggleRoadmapModule(
      session.userId,
      analysisId,
      parsed.data.moduleId,
      parsed.data.completed
    );
    if (!updated) {
      return NextResponse.json({ error: "Module not found." }, { status: 404 });
    }

    return NextResponse.json({ analysis: updated });
  } catch {
    return NextResponse.json({ error: "Could not update roadmap module." }, { status: 500 });
  }
}
