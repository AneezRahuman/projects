import crypto from "crypto";
import {
  DEFAULT_SCORING_WEIGHTS,
  type AIProvider,
  type CareerAnalysisResult,
  type ExperienceLevel,
  type ParsedResumeProfile,
  type RecommendedProject,
  type ResumeImprovements,
  type RoadmapWeek,
  type ScoreBreakdownComponent,
  type ScoringWeights,
  type SkillItem,
  CareerAnalysisResultSchema,
} from "@/lib/types";
import { clamp, getTimelineWeeks } from "@/lib/utils";
import { resolveRoleBlueprint } from "@/lib/ai/role-catalog";
import { parseResumeText } from "@/lib/resume/parser";

export interface AnalyzeCareerInput {
  userId: string;
  resumeId: string | null;
  resumeText: string;
  targetRole: string;
  experienceLevel: ExperienceLevel;
  preferredIndustry?: string | null;
  targetCountry?: string | null;
  preparationTimeline?: string;
  scoringWeights?: ScoringWeights;
  provider?: AIProvider;
  consentGiven?: boolean;
}

const WEAK_VERB_MAP: Array<{ pattern: RegExp; verb: string; replacement: string; rationale: string }> = [
  {
    pattern: /^worked on\s+/i,
    verb: "Engineered",
    replacement: "Resolved and refined ",
    rationale: "'Worked on' is passive. Lead with a specific action verb showing ownership of the deliverable.",
  },
  {
    pattern: /^helped\s+(the\s+)?/i,
    verb: "Collaborated",
    replacement: "Collaborated to integrate ",
    rationale: "'Helped' obscures your individual contribution. Clarify the specific action you owned.",
  },
  {
    pattern: /^built\s+/i,
    verb: "Developed",
    replacement: "Developed and structured ",
    rationale: "Make the scope, stack, and purpose explicit alongside the action verb.",
  },
  {
    pattern: /^created\s+/i,
    verb: "Designed",
    replacement: "Designed and implemented ",
    rationale: "Pair 'Created' with technical context and what user problem it addressed.",
  },
  {
    pattern: /^made\s+/i,
    verb: "Implemented",
    replacement: "Implemented ",
    rationale: "'Made' feels informal on technical resumes. Replace with 'Implemented', 'Automated', or 'Built'.",
  },
  {
    pattern: /^participated in\s+/i,
    verb: "Contributed",
    replacement: "Actively contributed to ",
    rationale: "Specify what you contributed (e.g., feedback, tickets, fixes) rather than merely attending.",
  },
  {
    pattern: /^cleaned\s+/i,
    verb: "Standardized",
    replacement: "Standardized and validated ",
    rationale: "Highlights data integrity and methodical QA rather than basic editing.",
  },
  {
    pattern: /^wrote\s+/i,
    verb: "Authored",
    replacement: "Authored optimized ",
    rationale: "Positions technical execution clearly for recruiters and hiring managers.",
  },
  {
    pattern: /^prepared\s+/i,
    verb: "Delivered",
    replacement: "Delivered structured ",
    rationale: "Emphasizes finished stakeholder-ready output.",
  },
];

function buildResumeImprovements(
  rawText: string,
  parsed: ParsedResumeProfile,
  missingEssentialSkills: string[],
  roleKeywords: string[]
): ResumeImprovements {
  const lower = rawText.toLowerCase();

  const bulletRewrites = parsed.raw_bullet_points.slice(0, 6).map((bullet, idx) => {
    const matched = WEAK_VERB_MAP.find((m) => m.pattern.test(bullet));
    const improvedBase = matched
      ? bullet.replace(matched.pattern, matched.replacement)
      : bullet.charAt(0).toUpperCase() + bullet.slice(1);

    const hasMetric = /\d+%|\d+\s*(users|ms|x|teams|requests|hours|pages|tickets|records)/i.test(bullet);
    const note = hasMetric
      ? "Contains factual quantity already present in your resume—verify accuracy before submitting."
      : "No fabricated metrics added. If you have a verified outcome (e.g., response time, team size, user count, or scope), append it here.";

    return {
      id: `bullet-${idx + 1}`,
      section: "Experience / Projects",
      original_text: bullet,
      improved_text: improvedBase.endsWith(".") ? improvedBase : `${improvedBase}.`,
      rationale: matched
        ? matched.rationale
        : "Tighten phrasing around the problem solved, tools actually used, and concrete deliverable.",
      action_verb: matched ? matched.verb : bullet.split(/\s+/)[0] || "Executed",
      note,
    };
  });

  const missingSections: ResumeImprovements["missing_sections"] = [];
  if (!parsed.detected_sections.includes("summary")) {
    missingSections.push({
      section: "Professional Summary",
      why_it_matters: "Gives recruiters a 5-second snapshot of your target role and strongest verified skills.",
      what_to_include: "2–3 factual sentences stating your background, key tools used in real work, and target role.",
    });
  }
  if (parsed.projects.length === 0) {
    missingSections.push({
      section: "Projects Section",
      why_it_matters: "Crucial for students, fresh graduates, and career switchers to demonstrate practical application.",
      what_to_include: "2–3 concrete projects with links, technologies used, and what problem each solved.",
    });
  }
  if (parsed.certifications.length === 0) {
    missingSections.push({
      section: "Certifications / Coursework (Optional)",
      why_it_matters: "Helps validate structured learning in missing core areas while gaining work experience.",
      what_to_include: "Only completed, verifiable certificates or relevant completed coursework.",
    });
  }
  if (parsed.achievements.length === 0) {
    missingSections.push({
      section: "Achievements / Recognition (Optional)",
      why_it_matters: "Signals initiative and execution beyond minimum course or role requirements.",
      what_to_include: "Hackathons, open-source contributions, published work, or verified academic distinctions.",
    });
  }

  const keywordSuggestions = roleKeywords.map((kw) => ({
    keyword: kw,
    status: (lower.includes(kw.toLowerCase()) ? "present" : "missing") as "present" | "missing",
    context: lower.includes(kw.toLowerCase())
      ? "Explicitly detected in your uploaded resume."
      : "Only add this keyword after you gain real hands-on practice or project proof with it.",
  }));

  const hasContactEmail = Boolean(parsed.email);
  const hasGoodLength = parsed.word_count >= 180 && parsed.word_count <= 950;
  const hasActionBullets = parsed.raw_bullet_points.length >= 3;
  const hasStandardHeaders = parsed.detected_sections.length >= 3;
  const hasSkillsSection = parsed.detected_sections.includes("skills") || parsed.technical_skills.length >= 4;

  const atsChecklist = [
    {
      id: "ats-email",
      label: "Parseable email contact detected",
      passed: hasContactEmail,
      detail: hasContactEmail
        ? `Detected ${parsed.email}.`
        : "No email address could be reliably extracted from the resume text.",
      fix: hasContactEmail ? undefined : "Add a plain-text email address at the top header (avoid putting it inside images).",
    },
    {
      id: "ats-sections",
      label: "Standard ATS section headings",
      passed: hasStandardHeaders,
      detail: `Detected ${parsed.detected_sections.length} standard section(s): ${parsed.detected_sections.join(", ") || "none"}.`,
      fix: hasStandardHeaders ? undefined : "Use standard headings like Summary, Education, Skills, Experience, and Projects.",
    },
    {
      id: "ats-skills",
      label: "Dedicated skills block / discoverable keywords",
      passed: hasSkillsSection,
      detail: `Found ${parsed.technical_skills.length} explicitly mentioned technical skill(s).`,
      fix: hasSkillsSection ? undefined : "Group your verified technical skills in a clean, comma-separated Skills section.",
    },
    {
      id: "ats-bullets",
      label: "Structured bullet points for readability",
      passed: hasActionBullets,
      detail: `Extracted ${parsed.raw_bullet_points.length} bullet point(s).`,
      fix: hasActionBullets ? undefined : "Break dense paragraphs into concise bullet points describing actions and tools.",
    },
    {
      id: "ats-length",
      label: "Optimal resume text length (180–950 words)",
      passed: hasGoodLength,
      detail: `Current resume contains approximately ${parsed.word_count} words.`,
      fix: hasGoodLength
        ? undefined
        : parsed.word_count < 180
          ? "Add concrete details about your projects, responsibilities, and tools used."
          : "Trim repetitive phrasing so recruiters can scan your strongest evidence quickly.",
    },
    {
      id: "ats-missing-core",
      label: "Coverage of essential role terminology",
      passed: missingEssentialSkills.length <= 2,
      detail:
        missingEssentialSkills.length === 0
          ? "All core role keywords appear in your resume."
          : `${missingEssentialSkills.length} essential skill area(s) are not yet evidenced in your resume.`,
      fix:
        missingEssentialSkills.length <= 2
          ? undefined
          : "Build projects using your top missing skills first, then accurately update your resume.",
    },
  ];

  return {
    bullet_rewrites: bulletRewrites,
    stronger_action_verbs: [
      "Engineered", "Implemented", "Refactored", "Automated", "Validated",
      "Designed", "Analyzed", "Structured", "Integrated", "Documented",
      "Streamlined", "Debugged", "Delivered", "Collaborated",
    ],
    missing_sections: missingSections,
    keyword_suggestions: keywordSuggestions,
    ats_checklist: atsChecklist,
    honesty_notice:
      "Careerly never fabricates qualifications, experience, metrics, or achievements. Only include suggested keywords and bullet updates after verifying they accurately reflect your real work.",
  };
}

export function normalizeWeights(weights?: ScoringWeights): ScoringWeights {
  const w = weights || DEFAULT_SCORING_WEIGHTS;
  const total =
    w.skill_coverage +
    w.practical_experience +
    w.relevant_projects +
    w.education_qualifications +
    w.role_specific_requirements;
  if (total <= 0) return DEFAULT_SCORING_WEIGHTS;
  return {
    skill_coverage: Number((w.skill_coverage / total).toFixed(4)),
    practical_experience: Number((w.practical_experience / total).toFixed(4)),
    relevant_projects: Number((w.relevant_projects / total).toFixed(4)),
    education_qualifications: Number((w.education_qualifications / total).toFixed(4)),
    role_specific_requirements: Number((w.role_specific_requirements / total).toFixed(4)),
  };
}

export function recomputeReadinessFromBreakdown(
  breakdown: ScoreBreakdownComponent[],
  weights: ScoringWeights
): { readinessScore: number; breakdown: ScoreBreakdownComponent[] } {
  const norm = normalizeWeights(weights);
  const updated = breakdown.map((item) => {
    const weight = norm[item.key];
    return {
      ...item,
      weight,
      weighted_contribution: Number((item.score * weight).toFixed(1)),
    };
  });
  const total = updated.reduce((acc, c) => acc + c.weighted_contribution, 0);
  return { readinessScore: clamp(total), breakdown: updated };
}

function buildDeterministicAnalysis(input: AnalyzeCareerInput): CareerAnalysisResult {
  const parsed = parseResumeText(input.resumeText);
  const blueprint = resolveRoleBlueprint(input.targetRole);
  const lowerResume = input.resumeText.toLowerCase();
  const lines = input.resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const resumeEvidence: string[] = [];
  const aiInference: string[] = [];
  const missingInformation: string[] = [];

  // Assess each skill strictly against resume evidence
  const skills: SkillItem[] = blueprint.skills.map((spec, idx) => {
    const requiredLevel = spec.requiredLevel[input.experienceLevel] ?? 75;

    // 1. Check explicit mention
    const matchedAlias = spec.aliases.find((alias) => {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(`(?<![a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`, "i");
      return rx.test(input.resumeText);
    });

    // 2. Check inferred hints inside projects / experience
    const matchedHint = !matchedAlias
      ? (spec.inferenceHints || []).find((hint) => lowerResume.includes(hint.toLowerCase()))
      : undefined;

    let evidenceSource: "explicit" | "inferred" | "missing" = "missing";
    let evidenceExcerpt: string | null = null;
    let currentLevel = 0;

    if (matchedAlias) {
      evidenceSource = "explicit";
      const excerptLine = lines.find((l) => l.toLowerCase().includes(matchedAlias.toLowerCase()));
      evidenceExcerpt = excerptLine ? excerptLine.slice(0, 140) : `Mentioned "${matchedAlias}" in resume.`;

      // Heuristic proficiency estimate based on frequency & experience/project context (honest estimate)
      const occurrences = (
        lowerResume.match(
          new RegExp(`(?<![a-zA-Z0-9])${matchedAlias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-zA-Z0-9])`, "gi")
        ) || []
      ).length;
      const inProjectOrExp =
        parsed.work_experience.some((l) => l.toLowerCase().includes(matchedAlias.toLowerCase())) ||
        parsed.internships.some((l) => l.toLowerCase().includes(matchedAlias.toLowerCase())) ||
        parsed.projects.some((l) => l.toLowerCase().includes(matchedAlias.toLowerCase()));

      currentLevel = clamp(42 + Math.min(occurrences * 8, 28) + (inProjectOrExp ? 14 : 0), 35, 88);
      if (lowerResume.includes(`basic ${matchedAlias.toLowerCase()}`)) {
        currentLevel = Math.min(currentLevel, 42);
      }
      resumeEvidence.push(`${spec.name}: explicitly evidenced via "${matchedAlias}".`);
    } else if (matchedHint) {
      evidenceSource = "inferred";
      const excerptLine = lines.find((l) => l.toLowerCase().includes(matchedHint.toLowerCase()));
      evidenceExcerpt = excerptLine
        ? `Inferred from "${matchedHint}" in: ${excerptLine.slice(0, 110)}`
        : `Inferred partial familiarity from "${matchedHint}".`;
      currentLevel = 32;
      aiInference.push(
        `${spec.name}: inferred partial familiarity from "${matchedHint}" — not explicitly listed as a standalone skill.`
      );
    } else {
      evidenceSource = "missing";
      currentLevel = 0;
      missingInformation.push(`${spec.name}: not evidenced anywhere in the uploaded resume.`);
    }

    const gap = requiredLevel - currentLevel;
    let category: SkillItem["category"];
    if (evidenceSource === "missing") {
      category = spec.importance === "essential" ? "missing_essential" : "desirable";
    } else if (gap <= 10) {
      category = "possessed";
    } else if (evidenceSource === "inferred" || gap > 10) {
      category = "needs_improvement";
    } else {
      category = "possessed";
    }

    let priority: SkillItem["priority"] = "low";
    if (category === "missing_essential") priority = gap >= 70 ? "critical" : "high";
    else if (category === "needs_improvement") priority = spec.importance === "essential" ? "high" : "medium";
    else if (category === "desirable") priority = "medium";

    return {
      id: `skill-${idx + 1}-${spec.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      skill_name: spec.name,
      category,
      skill_type: spec.type,
      evidence_source: evidenceSource,
      evidence_excerpt: evidenceExcerpt,
      current_level: currentLevel,
      required_level: requiredLevel,
      priority,
      status: category === "possessed" ? "completed" : "not_started",
      why_it_matters: spec.whyItMatters,
      what_to_do_next: spec.whatToDoNext,
      estimated_hours: spec.estimatedHours,
      resources: spec.resources,
    };
  });

  // Add honest global missing info checks
  if (parsed.work_experience.length === 0 && parsed.internships.length === 0) {
    missingInformation.push("No formal work experience or internship history detected in resume.");
  }
  if (parsed.certifications.length === 0) {
    missingInformation.push("No certifications listed (optional, useful when bridging gaps).");
  }
  if (!parsed.summary) {
    missingInformation.push("No professional summary section detected.");
  }

  // Transparent weighted readiness scoring
  const skillCoverageScore = clamp(
    skills.reduce((sum, s) => {
      const ratio = s.required_level > 0 ? Math.min(s.current_level / s.required_level, 1) : 1;
      const weight = s.category === "desirable" ? 0.6 : 1.2;
      return sum + ratio * 100 * weight;
    }, 0) /
      skills.reduce((sum, s) => sum + (s.category === "desirable" ? 0.6 : 1.2), 0)
  );

  const hasFullTimeExp = parsed.work_experience.length > 0;
  const hasInternship = parsed.internships.length > 0;
  let practicalExperienceScore = 20;
  if (hasFullTimeExp) practicalExperienceScore += Math.min(parsed.work_experience.length * 14, 55);
  if (hasInternship) practicalExperienceScore += Math.min(parsed.internships.length * 10, 35);
  if (input.experienceLevel === "student" || input.experienceLevel === "fresh_graduate") {
    practicalExperienceScore = clamp(practicalExperienceScore + 15, 25, 92);
  } else if (input.experienceLevel === "mid" && !hasFullTimeExp) {
    practicalExperienceScore = clamp(practicalExperienceScore, 15, 48);
  } else if (input.experienceLevel === "senior" && !hasFullTimeExp) {
    practicalExperienceScore = clamp(practicalExperienceScore, 10, 35);
  } else {
    practicalExperienceScore = clamp(practicalExperienceScore, 20, 95);
  }

  const projectCountEstimate = Math.max(
    parsed.projects.filter((l) => !l.startsWith("-") && !l.startsWith("•") && l.length < 70).length,
    parsed.projects.length > 0 ? 1 : 0
  );
  const relevantProjectsScore = clamp(
    projectCountEstimate * 24 + (skills.filter((s) => s.evidence_source === "explicit").length * 4),
    15,
    92
  );

  const educationScore =
    parsed.education.length > 0
      ? /computer science|software|engineering|data science|it|economics|math/i.test(
          parsed.education.join(" ")
        )
        ? 85
        : 68
      : 35;

  const essentialCount = skills.filter((s) => s.category !== "desirable").length;
  const essentialCovered = skills.filter(
    (s) => s.category === "possessed" || (s.category === "needs_improvement" && s.current_level >= 50)
  ).length;
  const roleSpecificScore = essentialCount > 0 ? clamp((essentialCovered / essentialCount) * 100) : 50;

  const normWeights = normalizeWeights(input.scoringWeights);
  const initialBreakdown: ScoreBreakdownComponent[] = [
    {
      key: "skill_coverage",
      label: "Required Skill Coverage",
      score: skillCoverageScore,
      weight: normWeights.skill_coverage,
      weighted_contribution: Number((skillCoverageScore * normWeights.skill_coverage).toFixed(1)),
      evidence_summary: `${skills.filter((s) => s.evidence_source === "explicit").length} explicit and ${skills.filter((s) => s.evidence_source === "inferred").length} inferred matches out of ${skills.length} target competencies.`,
      missing_info: `${skills.filter((s) => s.evidence_source === "missing").length} competency area(s) not evidenced in resume.`,
    },
    {
      key: "practical_experience",
      label: "Demonstrated Practical Experience",
      score: practicalExperienceScore,
      weight: normWeights.practical_experience,
      weighted_contribution: Number((practicalExperienceScore * normWeights.practical_experience).toFixed(1)),
      evidence_summary: hasFullTimeExp
        ? `Detected work experience entries (${parsed.work_experience.length} lines).`
        : hasInternship
          ? `Detected internship experience (${parsed.internships.length} lines).`
          : "No formal employment or internship entries extracted.",
      missing_info: hasFullTimeExp ? "Exact duration/impact scope may need clarification." : "No full-time production role tenure detected.",
    },
    {
      key: "relevant_projects",
      label: "Relevant Projects",
      score: relevantProjectsScore,
      weight: normWeights.relevant_projects,
      weighted_contribution: Number((relevantProjectsScore * normWeights.relevant_projects).toFixed(1)),
      evidence_summary:
        parsed.projects.length > 0
          ? `Detected approximately ${projectCountEstimate} project(s) with ${parsed.projects.length} descriptive lines.`
          : "No dedicated Projects section detected.",
      missing_info: "Live deployment links, test coverage, and architectural trade-offs cannot be verified from text alone.",
    },
    {
      key: "education_qualifications",
      label: "Education & Qualifications",
      score: educationScore,
      weight: normWeights.education_qualifications,
      weighted_contribution: Number((educationScore * normWeights.education_qualifications).toFixed(1)),
      evidence_summary:
        parsed.education.length > 0
          ? parsed.education[0].slice(0, 120)
          : "No education section detected.",
      missing_info:
        parsed.certifications.length === 0
          ? "No industry certifications listed."
          : "External certificate credentials are not independently verified.",
    },
    {
      key: "role_specific_requirements",
      label: "Role-Specific Readiness",
      score: roleSpecificScore,
      weight: normWeights.role_specific_requirements,
      weighted_contribution: Number((roleSpecificScore * normWeights.role_specific_requirements).toFixed(1)),
      evidence_summary: `${essentialCovered} of ${essentialCount} essential ${blueprint.roleName} competencies show solid baseline evidence.`,
      missing_info: "Soft skills, culture fit, and interview performance cannot be inferred from a resume.",
    },
  ];

  const { readinessScore, breakdown } = recomputeReadinessFromBreakdown(initialBreakdown, normWeights);

  // Build weekly learning roadmap tailored to preparation timeline
  const totalWeeks = getTimelineWeeks(input.preparationTimeline || "12_weeks");
  const skillsToLearn = [...skills]
    .filter((s) => s.category !== "possessed")
    .sort((a, b) => {
      const pOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return pOrder[a.priority] - pOrder[b.priority];
    });

  const roadmap: RoadmapWeek[] = [];
  const effectiveSkills = skillsToLearn.length > 0 ? skillsToLearn : skills.slice(0, 3);
  const itemsPerWeek = Math.max(1, Math.ceil(effectiveSkills.length / Math.max(1, Math.min(totalWeeks, 8))));
  const plannedWeeks = Math.min(totalWeeks, Math.max(effectiveSkills.length > 0 ? Math.ceil(effectiveSkills.length / itemsPerWeek) : 1, 3));

  let cursor = 0;
  for (let w = 1; w <= plannedWeeks; w++) {
    const chunk = effectiveSkills.slice(cursor, cursor + itemsPerWeek);
    cursor += itemsPerWeek;
    if (chunk.length === 0) break;

    const totalHrs = chunk.reduce((acc, s) => acc + Math.max(4, Math.min(s.estimated_hours, 12)), 0);
    roadmap.push({
      week: w,
      title:
        w === 1
          ? "Close Highest-Priority Core Gaps"
          : w === plannedWeeks
            ? "Portfolio Integration & Interview Polish"
            : `Deepen ${chunk[0].skill_name}`,
      focus_theme:
        chunk.some((s) => s.priority === "critical")
          ? "Critical Foundation"
          : chunk.some((s) => s.priority === "high")
            ? "Core Role Readiness"
            : "Differentiation & Polish",
      estimated_hours: totalHrs,
      modules: chunk.map((s, mIdx) => ({
        id: `mod-w${w}-${mIdx + 1}`,
        skill_name: s.skill_name,
        why_it_matters: s.why_it_matters,
        current_proficiency: s.current_level,
        target_proficiency: s.required_level,
        priority: s.priority,
        estimated_duration: `${s.estimated_hours} hrs`,
        practical_assignment: s.what_to_do_next,
        resources: s.resources,
        completed: false,
      })),
    });
  }

  // Projects tailored to user's missing skills
  const projects: RecommendedProject[] = blueprint.projectTemplates.map((tpl, idx) => ({
    id: `proj-${idx + 1}`,
    title: tpl.title,
    description: tpl.description,
    difficulty: tpl.difficulty,
    skills_covered: tpl.skillsCovered,
    technologies: tpl.technologies,
    expected_outcome: tpl.expectedOutcome,
    why_it_matters: tpl.whyItMatters,
    what_to_do_next: tpl.whatToDoNext,
    estimated_hours: tpl.estimatedHours,
    milestones: tpl.milestones.map((m, mIdx) => ({
      id: `ms-${idx + 1}-${mIdx + 1}`,
      title: m.title,
      description: m.description,
      completed: false,
    })),
    status: "not_started",
  }));

  const missingEssential = skills.filter((s) => s.category === "missing_essential").map((s) => s.skill_name);
  const resumeImprovements = buildResumeImprovements(
    input.resumeText,
    parsed,
    missingEssential,
    blueprint.roleKeywords
  );

  const topGaps = skillsToLearn.slice(0, 3);
  const nextActions = [
    ...(topGaps[0]
      ? [
          {
            title: `Start bridging ${topGaps[0].skill_name}`,
            reason: topGaps[0].why_it_matters,
            action: topGaps[0].what_to_do_next,
            href: "/dashboard/skills",
            priority: "critical" as const,
          },
        ]
      : []),
    ...(projects[0]
      ? [
          {
            title: `Kick off "${projects[0].title}"`,
            reason: "Projects turn passive reading into verifiable proof hiring teams can inspect.",
            action: projects[0].what_to_do_next,
            href: "/dashboard/projects",
            priority: "high" as const,
          },
        ]
      : []),
    {
      title: "Tighten resume action verbs & ATS clarity",
      reason: "Clear evidence ensures your real work isn't overlooked in initial screening.",
      action: "Review the suggested bullet improvements without adding unverified claims.",
      href: "/dashboard/resume",
      priority: "medium" as const,
    },
  ];

  const experienceGap = {
    current_estimate: hasFullTimeExp
      ? "Prior work experience detected in resume"
      : hasInternship
        ? "Internship / project-based foundation detected"
        : "Academic / early portfolio stage",
    target_expectation: `${blueprint.roleName} (${input.experienceLevel.replace("_", " ")})`,
    gap_summary: hasFullTimeExp
      ? "Focus on documenting technical depth, ownership, and measurable real-world outcomes from your past work."
      : hasInternship
        ? "You have practical exposure through internships—bridge the gap to full-time readiness with tested, deployed projects and missing core skills."
        : "Bridge the lack of formal experience with 2–3 deeply documented, end-to-end projects mirroring real production workflows.",
    actionable_bridges: [
      "Complete at least one flagship project covering your top 2 missing essential skills.",
      "Document architectural decisions, trade-offs, and test results in public READMEs.",
      "Seek peer code reviews or contribute small documentation/bug fixes to open-source tools you use.",
    ],
  };

  const result: CareerAnalysisResult = {
    id: crypto.randomUUID(),
    user_id: input.userId,
    resume_id: input.resumeId,
    target_role: blueprint.roleName,
    experience_level: input.experienceLevel,
    preferred_industry: input.preferredIndustry || null,
    target_country: input.targetCountry || null,
    preparation_timeline: input.preparationTimeline || "12_weeks",
    readiness_score: readinessScore,
    skill_match_score: skillCoverageScore,
    score_disclaimer:
      "This readiness score is a transparent, weighted estimate based solely on resume text evidence and configured weights. It is not a hiring prediction or guarantee of employment.",
    score_breakdown: breakdown,
    scoring_weights_used: normWeights,
    analysis_provider: "local-intelligent",
    ai_consent_verified: Boolean(input.consentGiven),
    executive_summary: `Based on your uploaded resume, you show ${
      skills.filter((s) => s.evidence_source === "explicit").length
    } explicitly evidenced skills and ${
      skills.filter((s) => s.evidence_source === "inferred").length
    } inferred skills relevant to ${blueprint.roleName}. Your highest-leverage opportunities are ${
      topGaps.length > 0
        ? topGaps.map((g) => g.skill_name).join(", ")
        : "deepening your existing portfolio proof"
    }.`,
    parsed_profile: parsed,
    evidence_summary: {
      resume_evidence: resumeEvidence,
      ai_inference: aiInference,
      missing_information: missingInformation,
    },
    experience_gap: experienceGap,
    skills,
    roadmap,
    projects,
    resume_improvements: resumeImprovements,
    next_actions: nextActions,
    created_at: new Date().toISOString(),
  };

  // Validate structured output with Zod before returning/saving
  return CareerAnalysisResultSchema.parse(result);
}

/**
 * Optional external LLM enrichment layer.
 * Called ONLY if user explicitly consented AND the server holds a valid API key.
 * Gracefully falls back to the validated deterministic analysis on any failure.
 */
async function tryExternalLLMRefinement(
  baseResult: CareerAnalysisResult,
  input: AnalyzeCareerInput
): Promise<CareerAnalysisResult> {
  const provider = input.provider || (process.env.AI_PROVIDER as AIProvider) || "local-intelligent";
  if (provider === "local-intelligent" || !input.consentGiven) {
    return baseResult;
  }

  const prompt = `You are Careerly, an honest career intelligence engine.
Target role: ${input.targetRole}
Experience level: ${input.experienceLevel}
Task: Refine ONLY the executive_summary and experience_gap.gap_summary based strictly on the provided resume evidence.
RULES: NEVER invent skills, experience, metrics, or links not in the resume. Return strict JSON with keys: {"executive_summary": string, "gap_summary": string}.
Resume Evidence: ${JSON.stringify(baseResult.evidence_summary.resume_evidence)}
Missing Information: ${JSON.stringify(baseResult.evidence_summary.missing_information)}`;

  try {
    if (provider === "openai" && process.env.OPENAI_API_KEY) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) return baseResult;
      const json = await res.json();
      const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}");
      if (typeof parsed.executive_summary === "string" && typeof parsed.gap_summary === "string") {
        return CareerAnalysisResultSchema.parse({
          ...baseResult,
          analysis_provider: "openai",
          executive_summary: parsed.executive_summary,
          experience_gap: { ...baseResult.experience_gap, gap_summary: parsed.gap_summary },
        });
      }
    }

    if (provider === "gemini" && process.env.GEMINI_API_KEY) {
      const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": process.env.GEMINI_API_KEY,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
          }),
          signal: AbortSignal.timeout(20000),
        }
      );
      if (!res.ok) return baseResult;
      const json = await res.json();
      const parts: Array<{ text?: string; thought?: boolean }> =
        json.candidates?.[0]?.content?.parts || [];
      const text = parts.find((p) => !p.thought && typeof p.text === "string")?.text || "{}";
      const parsed = JSON.parse(text);
      if (typeof parsed.executive_summary === "string" && typeof parsed.gap_summary === "string") {
        return CareerAnalysisResultSchema.parse({
          ...baseResult,
          analysis_provider: "gemini",
          executive_summary: parsed.executive_summary,
          experience_gap: { ...baseResult.experience_gap, gap_summary: parsed.gap_summary },
        });
      }
    }
  } catch {
    // Graceful fallback — never break the user's analysis flow
    return baseResult;
  }

  return baseResult;
}

export async function runCareerAnalysis(input: AnalyzeCareerInput): Promise<CareerAnalysisResult> {
  const base = buildDeterministicAnalysis(input);
  return tryExternalLLMRefinement(base, input);
}
