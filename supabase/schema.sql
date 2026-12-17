-- Execute no SQL Editor do Supabase. Revise os papéis e regras antes de produção.
create type public.app_role as enum ('admin', 'teacher', 'student');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role public.app_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  school_year integer,
  created_at timestamptz not null default now()
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  statement text not null,
  alternatives jsonb not null default '[]'::jsonb,
  correct_answer text,
  explanation text,
  subject_id uuid references public.subjects(id) on delete set null,
  source text,
  exam_year integer,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  assessment_type text not null default 'simulado',
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.assessment_questions (
  assessment_id uuid references public.assessments(id) on delete cascade,
  question_id uuid references public.questions(id) on delete cascade,
  position integer not null default 0,
  primary key (assessment_id, question_id)
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score numeric(5,2),
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.olympiads (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  registration_deadline date,
  resource_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.subjects enable row level security;
alter table public.questions enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.attempts enable row level security;
alter table public.olympiads enable row level security;

-- Base segura: usuários autenticados podem consultar dados pedagógicos não sensíveis.
create policy "authenticated read classes" on public.classes for select to authenticated using (true);
create policy "authenticated read subjects" on public.subjects for select to authenticated using (true);
create policy "authenticated read questions" on public.questions for select to authenticated using (true);
create policy "authenticated read assessments" on public.assessments for select to authenticated using (true);
create policy "authenticated read assessment questions" on public.assessment_questions for select to authenticated using (true);
create policy "authenticated read olympiads" on public.olympiads for select to authenticated using (true);
create policy "users read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "students read own attempts" on public.attempts for select to authenticated using (student_id = auth.uid());
create policy "students create own attempts" on public.attempts for insert to authenticated with check (student_id = auth.uid());

-- IMPORTANTE:
-- 1) Não disponibilize correct_answer em consultas de alunos antes do encerramento da avaliação.
-- 2) Crie funções/RPCs seguras para correção no servidor.
-- 3) Restrinja INSERT/UPDATE/DELETE de conteúdo a administradores e professores autorizados.
-- 4) Ajuste políticas conforme turmas e vínculos reais. Não use service_role no navegador.

-- Módulo de provas em PDF (múltipla escolha)
create or replace function public.is_teacher_or_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','teacher')) $$;

create table if not exists public.pdf_exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft','published')),
  pdf_path text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create table if not exists public.pdf_exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.pdf_exams(id) on delete cascade,
  position integer not null,
  statement text not null,
  alternatives jsonb not null check (jsonb_typeof(alternatives) = 'array'),
  unique (exam_id, position)
);
-- Tabela isolada: não criar política SELECT para alunos.
create table if not exists public.pdf_exam_answer_keys (
  exam_id uuid not null references public.pdf_exams(id) on delete cascade,
  question_position integer not null,
  correct_answer text not null check (correct_answer in ('A','B','C','D','E')),
  primary key (exam_id, question_position)
);
create table if not exists public.pdf_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.pdf_exams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null,
  score numeric(5,2) not null,
  correct_count integer not null,
  total_count integer not null,
  submitted_at timestamptz not null default now()
);

alter table public.pdf_exams enable row level security;
alter table public.pdf_exam_questions enable row level security;
alter table public.pdf_exam_answer_keys enable row level security;
alter table public.pdf_exam_attempts enable row level security;

drop policy if exists "read published pdf exams or teacher" on public.pdf_exams;
create policy "read published pdf exams or teacher" on public.pdf_exams for select to authenticated
using (status = 'published' or public.is_teacher_or_admin());
drop policy if exists "teachers create pdf exams" on public.pdf_exams;
create policy "teachers create pdf exams" on public.pdf_exams for insert to authenticated
with check (public.is_teacher_or_admin() and created_by = auth.uid());
drop policy if exists "teachers update pdf exams" on public.pdf_exams;
create policy "teachers update pdf exams" on public.pdf_exams for update to authenticated
using (public.is_teacher_or_admin()) with check (public.is_teacher_or_admin());
drop policy if exists "read published pdf questions or teacher" on public.pdf_exam_questions;
create policy "read published pdf questions or teacher" on public.pdf_exam_questions for select to authenticated
using (exists (select 1 from public.pdf_exams e where e.id = exam_id and (e.status = 'published' or public.is_teacher_or_admin())));
drop policy if exists "teachers manage pdf questions" on public.pdf_exam_questions;
create policy "teachers manage pdf questions" on public.pdf_exam_questions for all to authenticated
using (public.is_teacher_or_admin()) with check (public.is_teacher_or_admin());
-- Professores podem gravar gabaritos; alunos não têm leitura direta dessa tabela.
drop policy if exists "teachers insert pdf answer keys" on public.pdf_exam_answer_keys;
create policy "teachers insert pdf answer keys" on public.pdf_exam_answer_keys for insert to authenticated
with check (public.is_teacher_or_admin());
drop policy if exists "students read own pdf attempts" on public.pdf_exam_attempts;
create policy "students read own pdf attempts" on public.pdf_exam_attempts for select to authenticated
using (student_id = auth.uid() or public.is_teacher_or_admin());

create or replace function public.submit_pdf_exam(p_exam_id uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_total integer;
  v_correct integer;
  v_score numeric(5,2);
  v_attempt_id uuid;
begin
  if auth.uid() is null then raise exception 'Faça login para enviar a prova.'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','teacher')) then
    raise exception 'Somente alunos podem enviar respostas por esta função.';
  end if;
  if not exists (select 1 from public.pdf_exams where id = p_exam_id and status = 'published') then
    raise exception 'Prova não encontrada ou não publicada.';
  end if;
  select count(*) into v_total from public.pdf_exam_questions where exam_id = p_exam_id;
  if v_total = 0 then raise exception 'Esta prova não possui questões.'; end if;
  select count(*) into v_correct
  from public.pdf_exam_questions q
  join public.pdf_exam_answer_keys k on k.exam_id = q.exam_id and k.question_position = q.position
  where q.exam_id = p_exam_id
    and upper(coalesce(p_answers ->> q.id::text, '')) = k.correct_answer;
  v_score := round((v_correct::numeric / v_total::numeric) * 100, 2);
  insert into public.pdf_exam_attempts(exam_id, student_id, answers, score, correct_count, total_count)
  values (p_exam_id, auth.uid(), p_answers, v_score, v_correct, v_total)
  returning id into v_attempt_id;
  return jsonb_build_object('attempt_id', v_attempt_id, 'score', v_score, 'correct_count', v_correct, 'total_count', v_total);
end;
$$;
revoke all on function public.submit_pdf_exam(uuid,jsonb) from public;
grant execute on function public.submit_pdf_exam(uuid,jsonb) to authenticated;

-- Bucket privado para os arquivos originais. Criar também pelo SQL Editor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exam-pdfs', 'exam-pdfs', false, 20971520, array['application/pdf'])
on conflict (id) do nothing;
drop policy if exists "teachers upload exam pdfs" on storage.objects;
create policy "teachers upload exam pdfs" on storage.objects for insert to authenticated
with check (bucket_id = 'exam-pdfs' and public.is_teacher_or_admin() and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "teachers read exam pdfs" on storage.objects;
create policy "teachers read exam pdfs" on storage.objects for select to authenticated
using (bucket_id = 'exam-pdfs' and public.is_teacher_or_admin());


-- Cria perfil básico para novos cadastros do Supabase Auth (papel padrão: aluno).
create or replace function public.handle_new_user_profile()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute procedure public.handle_new_user_profile();
