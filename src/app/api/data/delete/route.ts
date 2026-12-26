import { NextResponse } from "next/server";
import { clearServerSessionCookie, getServerSession } from "@/lib/auth/session";
import { deleteAllUserCareerData } from "@/lib/db/store";

export async function DELETE(req: Request) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const deleteAccount = searchParams.get("account") === "true";

  await deleteAllUserCareerData(session.userId, deleteAccount);
  if (deleteAccount) {
    await clearServerSessionCookie();
  }

  return NextResponse.json({ ok: true, deletedAccount: deleteAccount });
}
