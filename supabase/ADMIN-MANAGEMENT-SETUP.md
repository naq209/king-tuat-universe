# Deploy the Admin Management function

The website UI and the secure Supabase Edge Function source are committed to this repository.

## One-time Supabase deployment

1. Open the Supabase project dashboard for project `upwqxuclcnerqwjbnfew`.
2. Open **Edge Functions**.
3. Choose **Deploy a new function** and use the Dashboard editor (or deploy with the Supabase CLI).
4. Create a function named exactly `admin-management`.
5. Copy the source from `supabase/functions/admin-management/index.ts` in this repository into the function editor and deploy it.
6. Keep JWT verification enabled. The function checks the signed-in user's session and confirms their `admin_members.role` is `owner` before performing any action.

Supabase Edge Functions normally provide `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` as server-side environment variables. If the project does not provide them automatically, add them under the function's secrets. Never put the service-role key in Vercel, frontend code, or a public repository.

## Database prerequisite

The existing `public.admin_members` table must have a `role` column constrained to `owner` or `admin`, and the site owner's row must have role `owner`. This project's owner role was previously set in the SQL Editor.

## How it works

- Only an authenticated Owner can list, invite, or revoke administrators.
- Inviting sends a Supabase invitation email. The recipient sets their own password.
- Revoking removes the user's row from `admin_members`; it does not delete their personal Supabase account.
- Owner accounts cannot be revoked through this function.
