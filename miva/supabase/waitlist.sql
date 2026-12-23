-- Miva website waitlist. Run once in the Supabase SQL editor of project sanaystvkiwmdehvgrva.
create table if not exists public.miva_waitlist (
  id bigint generated always as identity primary key,
  email text not null unique check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  lang text not null default 'en' check (lang in ('en','tr','es','pt','fr','de')),
  created_at timestamptz not null default now()
);
alter table public.miva_waitlist enable row level security;
revoke all on public.miva_waitlist from anon, authenticated;
grant insert (email, lang) on public.miva_waitlist to anon;
drop policy if exists "website can join the waitlist" on public.miva_waitlist;
create policy "website can join the waitlist" on public.miva_waitlist
  for insert to anon with check (true);
-- Nobody can read the list through the API; read it in the dashboard (Table Editor).
