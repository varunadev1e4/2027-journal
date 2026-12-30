-- Run once in Supabase (SQL Editor), after schema.sql and books.sql
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  category text not null default 'Other',
  method text not null default 'UPI',
  note text not null default '',
  spent_on date not null,
  created_at timestamptz not null default now()
);
create index expenses_user_date on public.expenses (user_id, spent_on);
create table public.money_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  budget numeric(12,2),
  categories jsonb
);
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default '',
  body text not null default '',
  pinned boolean not null default false,
  updated_at timestamptz not null default now()
);
create index notes_user on public.notes (user_id);
create table public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  first_due date,
  due date,
  repeat text not null default 'none' check (repeat in ('none','daily','weekly','monthly','yearly')),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index todos_user on public.todos (user_id);

alter table public.expenses enable row level security;
alter table public.money_settings enable row level security;
alter table public.notes enable row level security;
alter table public.todos enable row level security;
create policy "own expenses" on public.expenses for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own money settings" on public.money_settings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own notes" on public.notes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own todos" on public.todos for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Copy any old "Money spent" values from the journal into Expenses
insert into public.expenses (user_id, amount, note, spent_on)
select user_id, (data->>'spent')::numeric, 'From journal', entry_date
from public.journal_entries
where data->>'spent' ~ '^[0-9]+(\.[0-9]+)?$' and (data->>'spent')::numeric > 0;
