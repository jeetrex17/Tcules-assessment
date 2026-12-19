-- Meeting Action Tracker schema. Run once in the Supabase SQL editor.

create extension if not exists pgcrypto;

create table if not exists meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  meeting_date date not null default current_date,
  raw_notes text not null,
  summary text,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meetings(id) on delete cascade,
  title text not null,
  description text,
  owner text,                     -- null = unassigned
  deadline date,                  -- null = no deadline
  deadline_text text,             -- original phrase, e.g. "by next Friday"
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  source_quote text,              -- exact sentence(s) the task came from
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists decisions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references meetings(id) on delete cascade,
  text text not null,
  source_quote text
);

create index if not exists tasks_meeting_id_idx on tasks (meeting_id);
create index if not exists tasks_status_position_idx on tasks (status, position);
create index if not exists decisions_meeting_id_idx on decisions (meeting_id);

-- Keep updated_at current.
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tasks_set_updated_at on tasks;
create trigger tasks_set_updated_at
  before update on tasks
  for each row execute function set_updated_at();

-- The app only talks to the database from the server with the service-role key,
-- which bypasses RLS. Enabling RLS with no policies blocks the public anon key.
alter table meetings enable row level security;
alter table tasks enable row level security;
alter table decisions enable row level security;
