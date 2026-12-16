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

-- schedules follow the goal they belong to, owner only
create policy "owner read schedules" on schedules for select to authenticated
  using (exists (select 1 from goals g where g.id = schedules.goal_id and g.owner_id = auth.uid()));
create policy "owner insert schedules" on schedules for insert to authenticated
  with check (exists (select 1 from goals g where g.id = schedules.goal_id and g.owner_id = auth.uid()));
create policy "owner update schedules" on schedules for update to authenticated
  using (exists (select 1 from goals g where g.id = schedules.goal_id and g.owner_id = auth.uid()))
  with check (exists (select 1 from goals g where g.id = schedules.goal_id and g.owner_id = auth.uid()));
create policy "owner delete schedules" on schedules for delete to authenticated
  using (exists (select 1 from goals g where g.id = schedules.goal_id and g.owner_id = auth.uid()));

grant select, insert, update, delete on schedules to authenticated;
