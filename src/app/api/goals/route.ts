import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { getActiveCareerGoal, saveCareerGoal } from "@/lib/db/store";
import { ExperienceLevelSchema } from "@/lib/types";

export async function GET() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ goal: await getActiveCareerGoal(session.userId) });
}

const GoalSchema = z.object({
  target_role: z.string().min(2, "Please specify a target job role.").max(100),
  experience_level: ExperienceLevelSchema.default("entry"),
  preferred_industry: z.string().max(100).nullable().optional(),
  target_country: z.string().max(100).nullable().optional(),
  preparation_timeline: z
    .enum(["4_weeks", "8_weeks", "12_weeks", "16_weeks", "24_weeks"])
    .default("12_weeks"),
});

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = GoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid career goal." },
        { status: 400 }
      );
    }

    const goal = await saveCareerGoal(session.userId, {
      target_role: parsed.data.target_role.trim(),
      experience_level: parsed.data.experience_level,
      preferred_industry: parsed.data.preferred_industry?.trim() || null,
      target_country: parsed.data.target_country?.trim() || null,
      preparation_timeline: parsed.data.preparation_timeline,
    });

    return NextResponse.json({ goal });
  } catch {
    return NextResponse.json({ error: "Could not save career goal." }, { status: 500 });
  }
}
