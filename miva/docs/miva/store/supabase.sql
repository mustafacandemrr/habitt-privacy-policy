-- Miva accounts and cloud backup (owner decision 2026-12-18).
-- Run once in the Supabase project: Dashboard → SQL Editor → paste → Run. Safe to run again.

-- One row per user: the whole Miva data (transactions, goals, vaults, challenges, budget) as JSON.
create table if not exists public.miva_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- The server sets the time, so phones with a wrong clock cannot confuse sync.
create or replace function public.miva_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists miva_data_touch on public.miva_data;
create trigger miva_data_touch before insert or update on public.miva_data for each row execute function public.miva_touch();

-- Data API access: only signed-in users, never the anonymous key (works with "grant access automatically" off).
revoke all on table public.miva_data from anon, public;
grant select, insert, update, delete on table public.miva_data to authenticated;

-- Row Level Security: a signed-in user reads and writes only their own row. Nobody else, not even other users.
alter table public.miva_data enable row level security;
drop policy if exists "own row: read" on public.miva_data;
drop policy if exists "own row: insert" on public.miva_data;
drop policy if exists "own row: update" on public.miva_data;
drop policy if exists "own row: delete" on public.miva_data;
create policy "own row: read" on public.miva_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "own row: insert" on public.miva_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own row: update" on public.miva_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own row: delete" on public.miva_data for delete to authenticated using ((select auth.uid()) = user_id);

-- Size guard: a Miva backup is a few hundred KB at most; refuse anything absurd.
alter table public.miva_data drop constraint if exists miva_data_size;
alter table public.miva_data add constraint miva_data_size check (pg_column_size(data) < 5000000);

-- "Delete Account" in the app: removes the signed-in user; their backup goes with them (on delete cascade).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
