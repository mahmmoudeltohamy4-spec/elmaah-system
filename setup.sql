-- سيستم إلماح: انسخ الملف كله في SQL Editor ودوس Run (اعمل حساب المسؤول من Authentication ثم Users الأول)
create table if not exists public.docs (
  path text primary key,
  col text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists docs_col on public.docs (col, created_at desc);
alter table public.docs enable row level security;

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

-- الحسابات والموافقات: محدش يشوف حاجة قبل ما المسؤول يوافق
create table if not exists public.access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text, name text,
  ok boolean not null default false,
  admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.access enable row level security;
revoke all on public.access from anon, authenticated;
grant select on public.access to authenticated;

do $$ begin
  if not exists (select 1 from public.access) then
    if not exists (select 1 from auth.users where lower(email) = 'mahmmoudeltohamy4@gmail.com') then
      raise exception 'Admin account not found';
    end if;
    insert into public.access (user_id, email, ok, admin)
    select id, email, true, lower(email) = 'mahmmoudeltohamy4@gmail.com' from auth.users where email is not null;
  end if;
end $$;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.access where user_id = auth.uid() and ok) $$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.access where user_id = auth.uid() and ok and admin) $$;

create or replace function public.request_access() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.access;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.access (user_id, email, name)
  select id, email, left(raw_user_meta_data->>'name', 60) from auth.users where id = auth.uid() and email is not null
  on conflict (user_id) do nothing;
  select * into r from public.access where user_id = auth.uid();
  return jsonb_build_object('ok', coalesce(r.ok, false), 'admin', coalesce(r.admin, false), 'name', r.name);
end $$;

create or replace function public.set_access(p_user uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  if p_ok then update public.access set ok = true where user_id = p_user;
  else delete from public.access where user_id = p_user and not admin; end if;
end $$;

revoke all on function public.is_member(), public.is_admin(), public.request_access(), public.set_access(uuid, boolean) from public, anon;
grant execute on function public.is_member(), public.is_admin(), public.request_access(), public.set_access(uuid, boolean) to authenticated;

drop policy if exists access_read on public.access;
create policy access_read on public.access for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists team_all on public.docs;
create policy team_all on public.docs for all to authenticated
  using ((select public.is_member())) with check ((select public.is_member()));

-- إشعارات الموبايل
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  keys jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists public.push_keys (id int primary key, data jsonb not null);
alter table public.push_subs enable row level security;
alter table public.push_keys enable row level security;
revoke all on public.push_subs, public.push_keys from anon, authenticated;
grant select, insert, update, delete on public.push_subs, public.push_keys to service_role;
grant select on public.docs, public.access to service_role;

create or replace function public.save_push(p_endpoint text, p_keys jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_member() then raise exception 'members only' using errcode = '42501'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_keys::text) > 500 then raise exception 'bad subscription'; end if;
  insert into public.push_subs (endpoint, user_id, keys) values (p_endpoint, auth.uid(), p_keys)
  on conflict (endpoint) do update set user_id = excluded.user_id, keys = excluded.keys;
  delete from public.push_subs where endpoint in (
    select endpoint from public.push_subs where user_id = auth.uid() order by created_at desc offset 10);
end $$;
create or replace function public.drop_push(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid() $$;
revoke all on function public.save_push(text, jsonb), public.drop_push(text) from public, anon;
grant execute on function public.save_push(text, jsonb), public.drop_push(text) to authenticated;

select email, ok, admin from public.access;
