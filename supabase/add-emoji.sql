-- Run this in the Supabase SQL editor once.
alter table goals add column if not exists emoji text not null default '🎯';
