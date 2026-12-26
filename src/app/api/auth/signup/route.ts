import { NextResponse } from "next/server";
import { z } from "zod";
import { createUserProfile, sanitizeProfile } from "@/lib/db/store";
import { setServerSessionCookie } from "@/lib/auth/session";

const SignupSchema = z.object({
  fullName: z.string().min(2, "Please enter your full name.").max(100),
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(128),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = SignupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup details." },
        { status: 400 }
      );
    }

    const user = await createUserProfile(parsed.data);
    await setServerSessionCookie(user.id, user.email);

    return NextResponse.json({ user: sanitizeProfile(user) }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not create account.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
