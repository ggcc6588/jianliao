-- 简聊：消息收藏
-- 每位用户独立收藏消息，不影响原消息及其他用户。
create table if not exists public.message_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, message_id)
);

alter table public.message_favorites enable row level security;

grant select, insert, delete on public.message_favorites to authenticated;

drop policy if exists message_favorites_read_own on public.message_favorites;
create policy message_favorites_read_own
  on public.message_favorites for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists message_favorites_add_own on public.message_favorites;
create policy message_favorites_add_own
  on public.message_favorites for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.messages m
      where m.id = message_id
        and public.is_conversation_member(m.conversation_id)
    )
  );

drop policy if exists message_favorites_delete_own on public.message_favorites;
create policy message_favorites_delete_own
  on public.message_favorites for delete
  to authenticated
  using (user_id = (select auth.uid()));

create index if not exists message_favorites_user_created_idx
  on public.message_favorites(user_id, created_at desc);
