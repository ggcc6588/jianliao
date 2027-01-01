-- Jianliao message edit and delete support
-- Run once in the Supabase SQL Editor for project yxyayazckzuweejqyqld.

alter table public.messages
  add column if not exists deleted_at timestamptz;

create index if not exists messages_deleted_at_idx
  on public.messages (deleted_at)
  where deleted_at is not null;

-- The app uses the existing own-message UPDATE permission (also used by recall).
-- This check confirms that the column is available after the migration.
