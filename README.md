# KING TUẤT — The Golden Memories

A public, read-only photo gallery with a private, allow-listed admin studio. Built with React + Vite + Supabase. Visual direction: Midnight Black, Champagne Gold, ivory typography, and cinematic photo presentation.

## What this project does

- Public visitors can view albums, photos, and the slideshow without signing in.
- Approved administrators sign in using a one-time email link.
- Only users explicitly added to `public.admin_members` can upload/delete photos, create albums, and change the soundtrack.
- Images and soundtrack files are stored in Supabase Storage.
- Database and Storage Row Level Security policies are defined in `supabase/schema.sql`.
- The visual redesign changes presentation only; it does not alter the database schema, storage buckets, authentication flow, or photo records.

## Deploying

Vercel builds every push. A push to `main` updates kingtuat.io.vn; any other branch gets a private preview URL. Keep `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set in the Vercel project, and never expose a Supabase `service_role` key.

## Where things live

- `src/App.jsx`: data loading, music and which view is open (views use the URL hash, e.g. `#/album/us-at-graduation`)
- `src/components/Book.jsx`: the scrapbook. Sheets stay mounted and only `transform`/`opacity` animate; keep it that way to avoid stutter
- `src/components/Admin.jsx`: the admin panel, loaded only when opened
- `src/lib/bookLayout.js`: page geometry shared by the book and `book-layout.html`
- `vercel.json`: resizes Supabase photos through Vercel Image Optimization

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

## Hai thứ tiếng

Chữ trên trang nằm trong `src/content.js` và các component, luôn viết cả Anh lẫn Việt qua `Bi`. Tên album, mô tả, câu ngắn và phần giới thiệu nhập trong quản trị viết theo dạng `English | Tiếng Việt`.
