import fs from "fs";
import crypto from "crypto";
import {
  DEFAULT_SCORING_WEIGHTS,
  type AssistantMessage,
  type CareerAnalysisResult,
  type CareerGoal,
  type ProgressLogEntry,
  type RecommendedProject,
  type ResumeRecord,
  type RoadmapWeek,
  type ScoringWeights,
  type SkillItem,
  type UserProfile,
} from "@/lib/types";
import { recomputeReadinessFromBreakdown, runCareerAnalysis } from "@/lib/ai/analyzer";
import { SAMPLE_RESUMES } from "@/lib/resume/extractor";
import { parseResumeText } from "@/lib/resume/parser";
import { hashPassword } from "@/lib/auth/session";
import { dbQuery, ensureSchema, getPool } from "@/lib/db/pool";

export const DEMO_EMAIL = "demo@careerly.app";

export function sanitizeProfile(profile: UserProfile): Omit<UserProfile, "password_hash"> {
  const { password_hash: _ignored, ...safe } = profile;
  void _ignored;
  return safe;
}

function toIso(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  if (typeof val === "string") return val;
  return new Date().toISOString();
}

function mapProfileRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    full_name: String(row.full_name),
    email: String(row.email),
    password_hash: row.password_hash ? String(row.password_hash) : undefined,
    ai_consent_given: Boolean(row.ai_consent_given),
    ai_consent_at: row.ai_consent_at ? toIso(row.ai_consent_at) : null,
    preferred_ai_provider: (row.preferred_ai_provider as UserProfile["preferred_ai_provider"]) || "local-intelligent",
    scoring_weights: (row.scoring_weights as ScoringWeights) || DEFAULT_SCORING_WEIGHTS,
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

function mapGoalRow(row: Record<string, unknown>): CareerGoal {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    target_role: String(row.target_role),
    experience_level: row.experience_level as CareerGoal["experience_level"],
    preferred_industry: row.preferred_industry ? String(row.preferred_industry) : null,
    target_country: row.target_country ? String(row.target_country) : null,
    preparation_timeline: String(row.preparation_timeline || "12_weeks"),
    is_active: Boolean(row.is_active),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

function mapResumeRow(row: Record<string, unknown>): ResumeRecord {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    file_name: String(row.file_name),
    file_type: row.file_type as ResumeRecord["file_type"],
    file_size_bytes: Number(row.file_size_bytes || 0),
    file_path: String(row.file_path),
    extracted_text: String(row.extracted_text),
    parsed_profile: (row.parsed_profile as ResumeRecord["parsed_profile"]) || {
      candidate_name: null,
      email: null,
      summary: null,
      education: [],
      technical_skills: [],
      soft_skills: [],
      work_experience: [],
      internships: [],
      projects: [],
      certifications: [],
      achievements: [],
      raw_bullet_points: [],
      detected_sections: [],
      word_count: 0,
    },
    is_sample: Boolean(row.is_sample),
    uploaded_at: toIso(row.uploaded_at),
  };
}

function mapAnalysisRow(row: Record<string, unknown>): CareerAnalysisResult {
  const base = (row.analysis_result || {}) as CareerAnalysisResult;
  return {
    ...base,
    id: String(row.id),
    user_id: String(row.user_id),
    resume_id: row.resume_id ? String(row.resume_id) : null,
    target_role: String(row.target_role),
    readiness_score: Number(row.readiness_score),
    skill_match_score: Number(row.skill_match_score),
    analysis_provider: (row.analysis_provider as CareerAnalysisResult["analysis_provider"]) || "local-intelligent",
    ai_consent_verified: Boolean(row.ai_consent_verified),
    created_at: toIso(row.created_at),
  };
}

// =============================================================================
// DEMO ACCOUNT SEEDER (idempotent PostgreSQL seed)
// =============================================================================
export async function ensureDemoAccount(): Promise<UserProfile> {
  const existing = await getUserProfileByEmail(DEMO_EMAIL);
  if (existing) return existing;

  const userId = "00000000-0000-4000-8000-000000000001";
  const passwordHash = hashPassword("CareerlyDemo#2026");

  await dbQuery(
    `INSERT INTO profiles (id, full_name, email, password_hash, ai_consent_given, preferred_ai_provider, scoring_weights)
     VALUES ($1, $2, $3, $4, FALSE, 'local-intelligent', $5::jsonb)
     ON CONFLICT (email) DO NOTHING`,
    [userId, "Maya Patel", DEMO_EMAIL, passwordHash, JSON.stringify(DEFAULT_SCORING_WEIGHTS)]
  );

  const profile = await getUserProfileByEmail(DEMO_EMAIL);
  if (!profile) throw new Error("Could not seed demo profile.");

  const sample = SAMPLE_RESUMES["Frontend Developer"];
  const parsedResume = parseResumeText(sample.text);
  const resumeId = "00000000-0000-4000-8000-000000000002";

  await dbQuery(
    `INSERT INTO resumes (id, user_id, file_name, file_type, file_size_bytes, file_path, extracted_text, parsed_profile, is_sample)
     VALUES ($1, $2, $3, 'sample', $4, 'sample://maya-patel-frontend', $5, $6::jsonb, TRUE)
     ON CONFLICT (id) DO NOTHING`,
    [
      resumeId,
      profile.id,
      sample.fileName,
      Buffer.byteLength(sample.text, "utf8"),
      sample.text,
      JSON.stringify(parsedResume),
    ]
  );

  await saveCareerGoal(profile.id, {
    target_role: "Frontend Developer",
    experience_level: "fresh_graduate",
    preferred_industry: "SaaS & Product Tech",
    target_country: "Global / Remote",
    preparation_timeline: "12_weeks",
  });

  const existingAnalyses = await getUserAnalyses(profile.id);
  if (existingAnalyses.length === 0) {
    const analysis = await runCareerAnalysis({
      userId: profile.id,
      resumeId,
      resumeText: sample.text,
      targetRole: "Frontend Developer",
      experienceLevel: "fresh_graduate",
      preferredIndustry: "SaaS & Product Tech",
      targetCountry: "Global / Remote",
      preparationTimeline: "12_weeks",
      scoringWeights: DEFAULT_SCORING_WEIGHTS,
      provider: "local-intelligent",
      consentGiven: false,
    });

    const earlierDate = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString();
    const earlierSnapshot: CareerAnalysisResult = {
      ...analysis,
      id: crypto.randomUUID(),
      readiness_score: Math.max(25, analysis.readiness_score - 11),
      skill_match_score: Math.max(20, analysis.skill_match_score - 13),
      executive_summary:
        "Initial baseline snapshot before updating portfolio projects and strengthening core JavaScript & React evidence.",
      created_at: earlierDate,
    };

    await saveCareerAnalysis(earlierSnapshot);
    await saveCareerAnalysis(analysis);

    await appendAssistantMessages(profile.id, [
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content:
          "Welcome to Careerly! I'm grounded strictly in your actual **Frontend Developer** analysis stored in your local PostgreSQL database.\n\nAsk me things like *\"What should I learn first?\"*, *\"Why is my readiness score this number?\"*, *\"Which project should I build next?\"*, or *\"How do I improve my resume?\"*",
        references: [`Target: ${analysis.target_role}`, `Readiness Estimate: ${analysis.readiness_score}/100`],
        created_at: new Date().toISOString(),
      },
    ]);
  }

  return profile;
}

// =============================================================================
// PROFILES
// =============================================================================
export async function getUserProfileById(userId: string): Promise<UserProfile | null> {
  const { rows } = await dbQuery(`SELECT * FROM profiles WHERE id = $1 LIMIT 1`, [userId]);
  return rows[0] ? mapProfileRow(rows[0]) : null;
}

export async function getUserProfileByEmail(email: string): Promise<UserProfile | null> {
  const { rows } = await dbQuery(`SELECT * FROM profiles WHERE LOWER(email) = LOWER($1) LIMIT 1`, [
    email.trim(),
  ]);
  return rows[0] ? mapProfileRow(rows[0]) : null;
}

export async function createUserProfile(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<UserProfile> {
  const existing = await getUserProfileByEmail(input.email);
  if (existing) {
    throw new Error("An account with this email already exists.");
  }
  const id = crypto.randomUUID();
  const passwordHash = hashPassword(input.password);
  const { rows } = await dbQuery(
    `INSERT INTO profiles (id, full_name, email, password_hash, ai_consent_given, preferred_ai_provider, scoring_weights)
     VALUES ($1, $2, LOWER($3), $4, FALSE, 'local-intelligent', $5::jsonb)
     RETURNING *`,
    [id, input.fullName.trim(), input.email.trim(), passwordHash, JSON.stringify(DEFAULT_SCORING_WEIGHTS)]
  );
  return mapProfileRow(rows[0]);
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<
    Pick<
      UserProfile,
      "full_name" | "ai_consent_given" | "ai_consent_at" | "preferred_ai_provider" | "scoring_weights"
    >
  >
): Promise<UserProfile | null> {
  const current = await getUserProfileById(userId);
  if (!current) return null;

  const { rows } = await dbQuery(
    `UPDATE profiles
     SET full_name = $2,
         ai_consent_given = $3,
         ai_consent_at = $4,
         preferred_ai_provider = $5,
         scoring_weights = $6::jsonb
     WHERE id = $1
     RETURNING *`,
    [
      userId,
      updates.full_name ?? current.full_name,
      updates.ai_consent_given ?? current.ai_consent_given,
      updates.ai_consent_at !== undefined ? updates.ai_consent_at : current.ai_consent_at,
      updates.preferred_ai_provider ?? current.preferred_ai_provider,
      JSON.stringify(updates.scoring_weights ?? current.scoring_weights),
    ]
  );

  if (updates.scoring_weights) {
    const latest = await getLatestAnalysis(userId);
    if (latest) {
      await recomputeWeightsForAnalysis(userId, latest.id, updates.scoring_weights);
    }
  }

  return rows[0] ? mapProfileRow(rows[0]) : null;
}

// =============================================================================
// CAREER GOALS
// =============================================================================
export async function getActiveCareerGoal(userId: string): Promise<CareerGoal | null> {
  const { rows } = await dbQuery(
    `SELECT * FROM career_goals
     WHERE user_id = $1 AND is_active = TRUE
     ORDER BY updated_at DESC
     LIMIT 1`,
    [userId]
  );
  return rows[0] ? mapGoalRow(rows[0]) : null;
}

export async function saveCareerGoal(
  userId: string,
  input: Omit<CareerGoal, "id" | "user_id" | "is_active" | "created_at" | "updated_at">
): Promise<CareerGoal> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(`UPDATE career_goals SET is_active = FALSE WHERE user_id = $1`, [userId]);
    const id = crypto.randomUUID();
    const { rows } = await client.query(
      `INSERT INTO career_goals (id, user_id, target_role, experience_level, preferred_industry, target_country, preparation_timeline, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       RETURNING *`,
      [
        id,
        userId,
        input.target_role,
        input.experience_level,
        input.preferred_industry,
        input.target_country,
        input.preparation_timeline,
      ]
    );
    await client.query("COMMIT");
    return mapGoalRow(rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

// =============================================================================
// RESUMES
// =============================================================================
export async function getLatestResume(userId: string): Promise<ResumeRecord | null> {
  const { rows } = await dbQuery(
    `SELECT * FROM resumes WHERE user_id = $1 ORDER BY uploaded_at DESC LIMIT 1`,
    [userId]
  );
  return rows[0] ? mapResumeRow(rows[0]) : null;
}

export async function getUserResumes(userId: string): Promise<ResumeRecord[]> {
  const { rows } = await dbQuery(
    `SELECT * FROM resumes WHERE user_id = $1 ORDER BY uploaded_at DESC`,
    [userId]
  );
  return rows.map(mapResumeRow);
}

export async function saveResumeRecord(record: ResumeRecord): Promise<ResumeRecord> {
  const { rows } = await dbQuery(
    `INSERT INTO resumes (id, user_id, file_name, file_type, file_size_bytes, file_path, extracted_text, parsed_profile, is_sample, uploaded_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
     RETURNING *`,
    [
      record.id,
      record.user_id,
      record.file_name,
      record.file_type,
      record.file_size_bytes,
      record.file_path,
      record.extracted_text,
      JSON.stringify(record.parsed_profile),
      record.is_sample,
      record.uploaded_at,
    ]
  );
  return mapResumeRow(rows[0]);
}

export async function deleteResumeRecord(userId: string, resumeId: string): Promise<boolean> {
  const { rows } = await dbQuery(
    `DELETE FROM resumes WHERE id = $1 AND user_id = $2 RETURNING file_path`,
    [resumeId, userId]
  );
  if (rows.length === 0) return false;
  const filePath = String(rows[0].file_path || "");
  if (filePath && !filePath.startsWith("sample://") && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore disk cleanup errors
    }
  }
  return true;
}

// =============================================================================
// CAREER ANALYSES, SKILLS, ROADMAP & PROJECTS (normalized relational writes)
// =============================================================================
export async function saveCareerAnalysis(analysis: CareerAnalysisResult): Promise<CareerAnalysisResult> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO career_analyses (id, user_id, resume_id, target_role, experience_level, readiness_score, skill_match_score, analysis_provider, ai_consent_verified, analysis_result, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11)`,
      [
        analysis.id,
        analysis.user_id,
        analysis.resume_id,
        analysis.target_role,
        analysis.experience_level,
        analysis.readiness_score,
        analysis.skill_match_score,
        analysis.analysis_provider,
        analysis.ai_consent_verified,
        JSON.stringify(analysis),
        analysis.created_at,
      ]
    );

    // Sync relational `skills` table
    for (const s of analysis.skills) {
      await client.query(
        `INSERT INTO skills (id, analysis_id, user_id, skill_name, category, skill_type, evidence_source, evidence_excerpt, current_level, required_level, priority, status, why_it_matters, what_to_do_next, estimated_hours, resources)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16::jsonb)`,
        [
          s.id,
          analysis.id,
          analysis.user_id,
          s.skill_name,
          s.category,
          s.skill_type,
          s.evidence_source,
          s.evidence_excerpt,
          s.current_level,
          s.required_level,
          s.priority,
          s.status,
          s.why_it_matters,
          s.what_to_do_next,
          s.estimated_hours,
          JSON.stringify(s.resources),
        ]
      );
    }

    // Sync relational `learning_roadmaps` table
    await client.query(
      `INSERT INTO learning_roadmaps (analysis_id, user_id, roadmap_data)
       VALUES ($1, $2, $3::jsonb)`,
      [analysis.id, analysis.user_id, JSON.stringify(analysis.roadmap)]
    );

    // Sync relational `projects` table
    for (const p of analysis.projects) {
      await client.query(
        `INSERT INTO projects (id, analysis_id, user_id, title, description, difficulty, skills_covered, technologies, expected_outcome, why_it_matters, what_to_do_next, estimated_hours, milestones, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14)`,
        [
          p.id,
          analysis.id,
          analysis.user_id,
          p.title,
          p.description,
          p.difficulty,
          p.skills_covered,
          p.technologies,
          p.expected_outcome,
          p.why_it_matters,
          p.what_to_do_next,
          p.estimated_hours,
          JSON.stringify(p.milestones),
          p.status,
        ]
      );
    }

    await client.query("COMMIT");
    return analysis;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getUserAnalyses(userId: string): Promise<CareerAnalysisResult[]> {
  const { rows } = await dbQuery(
    `SELECT * FROM career_analyses WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapAnalysisRow);
}

export async function getLatestAnalysis(userId: string): Promise<CareerAnalysisResult | null> {
  const { rows } = await dbQuery(
    `SELECT * FROM career_analyses WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
  return rows[0] ? mapAnalysisRow(rows[0]) : null;
}

async function getAnalysisById(userId: string, analysisId: string): Promise<CareerAnalysisResult | null> {
  const { rows } = await dbQuery(
    `SELECT * FROM career_analyses WHERE id = $1 AND user_id = $2 LIMIT 1`,
    [analysisId, userId]
  );
  return rows[0] ? mapAnalysisRow(rows[0]) : null;
}

export async function updateAnalysisSkillStatus(
  userId: string,
  analysisId: string,
  skillId: string,
  status: SkillItem["status"]
): Promise<CareerAnalysisResult | null> {
  const analysis = await getAnalysisById(userId, analysisId);
  if (!analysis) return null;

  const sIdx = analysis.skills.findIndex((s) => s.id === skillId);
  if (sIdx === -1) return null;

  const skill = analysis.skills[sIdx];
  analysis.skills[sIdx] = { ...skill, status };
  analysis.roadmap = analysis.roadmap.map((week: RoadmapWeek) => ({
    ...week,
    modules: week.modules.map((mod) =>
      mod.skill_name === skill.skill_name ? { ...mod, completed: status === "completed" } : mod
    ),
  }));

  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(`UPDATE skills SET status = $3 WHERE analysis_id = $1 AND id = $2`, [
      analysisId,
      skillId,
      status,
    ]);
    await client.query(`UPDATE learning_roadmaps SET roadmap_data = $2::jsonb WHERE analysis_id = $1`, [
      analysisId,
      JSON.stringify(analysis.roadmap),
    ]);
    await client.query(`UPDATE career_analyses SET analysis_result = $2::jsonb WHERE id = $1`, [
      analysisId,
      JSON.stringify(analysis),
    ]);
    await client.query(
      `INSERT INTO progress (user_id, skill_id, project_id, item_name, completion_status)
       VALUES ($1, $2, NULL, $3, $4)`,
      [userId, skillId, skill.skill_name, status]
    );
    await client.query("COMMIT");
    return analysis;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function updateAnalysisProject(
  userId: string,
  analysisId: string,
  projectId: string,
  patch: {
    status?: RecommendedProject["status"];
    milestoneId?: string;
    milestoneCompleted?: boolean;
  }
): Promise<CareerAnalysisResult | null> {
  const analysis = await getAnalysisById(userId, analysisId);
  if (!analysis) return null;

  const pIdx = analysis.projects.findIndex((p) => p.id === projectId);
  if (pIdx === -1) return null;

  const project = analysis.projects[pIdx];
  let updatedMilestones = project.milestones;
  if (patch.milestoneId !== undefined && patch.milestoneCompleted !== undefined) {
    updatedMilestones = project.milestones.map((m) =>
      m.id === patch.milestoneId ? { ...m, completed: patch.milestoneCompleted! } : m
    );
  }

  let updatedStatus = patch.status || project.status;
  if (!patch.status && patch.milestoneId !== undefined) {
    const doneCount = updatedMilestones.filter((m) => m.completed).length;
    if (doneCount === updatedMilestones.length && updatedMilestones.length > 0) {
      updatedStatus = "completed";
    } else if (doneCount > 0) {
      updatedStatus = "in_progress";
    } else {
      updatedStatus = "not_started";
    }
  }

  analysis.projects[pIdx] = {
    ...project,
    status: updatedStatus,
    milestones: updatedMilestones,
  };

  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE projects SET status = $3, milestones = $4::jsonb WHERE analysis_id = $1 AND id = $2`,
      [analysisId, projectId, updatedStatus, JSON.stringify(updatedMilestones)]
    );
    await client.query(`UPDATE career_analyses SET analysis_result = $2::jsonb WHERE id = $1`, [
      analysisId,
      JSON.stringify(analysis),
    ]);
    await client.query(
      `INSERT INTO progress (user_id, skill_id, project_id, item_name, completion_status)
       VALUES ($1, NULL, $2, $3, $4)`,
      [userId, projectId, project.title, updatedStatus]
    );
    await client.query("COMMIT");
    return analysis;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function toggleRoadmapModule(
  userId: string,
  analysisId: string,
  moduleId: string,
  completed: boolean
): Promise<CareerAnalysisResult | null> {
  const analysis = await getAnalysisById(userId, analysisId);
  if (!analysis) return null;

  let matchedSkillName: string | null = null;
  analysis.roadmap = analysis.roadmap.map((week) => ({
    ...week,
    modules: week.modules.map((mod) => {
      if (mod.id === moduleId) {
        matchedSkillName = mod.skill_name;
        return { ...mod, completed };
      }
      return mod;
    }),
  }));

  if (matchedSkillName) {
    analysis.skills = analysis.skills.map((s) =>
      s.skill_name === matchedSkillName
        ? { ...s, status: completed ? "completed" : "learning" }
        : s
    );
  }

  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(`UPDATE learning_roadmaps SET roadmap_data = $2::jsonb WHERE analysis_id = $1`, [
      analysisId,
      JSON.stringify(analysis.roadmap),
    ]);
    if (matchedSkillName) {
      await client.query(
        `UPDATE skills SET status = $3 WHERE analysis_id = $1 AND skill_name = $2`,
        [analysisId, matchedSkillName, completed ? "completed" : "learning"]
      );
    }
    await client.query(`UPDATE career_analyses SET analysis_result = $2::jsonb WHERE id = $1`, [
      analysisId,
      JSON.stringify(analysis),
    ]);
    await client.query("COMMIT");
    return analysis;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function recomputeWeightsForAnalysis(
  userId: string,
  analysisId: string,
  weights: ScoringWeights
): Promise<CareerAnalysisResult | null> {
  const analysis = await getAnalysisById(userId, analysisId);
  if (!analysis) return null;

  const { readinessScore, breakdown } = recomputeReadinessFromBreakdown(
    analysis.score_breakdown,
    weights
  );
  const updated: CareerAnalysisResult = {
    ...analysis,
    readiness_score: readinessScore,
    score_breakdown: breakdown,
    scoring_weights_used: weights,
  };

  await dbQuery(
    `UPDATE career_analyses
     SET readiness_score = $2, analysis_result = $3::jsonb
     WHERE id = $1 AND user_id = $4`,
    [analysisId, readinessScore, JSON.stringify(updated), userId]
  );

  return updated;
}

// =============================================================================
// PROGRESS LOG & ASSISTANT MESSAGES
// =============================================================================
export async function getProgressLogs(userId: string): Promise<ProgressLogEntry[]> {
  const { rows } = await dbQuery(
    `SELECT * FROM progress WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 40`,
    [userId]
  );
  return rows.map((r) => ({
    id: String(r.id),
    user_id: String(r.user_id),
    skill_id: r.skill_id ? String(r.skill_id) : null,
    project_id: r.project_id ? String(r.project_id) : null,
    item_name: String(r.item_name),
    completion_status: r.completion_status as ProgressLogEntry["completion_status"],
    updated_at: toIso(r.updated_at),
  }));
}

export async function getAssistantMessages(userId: string): Promise<AssistantMessage[]> {
  const { rows } = await dbQuery(
    `SELECT * FROM assistant_messages WHERE user_id = $1 ORDER BY created_at ASC LIMIT 50`,
    [userId]
  );
  return rows.map((r) => ({
    id: String(r.id),
    role: r.role as AssistantMessage["role"],
    content: String(r.content),
    references: Array.isArray(r.references) ? (r.references as string[]) : [],
    created_at: toIso(r.created_at),
  }));
}

export async function appendAssistantMessages(
  userId: string,
  messages: AssistantMessage[]
): Promise<AssistantMessage[]> {
  await ensureSchema();
  for (const m of messages) {
    await dbQuery(
      `INSERT INTO assistant_messages (id, user_id, role, content, "references", created_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6)
       ON CONFLICT (id) DO NOTHING`,
      [m.id, userId, m.role, m.content, JSON.stringify(m.references || []), m.created_at]
    );
  }
  return getAssistantMessages(userId);
}

export async function deleteAllUserCareerData(userId: string, deleteProfile = false): Promise<void> {
  const resumes = await getUserResumes(userId);
  for (const r of resumes) {
    if (r.file_path && !r.file_path.startsWith("sample://") && fs.existsSync(r.file_path)) {
      try {
        fs.unlinkSync(r.file_path);
      } catch {
        // ignore
      }
    }
  }

  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM assistant_messages WHERE user_id = $1`, [userId]);
    await client.query(`DELETE FROM progress WHERE user_id = $1`, [userId]);
    await client.query(`DELETE FROM career_analyses WHERE user_id = $1`, [userId]);
    await client.query(`DELETE FROM career_goals WHERE user_id = $1`, [userId]);
    await client.query(`DELETE FROM resumes WHERE user_id = $1`, [userId]);
    if (deleteProfile) {
      await client.query(`DELETE FROM profiles WHERE id = $1`, [userId]);
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
