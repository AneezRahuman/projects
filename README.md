# Careerly — AI-Powered Career Intelligence Platform

Careerly transforms a user's dream career into an actionable, measurable development plan. Rather than showing arbitrary resume scores, Careerly compares actual resume evidence against target-role requirements, clearly distinguishes **Resume Evidence**, **AI Inference**, and **Missing Information**, and builds a structured weekly roadmap with verified learning resources and practical portfolio projects.

---

## Core Product Principle

Every recommendation answers three questions:
1. **What am I missing?**
2. **Why do I need it?**
3. **What exactly should I do next?**

---

## Key Features Built

- **Landing Page (`/`)**: Minimal, editorial SaaS showcase with interactive sample analysis preview, transparent scoring formula overview, and primary CTA *"Build My Career Roadmap"*.
- **Authentication (`/login`, `/signup`)**: Password hashing (`crypto.scryptSync` + `timingSafeEqual`), signed `HttpOnly` session cookies (`SameSite=Lax`), plus a one-click clearly-labeled **Sample Frontend Demo**.
- **3-Step Guided Onboarding (`/onboarding`)**:
  1. Target role selection (7 curated tracks + custom job title support), experience level, industry, country, and timeline.
  2. Drag-and-drop **PDF & DOCX** resume upload with MIME, extension, size (10 MB max), and magic-byte verification, server-side text extraction (`unpdf` + `mammoth`), live preview, replace/remove, or sample resume loader.
  3. Explicit external AI consent gate before running analysis.
- **Full 9-Module Dashboard (`/dashboard/*`)**:
  1. **Overview**: Readiness estimate ring, skill match %, learning progress, top missing skills, next actions, upcoming milestones.
  2. **My Career Analysis**: Live configurable scoring weights, weighted breakdown, 3-column separation (**Resume Evidence / AI Inference / Missing Information**), experience gap analysis, extracted resume profile, and assessment history comparison.
  3. **Skill Gap**: Filterable competency mapping (Possessed / Needs Improvement / Missing Essential / Additional Desirable), explicit vs inferred badges, Current → Target meters, status tracking, and verified official resource links.
  4. **Learning Roadmap**: Weekly sequenced plan tailored to preparation timeline with practical assignments, duration estimates, verified links, and completion toggles.
  5. **Recommended Projects**: Difficulty filters, skills covered, tech stack, expected outcome, and interactive milestone checklists.
  6. **Resume Builder / Improvements**: Action verb upgrades grounded in real resume bullets (zero fabricated metrics), ATS readability checklist, keyword status, and copy buttons.
  7. **AI Career Assistant**: Conversational advisor grounded strictly in the user's actual analysis, gaps, and roadmap with cited references.
  8. **Progress Tracker**: Recharts readiness trajectory line chart, weekly module stacked bar chart, activity feed, and snapshot reanalysis.
  9. **Settings**: Configurable AI provider & explicit consent toggle, JSON analysis export, delete uploaded resume, and permanent data wipe controls.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons, Recharts
- **Backend**: Next.js API Route Handlers, Zod structured validation
- **Resume Processing**: `unpdf` (PDF) & `mammoth` (DOCX) with magic-byte validation
- **Database & Auth**:
  - **Local PostgreSQL / pgAdmin (Active)**: Real relational PostgreSQL persistence via `pg` using `DATABASE_URL` in `.env.local`. Pure PostgreSQL schema (no Supabase dependency) in [`database/migrations/001_local_postgres.sql`](./database/migrations/001_local_postgres.sql) plus auto-init script `npm run db:init`.
  - **Supabase Schema (Optional later)**: Kept ready for future cloud migration in [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
- **AI Engine**: Configurable provider layer (`local-intelligent` | `openai` | `gemini` | `anthropic`) with Zod-validated JSON output, explicit user consent gating, and automatic graceful fallback.

---

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment (optional)**
   ```bash
   cp .env.example .env.local
   ```
   Careerly runs immediately with zero API keys using its grounded local analysis engine. To enable optional external LLM enrichment or Supabase, fill in the server-only keys in `.env.local`.

3. **Run development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Typecheck & Production Build**
   ```bash
   npm run typecheck
   npm run build
   npm start
   ```

---

## Security & Trust Guarantees

- All API keys remain strictly server-side (never exposed via `NEXT_PUBLIC_*`).
- Protected routes enforce session authentication via middleware and API route verification.
- Uploaded resumes are stored privately outside `public/` (or in a private Supabase Storage bucket with folder-scoped RLS policies).
- External AI calls never execute without explicit user consent.
- Readiness scores are clearly labeled as **estimates**, never hiring predictions or guarantees.
- No fake URLs, no fabricated qualifications, and no invented resume metrics.
