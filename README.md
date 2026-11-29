# KING TUẤT — The Golden Memories

A public, read-only photo gallery with a private, allow-listed admin studio. Built with React + Vite + Supabase. Visual direction: Midnight Black, Champagne Gold, ivory typography, and cinematic photo presentation.

## What this project does

- Public visitors can view albums, photos, and the slideshow without signing in.
- Approved administrators sign in using a one-time email link.
- Only users explicitly added to `public.admin_members` can upload/delete photos, create albums, and change the soundtrack.
- Images and soundtrack files are stored in Supabase Storage.
- Database and Storage Row Level Security policies are defined in `supabase/schema.sql`.
- The visual redesign changes presentation only; it does not alter the database schema, storage buckets, authentication flow, or photo records.

## Deploy the visual update to the existing Vercel project

1. Download and extract this project ZIP.
2. Open the existing GitHub repository `king-tuat-universe`.
3. Choose **Add file → Upload files**.
4. Upload the contents of the `our-little-universe-pro` folder, allowing GitHub to replace the existing `src/style.css`, `src/main.jsx`, `index.html`, and `README.md`.
5. Commit the changes to the `main` branch. Vercel should automatically create a new deployment from the connected repository.
6. Wait for the Vercel deployment to finish, then refresh the public website.

Do not delete or replace the Supabase project, and do not change the existing Vercel Environment Variables. Keep `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as they are. Never expose a Supabase `service_role` or secret key.

## Supabase setup (only if this is a fresh installation)

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Set Vercel environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the Project URL and publishable/anon key.
4. Create the first administrator by signing in through the Admin panel once, then insert the user into `public.admin_members` as described below.

## Create the first administrator

1. In the app, open **Admin** and enter the email address you want to use.
2. Click the magic link sent to your email to sign in once.
3. In Supabase SQL Editor, run this query, replacing the email:
   ```sql
   insert into public.admin_members (user_id, display_name)
   select id, 'Founder'
   from auth.users
   where email = 'you@example.com'
   on conflict (user_id) do nothing;
   ```

## Run locally

Install Node.js 20+ then run:

```bash
npm install
cp .env.example .env
npm run dev
```

Fill `.env` with the Supabase Project URL and publishable/anon key. Do not use a service-role key in the frontend.

## Soundtrack

An approved admin can upload an audio file in Admin → Soundtrack. Use music you own or have permission to publish. Browsers generally block autoplay with sound until the visitor interacts with the page.

## Privacy and storage

The site is public: every photo uploaded to the public `memories` bucket can be viewed by anyone who visits the site. Do not upload private, sensitive, or unapproved photos. Supabase free-tier storage/bandwidth limits may apply.
