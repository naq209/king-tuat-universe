-- KING TUẤT — guestbook (sổ lưu bút). Adds one table; nothing else changes.
-- Anyone can sign. A line shows publicly only after an admin approves it.
-- Only admins (public.is_admin()) can approve, hide or delete.
create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  message text not null check (char_length(btrim(message)) between 1 and 600),
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
create index if not exists guestbook_entries_approved_created_idx on public.guestbook_entries (approved, created_at desc);

alter table public.guestbook_entries enable row level security;

-- Visitors may only write a name and a message; they can never set "approved".
revoke all on public.guestbook_entries from anon, authenticated;
grant select on public.guestbook_entries to anon, authenticated;
grant insert (name, message) on public.guestbook_entries to anon, authenticated;
grant update (approved, approved_at), delete on public.guestbook_entries to authenticated;

drop policy if exists "Public reads approved guestbook" on public.guestbook_entries;
create policy "Public reads approved guestbook" on public.guestbook_entries
for select to anon, authenticated using (approved or public.is_admin());

drop policy if exists "Anyone signs the guestbook" on public.guestbook_entries;
create policy "Anyone signs the guestbook" on public.guestbook_entries
for insert to anon, authenticated with check (approved = false and approved_at is null);

drop policy if exists "Admins approve guestbook" on public.guestbook_entries;
create policy "Admins approve guestbook" on public.guestbook_entries
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins delete guestbook" on public.guestbook_entries;
create policy "Admins delete guestbook" on public.guestbook_entries
for delete to authenticated using (public.is_admin());
