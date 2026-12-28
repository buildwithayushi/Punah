-- =============================================================================
-- SpotDeal - development-only login allowlist (two-account testing)
-- =============================================================================
-- Lets MY own personal Google accounts sign in for two-account testing, without
-- opening signups to the whole internet.
--
--   * public.email_allowlist holds the few dev emails. RLS is enabled with NO
--     policies, so the client can neither read nor write it. The signup trigger
--     runs SECURITY DEFINER (table owner), so it can still read the table.
--   * enforce_college_email() now allows a signup when the lower-cased email
--     ends with a registered college domain OR exists in email_allowlist.
--     Anything else is still rejected with the exact same message as before.
--   * profiles gains is_test_user; handle_new_user() flags allowlisted signups.
--
-- PRODUCTION NOTE: the allowlist and the VITE_DEV_ALLOW_ANY_GOOGLE flag are for
-- development only. Before launch, run launch_cleanup.sql.disabled (deletes the
-- allowlist rows + test users) and keep VITE_DEV_ALLOW_ANY_GOOGLE unset/false.
--
-- Idempotent: safe to run more than once.
-- =============================================================================

-- 1) The allowlist table -----------------------------------------------------
create table if not exists public.email_allowlist (
  email      text primary key,
  note       text,
  created_at timestamptz not null default now()
);

-- No policies on purpose: clients get zero access.
alter table public.email_allowlist enable row level security;

insert into public.email_allowlist (email, note) values
  ('loreallparis2000@gmail.com',  'dev test account'),
  ('aayushitiwari0503@gmail.com', 'dev test account')
on conflict (email) do nothing;

-- 2) Flag dev profiles -------------------------------------------------------
alter table public.profiles
  add column if not exists is_test_user boolean not null default false;

-- 3) Signup validation: college domain OR allowlisted email ------------------
create or replace function public.enforce_college_email()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email   text := lower(coalesce(new.email, ''));
  v_allowed boolean;
  v_list    text;
begin
  select exists (
    select 1
    from public.colleges c
    where lower(c.email_domain) = lower(split_part(v_email, '@', 2))
  ) into v_allowed;

  if not v_allowed then
    select exists (
      select 1 from public.email_allowlist a where a.email = v_email
    ) into v_allowed;
  end if;

  if not v_allowed then
    select string_agg('@' || lower(c.email_domain), ', ') into v_list from public.colleges c;
    raise exception
      'Signup is restricted to registered college emails (%). You tried: %',
      coalesce(v_list, 'no domains configured'), new.email
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

-- 4) Profile creation: mark allowlisted signups as test users ----------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email     text := lower(coalesce(new.email, ''));
  v_local     text := split_part(v_email, '@', 1);
  v_parts     text[] := string_to_array(v_local, '.');
  v_college   uuid;
  v_name      text;
  v_dept      text;
  v_batch     integer;
  v_is_test   boolean := exists (
    select 1 from public.email_allowlist a where a.email = v_email
  );
begin
  select c.id into v_college
  from public.colleges c
  where lower(c.email_domain) = lower(split_part(v_email, '@', 2))
  limit 1;

  -- Fallback (should not happen because the validation trigger runs first).
  if v_college is null then
    select id into v_college from public.colleges order by created_at limit 1;
  end if;

  v_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', '')   -- Google OAuth metadata
  );
  if v_name is null and array_length(v_parts, 1) >= 2 then
    v_name := initcap(v_parts[1]) || ' ' || initcap(v_parts[2]);
  end if;
  if v_name is null then
    v_name := v_local;
  end if;

  if v_local ~ '^[a-z]+\.[a-z]+\.[a-z]+[0-9]{2}$' then
    v_dept := substring(v_local from '\.([a-z]+)[0-9]{2}$');
    if exists (select 1 from public.dept_codes d where d.code = v_dept) then
      v_batch := 2000 + substring(v_local from '([0-9]{2})$')::integer;
    else
      v_dept  := null;
      v_batch := null;
    end if;
  end if;

  insert into public.profiles (id, college_id, name, avatar_url, department, batch_year, is_test_user)
  values (
    new.id,
    v_college,
    v_name,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
      nullif(new.raw_user_meta_data ->> 'picture', '')   -- Google OAuth avatar
    ),
    v_dept,
    v_batch,
    v_is_test
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

notify pgrst, 'reload schema';
