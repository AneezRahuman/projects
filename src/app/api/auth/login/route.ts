import { NextResponse } from "next/server";
import { z } from "zod";
import { getUserProfileByEmail, sanitizeProfile } from "@/lib/db/store";
import { setServerSessionCookie, verifyPassword } from "@/lib/auth/session";

const LoginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login credentials." },
        { status: 400 }
      );
    }

    const user = await getUserProfileByEmail(parsed.data.email);
    if (!user || !user.password_hash || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await setServerSessionCookie(user.id, user.email);
    return NextResponse.json({ user: sanitizeProfile(user) });
  } catch {
    return NextResponse.json({ error: "Authentication failed. Please try again." }, { status: 500 });
  }
}
