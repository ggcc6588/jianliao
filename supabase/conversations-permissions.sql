-- 简聊 conversations 表权限修复（完整版本）
-- 请在 Supabase SQL Editor 中以项目管理员身份执行。

grant select, insert, update on table public.conversations to authenticated;
alter table public.conversations enable row level security;

-- 清理这张表上可能冲突的旧策略，避免旧的 restrictive policy 继续拦截。
do $$
declare
  p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'conversations'
  loop
    execute format('drop policy if exists %I on public.conversations', p.policyname);
  end loop;
end
$$;

-- 创建者可以读取刚创建的会话；参与者也可以读取会话。
create policy "jianliao_conversations_select_access"
on public.conversations
for select
to authenticated
using (
  created_by = (select auth.uid())
  or exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = conversations.id
      and cm.user_id = (select auth.uid())
  )
);

-- 只能以自己的用户 ID 创建会话。
create policy "jianliao_conversations_insert_creator"
on public.conversations
for insert
to authenticated
with check (created_by = (select auth.uid()));

-- 只有会话创建者可以修改会话资料。
create policy "jianliao_conversations_update_creator"
on public.conversations
for update
to authenticated
using (created_by = (select auth.uid()))
with check (created_by = (select auth.uid()));
