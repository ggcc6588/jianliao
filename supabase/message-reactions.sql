-- Jianliao message reactions
-- Run once in the Supabase SQL Editor for project yxyayazckzuweejqyqld.

create table if not exists public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  reaction text not null check (reaction in ('👍','❤️','😂','😮','😢','🙏')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id),
  constraint message_reactions_message_conversation_fk
    foreign key (message_id, conversation_id)
    references public.messages(id, conversation_id)
    on delete cascade
);

create index if not exists message_reactions_conversation_idx
  on public.message_reactions (conversation_id, message_id);

alter table public.message_reactions enable row level security;

grant select, insert, update, delete on public.message_reactions to authenticated;

drop policy if exists message_reactions_read_members on public.message_reactions;
create policy message_reactions_read_members
on public.message_reactions
for select
to authenticated
using (public.is_conversation_member(conversation_id));

drop policy if exists message_reactions_add_own on public.message_reactions;
create policy message_reactions_add_own
on public.message_reactions
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and public.is_conversation_member(conversation_id)
  and exists (
    select 1 from public.messages m
    where m.id = message_id
      and m.conversation_id = conversation_id
      and m.deleted_at is null
  )
);

drop policy if exists message_reactions_update_own on public.message_reactions;
create policy message_reactions_update_own
on public.message_reactions
for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and public.is_conversation_member(conversation_id)
);

drop policy if exists message_reactions_delete_own on public.message_reactions;
create policy message_reactions_delete_own
on public.message_reactions
for delete
to authenticated
using (user_id = (select auth.uid()));

do $$
begin
  alter publication supabase_realtime add table public.message_reactions;
exception when duplicate_object then
  null;
end $$;
