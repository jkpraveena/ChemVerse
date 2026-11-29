-- ChemVerse PostgreSQL + Supabase Row Level Security Schema
-- Supports Tamil Nadu State Board (Samacheer Kalvi) Class 11 & 12 Chemistry

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('student', 'teacher', 'admin');
CREATE TYPE question_type AS ENUM ('mcq', 'numerical', 'assertion-reason', 'short-answer', 'long-answer');
CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard');
CREATE TYPE content_status AS ENUM ('complete', 'outline');

-- 1. Profiles & Roles
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'student',
  preferred_locale TEXT NOT NULL DEFAULT 'en' CHECK (preferred_locale IN ('en', 'ta')),
  school_name TEXT,
  class_level SMALLINT CHECK (class_level IN (11, 12)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Classes & Memberships
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  class_level SMALLINT NOT NULL CHECK (class_level IN (11, 12)),
  academic_year TEXT NOT NULL DEFAULT '2025-2026',
  join_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE class_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (class_id, student_id)
);

-- 3. Curriculum Versions, Chapters & Topics
CREATE TABLE curriculum_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  textbook_edition TEXT NOT NULL,
  source_citation TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE chapters (
  id TEXT PRIMARY KEY,
  curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE CASCADE,
  class_level SMALLINT NOT NULL CHECK (class_level IN (11, 12)),
  volume SMALLINT NOT NULL CHECK (volume IN (1, 2)),
  unit_number SMALLINT NOT NULL,
  title_en TEXT NOT NULL,
  title_ta TEXT NOT NULL,
  tamil_verified BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  content_status content_status NOT NULL DEFAULT 'outline',
  summary_en TEXT,
  summary_ta TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL,
  title_en TEXT NOT NULL,
  title_ta TEXT NOT NULL,
  tamil_verified BOOLEAN NOT NULL DEFAULT FALSE
);

-- 4. Bilingual Translations & Verification Queue
CREATE TABLE translations (
  key TEXT PRIMARY KEY,
  text_en TEXT NOT NULL,
  text_ta TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ
);

-- 5. Questions & Protected Answer Keys
CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  class_level SMALLINT NOT NULL CHECK (class_level IN (11, 12)),
  type question_type NOT NULL,
  difficulty difficulty_level NOT NULL DEFAULT 'medium',
  marks SMALLINT NOT NULL DEFAULT 1,
  prompt_en TEXT NOT NULL,
  prompt_ta TEXT NOT NULL,
  tamil_verified BOOLEAN NOT NULL DEFAULT FALSE,
  options_en JSONB,
  options_ta JSONB,
  ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
  teacher_reviewed BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Separate table for answer keys so students NEVER have SELECT access via RLS!
CREATE TABLE question_answer_keys (
  question_id TEXT PRIMARY KEY REFERENCES questions(id) ON DELETE CASCADE,
  correct_answer TEXT NOT NULL,
  numeric_tolerance DOUBLE PRECISION,
  explanation_en TEXT NOT NULL,
  explanation_ta TEXT NOT NULL
);

-- 6. Assignments & Submissions
CREATE TABLE assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_at TIMESTAMPTZ,
  question_ids JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  score NUMERIC(6,2) NOT NULL DEFAULT 0,
  max_score NUMERIC(6,2) NOT NULL DEFAULT 0,
  teacher_feedback TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assignment_id, student_id)
);

-- 7. Student Progress & Virtual Lab Sessions
CREATE TABLE student_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  attempts INTEGER NOT NULL DEFAULT 0,
  best_score_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, chapter_id)
);

CREATE TABLE experiment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  experiment_type TEXT NOT NULL,
  title TEXT NOT NULL,
  parameters JSONB NOT NULL,
  observations TEXT NOT NULL,
  results JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Scientific Reference Provenance
CREATE TABLE reference_sources (
  id TEXT PRIMARY KEY,
  dataset_name TEXT NOT NULL,
  authority TEXT NOT NULL,
  citation TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_memberships_student ON class_memberships(student_id);
CREATE INDEX idx_chapters_class_unit ON chapters(class_level, unit_number);
CREATE INDEX idx_questions_chapter ON questions(chapter_id);
CREATE INDEX idx_submissions_assignment ON submissions(assignment_id);
CREATE INDEX idx_experiment_sessions_user ON experiment_sessions(user_id);

-- Enable Row Level Security on EVERY exposed table
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE curriculum_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_answer_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reference_sources ENABLE ROW LEVEL SECURITY;

-- Helper function for role checks
CREATE OR REPLACE FUNCTION current_user_role() RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Policies
CREATE POLICY "Users read own profile; teachers/admins read class rosters" ON profiles
  FOR SELECT USING (id = auth.uid() OR current_user_role() IN ('teacher', 'admin'));
CREATE POLICY "Users update own profile" ON profiles
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY "Published curriculum readable by all authenticated" ON curriculum_versions
  FOR SELECT USING (is_active = TRUE OR current_user_role() = 'admin');
CREATE POLICY "Admins manage curriculum versions" ON curriculum_versions
  FOR ALL USING (current_user_role() = 'admin');

CREATE POLICY "Published chapters readable by all" ON chapters
  FOR SELECT USING (published = TRUE OR current_user_role() IN ('teacher', 'admin'));
CREATE POLICY "Admins manage chapters" ON chapters
  FOR ALL USING (current_user_role() = 'admin');

CREATE POLICY "Topics readable" ON topics FOR SELECT USING (TRUE);
CREATE POLICY "Translations readable" ON translations FOR SELECT USING (TRUE);
CREATE POLICY "Teachers/Admins manage translations" ON translations
  FOR ALL USING (current_user_role() IN ('teacher', 'admin'));

CREATE POLICY "Reviewed questions readable" ON questions
  FOR SELECT USING (teacher_reviewed = TRUE OR current_user_role() IN ('teacher', 'admin'));
CREATE POLICY "Teachers/Admins manage questions" ON questions
  FOR ALL USING (current_user_role() IN ('teacher', 'admin'));

-- CRITICAL: Students NEVER read answer keys directly!
CREATE POLICY "Only teachers and admins read answer keys" ON question_answer_keys
  FOR SELECT USING (current_user_role() IN ('teacher', 'admin'));

CREATE POLICY "Teachers manage own classes" ON classes
  FOR ALL USING (teacher_id = auth.uid() OR current_user_role() = 'admin');
CREATE POLICY "Students read joined classes" ON classes
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM class_memberships m WHERE m.class_id = classes.id AND m.student_id = auth.uid()
  ));

CREATE POLICY "Students manage own membership; teachers view class roster" ON class_memberships
  FOR SELECT USING (
    student_id = auth.uid() OR
    EXISTS (SELECT 1 FROM classes c WHERE c.id = class_memberships.class_id AND c.teacher_id = auth.uid())
  );
CREATE POLICY "Students join classes" ON class_memberships
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY "Class members view assignments" ON assignments
  FOR SELECT USING (
    teacher_id = auth.uid() OR
    EXISTS (SELECT 1 FROM class_memberships m WHERE m.class_id = assignments.class_id AND m.student_id = auth.uid())
  );
CREATE POLICY "Teachers create assignments" ON assignments
  FOR ALL USING (teacher_id = auth.uid() OR current_user_role() = 'admin');

CREATE POLICY "Students see only own submissions; teachers see class submissions" ON submissions
  FOR SELECT USING (
    student_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM assignments a WHERE a.id = submissions.assignment_id AND a.teacher_id = auth.uid()
    )
  );
CREATE POLICY "Students insert own submissions" ON submissions
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY "Users manage own progress & lab notes" ON student_progress
  FOR ALL USING (student_id = auth.uid() OR current_user_role() IN ('teacher', 'admin'));
CREATE POLICY "Users manage own experiment sessions" ON experiment_sessions
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Reference sources readable" ON reference_sources FOR SELECT USING (TRUE);
