import { type ParsedResumeProfile } from "@/lib/types";

const SECTION_PATTERNS: Array<{ key: string; regex: RegExp }> = [
  { key: "summary", regex: /^(summary|professional summary|objective|career objective|profile|about me)$/i },
  { key: "education", regex: /^(education|academic background|academics|qualifications)$/i },
  { key: "skills", regex: /^(skills|technical skills|core competencies|tech stack|technologies|skills & tools)$/i },
  { key: "soft_skills", regex: /^(soft skills|interpersonal skills|leadership skills|key strengths)$/i },
  { key: "experience", regex: /^(experience|work experience|employment|professional experience|experience & internships)$/i },
  { key: "internships", regex: /^(internships|internship experience|industrial training)$/i },
  { key: "projects", regex: /^(projects|personal projects|academic projects|selected projects|key projects)$/i },
  { key: "certifications", regex: /^(certifications|certificates|licenses & certifications|courses & certifications)$/i },
  { key: "achievements", regex: /^(achievements|awards|honors|accomplishments|extracurriculars|awards & achievements)$/i },
];

const KNOWN_TECHNICAL_SKILLS = [
  "HTML", "HTML5", "CSS", "CSS3", "JavaScript", "TypeScript", "React", "Next.js", "Vue", "Angular",
  "Svelte", "Tailwind CSS", "Bootstrap", "Sass", "Node.js", "Express", "REST API", "GraphQL",
  "PostgreSQL", "MySQL", "MongoDB", "SQLite", "SQL", "Redis", "Firebase", "Supabase", "Prisma",
  "Python", "Java", "C++", "C#", "Go", "Rust", "Kotlin", "Swift", "PHP", "Ruby",
  "Django", "Flask", "FastAPI", "Spring Boot", "Pandas", "NumPy", "Scikit-learn", "PyTorch",
  "TensorFlow", "Keras", "LangChain", "Jupyter", "Matplotlib", "Seaborn",
  "Excel", "Google Sheets", "Power BI", "Tableau", "Looker", "Statistics", "A/B Testing", "dbt", "Airflow", "ETL",
  "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Linux", "Bash", "Terraform", "CI/CD", "Git", "GitHub", "GitHub Actions",
  "Jest", "Vitest", "Playwright", "Cypress", "Testing Library", "Postman", "Swagger",
  "Figma", "Adobe XD", "Sketch", "Wireframing", "Prototyping", "Design Systems", "User Research", "Accessibility", "WCAG",
  "SIEM", "Splunk", "Wireshark", "Nmap", "Burp Suite", "OWASP", "Networking", "TCP/IP", "Firewalls", "IAM",
  "Microservices", "System Design", "Data Structures", "Algorithms", "OOP", "Agile", "Scrum", "Jira", "VS Code", "Webpack", "Vite",
];

const KNOWN_SOFT_SKILLS = [
  "Communication", "Teamwork", "Collaboration", "Problem Solving", "Critical Thinking",
  "Analytical Thinking", "Time Management", "Leadership", "Adaptability", "Attention to Detail",
  "Presentation Skills", "Stakeholder Management", "Mentoring", "Ownership", "Empathy",
  "Storytelling", "Negotiation", "Project Management", "Documentation",
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeSectionHeader(line: string): string {
  return line.replace(/[:\-_•|]/g, "").trim();
}

export function extractMentionedSkills(text: string, dictionary: string[]): string[] {
  const found: string[] = [];
  const lowerFound = new Set<string>();

  for (const skill of dictionary) {
    const escaped = escapeRegExp(skill);
    // Use boundary-safe matching so "C" or "Go" or "SQL" don't falsely match substrings
    const pattern =
      skill.length <= 3
        ? new RegExp(`(?<![a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`, "i")
        : new RegExp(`(?<![a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`, "i");

    if (pattern.test(text)) {
      const normalized = skill === "HTML5" ? "HTML" : skill === "CSS3" ? "CSS" : skill;
      if (!lowerFound.has(normalized.toLowerCase())) {
        lowerFound.add(normalized.toLowerCase());
        found.push(normalized);
      }
    }
  }
  return found;
}

/**
 * Parses raw resume text into structured sections WITHOUT inventing any facts.
 * Everything returned comes strictly from lines present in the resume text.
 */
export function parseResumeText(rawText: string): ParsedResumeProfile {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const wordCount = rawText.split(/\s+/).filter(Boolean).length;
  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : null;

  // Candidate name heuristic: first non-email, short header line
  let candidateName: string | null = null;
  if (lines.length > 0) {
    const first = lines[0];
    if (
      first.length <= 50 &&
      !first.includes("@") &&
      !first.includes("http") &&
      !/resume|curriculum vitae|summary|objective/i.test(first) &&
      first.split(/\s+/).length <= 5
    ) {
      candidateName = first;
    }
  }

  const buckets: Record<string, string[]> = {
    summary: [],
    education: [],
    skills: [],
    soft_skills: [],
    experience: [],
    internships: [],
    projects: [],
    certifications: [],
    achievements: [],
  };

  const detectedSections: string[] = [];
  let activeSection: string | null = null;

  for (const line of lines) {
    const cleanedHeader = normalizeSectionHeader(line);
    const matched = SECTION_PATTERNS.find(
      (p) => cleanedHeader.length <= 40 && p.regex.test(cleanedHeader)
    );
    if (matched) {
      activeSection = matched.key;
      if (!detectedSections.includes(matched.key)) {
        detectedSections.push(matched.key);
      }
      continue;
    }
    if (activeSection && buckets[activeSection]) {
      buckets[activeSection].push(line);
    }
  }

  // Separate internships inside generic experience section if explicitly tagged
  const workExperience: string[] = [];
  const internships: string[] = [...buckets.internships];
  let inInternBlock = false;
  for (const line of buckets.experience) {
    if (/\bintern(ship)?\b/i.test(line) && !line.startsWith("-") && !line.startsWith("•")) {
      inInternBlock = true;
      internships.push(line);
    } else if (!line.startsWith("-") && !line.startsWith("•") && line.length < 90 && /\b(20\d\d|present)\b/i.test(line)) {
      inInternBlock = false;
      workExperience.push(line);
    } else if (inInternBlock) {
      internships.push(line);
    } else {
      workExperience.push(line);
    }
  }

  // Raw bullet points for improvement suggestions
  const rawBulletPoints = lines
    .filter((line) => /^[-•*–]\s+/.test(line))
    .map((line) => line.replace(/^[-•*–]\s+/, "").trim())
    .filter((line) => line.length >= 20);

  // Extract skills strictly mentioned in resume text
  const technicalSkills = extractMentionedSkills(rawText, KNOWN_TECHNICAL_SKILLS);
  const softSkills = extractMentionedSkills(rawText, KNOWN_SOFT_SKILLS);

  return {
    candidate_name: candidateName,
    email,
    summary: buckets.summary.length > 0 ? buckets.summary.join(" ") : null,
    education: buckets.education,
    technical_skills: technicalSkills,
    soft_skills: softSkills,
    work_experience: workExperience,
    internships,
    projects: buckets.projects,
    certifications: buckets.certifications,
    achievements: buckets.achievements,
    raw_bullet_points: rawBulletPoints,
    detected_sections: detectedSections,
    word_count: wordCount,
  };
}
