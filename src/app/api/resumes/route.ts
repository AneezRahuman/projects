import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { deleteResumeRecord, getUserResumes } from "@/lib/db/store";

export async function GET() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ resumes: await getUserResumes(session.userId) });
}

export async function DELETE(req: Request) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Resume ID is required." }, { status: 400 });
  }

  const deleted = await deleteResumeRecord(session.userId, id);
  if (!deleted) {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
