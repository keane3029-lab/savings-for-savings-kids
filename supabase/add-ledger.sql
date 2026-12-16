-- Run this in the Supabase SQL editor once.
-- adds notes to deposits, and lets the app edit deposits (the ledger's edit button).

alter table deposits add column if not exists note text not null default '' check (char_length(note) <= 140);

create policy "anon update deposits" on deposits for update to anon using (true) with check (true);

grant update on deposits to anon;
