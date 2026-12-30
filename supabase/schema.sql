-- Run this once in Supabase: SQL Editor > New query > paste > Run
create table public.journal_entries (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_date date not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, entry_date)
);
create table public.journal_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  habits jsonb not null default '[]'::jsonb
);
-- Row Level Security: each person can only see and change their own rows
alter table public.journal_entries enable row level security;
alter table public.journal_settings enable row level security;
create policy "own entries" on public.journal_entries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own settings" on public.journal_settings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
