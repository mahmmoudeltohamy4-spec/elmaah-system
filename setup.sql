-- سيستم إلماح: انسخ الملف كله في SQL Editor ودوس Run مرة واحدة
create table if not exists public.docs (
  path text primary key,
  col text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists docs_col on public.docs (col, created_at desc);
alter table public.docs enable row level security;

-- اللي داخل بحسابه بس هو اللي يشوف ويعدّل
drop policy if exists team_all on public.docs;
create policy team_all on public.docs for all to authenticated
  using (coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false)
  with check (coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false);
revoke all on public.docs from anon;
grant select, insert, update, delete on public.docs to authenticated;

-- تعديل جزء من البيانات من غير ما يمسح الباقي
create or replace function public.merge_doc(p text, patch jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  update public.docs set data = data || patch where path = p;
  return found;
end $$;
revoke all on function public.merge_doc(text, jsonb) from public, anon;
grant execute on function public.merge_doc(text, jsonb) to authenticated;

-- التحديث اللحظي بين أعضاء الفريق
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;
