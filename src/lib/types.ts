import { z } from "zod";

export const ScoringWeightsSchema = z.object({
  skill_coverage: z.number().min(0).max(1),
  practical_experience: z.number().min(0).max(1),
  relevant_projects: z.number().min(0).max(1),
  education_qualifications: z.number().min(0).max(1),
  role_specific_requirements: z.number().min(0).max(1),
});

export type ScoringWeights = z.infer<typeof ScoringWeightsSchema>;

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  skill_coverage: 0.4,
  practical_experience: 0.25,
  relevant_projects: 0.2,
  education_qualifications: 0.08,
  role_specific_requirements: 0.07,
};

export const ExperienceLevelSchema = z.enum([
  "student",
  "fresh_graduate",
  "entry",
  "mid",
  "senior",
  "career_switcher",
]);
export type ExperienceLevel = z.infer<typeof ExperienceLevelSchema>;

export const AIProviderSchema = z.enum([
  "local-intelligent",
  "openai",
  "gemini",
  "anthropic",
]);
export type AIProvider = z.infer<typeof AIProviderSchema>;

export const LearningResourceSchema = z.object({
  title: z.string(),
  provider: z.string(),
  type: z.enum(["documentation", "course", "youtube", "practice", "certification", "guide"]),
  url: z.string().url(),
  isFree: z.boolean().default(true),
  estimatedDuration: z.string().optional(),
});
export type LearningResource = z.infer<typeof LearningResourceSchema>;

export const SkillItemSchema = z.object({
  id: z.string(),
  skill_name: z.string(),
  category: z.enum(["possessed", "needs_improvement", "missing_essential", "desirable"]),
  skill_type: z.enum(["technical", "soft", "tool", "domain"]),
  evidence_source: z.enum(["explicit", "inferred", "missing"]),
  evidence_excerpt: z.string().nullable().default(null),
  current_level: z.number().min(0).max(100),
  required_level: z.number().min(0).max(100),
  priority: z.enum(["critical", "high", "medium", "low"]),
  status: z.enum(["not_started", "learning", "completed"]).default("not_started"),
  why_it_matters: z.string(),
  what_to_do_next: z.string(),
  estimated_hours: z.number().min(1).max(200),
  resources: z.array(LearningResourceSchema).default([]),
});
export type SkillItem = z.infer<typeof SkillItemSchema>;

export const ProjectMilestoneSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  completed: z.boolean().default(false),
});
export type ProjectMilestone = z.infer<typeof ProjectMilestoneSchema>;

export const RecommendedProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  skills_covered: z.array(z.string()),
  technologies: z.array(z.string()),
  expected_outcome: z.string(),
  why_it_matters: z.string(),
  what_to_do_next: z.string(),
  estimated_hours: z.number().min(2).max(200),
  milestones: z.array(ProjectMilestoneSchema),
  status: z.enum(["not_started", "in_progress", "completed"]).default("not_started"),
});
export type RecommendedProject = z.infer<typeof RecommendedProjectSchema>;

export const RoadmapWeekSchema = z.object({
  week: z.number().min(1),
  title: z.string(),
  focus_theme: z.string(),
  estimated_hours: z.number().min(1),
  modules: z.array(
    z.object({
      id: z.string(),
      skill_name: z.string(),
      why_it_matters: z.string(),
      current_proficiency: z.number().min(0).max(100),
      target_proficiency: z.number().min(0).max(100),
      priority: z.enum(["critical", "high", "medium", "low"]),
      estimated_duration: z.string(),
      practical_assignment: z.string(),
      resources: z.array(LearningResourceSchema),
      completed: z.boolean().default(false),
    })
  ),
});
export type RoadmapWeek = z.infer<typeof RoadmapWeekSchema>;

export const ResumeBulletSuggestionSchema = z.object({
  id: z.string(),
  section: z.string(),
  original_text: z.string(),
  improved_text: z.string(),
  rationale: z.string(),
  action_verb: z.string(),
  note: z.string(),
});

export const ATSCheckItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  passed: z.boolean(),
  detail: z.string(),
  fix: z.string().optional(),
});

export const ResumeImprovementsSchema = z.object({
  bullet_rewrites: z.array(ResumeBulletSuggestionSchema),
  stronger_action_verbs: z.array(z.string()),
  missing_sections: z.array(
    z.object({
      section: z.string(),
      why_it_matters: z.string(),
      what_to_include: z.string(),
    })
  ),
  keyword_suggestions: z.array(
    z.object({
      keyword: z.string(),
      status: z.enum(["present", "missing"]),
      context: z.string(),
    })
  ),
  ats_checklist: z.array(ATSCheckItemSchema),
  honesty_notice: z.string(),
});
export type ResumeImprovements = z.infer<typeof ResumeImprovementsSchema>;

export const ParsedResumeProfileSchema = z.object({
  candidate_name: z.string().nullable().default(null),
  email: z.string().nullable().default(null),
  summary: z.string().nullable().default(null),
  education: z.array(z.string()).default([]),
  technical_skills: z.array(z.string()).default([]),
  soft_skills: z.array(z.string()).default([]),
  work_experience: z.array(z.string()).default([]),
  internships: z.array(z.string()).default([]),
  projects: z.array(z.string()).default([]),
  certifications: z.array(z.string()).default([]),
  achievements: z.array(z.string()).default([]),
  raw_bullet_points: z.array(z.string()).default([]),
  detected_sections: z.array(z.string()).default([]),
  word_count: z.number().default(0),
});
export type ParsedResumeProfile = z.infer<typeof ParsedResumeProfileSchema>;

export const ScoreBreakdownComponentSchema = z.object({
  key: z.enum([
    "skill_coverage",
    "practical_experience",
    "relevant_projects",
    "education_qualifications",
    "role_specific_requirements",
  ]),
  label: z.string(),
  score: z.number().min(0).max(100),
  weight: z.number().min(0).max(1),
  weighted_contribution: z.number(),
  evidence_summary: z.string(),
  missing_info: z.string(),
});
export type ScoreBreakdownComponent = z.infer<typeof ScoreBreakdownComponentSchema>;

export const ExperienceGapSchema = z.object({
  current_estimate: z.string(),
  target_expectation: z.string(),
  gap_summary: z.string(),
  actionable_bridges: z.array(z.string()),
});

export const EvidenceSummarySchema = z.object({
  resume_evidence: z.array(z.string()),
  ai_inference: z.array(z.string()),
  missing_information: z.array(z.string()),
});

export const CareerAnalysisResultSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  resume_id: z.string().nullable(),
  target_role: z.string(),
  experience_level: ExperienceLevelSchema,
  preferred_industry: z.string().nullable().default(null),
  target_country: z.string().nullable().default(null),
  preparation_timeline: z.string().default("12_weeks"),
  readiness_score: z.number().min(0).max(100),
  skill_match_score: z.number().min(0).max(100),
  score_disclaimer: z.string(),
  score_breakdown: z.array(ScoreBreakdownComponentSchema),
  scoring_weights_used: ScoringWeightsSchema,
  analysis_provider: AIProviderSchema,
  ai_consent_verified: z.boolean().default(false),
  executive_summary: z.string(),
  parsed_profile: ParsedResumeProfileSchema,
  evidence_summary: EvidenceSummarySchema,
  experience_gap: ExperienceGapSchema,
  skills: z.array(SkillItemSchema),
  roadmap: z.array(RoadmapWeekSchema),
  projects: z.array(RecommendedProjectSchema),
  resume_improvements: ResumeImprovementsSchema,
  next_actions: z.array(
    z.object({
      title: z.string(),
      reason: z.string(),
      action: z.string(),
      href: z.string(),
      priority: z.enum(["critical", "high", "medium"]),
    })
  ),
  created_at: z.string(),
});
export type CareerAnalysisResult = z.infer<typeof CareerAnalysisResultSchema>;

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  password_hash?: string;
  ai_consent_given: boolean;
  ai_consent_at: string | null;
  preferred_ai_provider: AIProvider;
  scoring_weights: ScoringWeights;
  created_at: string;
  updated_at: string;
}

export interface CareerGoal {
  id: string;
  user_id: string;
  target_role: string;
  experience_level: ExperienceLevel;
  preferred_industry: string | null;
  target_country: string | null;
  preparation_timeline: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResumeRecord {
  id: string;
  user_id: string;
  file_name: string;
  file_type: "pdf" | "docx" | "sample";
  file_size_bytes: number;
  file_path: string;
  extracted_text: string;
  parsed_profile: ParsedResumeProfile;
  is_sample: boolean;
  uploaded_at: string;
}

export interface ProgressLogEntry {
  id: string;
  user_id: string;
  skill_id: string | null;
  project_id: string | null;
  item_name: string;
  completion_status: "not_started" | "learning" | "in_progress" | "completed";
  updated_at: string;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  references?: string[];
  created_at: string;
}
