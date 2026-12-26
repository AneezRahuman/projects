import { type ParsedResumeProfile } from "@/lib/types";

export const MAX_RESUME_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_EXTENSIONS = [".pdf", ".docx"] as const;
export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export interface ValidationResult {
  valid: boolean;
  fileType?: "pdf" | "docx";
  error?: string;
}

export function validateResumeFile(fileName: string, mimeType: string, sizeBytes: number): ValidationResult {
  const lower = fileName.toLowerCase().trim();
  const isPdfExt = lower.endsWith(".pdf");
  const isDocxExt = lower.endsWith(".docx");

  if (!isPdfExt && !isDocxExt) {
    return {
      valid: false,
      error: "Only PDF (.pdf) and Microsoft Word (.docx) resumes are supported.",
    };
  }

  if (sizeBytes <= 0) {
    return { valid: false, error: "The uploaded file appears to be empty." };
  }

  if (sizeBytes > MAX_RESUME_SIZE_BYTES) {
    return {
      valid: false,
      error: "Resume file exceeds the 10 MB limit. Please upload a smaller file.",
    };
  }

  const fileType: "pdf" | "docx" = isPdfExt ? "pdf" : "docx";

  // Check mime if browser provided a specific non-octet-stream value
  if (
    mimeType &&
    mimeType !== "application/octet-stream" &&
    !ALLOWED_MIME_TYPES.includes(mimeType as (typeof ALLOWED_MIME_TYPES)[number])
  ) {
    return {
      valid: false,
      error: `Invalid MIME type (${mimeType}). Please upload a valid PDF or DOCX document.`,
    };
  }

  return { valid: true, fileType };
}

export function verifyMagicBytes(buffer: Buffer, expectedType: "pdf" | "docx"): boolean {
  if (buffer.length < 4) return false;
  if (expectedType === "pdf") {
    // %PDF header
    return buffer.subarray(0, 4).toString("ascii") === "%PDF";
  }
  // DOCX is a ZIP container: PK\x03\x04
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06 || buffer[3] === 0x08)
  );
}

export async function extractTextFromResume(
  buffer: Buffer,
  fileType: "pdf" | "docx"
): Promise<string> {
  if (fileType === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const uint8 = new Uint8Array(buffer);
    const pdf = await getDocumentProxy(uint8);
    const { text } = await extractText(pdf, { mergePages: true });
    const cleaned = (Array.isArray(text) ? text.join("\n") : text || "")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (cleaned.length < 30) {
      throw new Error(
        "Could not extract readable text from this PDF. It may be a scanned image without selectable text."
      );
    }
    return cleaned;
  }

  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  const cleaned = (result.value || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (cleaned.length < 30) {
    throw new Error("Could not extract readable text from this DOCX file.");
  }
  return cleaned;
}

export const SAMPLE_RESUMES: Record<string, { fileName: string; role: string; text: string }> = {
  "Frontend Developer": {
    fileName: "sample-maya-patel-resume.pdf",
    role: "Frontend Developer",
    text: `Maya Patel
maya.patel@example.com | Bengaluru, India | github.com/mayapatel-dev

SUMMARY
Final-year Computer Science student passionate about building responsive web interfaces using HTML, CSS, JavaScript, and React. Looking for an entry-level Frontend Developer role to contribute to user-facing products.

EDUCATION
B.Tech in Computer Science and Engineering — PES University (2022 – 2026)
Relevant Coursework: Data Structures & Algorithms, Web Technologies, Database Management Systems, Operating Systems

TECHNICAL SKILLS
Languages: JavaScript, HTML5, CSS3, Python, SQL
Frameworks & Libraries: React, Tailwind CSS, Bootstrap
Tools: Git, GitHub, VS Code, Figma

SOFT SKILLS
Communication, Teamwork, Problem Solving, Time Management

EXPERIENCE & INTERNSHIPS
Frontend Intern — BrightLeaf Studios (May 2025 – Jul 2025)
- Built reusable landing page sections using React and Tailwind CSS based on Figma handoffs.
- Worked on fixing responsive layout bugs across mobile and desktop viewports.
- Helped the senior developer integrate a REST API for the blog listing page.
- Participated in weekly sprint standups and code reviews.

PROJECTS
TaskFlow Kanban Board
- Developed a task management board with React, drag-and-drop cards, and localStorage persistence.
- Styled the interface using CSS Flexbox and Tailwind CSS with light theme support.

WeatherPulse Dashboard
- Created a weather web app that fetches forecast data from a public REST API using fetch().
- Added city search history and basic loading/error states.

Campus Events Portal
- Collaborated with 3 classmates to build an event registration portal using HTML, CSS, JavaScript, and Firebase.

CERTIFICATIONS
Responsive Web Design Certification — freeCodeCamp (2024)

ACHIEVEMENTS
Finalist at Campus Web Hackathon (2025) out of 40 participating teams`,
  },
  "Data Analyst": {
    fileName: "sample-arjun-nair-resume.pdf",
    role: "Data Analyst",
    text: `Arjun Nair
arjun.nair@example.com | Pune, India

SUMMARY
Commerce and Analytics graduate with strong interest in spreadsheet modeling, SQL querying, and transforming raw datasets into clear business reports.

EDUCATION
B.Sc. in Data Science & Economics — Symbiosis International University (2022 – 2025)

TECHNICAL SKILLS
Excel, SQL, Python (Pandas, NumPy), Google Sheets, Basic Power BI, Statistics

SOFT SKILLS
Analytical Thinking, Presentation Skills, Attention to Detail, Collaboration

INTERNSHIPS
Analytics Intern — FreshCart Retail (Jan 2025 – Apr 2025)
- Cleaned weekly sales spreadsheets using Excel pivot tables and VLOOKUP formulas.
- Wrote SQL queries to pull monthly order totals and category breakdowns.
- Prepared summary slide decks for the store operations team.

PROJECTS
Retail Churn Exploration
- Analyzed a public telecom churn dataset using Python and Pandas to identify high-churn contract types.
- Created basic bar charts and summary statistics in a Jupyter Notebook.

Personal Budget Tracker
- Built an Excel dashboard with dynamic formulas, conditional formatting, and monthly expense trends.

CERTIFICATIONS
SQL (Basic) — HackerRank (2024)`,
  },
};

export function createEmptyParsedProfile(): ParsedResumeProfile {
  return {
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
  };
}
