-- Khyxx Digitals StudioManager - Booking Confirmation & Availability Calendar
-- Safe to run once in Supabase Dashboard -> SQL Editor

-- 1. Studio daily booking limit setting
alter table public.studio_settings
  add column if not exists max_bookings_per_day integer not null default 3
  check (max_bookings_per_day >= 1 and max_bookings_per_day <= 20);

-- 2. Booking confirmation status fields
-- Existing active rows default to 'confirmed'; new client requests insert as 'pending'.
alter table public.bookings
  add column if not exists booking_status text not null default 'confirmed'
  check (booking_status in ('pending', 'confirmed', 'declined'));

alter table public.bookings
  add column if not exists availability_note text not null default '';

alter table public.bookings
  add column if not exists confirmed_at timestamptz;

create index if not exists bookings_booking_status_idx on public.bookings (booking_status);

-- 3. Blocked / unavailable dates table (managed by Admin)
create table if not exists public.blocked_dates (
  blocked_date date primary key,
  reason text not null default 'Unavailable',
  created_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select on table public.blocked_dates to anon, authenticated;
grant insert, update, delete on table public.blocked_dates to authenticated;

alter table public.blocked_dates enable row level security;

drop policy if exists "Blocked dates readable publicly" on public.blocked_dates;
create policy "Blocked dates readable publicly"
  on public.blocked_dates
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert blocked dates" on public.blocked_dates;
create policy "Admins can insert blocked dates"
  on public.blocked_dates
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.staff_roles sr
      where sr.user_id = (select auth.uid()) and sr.role = 'admin'
    )
  );

drop policy if exists "Admins can update blocked dates" on public.blocked_dates;
create policy "Admins can update blocked dates"
  on public.blocked_dates
  for update
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles sr
      where sr.user_id = (select auth.uid()) and sr.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.staff_roles sr
      where sr.user_id = (select auth.uid()) and sr.role = 'admin'
    )
  );

drop policy if exists "Admins can delete blocked dates" on public.blocked_dates;
create policy "Admins can delete blocked dates"
  on public.blocked_dates
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.staff_roles sr
      where sr.user_id = (select auth.uid()) and sr.role = 'admin'
    )
  );

-- Add blocked_dates to realtime publication safely
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'blocked_dates'
  ) then
    alter publication supabase_realtime add table public.blocked_dates;
  end if;
end $$;

-- 4. Keep employees from confirming/declining bookings or editing payment fields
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
  end if;
  return new;
end;
$$;

-- 5. Public availability RPC (returns ONLY counts & blocked dates — zero personal info)
create or replace function public.get_calendar_availability()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max integer := 3;
  v_blocked jsonb := '[]'::jsonb;
  v_counts jsonb := '[]'::jsonb;
begin
  select coalesce(max_bookings_per_day, 3)
    into v_max
  from public.studio_settings
  where id = 1;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'blocked_date', bd.blocked_date,
        'reason', bd.reason
      )
      order by bd.blocked_date
    ),
    '[]'::jsonb
  )
    into v_blocked
  from public.blocked_dates bd;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'date', sub.event_date,
        'pending', sub.pending_count,
        'confirmed', sub.confirmed_count
      )
      order by sub.event_date
    ),
    '[]'::jsonb
  )
    into v_counts
  from (
    select
      b.event_date,
      count(*) filter (where b.booking_status = 'pending') as pending_count,
      count(*) filter (where b.booking_status = 'confirmed') as confirmed_count
    from public.bookings b
    where b.event_date is not null
      and b.booking_status in ('pending', 'confirmed')
    group by b.event_date
  ) sub;

  return jsonb_build_object(
    'max_per_day', v_max,
    'blocked_dates', v_blocked,
    'counts', v_counts
  );
end;
$$;

revoke execute on function public.get_calendar_availability() from public;
grant execute on function public.get_calendar_availability() to anon, authenticated;

-- 6. Update public booking RPC: checks availability and sets booking_status = 'pending'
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
  v_taken integer := 0;
  v_block_reason text;
begin
  if p_client_name is null or char_length(btrim(p_client_name)) = 0 then
    raise exception 'Client name is required';
  end if;

  select * into v_settings from public.studio_settings where id = 1;

  if p_event_date is not null then
    select bd.reason into v_block_reason
    from public.blocked_dates bd
    where bd.blocked_date = p_event_date;

    if found then
      raise exception 'Sorry, % is marked unavailable (%). Please choose another date.', p_event_date, v_block_reason;
    end if;

    select count(*) into v_taken
    from public.bookings b
    where b.event_date = p_event_date
      and b.booking_status in ('pending', 'confirmed');

    if v_taken >= coalesce(v_settings.max_bookings_per_day, 3) then
      raise exception 'Sorry, % is already fully booked. Please pick another available date.', p_event_date;
    end if;
  end if;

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
    booking_status,
    availability_note,
    confirmed_at,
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
    'pending',
    '',
    null,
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
    'booking_status', v_row.booking_status,
    'availability_note', v_row.availability_note,
    'confirmed_at', v_row.confirmed_at,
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

-- 7. Update client lookup & form submission RPCs to return booking_status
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
    'booking_status', v_row.booking_status,
    'availability_note', v_row.availability_note,
    'confirmed_at', v_row.confirmed_at,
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
    'booking_status', v_row.booking_status,
    'availability_note', v_row.availability_note,
    'confirmed_at', v_row.confirmed_at,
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
