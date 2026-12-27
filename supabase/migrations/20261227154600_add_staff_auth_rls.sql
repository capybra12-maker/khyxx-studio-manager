-- Khyxx Digitals StudioManager - Real Staff Password Protection (Supabase Auth + RLS)
-- Locks down bookings, studio_settings updates, and storage deletes so clients
-- cannot access Employee or Admin data even via DevTools or the REST API.

-- 1. Staff roles table (maps auth.users -> 'employee' | 'admin')
create table if not exists public.staff_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('employee', 'admin')),
  display_name text not null default '',
  created_at timestamptz not null default now()
);

alter table public.staff_roles enable row level security;

revoke all on table public.staff_roles from anon, authenticated;
grant select on table public.staff_roles to authenticated;

create policy "Users can read own staff role"
  on public.staff_roles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Lock down studio_settings updates to Admins only (public SELECT stays open for pricing/branding)
drop policy if exists "Studio settings updatable for preview" on public.studio_settings;
revoke update on table public.studio_settings from anon;

create policy "Admins can update studio settings"
  on public.studio_settings
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role = 'admin'
    )
  )
  with check (
    id = 1
    and exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role = 'admin'
    )
  );

-- 3. Lock down bookings table completely from anon access
drop policy if exists "Bookings readable for preview" on public.bookings;
drop policy if exists "Bookings insertable for booking form" on public.bookings;
drop policy if exists "Bookings updatable for preview" on public.bookings;
drop policy if exists "Bookings deletable for preview" on public.bookings;

revoke select, insert, update, delete on table public.bookings from anon;
revoke usage, select on sequence public.booking_order_seq from anon;

grant select, insert, update, delete on table public.bookings to authenticated;
grant usage, select on sequence public.booking_order_seq to authenticated;

create policy "Staff can read bookings"
  on public.bookings
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role in ('employee', 'admin')
    )
  );

create policy "Admins can insert bookings"
  on public.bookings
  for insert
  to authenticated
  with check (
    char_length(btrim(client_name)) > 0
    and exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role = 'admin'
    )
  );

create policy "Staff can update bookings"
  on public.bookings
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role in ('employee', 'admin')
    )
  )
  with check (
    char_length(btrim(client_name)) > 0
    and exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role in ('employee', 'admin')
    )
  );

create policy "Admins can delete bookings"
  on public.bookings
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role = 'admin'
    )
  );

-- Prevent Employee accounts from altering payment/pricing fields directly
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
  end if;
  return new;
end;
$$;

create trigger bookings_protect_payment_fields
  before update on public.bookings
  for each row execute function public.protect_booking_payment_fields();

-- 4. Lock down storage UPDATE/DELETE to staff only (clients can still upload references)
drop policy if exists "Order references update" on storage.objects;
drop policy if exists "Order references delete" on storage.objects;

create policy "Staff can update order references"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'order-references'
    and exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role in ('employee', 'admin')
    )
  )
  with check (
    bucket_id = 'order-references'
    and exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role in ('employee', 'admin')
    )
  );

create policy "Staff can delete order references"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'order-references'
    and exists (
      select 1
      from public.staff_roles sr
      where sr.user_id = (select auth.uid())
        and sr.role in ('employee', 'admin')
    )
  );

-- 5. Narrowly-scoped RPC functions for public Client flows (no bulk SELECT allowed)
create or replace function public.create_client_booking(
  p_client_name text,
  p_client_contact text,
  p_event_type text,
  p_service_availed text,
  p_front_name text,
  p_event_date date,
  p_theme text,
  p_platform text,
  p_selected_addons jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings public.studio_settings%rowtype;
  v_base numeric(10,2);
  v_addons_total numeric(10,2) := 0;
  v_addon text;
  v_addons_clean jsonb := '[]'::jsonb;
  v_row public.bookings%rowtype;
begin
  if p_client_name is null or char_length(btrim(p_client_name)) = 0 then
    raise exception 'Client name is required';
  end if;

  select * into v_settings from public.studio_settings where id = 1;

  v_base := coalesce((v_settings.package_prices ->> p_service_availed)::numeric, 0);

  if p_selected_addons is not null and jsonb_typeof(p_selected_addons) = 'array' then
    for v_addon in select jsonb_array_elements_text(p_selected_addons)
    loop
      if v_settings.addon_prices ? v_addon then
        v_addons_total := v_addons_total + coalesce((v_settings.addon_prices ->> v_addon)::numeric, 0);
        v_addons_clean := v_addons_clean || to_jsonb(v_addon);
      end if;
    end loop;
  end if;

  insert into public.bookings (
    order_code,
    client_name,
    client_contact,
    booked_date,
    event_type,
    service_availed,
    front_name,
    event_date,
    theme,
    platform,
    selected_addons,
    amount_due,
    paid,
    amount_paid,
    status,
    form_completed,
    assigned_editor,
    staff_notes
  )
  values (
    '',
    btrim(p_client_name),
    coalesce(btrim(p_client_contact), ''),
    current_date,
    p_event_type,
    p_service_availed,
    coalesce(btrim(p_front_name), ''),
    p_event_date,
    coalesce(btrim(p_theme), ''),
    coalesce(nullif(btrim(p_platform), ''), 'FB Page'),
    v_addons_clean,
    v_base + v_addons_total,
    false,
    0,
    'not_started',
    false,
    '',
    ''
  )
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'order_code', v_row.order_code,
    'client_name', v_row.client_name,
    'client_contact', '',
    'booked_date', v_row.booked_date,
    'event_type', v_row.event_type,
    'service_availed', v_row.service_availed,
    'front_name', v_row.front_name,
    'event_date', v_row.event_date,
    'theme', v_row.theme,
    'platform', v_row.platform,
    'form_completed', v_row.form_completed,
    'status', v_row.status,
    'selected_addons', v_row.selected_addons,
    'amount_due', v_row.amount_due,
    'paid', v_row.paid,
    'amount_paid', v_row.amount_paid,
    'assigned_editor', '',
    'form_data', v_row.form_data,
    'reference_files', v_row.reference_files,
    'staff_notes', '',
    'created_at', v_row.created_at,
    'updated_at', v_row.updated_at
  );
end;
$$;

create or replace function public.get_booking_by_code(p_order_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_row public.bookings%rowtype;
begin
  v_code := upper(btrim(coalesce(p_order_code, '')));
  if char_length(v_code) < 5 then
    return null;
  end if;

  select * into v_row
  from public.bookings
  where upper(order_code) = v_code
  limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'order_code', v_row.order_code,
    'client_name', v_row.client_name,
    'client_contact', '',
    'booked_date', v_row.booked_date,
    'event_type', v_row.event_type,
    'service_availed', v_row.service_availed,
    'front_name', v_row.front_name,
    'event_date', v_row.event_date,
    'theme', v_row.theme,
    'platform', v_row.platform,
    'form_completed', v_row.form_completed,
    'status', v_row.status,
    'selected_addons', v_row.selected_addons,
    'amount_due', v_row.amount_due,
    'paid', v_row.paid,
    'amount_paid', v_row.amount_paid,
    'assigned_editor', '',
    'form_data', v_row.form_data,
    'reference_files', v_row.reference_files,
    'staff_notes', '',
    'created_at', v_row.created_at,
    'updated_at', v_row.updated_at
  );
end;
$$;

create or replace function public.submit_client_order_form(
  p_order_code text,
  p_front_name text,
  p_event_date date,
  p_theme text,
  p_form_data jsonb,
  p_reference_files jsonb,
  p_mark_completed boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_row public.bookings%rowtype;
begin
  v_code := upper(btrim(coalesce(p_order_code, '')));
  if char_length(v_code) < 5 then
    raise exception 'Valid Order ID is required';
  end if;

  update public.bookings
  set
    front_name = coalesce(btrim(p_front_name), front_name),
    event_date = p_event_date,
    theme = coalesce(btrim(p_theme), theme),
    form_data = case
      when p_form_data is not null and jsonb_typeof(p_form_data) = 'object' then p_form_data
      else form_data
    end,
    reference_files = case
      when p_reference_files is not null and jsonb_typeof(p_reference_files) = 'array' then p_reference_files
      else reference_files
    end,
    form_completed = case when coalesce(p_mark_completed, false) then true else form_completed end
  where upper(order_code) = v_code
  returning * into v_row;

  if not found then
    raise exception 'Order ID not found';
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'order_code', v_row.order_code,
    'client_name', v_row.client_name,
    'client_contact', '',
    'booked_date', v_row.booked_date,
    'event_type', v_row.event_type,
    'service_availed', v_row.service_availed,
    'front_name', v_row.front_name,
    'event_date', v_row.event_date,
    'theme', v_row.theme,
    'platform', v_row.platform,
    'form_completed', v_row.form_completed,
    'status', v_row.status,
    'selected_addons', v_row.selected_addons,
    'amount_due', v_row.amount_due,
    'paid', v_row.paid,
    'amount_paid', v_row.amount_paid,
    'assigned_editor', '',
    'form_data', v_row.form_data,
    'reference_files', v_row.reference_files,
    'staff_notes', '',
    'created_at', v_row.created_at,
    'updated_at', v_row.updated_at
  );
end;
$$;

-- Restrict RPC execute permissions explicitly
revoke execute on function public.create_client_booking(text, text, text, text, text, date, text, text, jsonb) from public;
grant execute on function public.create_client_booking(text, text, text, text, text, date, text, text, jsonb) to anon, authenticated;

revoke execute on function public.get_booking_by_code(text) from public;
grant execute on function public.get_booking_by_code(text) to anon, authenticated;

revoke execute on function public.submit_client_order_form(text, text, date, text, jsonb, jsonb, boolean) from public;
grant execute on function public.submit_client_order_form(text, text, date, text, jsonb, jsonb, boolean) to anon, authenticated;
