-- Careerly: AI-Powered Career Intelligence Platform
-- Initial PostgreSQL / Supabase Migration
-- Enforces Row-Level Security (RLS), private resume storage, foreign keys, and indexes.

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. PROFILES
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  ai_consent_given boolean not null default false,
  ai_consent_at timestamptz,
  preferred_ai_provider text not null default 'local-intelligent'
    check (preferred_ai_provider in ('local-intelligent', 'openai', 'gemini', 'anthropic')),
  scoring_weights jsonb not null default '{
    "skill_coverage": 0.40,
    "practical_experience": 0.25,
    "relevant_projects": 0.20,
    "education_qualifications": 0.08,
    "role_specific_requirements": 0.07
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- =============================================================================
-- 2. CAREER GOALS
-- =============================================================================
create table if not exists public.career_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_role text not null,
  experience_level text not null default 'entry'
    check (experience_level in ('student', 'fresh_graduate', 'entry', 'mid', 'senior', 'career_switcher')),
  preferred_industry text,
  target_country text,
  preparation_timeline text not null default '12_weeks',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_career_goals_user_id on public.career_goals(user_id);

alter table public.career_goals enable row level security;

create policy "Users can manage own career goals"
  on public.career_goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 3. RESUMES
-- =============================================================================
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  file_type text not null check (file_type in ('pdf', 'docx', 'sample')),
  file_size_bytes integer not null default 0,
  file_path text not null,
  extracted_text text not null,
  parsed_profile jsonb not null default '{}'::jsonb,
  is_sample boolean not null default false,
  uploaded_at timestamptz not null default now()
);

create index if not exists idx_resumes_user_id on public.resumes(user_id);
create index if not exists idx_resumes_uploaded_at on public.resumes(uploaded_at desc);

alter table public.resumes enable row level security;

create policy "Users can manage own resumes"
  on public.resumes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 4. CAREER ANALYSES
-- =============================================================================
create table if not exists public.career_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  career_goal_id uuid references public.career_goals(id) on delete set null,
  target_role text not null,
  experience_level text not null default 'entry',
  readiness_score integer not null check (readiness_score >= 0 and readiness_score <= 100),
  skill_match_score integer not null check (skill_match_score >= 0 and skill_match_score <= 100),
  score_breakdown jsonb not null default '{}'::jsonb,
  scoring_weights_used jsonb not null default '{}'::jsonb,
  analysis_provider text not null default 'local-intelligent',
  ai_consent_verified boolean not null default false,
  analysis_result jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_career_analyses_user_id on public.career_analyses(user_id);
create index if not exists idx_career_analyses_created_at on public.career_analyses(created_at desc);

alter table public.career_analyses enable row level security;

create policy "Users can manage own career analyses"
  on public.career_analyses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 5. SKILLS
-- =============================================================================
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.career_analyses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_name text not null,
  category text not null check (category in ('possessed', 'needs_improvement', 'missing_essential', 'desirable')),
  skill_type text not null default 'technical' check (skill_type in ('technical', 'soft', 'tool', 'domain')),
  evidence_source text not null default 'missing' check (evidence_source in ('explicit', 'inferred', 'missing')),
  evidence_excerpt text,
  current_level integer not null default 0 check (current_level >= 0 and current_level <= 100),
  required_level integer not null default 70 check (required_level >= 0 and required_level <= 100),
  priority text not null default 'medium' check (priority in ('critical', 'high', 'medium', 'low')),
  status text not null default 'not_started' check (status in ('not_started', 'learning', 'completed')),
  why_it_matters text,
  what_to_do_next text,
  estimated_hours integer not null default 8,
  resources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_skills_analysis_id on public.skills(analysis_id);
create index if not exists idx_skills_user_id on public.skills(user_id);
create index if not exists idx_skills_status on public.skills(status);

alter table public.skills enable row level security;

create policy "Users can manage own skills"
  on public.skills for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 6. LEARNING ROADMAPS
-- =============================================================================
create table if not exists public.learning_roadmaps (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.career_analyses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  roadmap_data jsonb not null default '[]'::jsonb,
  total_weeks integer not null default 12,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_learning_roadmaps_analysis_id on public.learning_roadmaps(analysis_id);
create index if not exists idx_learning_roadmaps_user_id on public.learning_roadmaps(user_id);

alter table public.learning_roadmaps enable row level security;

create policy "Users can manage own learning roadmaps"
  on public.learning_roadmaps for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 7. PROJECTS
-- =============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.career_analyses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  skills_covered text[] not null default '{}',
  technologies text[] not null default '{}',
  expected_outcome text,
  milestones jsonb not null default '[]'::jsonb,
  why_it_matters text,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_analysis_id on public.projects(analysis_id);
create index if not exists idx_projects_user_id on public.projects(user_id);

alter table public.projects enable row level security;

create policy "Users can manage own projects"
  on public.projects for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- 8. PROGRESS
-- =============================================================================
create table if not exists public.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid references public.skills(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  completion_status text not null check (completion_status in ('not_started', 'learning', 'in_progress', 'completed')),
  notes text,
  updated_at timestamptz not null default now(),
  constraint progress_target_check check (skill_id is not null or project_id is not null)
);

create index if not exists idx_progress_user_id on public.progress(user_id);
create index if not exists idx_progress_skill_id on public.progress(skill_id);
create index if not exists idx_progress_project_id on public.progress(project_id);

alter table public.progress enable row level security;

create policy "Users can manage own progress"
  on public.progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- UPDATED_AT TRIGGER HELPER
-- =============================================================================
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create trigger set_career_goals_updated_at
  before update on public.career_goals
  for each row execute function public.handle_updated_at();

create trigger set_skills_updated_at
  before update on public.skills
  for each row execute function public.handle_updated_at();

create trigger set_learning_roadmaps_updated_at
  before update on public.learning_roadmaps
  for each row execute function public.handle_updated_at();

create trigger set_projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

create trigger set_progress_updated_at
  before update on public.progress
  for each row execute function public.handle_updated_at();

-- =============================================================================
-- PRIVATE STORAGE BUCKET FOR RESUMES
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

create policy "Users can upload own resumes to storage"
  on storage.objects for insert
  with check (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can read own resumes from storage"
  on storage.objects for select
  using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own resumes from storage"
  on storage.objects for delete
  using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
