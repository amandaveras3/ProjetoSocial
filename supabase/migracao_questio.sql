BEGIN;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public' AND t.typname='app_role') THEN
  CREATE TYPE public.app_role AS ENUM ('admin','teacher','student');
 END IF;
END $$;
-- Migração incremental para a versão operacional. Execute UMA vez no SQL Editor.
-- Não recria app_role, não apaga dados e corrige perfis ausentes.
create extension if not exists pgcrypto;

-- Perfil: compatível com o schema existente.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role public.app_role not null default 'student',
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists role public.app_role not null default 'student';

-- Completa perfis antigos sem alterar os papéis existentes.
insert into public.profiles(id, full_name, role)
select u.id, coalesce(u.raw_user_meta_data->>'full_name',''), 'student'::public.app_role
from auth.users u left join public.profiles p on p.id=u.id where p.id is null
on conflict(id) do nothing;

create or replace function public.handle_new_user_profile()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 insert into public.profiles(id,full_name,role)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),'student')
 on conflict(id) do nothing;
 return new;
end $$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users for each row execute function public.handle_new_user_profile();

create or replace function public.has_role(allowed public.app_role[])
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role=any(allowed)) $$;
create or replace function public.is_teacher_or_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select public.has_role(array['admin','teacher']::public.app_role[]) $$;
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select public.has_role(array['admin']::public.app_role[]) $$;

create table if not exists public.classes(
 id uuid primary key default gen_random_uuid(), name text not null, school_year integer,
 is_demo boolean not null default false, created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
alter table public.classes add column if not exists is_demo boolean not null default false;
alter table public.classes add column if not exists created_by uuid references public.profiles(id);
create table if not exists public.class_members(
 class_id uuid not null references public.classes(id) on delete cascade,
 student_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(class_id,student_id)
);
create table if not exists public.class_teachers(
 class_id uuid not null references public.classes(id) on delete cascade,
 teacher_id uuid not null references public.profiles(id) on delete cascade,
 primary key(class_id,teacher_id)
);

create table if not exists public.subjects(id uuid primary key default gen_random_uuid(),name text not null unique,created_at timestamptz not null default now());
create table if not exists public.questions(
 id uuid primary key default gen_random_uuid(), statement text not null, alternatives jsonb not null default '[]'::jsonb,
 correct_answer text, explanation text, subject_id uuid references public.subjects(id) on delete set null,
 source text, exam_year integer, created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table if not exists public.assessments(
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 assessment_type text not null default 'simulado', status text not null default 'published',
 starts_at timestamptz, ends_at timestamptz, created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
alter table public.assessments add column if not exists status text not null default 'published';
create table if not exists public.assessment_questions(
 assessment_id uuid references public.assessments(id) on delete cascade,
 question_id uuid references public.questions(id) on delete cascade, position integer not null default 0,
 primary key(assessment_id,question_id)
);
create table if not exists public.attempts(
 id uuid primary key default gen_random_uuid(), assessment_id uuid not null references public.assessments(id) on delete cascade,
 student_id uuid not null references public.profiles(id) on delete cascade, answers jsonb not null default '{}'::jsonb,
 score numeric(5,2), submitted_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.olympiads(
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 registration_deadline date, resource_url text, created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
alter table public.olympiads add column if not exists created_by uuid references public.profiles(id);

create table if not exists public.pdf_exams(
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 status text not null default 'draft' check(status in('draft','published')),
 pdf_path text, created_by uuid not null references public.profiles(id), created_at timestamptz not null default now()
);
create table if not exists public.pdf_exam_questions(
 id uuid primary key default gen_random_uuid(), exam_id uuid not null references public.pdf_exams(id) on delete cascade,
 position integer not null, statement text not null, alternatives jsonb not null check(jsonb_typeof(alternatives)='array'), unique(exam_id,position)
);
create table if not exists public.pdf_exam_answer_keys(
 exam_id uuid not null references public.pdf_exams(id) on delete cascade, question_position integer not null,
 correct_answer text not null check(correct_answer in('A','B','C','D','E')), primary key(exam_id,question_position)
);
create table if not exists public.pdf_exam_attempts(
 id uuid primary key default gen_random_uuid(), exam_id uuid not null references public.pdf_exams(id) on delete cascade,
 student_id uuid not null references public.profiles(id) on delete cascade, answers jsonb not null,
 score numeric(5,2) not null, correct_count integer not null, total_count integer not null, submitted_at timestamptz not null default now()
);

-- Corrige vínculo legado de tentativas sem excluir registros.
DO $$
DECLARE r record; a smallint; target_ok boolean;
BEGIN
 SELECT attnum INTO a FROM pg_attribute WHERE attrelid='public.pdf_exam_attempts'::regclass AND attname='student_id';
 SELECT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.pdf_exam_attempts'::regclass AND contype='f' AND conkey=ARRAY[a] AND confrelid='public.profiles'::regclass) INTO target_ok;
 IF EXISTS(SELECT 1 FROM public.pdf_exam_attempts t LEFT JOIN public.profiles p ON p.id=t.student_id WHERE p.id IS NULL) THEN
  RAISE EXCEPTION 'Tentativas antigas têm student_id sem perfil correspondente. Faça backup e corrija os vínculos antes de migrar.';
 END IF;
 FOR r IN SELECT conname FROM pg_constraint WHERE conrelid='public.pdf_exam_attempts'::regclass AND contype='f' AND conkey=ARRAY[a] AND confrelid<>'public.profiles'::regclass LOOP
  EXECUTE format('ALTER TABLE public.pdf_exam_attempts DROP CONSTRAINT %I',r.conname);
 END LOOP;
 IF NOT target_ok THEN
  ALTER TABLE public.pdf_exam_attempts ADD CONSTRAINT questio_attempt_student_profile_fk FOREIGN KEY(student_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
 END IF;
END $$;

-- Corrige FK: garante perfil com o mesmo UUID de auth.uid() antes de gravar a tentativa.
create or replace function public.submit_pdf_exam(p_exam_id uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path=public,auth
as $$
declare v_total integer; v_correct integer; v_score numeric(5,2); v_attempt_id uuid; v_role public.app_role;
begin
 if auth.uid() is null then raise exception 'Faça login para enviar a prova.'; end if;
 insert into public.profiles(id,full_name,role)
 select u.id,coalesce(u.raw_user_meta_data->>'full_name',''),'student'::public.app_role
 from auth.users u where u.id=auth.uid() on conflict(id) do nothing;
 select role into v_role from public.profiles where id=auth.uid();
 if v_role in('admin','teacher') then raise exception 'Somente alunos podem enviar respostas.'; end if;
 if not exists(select 1 from public.pdf_exams where id=p_exam_id and status='published') then raise exception 'Prova não encontrada ou não publicada.'; end if;
 select count(*) into v_total from public.pdf_exam_questions where exam_id=p_exam_id;
 if v_total=0 then raise exception 'Esta prova não possui questões.'; end if;
 select count(*) into v_correct from public.pdf_exam_questions q join public.pdf_exam_answer_keys k on k.exam_id=q.exam_id and k.question_position=q.position
 where q.exam_id=p_exam_id and upper(coalesce(p_answers->>q.id::text,''))=k.correct_answer;
 v_score:=round((v_correct::numeric/v_total::numeric)*100,2);
 insert into public.pdf_exam_attempts(exam_id,student_id,answers,score,correct_count,total_count)
 values(p_exam_id,auth.uid(),coalesce(p_answers,'{}'::jsonb),v_score,v_correct,v_total) returning id into v_attempt_id;
 return jsonb_build_object('attempt_id',v_attempt_id,'score',v_score,'correct_count',v_correct,'total_count',v_total);
end $$;
revoke all on function public.submit_pdf_exam(uuid,jsonb) from public;
grant execute on function public.submit_pdf_exam(uuid,jsonb) to authenticated;

-- RLS: remove políticas antigas permissivas e instala regras por papel.
do $$ declare t text; p record; begin
 for t in select unnest(array['profiles','classes','class_members','class_teachers','subjects','questions','assessments','assessment_questions','attempts','olympiads','pdf_exams','pdf_exam_questions','pdf_exam_answer_keys','pdf_exam_attempts']) loop
  execute format('alter table public.%I enable row level security',t);
  for p in select policyname from pg_policies where schemaname='public' and tablename=t loop execute format('drop policy %I on public.%I',p.policyname,t); end loop;
 end loop;
end $$;
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.is_teacher_or_admin());
create policy profiles_update_self on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy profiles_admin_update on public.profiles for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy classes_read on public.classes for select to authenticated using(true);
create policy classes_admin_manage on public.classes for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy class_members_read on public.class_members for select to authenticated using(student_id=auth.uid() or public.is_teacher_or_admin());
create policy class_members_admin_manage on public.class_members for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy class_teachers_read on public.class_teachers for select to authenticated using(teacher_id=auth.uid() or public.is_admin());
create policy class_teachers_admin_manage on public.class_teachers for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy subjects_read on public.subjects for select to authenticated using(true);
create policy subjects_staff_manage on public.subjects for all to authenticated using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());
create policy questions_read on public.questions for select to authenticated using(public.is_teacher_or_admin());
create policy questions_staff_manage on public.questions for all to authenticated using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());
create policy assessments_read on public.assessments for select to authenticated using(status='published' or public.is_teacher_or_admin());
create policy assessments_staff_manage on public.assessments for all to authenticated using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());
create policy assessment_questions_read on public.assessment_questions for select to authenticated using(exists(select 1 from public.assessments a where a.id=assessment_id and (a.status='published' or public.is_teacher_or_admin())));
create policy assessment_questions_staff_manage on public.assessment_questions for all to authenticated using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());
create policy attempts_read_own_or_staff on public.attempts for select to authenticated using(student_id=auth.uid() or public.is_teacher_or_admin());
-- Notas devem ser gravadas exclusivamente pela correção do servidor.
create policy olympiads_read on public.olympiads for select to authenticated using(true);
create policy olympiads_staff_manage on public.olympiads for all to authenticated using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());
create policy pdf_exams_read on public.pdf_exams for select to authenticated using(status='published' or public.is_teacher_or_admin());
create policy pdf_exams_staff_manage on public.pdf_exams for all to authenticated using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());
create policy pdf_questions_read on public.pdf_exam_questions for select to authenticated using(exists(select 1 from public.pdf_exams e where e.id=exam_id and (e.status='published' or public.is_teacher_or_admin())));
create policy pdf_questions_staff_manage on public.pdf_exam_questions for all to authenticated using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());
create policy pdf_keys_staff_manage on public.pdf_exam_answer_keys for all to authenticated using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());
create policy pdf_attempts_read on public.pdf_exam_attempts for select to authenticated using(student_id=auth.uid() or public.is_teacher_or_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('exam-pdfs','exam-pdfs',false,31457280,array['application/pdf']) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists exam_pdf_storage_insert on storage.objects;
drop policy if exists exam_pdf_storage_read on storage.objects;
drop policy if exists exam_pdf_storage_update on storage.objects;
drop policy if exists exam_pdf_storage_delete on storage.objects;
create policy exam_pdf_storage_insert on storage.objects for insert to authenticated with check(bucket_id='exam-pdfs' and public.is_teacher_or_admin());
create policy exam_pdf_storage_read on storage.objects for select to authenticated using(bucket_id='exam-pdfs' and public.is_teacher_or_admin());
create policy exam_pdf_storage_update on storage.objects for update to authenticated using(bucket_id='exam-pdfs' and public.is_teacher_or_admin()) with check(bucket_id='exam-pdfs' and public.is_teacher_or_admin());
create policy exam_pdf_storage_delete on storage.objects for delete to authenticated using(bucket_id='exam-pdfs' and public.is_teacher_or_admin());

-- Turma fictícia, editável somente pelo administrador e explicitamente marcada como demonstração.
insert into public.classes(name,school_year,is_demo)
select 'Turma de Demonstração — 3º Ano',2026,true
where not exists(select 1 from public.classes where is_demo=true);


-- Impede que um usuário promova a si mesmo alterando o próprio perfil.
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
   raise exception 'Somente um administrador pode alterar o papel de usuário.';
 end if;
 return new;
end $$;
drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger before update on public.profiles
for each row execute function public.protect_profile_role();

-- Dados acadêmicos demonstrativos: exclusivamente a própria conta.
create table if not exists public.questio_academic_demo (
 user_id uuid primary key references auth.users(id) on delete cascade,
 payload jsonb not null check (jsonb_typeof(payload)='object' and payload->>'source'='simulation' and octet_length(payload::text)<2500000),
 updated_at timestamptz not null default now()
);
alter table public.questio_academic_demo enable row level security;
drop policy if exists questio_demo_owner on public.questio_academic_demo;
create policy questio_demo_owner on public.questio_academic_demo for all to authenticated
using (user_id=auth.uid()) with check(user_id=auth.uid());
revoke all on public.questio_academic_demo from anon;
grant select,insert,update,delete on public.questio_academic_demo to authenticated;

alter table public.pdf_exams add column if not exists category text not null default 'pdf';
-- Remove as políticas antigas dos PDFs que podiam disponibilizar o gabarito dentro do PDF original.
drop policy if exists "teachers read exam pdfs" on storage.objects;
drop policy if exists "teachers upload exam pdfs" on storage.objects;
-- Professor/admin: PDF original privado.
drop policy if exists exam_pdf_storage_insert on storage.objects;
create policy exam_pdf_storage_insert on storage.objects for insert to authenticated
with check(bucket_id='exam-pdfs' and public.is_teacher_or_admin() and (storage.foldername(name))[1]=auth.uid()::text);
-- Só RPCs para mutações das provas/gabaritos. A edição é atômica.
drop policy if exists pdf_exams_staff_manage on public.pdf_exams;
drop policy if exists pdf_questions_staff_manage on public.pdf_exam_questions;
drop policy if exists pdf_keys_staff_manage on public.pdf_exam_answer_keys;
create policy pdf_keys_staff_read on public.pdf_exam_answer_keys for select to authenticated using(public.is_teacher_or_admin());

create or replace function public.save_questio_exam(p_id uuid,p_title text,p_description text,p_category text,p_publish boolean,p_pdf_path text,p_questions jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; q jsonb; pos integer:=0; v_key text; old_path text;
begin
 if auth.uid() is null or not public.is_teacher_or_admin() then raise exception 'Acesso negado.'; end if;
 if trim(coalesce(p_title,''))='' or p_category not in ('pdf','simulado','avaliacao','olimpiada') or p_publish is null or coalesce(jsonb_typeof(p_questions),'')<>'array' then raise exception 'Dados da prova inválidos.'; end if;
 if jsonb_array_length(p_questions) not between 1 and 300 then raise exception 'Cadastre de 1 a 300 questões.'; end if;
 if p_pdf_path is not null and (split_part(p_pdf_path,'/',1)<>auth.uid()::text or not exists(select 1 from storage.objects where bucket_id='exam-pdfs' and name=p_pdf_path)) then raise exception 'PDF inválido.'; end if;
 if p_id is null then
   insert into public.pdf_exams(title,description,status,category,pdf_path,created_by) values(trim(p_title),p_description,'draft',p_category,p_pdf_path,auth.uid()) returning id into v_id;
 else
   select id,pdf_path into v_id,old_path from public.pdf_exams where id=p_id for update;
   if v_id is null then raise exception 'Prova não encontrada.'; end if;
   if exists(select 1 from public.pdf_exam_attempts where exam_id=v_id) then raise exception 'A prova já tem respostas. Crie uma nova versão para preservar os resultados.'; end if;
   update public.pdf_exams set title=trim(p_title),description=p_description,category=p_category,pdf_path=coalesce(p_pdf_path,old_path),status='draft' where id=v_id;
   delete from public.pdf_exam_answer_keys where exam_id=v_id;
   delete from public.pdf_exam_questions where exam_id=v_id;
 end if;
 for q in select value from jsonb_array_elements(p_questions) loop
  pos:=pos+1; v_key:=q->>'correct_answer';
  if trim(coalesce(q->>'statement',''))='' or coalesce(jsonb_typeof(q->'alternatives'),'')<>'array' then raise exception 'Enunciado/alternativas inválidos.'; end if;
  if jsonb_array_length(q->'alternatives') not between 2 and 5 or exists(select 1 from jsonb_array_elements(q->'alternatives') o where coalesce(o->>'label','') not in('A','B','C','D','E') or trim(coalesce(o->>'text',''))='') or (select count(distinct o->>'label') from jsonb_array_elements(q->'alternatives') o)<>jsonb_array_length(q->'alternatives') or not exists(select 1 from jsonb_array_elements(q->'alternatives') o where o->>'label'=v_key) then raise exception 'Alternativas ou gabarito inválidos.'; end if;
  insert into public.pdf_exam_questions(exam_id,position,statement,alternatives) values(v_id,pos,q->>'statement',q->'alternatives');
  insert into public.pdf_exam_answer_keys(exam_id,question_position,correct_answer) values(v_id,pos,v_key);
 end loop;
 update public.pdf_exams set status=case when p_publish then 'published' else 'draft' end where id=v_id;
 return v_id;
end $$;

create or replace function public.set_questio_exam_status(p_id uuid,p_publish boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_teacher_or_admin() then raise exception 'Acesso negado.'; end if;
 perform 1 from public.pdf_exams where id=p_id for update;
 if not found then raise exception 'Prova inexistente.'; end if;
 if p_publish and (not exists(select 1 from public.pdf_exam_questions where exam_id=p_id) or exists(select 1 from public.pdf_exam_questions q left join public.pdf_exam_answer_keys k on k.exam_id=q.exam_id and k.question_position=q.position where q.exam_id=p_id and k.correct_answer is null)) then raise exception 'Revise o gabarito antes de publicar.'; end if;
 update public.pdf_exams set status=case when p_publish then 'published' else 'draft' end where id=p_id;
end $$;

create or replace function public.delete_questio_exam(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_teacher_or_admin() then raise exception 'Acesso negado.'; end if;
 perform 1 from public.pdf_exams where id=p_id for update;
 if exists(select 1 from public.pdf_exam_attempts where exam_id=p_id) then raise exception 'Prova com resultados não pode ser excluída. Despublique-a.'; end if;
 delete from public.pdf_exams where id=p_id;
end $$;

create or replace function public.submit_pdf_exam(p_exam_id uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare n integer; c integer; points numeric(5,2); attempt_id uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and role::text='student') then raise exception 'Somente alunos com perfil válido podem responder.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||p_exam_id::text,0));
 perform 1 from public.pdf_exams where id=p_exam_id and status='published' for share;
 if not found then raise exception 'Prova não disponível.'; end if;
 if exists(select 1 from public.pdf_exam_attempts where exam_id=p_exam_id and student_id=auth.uid()) then raise exception 'Prova já respondida.'; end if;
 if coalesce(jsonb_typeof(p_answers),'')<>'object' then raise exception 'Respostas inválidas.'; end if;
 select count(*) into n from public.pdf_exam_questions where exam_id=p_exam_id;
 if n=0 or (select count(*) from jsonb_object_keys(p_answers))<>n or exists(select 1 from public.pdf_exam_questions q where q.exam_id=p_exam_id and not exists(select 1 from jsonb_array_elements(q.alternatives) a where a->>'label'=p_answers->>q.id::text)) then raise exception 'Responda todas as questões com alternativas válidas.'; end if;
 if (select count(*) from public.pdf_exam_questions q join public.pdf_exam_answer_keys k on k.exam_id=q.exam_id and k.question_position=q.position where q.exam_id=p_exam_id)<>n then raise exception 'Gabarito incompleto.'; end if;
 select count(*) into c from public.pdf_exam_questions q join public.pdf_exam_answer_keys k on k.exam_id=q.exam_id and k.question_position=q.position where q.exam_id=p_exam_id and p_answers->>q.id::text=k.correct_answer;
 points:=round(c::numeric/n*100,2);
 insert into public.pdf_exam_attempts(exam_id,student_id,answers,score,correct_count,total_count) values(p_exam_id,auth.uid(),p_answers,points,c,n) returning id into attempt_id;
 return jsonb_build_object('attempt_id',attempt_id,'score',points,'correct_count',c,'total_count',n);
end $$;
revoke all on function public.save_questio_exam(uuid,text,text,text,boolean,text,jsonb),public.set_questio_exam_status(uuid,boolean),public.delete_questio_exam(uuid),public.submit_pdf_exam(uuid,jsonb) from public,anon;
grant execute on function public.save_questio_exam(uuid,text,text,text,boolean,text,jsonb),public.set_questio_exam_status(uuid,boolean),public.delete_questio_exam(uuid),public.submit_pdf_exam(uuid,jsonb) to authenticated;
commit;
