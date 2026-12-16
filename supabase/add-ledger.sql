-- Run this in the Supabase SQL editor once.
-- adds notes to deposits, and lets the owner edit their deposits (the ledger's edit button).

alter table deposits add column if not exists note text not null default '' check (char_length(note) <= 140);

create policy "owner update deposits" on deposits for update to authenticated
  using (exists (select 1 from goals g where g.id = deposits.goal_id and g.owner_id = auth.uid()))
  with check (exists (select 1 from goals g where g.id = deposits.goal_id and g.owner_id = auth.uid()));

grant update on deposits to authenticated;
