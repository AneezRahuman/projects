import fs from "fs";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { saveResumeRecord } from "@/lib/db/store";
import {
  extractTextFromResume,
  SAMPLE_RESUMES,
  validateResumeFile,
  verifyMagicBytes,
} from "@/lib/resume/extractor";
import { parseResumeText } from "@/lib/resume/parser";

const UPLOAD_DIR = path.join(process.cwd(), ".careerly-data", "uploads");

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";

    // Option A: Load a clearly labeled sample resume
    if (contentType.includes("application/json")) {
      const body = await req.json();
      const sampleKey = typeof body.sampleKey === "string" ? body.sampleKey : "Frontend Developer";
      const sample = SAMPLE_RESUMES[sampleKey] || SAMPLE_RESUMES["Frontend Developer"];
      const parsedProfile = parseResumeText(sample.text);
      const record = await saveResumeRecord({
        id: crypto.randomUUID(),
        user_id: session.userId,
        file_name: sample.fileName,
        file_type: "sample",
        file_size_bytes: Buffer.byteLength(sample.text, "utf8"),
        file_path: `sample://${sampleKey.toLowerCase().replace(/\s+/g, "-")}`,
        extracted_text: sample.text,
        parsed_profile: parsedProfile,
        is_sample: true,
        uploaded_at: new Date().toISOString(),
      });
      return NextResponse.json({ resume: record }, { status: 201 });
    }

    // Option B: Multipart PDF / DOCX upload
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a PDF or DOCX file." }, { status: 400 });
    }

    const validation = validateResumeFile(file.name, file.type, file.size);
    if (!validation.valid || !validation.fileType) {
      return NextResponse.json({ error: validation.error || "Invalid resume file." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!verifyMagicBytes(buffer, validation.fileType)) {
      return NextResponse.json(
        { error: `File contents do not match a valid ${validation.fileType.toUpperCase()} document.` },
        { status: 400 }
      );
    }

    const extractedText = await extractTextFromResume(buffer, validation.fileType);
    const parsedProfile = parseResumeText(extractedText);

    // Store privately outside public/
    const userDir = path.join(UPLOAD_DIR, session.userId.replace(/[^a-zA-Z0-9-_]/g, ""));
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    const safeBase = path
      .basename(file.name)
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 80);
    const storedName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}`;
    const storedPath = path.join(userDir, storedName);
    fs.writeFileSync(storedPath, buffer);

    const record = await saveResumeRecord({
      id: crypto.randomUUID(),
      user_id: session.userId,
      file_name: file.name,
      file_type: validation.fileType,
      file_size_bytes: file.size,
      file_path: storedPath,
      extracted_text: extractedText,
      parsed_profile: parsedProfile,
      is_sample: false,
      uploaded_at: new Date().toISOString(),
    });

    return NextResponse.json({ resume: record }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process resume file. Please try another PDF or DOCX.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
