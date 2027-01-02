-- 修复简聊 conversations 表权限
-- 在 Supabase SQL Editor 中以项目管理员身份执行。

grant select, insert, update on table public.conversations to authenticated;
alter table public.conversations enable row level security;

drop policy if exists "jianliao_conversations_select_member" on public.conversations;
create policy "jianliao_conversations_select_member"
on public.conversations
for select
to authenticated
using (
  exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = conversations.id
      and cm.user_id = (select auth.uid())
  )
);

drop policy if exists "jianliao_conversations_insert_creator" on public.conversations;
create policy "jianliao_conversations_insert_creator"
on public.conversations
for insert
to authenticated
with check (created_by = (select auth.uid()));

drop policy if exists "jianliao_conversations_update_creator" on public.conversations;
create policy "jianliao_conversations_update_creator"
on public.conversations
for update
to authenticated
using (created_by = (select auth.uid()))
with check (created_by = (select auth.uid()));
