-- =============================================================================
-- SpotDeal - Phase 1 - 0002 auth triggers
-- Defence in depth: even if someone bypasses the UI and calls the Auth API
-- directly, the database refuses non-college emails and builds the profile row
-- for us.
-- =============================================================================

-- 1) Reject signups whose email domain is not a registered college domain ------
-- This runs BEFORE the row is created, so the signup simply fails with a clear
-- message. The error text names the allowed domains so users know what to use.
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
    select string_agg('@' || lower(c.email_domain), ', ') into v_list from public.colleges c;
    raise exception
      'Signup is restricted to registered college emails (%). You tried: %',
      coalesce(v_list, 'no domains configured'), new.email
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_validate_domain on auth.users;
create trigger on_auth_user_validate_domain
  before insert on auth.users
  for each row execute function public.enforce_college_email();

-- 2) Create the profile row and pre-fill department / batch year --------------
-- The email format name.surname.deptYY@itbhu.ac.in is parsed best-effort:
--   * if it matches, department and batch_year are filled in
--   * if it does not match, they are left NULL (signup is NOT rejected here)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email   text := lower(coalesce(new.email, ''));
  v_local   text := split_part(v_email, '@', 1);
  v_parts   text[] := string_to_array(v_local, '.');
  v_college uuid;
  v_name    text;
  v_dept    text;
  v_batch   integer;
begin
  -- Which college does this domain belong to?
  select c.id into v_college
  from public.colleges c
  where lower(c.email_domain) = lower(split_part(v_email, '@', 2))
  limit 1;

  -- Fallback (should not happen because the validation trigger runs first).
  if v_college is null then
    select id into v_college from public.colleges order by created_at limit 1;
  end if;

  -- Prefer a name passed in signup metadata, otherwise build it from the email.
  v_name := nullif(new.raw_user_meta_data ->> 'name', '');
  if v_name is null and array_length(v_parts, 1) >= 2 then
    v_name := initcap(v_parts[1]) || ' ' || initcap(v_parts[2]);
  end if;
  if v_name is null then
    v_name := v_local;
  end if;

  -- Parse the "deptYY" tail, e.g. rohan.sinha.met22 -> dept "met", batch 2022.
  if v_local ~ '^[a-z]+\.[a-z]+\.[a-z]+[0-9]{2}$' then
    v_dept  := substring(v_local from '\.([a-z]+)[0-9]{2}$');
    if exists (select 1 from public.dept_codes d where d.code = v_dept) then
      v_batch := 2000 + substring(v_local from '([0-9]{2})$')::integer;
    else
      -- Unknown department code: keep the row but leave the fields empty.
      v_dept  := null;
      v_batch := null;
    end if;
  end if;

  insert into public.profiles (id, college_id, name, department, batch_year)
  values (new.id, v_college, v_name, v_dept, v_batch)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
