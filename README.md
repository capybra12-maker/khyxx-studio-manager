# Khyxx Digitals · StudioManager

A simple, mobile-friendly **Client Tracker & Booking System** built with React, Vite, Tailwind CSS, and Supabase.

## What's Included

- **Client View** — Clean 3-step flow (`Booking → Confirmation with Order ID → Order Form`) plus **Track / Edit Order** using an Order ID (`KD-2027-0001`).
  - Covers all 6 invitation forms: **Wedding**, **Debut**, **7th Birthday**, **Christening**, **Baby Shower**, and **Save the Date**.
  - Live package + optional add-on total calculator in PHP (`₱`).
  - Drag-and-drop / tap photo & PDF reference upload saved to **Supabase Storage** (`order-references` bucket).
- **Employee View** — Pick an editor name (`Shayra`, `Milky`, or any name added in Settings) to see assigned tasks, copy client details with one click, update status, and view 40% share on paid orders.
- **Admin View** — Replaces the Google Sheet tracker (`Client Tracker`, `Calendar`, and `Settings`), with quick inline updates, search/filters, CSV export, and editable pricing/editors/commission rate.

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local
npm run dev
```

## Database & Storage Setup (Supabase)

- Run the database migrations in order in Supabase SQL Editor:
  1. [`supabase/migrations/20261227000000_init_studio_manager.sql`](./supabase/migrations/20261227000000_init_studio_manager.sql)
  2. [`supabase/migrations/20261227154600_add_staff_auth_rls.sql`](./supabase/migrations/20261227154600_add_staff_auth_rls.sql)
  3. [`supabase/migrations/20261227163000_booking_confirmation_and_availability.sql`](./supabase/migrations/20261227163000_booking_confirmation_and_availability.sql) — adds Admin booking confirmation (`pending`/`confirmed`/`declined`), `blocked_dates`, `max_bookings_per_day`, and the public availability calendar RPC.
  4. [`supabase/migrations/20261227164500_employee_assignment_confirmation.sql`](./supabase/migrations/20261227164500_employee_assignment_confirmation.sql) — adds per-employee private RLS (`assigned_editor = display_name`), personal greeting name support, and Accept / Decline project assignment confirmation.
  5. [`supabase/migrations/20261227172500_auto_assign_employee_role.sql`](./supabase/migrations/20261227172500_auto_assign_employee_role.sql) — automatically assigns the `employee` role (and capitalized name from the email prefix) to any user created in Supabase Authentication → Users.

## Hosting a Shareable Link (Vercel / Netlify)

1. Import this GitHub repo into **Vercel** or **Netlify**.
2. Add these two environment variables in your host's project settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Deploy — you'll get a live HTTPS link you can send directly to your client!

## Password Protection (Employee & Admin)

Employee and Admin views are protected with **Supabase Auth + Row Level Security (RLS)** so clients cannot see other clients' bookings or access staff tools (even via browser DevTools).

To create your staff login accounts:
1. Open **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
2. Create your **Admin** email + password (and optionally **Employee** account(s) for editors).
3. Copy each user's UUID and run in **SQL Editor**:
   ```sql
   insert into public.staff_roles (user_id, role, display_name)
   values
     ('<ADMIN_USER_UUID>', 'admin', 'Admin'),
     ('<EMPLOYEE_USER_UUID>', 'employee', 'Shayra');
   ```
4. Tip: under **Authentication → Sign In / Providers → User Signups**, toggle off **Allow new users to sign up** so only accounts you create can sign in.
