-- Khyxx Digitals StudioManager - Per-Employee Accounts & Assignment Confirmation
-- Run once in Supabase Dashboard -> SQL Editor (after 20261227163000_booking_confirmation_and_availability.sql)

-- 1. Assignment confirmation fields on bookings
-- Existing assigned orders default to 'accepted' so active work isn't interrupted.
alter table public.bookings
  add column if not exists assignment_status text not null default 'accepted'
  check (assignment_status in ('pending', 'accepted', 'declined'));

alter table public.bookings
  add column if not exists assignment_note text not null default '';

alter table public.bookings
  add column if not exists assignment_responded_at timestamptz;

create index if not exists bookings_assignment_status_idx on public.bookings (assignment_status);

-- 2. Auto-reset assignment_status to 'pending' whenever Admin assigns a new editor
create or replace function public.reset_assignment_on_editor_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if btrim(coalesce(new.assigned_editor, '')) <> '' then
      new.assignment_status := 'pending';
      new.assignment_note := '';
      new.assignment_responded_at := null;
    else
      new.assignment_status := 'pending';
    end if;
    return new;
  end if;

  -- UPDATE: if editor changed to a different non-empty name, ask the new editor to confirm
  if lower(btrim(coalesce(new.assigned_editor, ''))) is distinct from lower(btrim(coalesce(old.assigned_editor, ''))) then
    if btrim(coalesce(new.assigned_editor, '')) <> '' then
      new.assignment_status := 'pending';
      new.assignment_note := '';
      new.assignment_responded_at := null;
    else
      new.assignment_status := 'pending';
      new.assignment_note := '';
      new.assignment_responded_at := null;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_reset_assignment on public.bookings;
create trigger bookings_reset_assignment
  before insert or update on public.bookings
  for each row execute function public.reset_assignment_on_editor_change();

-- 3. Restrict Employee RLS so each employee ONLY sees & updates their own assigned orders
-- (Admins continue to see & manage all bookings.)
drop policy if exists "Staff can read bookings" on public.bookings;
create policy "Staff can read bookings"
  on public.bookings
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and (
          sr.role = 'admin'
          or (
            sr.role = 'employee'
            and btrim(sr.display_name) <> ''
            and lower(btrim(bookings.assigned_editor)) = lower(btrim(sr.display_name))
          )
        )
    )
  );

drop policy if exists "Staff can update bookings" on public.bookings;
create policy "Staff can update bookings"
  on public.bookings
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and (
          sr.role = 'admin'
          or (
            sr.role = 'employee'
            and btrim(sr.display_name) <> ''
            and lower(btrim(bookings.assigned_editor)) = lower(btrim(sr.display_name))
          )
        )
    )
  )
  with check (
    char_length(btrim(client_name)) > 0
    and exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and (
          sr.role = 'admin'
          or (
            sr.role = 'employee'
            and btrim(sr.display_name) <> ''
            and lower(btrim(bookings.assigned_editor)) = lower(btrim(sr.display_name))
          )
        )
    )
  );

-- 4. Keep employees from altering payments, approval, or reassigning to another editor
create or replace function public.protect_booking_payment_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null and not exists (
    select 1
    from public.staff_roles sr
    where sr.user_id = auth.uid()
      and sr.role = 'admin'
  ) then
    new.amount_due := old.amount_due;
    new.paid := old.paid;
    new.amount_paid := old.amount_paid;
    new.booking_status := old.booking_status;
    new.availability_note := old.availability_note;
    new.confirmed_at := old.confirmed_at;
    new.assigned_editor := old.assigned_editor;
  end if;
  return new;
end;
$$;

-- Helper note: Create a separate Supabase Auth user for EACH employee in
-- Authentication -> Users (Auto Confirm User checked), then run one insert per employee:
--
-- insert into public.staff_roles (user_id, role, display_name)
-- select id, 'employee', 'Shayra' from auth.users where email = 'shayra@example.com'
-- on conflict (user_id) do update set role = 'employee', display_name = 'Shayra';
--
-- insert into public.staff_roles (user_id, role, display_name)
-- select id, 'employee', 'Milky' from auth.users where email = 'milky@example.com'
-- on conflict (user_id) do update set role = 'employee', display_name = 'Milky';
