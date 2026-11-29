# Our Little Universe — Public memories website

A public, read-only photo gallery with a private, allow-listed admin studio. Built with React + Vite + Supabase.

## What this project does

- Public visitors can view albums, photos, and the slideshow without signing in.
- Approved administrators sign in using a one-time email link.
- Only users explicitly added to `public.admin_members` can upload/delete photos, create albums, and change the soundtrack.
- Images and soundtrack files are stored in Supabase Storage.
- Database and Storage Row Level Security policies are defined in `supabase/schema.sql`.

## 1. Create Supabase project

1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor** in your project.
3. Paste and run all of `supabase/schema.sql`.
4. Go to **Project Settings → API** (or **Data API / API Keys**, depending on dashboard version).
5. Copy the Project URL and the publishable/anon key. Never use a `service_role` or secret key in this frontend.

## 2. Create the first administrator

1. In the app, open **Admin** and enter the email address you want to use.
2. Click the magic link sent to your email to sign in once.
3. In Supabase, open **SQL Editor** and run this query, replacing the email:
   ```sql
   insert into public.admin_members (user_id, display_name)
   select id, 'Founder'
   from auth.users
   where email = 'you@example.com'
   on conflict (user_id) do nothing;
   ```
4. Refresh the website and sign in again if needed. The Admin panel should show **Admin verified**.

### Give selected friends admin access

Each selected friend should sign in once using their own email through the Admin panel. Then run this query for each approved email (replace the email and display name):

```sql
insert into public.admin_members (user_id, display_name)
select id, 'Friend name'
from auth.users
where email = 'friend@example.com'
on conflict (user_id) do nothing;
```

To revoke access:
```sql
delete from public.admin_members
where user_id = (select id from auth.users where email = 'friend@example.com');
```

Only give admin access to people you trust. Public visitors can view all photos because the site is public.

## 3. Run locally

Install Node.js 20+ then:

```bash
npm install
cp .env.example .env
```

Fill `.env` with your Supabase Project URL and publishable/anon key:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
```

Then:

```bash
npm run dev
```

Open the local URL printed by Vite.

## 4. Deploy publicly on Vercel

1. Upload this project to a private or public GitHub repository.
2. Sign in at https://vercel.com and import the repository.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. In Vercel → Project → Settings → Environment Variables, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy.
6. In Supabase → Authentication → URL Configuration, add your Vercel domain to **Site URL** and **Redirect URLs**. Include the preview/local URLs you use if appropriate.
7. Test public browsing in a private/incognito window. Test upload only with an approved admin account.

## 5. Soundtrack

An approved admin can upload an audio file in Admin → Soundtrack. The file becomes public so visitors can play it. Use music you own or have permission to publish. Browsers generally block autoplay with sound until the visitor interacts with the page, so visitors may need to press **Play music**.

## Important notes

- The site is intentionally public: every photo uploaded to the public `memories` bucket can be viewed by anyone who visits the site. Do not upload private, sensitive, or unapproved photos.
- This starter uses the Supabase publishable/anon key in the browser, protected by RLS. Never put a Supabase `service_role` key in `.env` or frontend code.
- Supabase free-tier storage/bandwidth limits may apply. Large photo libraries may require a paid plan.
- The admin allow-list is managed in Supabase SQL in this starter. The first owner can add/remove approved administrators using the queries above.
- This project is a deployable source package, not a live hosted URL. You must connect your own Supabase and Vercel accounts to publish it.
