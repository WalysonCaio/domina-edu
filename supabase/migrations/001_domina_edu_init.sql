-- DominaEdu — Migration 001 (Schema inicial com RLS desde o dia 1)
create extension if not exists pgcrypto;

-- 1. Perfis de aluno/família
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  student_name text not null default 'Aluna',
  current_grade smallint not null default 4 check (current_grade between 1 and 9),
  target_track text not null default 'cpm_pe_6',
  xp integer not null default 0 check (xp >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_study_date date,
  guardian_pin_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Grade horária da rotina por disciplina
create table if not exists public.routine_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0=Dom ... 6=Sáb
  start_time time not null,
  duration_minutes smallint not null default 25 check (duration_minutes between 5 and 180),
  subject text not null,
  focus_note text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Árvore de habilidades (1º ao 9º ano + CPM-PE)
create table if not exists public.skills (
  id text primary key,
  grade smallint not null check (grade between 1 and 9),
  subject text not null,
  track text not null default 'ef_bncc', -- 'ef_bncc' | 'cpm_pe_6' | 'cpm_pe_1em' | 'catecismo'
  code text not null,
  title text not null,
  summary text not null default '',
  example_html text not null default '',
  unlock_after_skill_id text references public.skills(id),
  mastery_target smallint not null default 80 check (mastery_target between 50 and 100),
  sort_order integer not null default 0
);

-- 4. Progresso por habilidade (SmartScore 0-100 + desbloqueio)
create table if not exists public.skill_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_id text not null references public.skills(id) on delete cascade,
  smart_score smallint not null default 0 check (smart_score between 0 and 100),
  attempts integer not null default 0,
  correct_count integer not null default 0,
  unlocked boolean not null default false,
  last_practiced_at timestamptz,
  primary key (user_id, skill_id)
);

-- 5. Banco de questões estáticas (Português, Humanas, CPM-PE, Catecismo)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  skill_id text not null references public.skills(id) on delete cascade,
  grade smallint not null check (grade between 1 and 9),
  subject text not null,
  difficulty smallint not null default 1 check (difficulty between 1 and 3),
  exam_board text not null default 'DominaEdu', -- 'IAUPE-CPM' | 'BNCC' | 'Catecismo'
  stem text not null,
  options jsonb not null, -- array de 4 ou 5 strings
  correct_index smallint not null check (correct_index between 0 and 4),
  explanation text not null,
  hint text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. Sessões da Arena da Tabuada (Cálculo Rápido)
create table if not exists public.tabuada_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  operation text not null check (operation in ('add', 'sub', 'mul', 'div', 'mix')),
  table_number smallint not null check (table_number between 0 and 12),
  total_questions smallint not null,
  correct_count smallint not null,
  elapsed_seconds integer not null,
  passed_goal boolean not null default false,
  xp_earned integer not null default 0,
  created_at timestamptz not null default now()
);

-- 7. Simulados oficiais (CPM-PE 6º ano / 1º EM)
create table if not exists public.simulado_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track text not null default 'cpm_pe_6',
  pt_score numeric(4,2) not null,
  mat_score numeric(4,2) not null,
  mei numeric(4,2) not null,
  eliminated_by_cutoff boolean not null default false,
  elapsed_seconds integer not null,
  answers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 8. Ensino Religioso — Compêndio do Catecismo da Igreja Católica
create table if not exists public.catechism_lessons (
  id text primary key,
  part_title text not null,
  compendium_number integer,
  question_title text not null,
  official_summary text not null,
  kid_explanation text not null,
  prayer_tip text not null default '',
  quiz_stem text not null,
  quiz_options jsonb not null,
  quiz_correct_index smallint not null check (quiz_correct_index between 0 and 3),
  sort_order integer not null default 0
);

-- 9. Biblioteca Interna (Livros e HQs gratuitos / domínio público)
create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade, -- null = acervo global
  title text not null,
  author text not null default 'Domínio Público',
  item_type text not null check (item_type in ('livro', 'hq', 'fabula', 'apostila')),
  grade_min smallint not null default 1 check (grade_min between 1 and 9),
  grade_max smallint not null default 9 check (grade_max between 1 and 9),
  source_name text not null default 'Domínio Público',
  source_url text not null default '',
  storage_path text, -- caminho no bucket library-files
  inline_pages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 10. Vídeos curados do YouTube (reprodutor interno sem distrações)
create table if not exists public.video_lessons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade, -- null = curadoria global
  youtube_id text not null,
  title text not null,
  subject text not null,
  grade smallint not null default 4 check (grade between 1 and 9),
  skill_id text references public.skills(id) on delete set null,
  duration_label text not null default '',
  created_at timestamptz not null default now()
);

-- 11. Registro de estudo diário (cronômetro + heatmap + ledger de XP)
create table if not exists public.study_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  study_date date not null default current_date,
  subject text not null,
  minutes_studied integer not null default 0 check (minutes_studied >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  event_id text,
  created_at timestamptz not null default now(),
  unique (user_id, event_id)
);

-- =========================================================
-- ROW LEVEL SECURITY (RLS) — Seguro desde a primeira tabela
-- =========================================================
alter table public.profiles enable row level security;
alter table public.routine_blocks enable row level security;
alter table public.skills enable row level security;
alter table public.skill_progress enable row level security;
alter table public.questions enable row level security;
alter table public.tabuada_sessions enable row level security;
alter table public.simulado_attempts enable row level security;
alter table public.catechism_lessons enable row level security;
alter table public.library_items enable row level security;
alter table public.video_lessons enable row level security;
alter table public.study_logs enable row level security;

-- Catálogos públicos somente leitura para usuários autenticados
create policy "skills_read_auth" on public.skills for select to authenticated using (true);
create policy "questions_read_auth" on public.questions for select to authenticated using (active = true);
create policy "catechism_read_auth" on public.catechism_lessons for select to authenticated using (true);

-- Dados privados isolados por auth.uid()
create policy "profiles_own" on public.profiles for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "routine_own" on public.routine_blocks for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "skill_progress_own" on public.skill_progress for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tabuada_own" on public.tabuada_sessions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "simulado_own" on public.simulado_attempts for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "study_logs_own" on public.study_logs for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Biblioteca e Vídeos: lê globais (owner_id is null) + os do próprio usuário; só edita os próprios
create policy "library_read" on public.library_items for select to authenticated using (owner_id is null or owner_id = auth.uid());
create policy "library_write_own" on public.library_items for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "videos_read" on public.video_lessons for select to authenticated using (owner_id is null or owner_id = auth.uid());
create policy "videos_write_own" on public.video_lessons for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
