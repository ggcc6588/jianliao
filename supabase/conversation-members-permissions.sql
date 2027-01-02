-- 简聊：修复好友发起私聊时 conversation_members 插入被 RLS 拦截
grant select, insert on table public.conversation_members to authenticated;
alter table public.conversation_members enable row level security;

-- 当前用户可以把自己加入会话；会话创建者可以把另一位好友加入自己创建的会话。
drop policy if exists "jianliao_conversation_members_insert" on public.conversation_members;
create policy "jianliao_conversation_members_insert"
on public.conversation_members
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  or exists (
    select 1
    from public.conversations c
    where c.id = conversation_members.conversation_id
      and c.created_by = (select auth.uid())
  )
);

-- 允许创建者读取刚创建会话的成员，便于加载对话列表。
drop policy if exists "jianliao_conversation_members_select_creator" on public.conversation_members;
create policy "jianliao_conversation_members_select_creator"
on public.conversation_members
for select
to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1
    from public.conversations c
    where c.id = conversation_members.conversation_id
      and c.created_by = (select auth.uid())
  )
);
