-- Run this in the Supabase SQL editor once.
-- adds an optional target date to goals, used for the pace calculator.

alter table goals add column if not exists deadline date;
