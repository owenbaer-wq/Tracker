-- Run once in Supabase: SQL Editor, New query, paste, Run.
create table if not exists public.tracker (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null,
  data jsonb not null,
  t bigint not null,
  primary key (user_id, key)
);

alter table public.tracker enable row level security;

drop policy if exists "own rows only" on public.tracker;
create policy "own rows only" on public.tracker
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.tracker from anon;
grant select, insert, update, delete on public.tracker to authenticated;
