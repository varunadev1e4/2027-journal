-- Run this once in Supabase: SQL Editor > New query > paste > Run
create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  author text not null default '',
  status text not null default 'want' check (status in ('want', 'reading', 'finished')),
  rating smallint check (rating between 1 and 5),
  review text not null default '',
  pages integer check (pages >= 0),
  current_page integer check (current_page >= 0),
  started date,
  finished date,
  created_at timestamptz not null default now()
);
create index books_user on public.books (user_id);
alter table public.books enable row level security;
create policy "own books" on public.books for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
