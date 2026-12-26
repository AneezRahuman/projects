-- =============================================================================
-- CAREERLY — LOCAL POSTGRESQL SCHEMA (pgAdmin / PostgreSQL 14–19+)
-- Standalone relational schema (no Supabase auth.users / storage dependencies).
-- Create a database named `careerly` in pgAdmin, open Query Tool, and run this script.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  ai_consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  ai_consent_at TIMESTAMPTZ,
  preferred_ai_provider TEXT NOT NULL DEFAULT 'local-intelligent'
    CHECK (preferred_ai_provider IN ('local-intelligent', 'openai', 'gemini', 'anthropic')),
  scoring_weights JSONB NOT NULL DEFAULT '{
    "skill_coverage": 0.40,
    "practical_experience": 0.25,
    "relevant_projects": 0.20,
    "education_qualifications": 0.08,
    "role_specific_requirements": 0.07
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. CAREER GOALS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS career_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_role TEXT NOT NULL,
  experience_level TEXT NOT NULL DEFAULT 'entry'
    CHECK (experience_level IN ('student', 'fresh_graduate', 'entry', 'mid', 'senior', 'career_switcher')),
  preferred_industry TEXT,
  target_country TEXT,
  preparation_timeline TEXT NOT NULL DEFAULT '12_weeks',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_career_goals_user_id ON career_goals(user_id);

-- -----------------------------------------------------------------------------
-- 3. RESUMES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'docx', 'sample')),
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  file_path TEXT NOT NULL,
  extracted_text TEXT NOT NULL,
  parsed_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_resumes_uploaded_at ON resumes(uploaded_at DESC);

-- -----------------------------------------------------------------------------
-- 4. CAREER ANALYSES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS career_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES resumes(id) ON DELETE SET NULL,
  target_role TEXT NOT NULL,
  experience_level TEXT NOT NULL DEFAULT 'entry',
  readiness_score INTEGER NOT NULL CHECK (readiness_score >= 0 AND readiness_score <= 100),
  skill_match_score INTEGER NOT NULL CHECK (skill_match_score >= 0 AND skill_match_score <= 100),
  analysis_provider TEXT NOT NULL DEFAULT 'local-intelligent',
  ai_consent_verified BOOLEAN NOT NULL DEFAULT FALSE,
  analysis_result JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_career_analyses_user_id ON career_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_career_analyses_created_at ON career_analyses(created_at DESC);

-- -----------------------------------------------------------------------------
-- 5. SKILLS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS skills (
  id TEXT NOT NULL,
  analysis_id UUID NOT NULL REFERENCES career_analyses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('possessed', 'needs_improvement', 'missing_essential', 'desirable')),
  skill_type TEXT NOT NULL DEFAULT 'technical' CHECK (skill_type IN ('technical', 'soft', 'tool', 'domain')),
  evidence_source TEXT NOT NULL DEFAULT 'missing' CHECK (evidence_source IN ('explicit', 'inferred', 'missing')),
  evidence_excerpt TEXT,
  current_level INTEGER NOT NULL DEFAULT 0 CHECK (current_level >= 0 AND current_level <= 100),
  required_level INTEGER NOT NULL DEFAULT 70 CHECK (required_level >= 0 AND required_level <= 100),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'learning', 'completed')),
  why_it_matters TEXT,
  what_to_do_next TEXT,
  estimated_hours INTEGER NOT NULL DEFAULT 8,
  resources JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (analysis_id, id)
);

CREATE INDEX IF NOT EXISTS idx_skills_user_id ON skills(user_id);
CREATE INDEX IF NOT EXISTS idx_skills_status ON skills(status);

-- -----------------------------------------------------------------------------
-- 6. LEARNING ROADMAPS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS learning_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL UNIQUE REFERENCES career_analyses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  roadmap_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_roadmaps_user_id ON learning_roadmaps(user_id);

-- -----------------------------------------------------------------------------
-- 7. PROJECTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS projects (
  id TEXT NOT NULL,
  analysis_id UUID NOT NULL REFERENCES career_analyses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  skills_covered TEXT[] NOT NULL DEFAULT '{}',
  technologies TEXT[] NOT NULL DEFAULT '{}',
  expected_outcome TEXT,
  why_it_matters TEXT,
  what_to_do_next TEXT,
  estimated_hours INTEGER NOT NULL DEFAULT 16,
  milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (analysis_id, id)
);

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);

-- -----------------------------------------------------------------------------
-- 8. PROGRESS LOG
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  skill_id TEXT,
  project_id TEXT,
  item_name TEXT NOT NULL,
  completion_status TEXT NOT NULL
    CHECK (completion_status IN ('not_started', 'learning', 'in_progress', 'completed')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_progress_user_id ON progress(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_updated_at ON progress(updated_at DESC);

-- -----------------------------------------------------------------------------
-- 9. AI ASSISTANT MESSAGES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assistant_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  "references" JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_user_id ON assistant_messages(user_id);

-- -----------------------------------------------------------------------------
-- UPDATED_AT TRIGGERS
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_career_goals_updated_at ON career_goals;
CREATE TRIGGER trg_career_goals_updated_at
  BEFORE UPDATE ON career_goals FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_skills_updated_at ON skills;
CREATE TRIGGER trg_skills_updated_at
  BEFORE UPDATE ON skills FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_learning_roadmaps_updated_at ON learning_roadmaps;
CREATE TRIGGER trg_learning_roadmaps_updated_at
  BEFORE UPDATE ON learning_roadmaps FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION set_updated_at();
