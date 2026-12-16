-- Run this in the Supabase SQL editor once. The goals page needs this table to load.
-- one saving plan per goal: a fixed amount every week (weekday) or every payday.

create table if not exists schedules (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null unique references goals(id) on delete cascade,
  frequency text not null check (frequency in ('weekly', 'payday')),
  weekday int check (weekday between 0 and 6),
  amount numeric not null check (amount > 0),
  created_at timestamptz not null default now()
);

alter table schedules enable row level security;

-- same open policies as the other tables
create policy "anon read schedules" on schedules for select to anon using (true);
create policy "anon insert schedules" on schedules for insert to anon with check (true);
create policy "anon update schedules" on schedules for update to anon using (true);
create policy "anon delete schedules" on schedules for delete to anon using (true);

grant select, insert, update, delete on schedules to anon;
