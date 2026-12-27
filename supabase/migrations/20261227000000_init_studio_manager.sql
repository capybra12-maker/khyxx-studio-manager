-- Khyxx Digitals StudioManager - Initial Database Schema
-- Clean, simple, Supabase Postgres best practices

-- 1. Studio settings (single row id = 1)
create table if not exists public.studio_settings (
  id smallint primary key default 1 check (id = 1),
  studio_name text not null default 'Khyxx Digitals',
  studio_subtitle text not null default 'STUDIOMANAGER',
  contact_note text not null default 'Send your Order ID to our Facebook Page or Messenger to confirm payment and start production.',
  commission_rate numeric(5,2) not null default 40.00 check (commission_rate >= 0 and commission_rate <= 100),
  editors jsonb not null default '["Shayra", "Milky"]'::jsonb,
  platforms jsonb not null default '["FB Page", "TikTok", "Instagram", "Messenger", "Referral", "Other"]'::jsonb,
  package_prices jsonb not null default '{
    "template": 499,
    "website": 899,
    "web_print": 1299,
    "save_the_date": 699
  }'::jsonb,
  addon_prices jsonb not null default '{
    "music": 100,
    "rsvp_form": 100,
    "map_links": 60,
    "venue_illustration": 100,
    "elegant_attire": 100,
    "love_story": 60,
    "timeline": 100,
    "countdown": 60,
    "video": 50,
    "album": 100,
    "faqs": 100
  }'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Bookings & client tracker table
create sequence if not exists public.booking_order_seq start with 1 increment by 1;

create table if not exists public.bookings (
  id bigint generated always as identity primary key,
  order_code text not null unique,
  client_name text not null,
  client_contact text not null default '',
  booked_date date not null default current_date,
  event_type text not null check (
    event_type in ('wedding', 'debut', 'birthday_7th', 'christening', 'baby_shower', 'save_the_date')
  ),
  service_availed text not null check (
    service_availed in ('template', 'website', 'web_print', 'save_the_date')
  ),
  front_name text not null default '',
  event_date date,
  theme text not null default '',
  platform text not null default 'FB Page',
  form_completed boolean not null default false,
  status text not null default 'not_started' check (
    status in ('not_started', 'in_progress', 'completed')
  ),
  selected_addons jsonb not null default '[]'::jsonb,
  amount_due numeric(10,2) not null default 0 check (amount_due >= 0),
  paid boolean not null default false,
  amount_paid numeric(10,2) not null default 0 check (amount_paid >= 0),
  assigned_editor text not null default '',
  form_data jsonb not null default '{}'::jsonb,
  reference_files jsonb not null default '[]'::jsonb,
  staff_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for common tracker, calendar, and employee queries
create index if not exists bookings_event_date_idx on public.bookings (event_date);
create index if not exists bookings_status_idx on public.bookings (status);
create index if not exists bookings_assigned_editor_idx on public.bookings (assigned_editor);
create index if not exists bookings_created_at_idx on public.bookings (created_at desc);

-- Trigger functions (explicit empty search_path for safety)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.generate_booking_order_code()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  seq_num bigint;
  yr text;
begin
  if new.order_code is null or btrim(new.order_code) = '' then
    seq_num := nextval('public.booking_order_seq');
    yr := to_char(coalesce(new.event_date, new.booked_date, current_date), 'YYYY');
    new.order_code := 'KD-' || yr || '-' || lpad(seq_num::text, 4, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists studio_settings_set_updated_at on public.studio_settings;
create trigger studio_settings_set_updated_at
  before update on public.studio_settings
  for each row execute function public.set_updated_at();

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

drop trigger if exists bookings_generate_order_code on public.bookings;
create trigger bookings_generate_order_code
  before insert on public.bookings
  for each row execute function public.generate_booking_order_code();

-- Data API grants
grant usage on schema public to anon, authenticated;
grant select, update on table public.studio_settings to anon, authenticated;
grant select, insert, update, delete on table public.bookings to anon, authenticated;
grant usage, select on sequence public.booking_order_seq to anon, authenticated;

-- Enable Row Level Security on every exposed table
alter table public.studio_settings enable row level security;
alter table public.bookings enable row level security;

-- Open studio preview policies (single-studio demo mode without login wall).
-- NOTE: Before storing real customer personal info in production, enable Supabase Auth
-- and restrict staff SELECT/UPDATE/DELETE policies to signed-in staff accounts.
drop policy if exists "Studio settings readable for preview" on public.studio_settings;
create policy "Studio settings readable for preview"
  on public.studio_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Studio settings updatable for preview" on public.studio_settings;
create policy "Studio settings updatable for preview"
  on public.studio_settings
  for update
  to anon, authenticated
  using (id = 1)
  with check (id = 1);

drop policy if exists "Bookings readable for preview" on public.bookings;
create policy "Bookings readable for preview"
  on public.bookings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Bookings insertable for booking form" on public.bookings;
create policy "Bookings insertable for booking form"
  on public.bookings
  for insert
  to anon, authenticated
  with check (char_length(btrim(client_name)) > 0);

drop policy if exists "Bookings updatable for preview" on public.bookings;
create policy "Bookings updatable for preview"
  on public.bookings
  for update
  to anon, authenticated
  using (true)
  with check (char_length(btrim(client_name)) > 0);

drop policy if exists "Bookings deletable for preview" on public.bookings;
create policy "Bookings deletable for preview"
  on public.bookings
  for delete
  to anon, authenticated
  using (true);

-- Storage bucket for client photos & design references (max 6 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'order-references',
  'order-references',
  true,
  6291456,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies (include SELECT + INSERT + UPDATE + DELETE for order-references)
drop policy if exists "Order references public read" on storage.objects;
create policy "Order references public read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'order-references');

drop policy if exists "Order references upload" on storage.objects;
create policy "Order references upload"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'order-references');

drop policy if exists "Order references update" on storage.objects;
create policy "Order references update"
  on storage.objects
  for update
  to anon, authenticated
  using (bucket_id = 'order-references')
  with check (bucket_id = 'order-references');

drop policy if exists "Order references delete" on storage.objects;
create policy "Order references delete"
  on storage.objects
  for delete
  to anon, authenticated
  using (bucket_id = 'order-references');

-- Enable Realtime updates for live tracker sync
alter publication supabase_realtime add table public.bookings, public.studio_settings;

-- Seed default studio settings
insert into public.studio_settings (id)
values (1)
on conflict (id) do nothing;

-- Seed clean sample bookings (fictional demo clients only)
insert into public.bookings (
  order_code, client_name, client_contact, booked_date, event_type, service_availed,
  front_name, event_date, theme, platform, form_completed, status,
  selected_addons, amount_due, paid, amount_paid, assigned_editor,
  form_data, staff_notes
)
values
(
  'KD-2027-0001',
  'Ms. Sophia Reyes', 'FB: Sophia Reyes', current_date - 12, 'wedding', 'website',
  'Elijah & Sophia', current_date + 112, 'Whimsical Garden', 'FB Page', true, 'in_progress',
  '["music", "rsvp_form", "countdown"]'::jsonb, 1159, true, 1159, 'Shayra',
  '{
    "grooms_full_name": "Elijah Marco Santos",
    "brides_full_name": "Sophia Claire Reyes",
    "preferred_name_format": "Elijah & Sophia",
    "ceremony_time": "2:00 PM",
    "ceremony_venue": "St. Therese Garden Chapel",
    "ceremony_address": "Tagaytay City, Cavite",
    "reception_venue": "Fernwood Glass Pavilion",
    "reception_address": "Silang, Cavite",
    "color_palette": "Sage Green, Cream & Dusty Rose",
    "guest_dress_code": "Garden Formal — Pastel or Earth Tones",
    "ninong_ninang_attire": "Barong Tagalog / Champagne Long Gown",
    "bridesmaids_attire": "Sage Green Satin",
    "envelope_color": "Sage Green",
    "invitation_title": "Together With Our Families",
    "hashtag": "#ElijahAndSophia2027",
    "rsvp_deadline": "March 15, 2027",
    "rsvp_contact_person": "Sophia Reyes",
    "rsvp_contact_info": "0917-000-0101 / Messenger",
    "parents_groom": "Mr. Ricardo Santos & Mrs. Elena Santos",
    "parents_bride": "Mr. Daniel Reyes & Mrs. Marites Reyes",
    "gifts_notes": "Your presence is the greatest gift. A monetary gift toward our new home is warmly appreciated.",
    "love_story": "Met at a coffee shop in 2022 and never ran out of things to talk about."
  }'::jsonb,
  'Client wants watercolor botanical dividers.'
),
(
  'KD-2027-0002',
  'Ms. Chloe Navarro', 'TikTok: @chloenavarro', current_date - 10, 'debut', 'web_print',
  'Chloe at 18', current_date + 45, 'Dusty Blue', 'TikTok', true, 'completed',
  '["music", "album", "faqs"]'::jsonb, 1599, true, 1599, 'Milky',
  '{
    "full_name": "Chloe Mae Navarro",
    "preferred_name_format": "Chloe Mae",
    "event_time": "5:30 PM",
    "venue_name": "Casa Bella Grand Ballroom",
    "venue_address": "Quezon City, Metro Manila",
    "color_palette": "Dusty Blue, Silver & White",
    "guest_dress_code": "Formal — Shades of Blue",
    "envelope_color": "Dusty Blue",
    "invitation_title": "Chloe''s Eighteenth",
    "hashtag": "#ChloeTurns18",
    "parents_name": "Mr. Anthony Navarro & Mrs. Grace Navarro",
    "participants_18_roses": "1. Dad\n2. Kuya Miguel\n3. Ethan Cruz",
    "participants_18_candles": "1. Mom\n2. Ate Bianca\n3. Bea Lopez"
  }'::jsonb,
  'Sent final web link and print-ready PDF.'
),
(
  'KD-2027-0003',
  'Ms. Hannah Mendoza', 'FB: Hannah Mendoza', current_date - 4, 'wedding', 'website',
  'Miguel & Hannah', current_date + 88, 'Sage', 'FB Page', false, 'not_started',
  '["map_links"]'::jsonb, 959, false, 0, '',
  '{}'::jsonb,
  'Waiting for client to finish the order form.'
),
(
  'KD-2027-0004',
  'Ms. Camille Torres', 'TikTok: @camille.t', current_date - 2, 'birthday_7th', 'template',
  'Mika''s 7th', current_date + 29, 'Spring', 'TikTok', true, 'not_started',
  '[]'::jsonb, 499, true, 499, 'Milky',
  '{
    "full_name": "Mikaela Rose Torres",
    "preferred_name_format": "Mika",
    "event_time": "2:00 PM",
    "venue_name": "Sunnyvale Garden Hall",
    "venue_address": "Pasig City",
    "color_palette": "Soft Yellow, Peach & Lavender",
    "parents_name": "Paolo & Camille Torres",
    "invitation_title": "Mika''s Fairy Garden 7th Birthday"
  }'::jsonb,
  'Ready-to-print template layout.'
),
(
  'KD-2027-0005',
  'Ms. Bianca Lim', 'IG: @biancalim', current_date - 1, 'save_the_date', 'save_the_date',
  'Noah & Bianca', current_date + 180, 'Olive', 'Instagram', true, 'in_progress',
  '["countdown", "music"]'::jsonb, 859, true, 859, 'Shayra',
  '{
    "std_event_type": "Wedding",
    "couples_name": "Noah & Bianca",
    "preferred_name_format": "Noah & Bianca",
    "event_time": "3:30 PM",
    "venue_name": "Hillside Vineyard Estate",
    "venue_address": "Antipolo, Rizal",
    "color_palette": "Olive Green & Ivory",
    "invitation_title": "Save The Date",
    "hashtag": "#NoahAndBianca"
  }'::jsonb,
  'Using countdown timer add-on.'
)
on conflict (order_code) do nothing;

select setval(
  'public.booking_order_seq',
  greatest((select coalesce(max(id), 5) from public.bookings), 5),
  true
);
