-- Run this in the Supabase SQL editor on the KIDS project, once, on a fresh project.
-- every row belongs to the signed-in parent who made it. anon (no sign in) gets nothing.

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  target numeric not null check (target > 0),
  created_at timestamptz not null default now()
);

create table if not exists deposits (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references goals(id) on delete cascade,
  amount numeric not null check (amount > 0),
  created_at timestamptz not null default now()
);

alter table goals enable row level security;
alter table deposits enable row level security;

-- goals: only the owner, and only while signed in
create policy "owner read goals" on goals for select to authenticated
  using (owner_id = auth.uid());
create policy "owner insert goals" on goals for insert to authenticated
  with check (owner_id = auth.uid());
create policy "owner update goals" on goals for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner delete goals" on goals for delete to authenticated
  using (owner_id = auth.uid());

-- deposits follow the goal they belong to
create policy "owner read deposits" on deposits for select to authenticated
  using (exists (select 1 from goals g where g.id = deposits.goal_id and g.owner_id = auth.uid()));
create policy "owner insert deposits" on deposits for insert to authenticated
  with check (exists (select 1 from goals g where g.id = deposits.goal_id and g.owner_id = auth.uid()));
create policy "owner delete deposits" on deposits for delete to authenticated
  using (exists (select 1 from goals g where g.id = deposits.goal_id and g.owner_id = auth.uid()));

-- no grants to anon. signed-in users only.
grant select, insert, update, delete on goals to authenticated;
grant select, insert, delete on deposits to authenticated;
