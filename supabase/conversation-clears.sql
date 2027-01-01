create table if not exists public.conversation_clears (
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  cleared_at timestamptz not null default now(),
  primary key (user_id, conversation_id)
);

alter table public.conversation_clears enable row level security;
grant select, insert, update, delete on public.conversation_clears to authenticated;

drop policy if exists conversation_clears_read_own on public.conversation_clears;
create policy conversation_clears_read_own on public.conversation_clears
for select to authenticated using (user_id = auth.uid());

drop policy if exists conversation_clears_add_own on public.conversation_clears;
create policy conversation_clears_add_own on public.conversation_clears
for insert to authenticated with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = conversation_id and cm.user_id = auth.uid()
  )
);

drop policy if exists conversation_clears_update_own on public.conversation_clears;
create policy conversation_clears_update_own on public.conversation_clears
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists conversation_clears_delete_own on public.conversation_clears;
create policy conversation_clears_delete_own on public.conversation_clears
for delete to authenticated using (user_id = auth.uid());

create index if not exists conversation_clears_user_id_idx
on public.conversation_clears(user_id, conversation_id);