-- Khyxx Digitals StudioManager - Auto-Assign Employee Role on User Creation
-- Run once in Supabase Dashboard -> SQL Editor (after 20261227154600_add_staff_auth_rls.sql).
-- IMPORTANT: Keep "Allow new users to sign up" turned OFF in
-- Authentication -> Sign In / Providers -> User Signups so only accounts you
-- create in Authentication -> Users can sign in.

-- 1. Trigger function: automatically register any new Auth user as 'employee'
-- with a capitalized display_name derived from their email prefix
-- (e.g. shayra@example.com -> Shayra, milky.cruz@gmail.com -> Milky Cruz).
create or replace function public.handle_new_staff_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := initcap(
    btrim(
      regexp_replace(
        regexp_replace(split_part(coalesce(new.email, ''), '@', 1), '[._-]+', ' ', 'g'),
        '\s+',
        ' ',
        'g'
      )
    )
  );
  if v_name = '' then
    v_name := 'Editor';
  end if;

  insert into public.staff_roles (user_id, role, display_name)
  values (new.id, 'employee', v_name)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Trigger functions never need to be callable via the public Data API
revoke execute on function public.handle_new_staff_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_staff_role on auth.users;
create trigger on_auth_user_created_staff_role
  after insert on auth.users
  for each row execute function public.handle_new_staff_user();

-- 2. Backfill existing Auth users missing from staff_roles as 'employee'
-- (Leaves any existing 'admin' or customized 'employee' rows untouched.)
insert into public.staff_roles (user_id, role, display_name)
select
  u.id,
  'employee',
  coalesce(
    nullif(
      initcap(
        btrim(
          regexp_replace(
            regexp_replace(split_part(coalesce(u.email, ''), '@', 1), '[._-]+', ' ', 'g'),
            '\s+',
            ' ',
            'g'
          )
        )
      ),
      ''
    ),
    'Editor'
  )
from auth.users u
where not exists (
  select 1 from public.staff_roles sr where sr.user_id = u.id
)
on conflict (user_id) do nothing;
