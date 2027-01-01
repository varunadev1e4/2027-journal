-- My Daybook: complete database setup.
-- Run this ONE file in Supabase: SQL Editor > New query > paste all > Run.
-- It is safe to run again: it only adds what is missing and keeps your data.

create table if not exists public.journal_entries (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_date date not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, entry_date)
);
create table if not exists public.journal_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  habits jsonb not null default '[]'::jsonb
);

create table if not exists public.books (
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
create index if not exists books_user on public.books (user_id);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  category text not null default 'Other',
  method text not null default 'UPI',
  note text not null default '',
  spent_on date not null,
  created_at timestamptz not null default now()
);
create index if not exists expenses_user_date on public.expenses (user_id, spent_on);
create table if not exists public.money_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  budget numeric(12,2),
  categories jsonb
);
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default '',
  body text not null default '',
  pinned boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists notes_user on public.notes (user_id);
create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  first_due date,
  due date,
  repeat text not null default 'none' check (repeat in ('none','daily','weekly','monthly','yearly')),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists todos_user on public.todos (user_id);

create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  kind text not null default 'Movie' check (kind in ('Movie', 'Series')),
  language text not null default '',
  genre text not null default '',
  platform text not null default '',
  status text not null default 'want' check (status in ('want', 'watching', 'watched')),
  rating smallint check (rating between 1 and 5),
  review text not null default '',
  progress text not null default '',
  watched date,
  created_at timestamptz not null default now()
);
create index if not exists movies_user on public.movies (user_id);

-- columns added later
alter table public.books add column if not exists genre text not null default '';
alter table public.movies add column if not exists genre text not null default '';

-- Security: each person can only see and change their own rows
do $$
declare r record;
begin
  for r in select * from (values
    ('journal_entries', 'own entries'),
    ('journal_settings', 'own settings'),
    ('books', 'own books'),
    ('expenses', 'own expenses'),
    ('money_settings', 'own money settings'),
    ('notes', 'own notes'),
    ('todos', 'own todos'),
    ('movies', 'own movies')
  ) as p(tbl, pol)
  loop
    execute format('alter table public.%I enable row level security', r.tbl);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = r.tbl and policyname = r.pol) then
      execute format('create policy %I on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', r.pol, r.tbl);
    end if;
  end loop;
end $$;

-- Copy old "Money spent" values from the journal into Expenses (only once)
insert into public.expenses (user_id, amount, note, spent_on)
select j.user_id, (j.data->>'spent')::numeric, 'From journal', j.entry_date
from public.journal_entries j
where (case when j.data->>'spent' ~ '^[0-9]+(\.[0-9]+)?$' then (j.data->>'spent')::numeric else 0 end) > 0
  and not exists (select 1 from public.expenses e where e.user_id = j.user_id and e.spent_on = j.entry_date and e.note = 'From journal');
