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

Run the migration file in [`supabase/migrations/20261227000000_init_studio_manager.sql`](./supabase/migrations/20261227000000_init_studio_manager.sql) on your Supabase project. It creates:
- `public.studio_settings` (prices, add-ons, editors, platforms, commission %)
- `public.bookings` (orders, auto-generated `KD-YYYY-0001` Order ID, form JSON, reference files)
- Storage bucket `order-references` (max 6 MB, JPG/PNG/WEBP/GIF/PDF)

## Hosting a Shareable Link (Vercel / Netlify)

1. Import this GitHub repo into **Vercel** or **Netlify**.
2. Add these two environment variables in your host's project settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Deploy — you'll get a live HTTPS link you can send directly to your client!

## Going Live With Real Client Data

Right now, the Employee and Admin views are open for easy **client preview/demo** (no login wall). Before putting real customer personal information into production, enable **Supabase Auth** (email/password for staff accounts) and restrict the `bookings` & `studio_settings` RLS policies so only signed-in staff can read/edit all orders.
