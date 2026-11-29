-- DominaEdu — Migration 002: Perfis da Família (Responsável ↔ Alunos) + Sincronização na Nuvem
-- Compatível com a Migration 001 já aplicada.

alter table public.profiles
  add column if not exists guardian_name text not null default 'Responsável',
  add column if not exists guardian_pin text not null default '1234';

create table if not exists public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  guardian_id uuid not null references auth.users(id) on delete cascade,
  student_name text not null,
  avatar text not null default '🎒',
  current_grade smallint not null default 4 check (current_grade between 1 and 9),
  unlocked_max_grade smallint not null default 5 check (unlocked_max_grade between 1 and 9),
  target_track text not null default 'cpm_pe_6',
  xp integer not null default 0 check (xp >= 0),
  streak_days integer not null default 1 check (streak_days >= 0),
  study_seconds_today integer not null default 0 check (study_seconds_today >= 0),
  state_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_student_profiles_guardian
  on public.student_profiles (guardian_id, created_at);

-- Trigger de updated_at seguro
create or replace function public.set_domina_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_student_profiles_updated_at on public.student_profiles;
create trigger trg_student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function public.set_domina_updated_at();

-- RLS estrito: cada responsável só acessa e gerencia os perfis dos próprios alunos
alter table public.student_profiles enable row level security;

drop policy if exists "student_profiles_guardian_own" on public.student_profiles;
create policy "student_profiles_guardian_own"
  on public.student_profiles
  for all
  to authenticated
  using (auth.uid() = guardian_id)
  with check (auth.uid() = guardian_id);
