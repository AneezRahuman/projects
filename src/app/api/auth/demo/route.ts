import { NextResponse } from "next/server";
import { ensureDemoAccount, sanitizeProfile } from "@/lib/db/store";
import { setServerSessionCookie } from "@/lib/auth/session";

export async function POST() {
  try {
    const demoUser = await ensureDemoAccount();
    await setServerSessionCookie(demoUser.id, demoUser.email);
    return NextResponse.json({ user: sanitizeProfile(demoUser), isDemo: true });
  } catch (err) {
    console.error("Demo login error:", err);
    return NextResponse.json({ error: "Failed to initialize demo session." }, { status: 500 });
  }
}
