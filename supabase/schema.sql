-- Run this in the Supabase SQL editor.

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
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

-- Open policies: anyone with the publishable key can read and write.
-- Replace these with auth-based policies later if you add login.
create policy "anon read goals" on goals for select to anon using (true);
create policy "anon insert goals" on goals for insert to anon with check (true);
create policy "anon update goals" on goals for update to anon using (true);
create policy "anon delete goals" on goals for delete to anon using (true);

create policy "anon read deposits" on deposits for select to anon using (true);
create policy "anon insert deposits" on deposits for insert to anon with check (true);
create policy "anon delete deposits" on deposits for delete to anon using (true);

grant select, insert, update, delete on goals to anon;
grant select, insert, delete on deposits to anon;
