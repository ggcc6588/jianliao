-- 简聊：修复好友发起私聊时 conversation_members 被 RLS 拦截
grant select, insert, delete on table public.conversation_members to authenticated;
alter table public.conversation_members enable row level security;

-- 用 SECURITY DEFINER 避免成员查询策略产生递归。
create or replace function public.jianliao_is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = (select auth.uid())
  );
$$;
grant execute on function public.jianliao_is_conversation_member(uuid) to authenticated;

do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'conversation_members'
  loop
    execute format('drop policy if exists %I on public.conversation_members', p.policyname);
  end loop;
end $$;

create policy "jianliao_members_select"
on public.conversation_members for select to authenticated
using (
  user_id = (select auth.uid())
  or public.jianliao_is_conversation_member(conversation_id)
  or exists (
    select 1 from public.conversations c
    where c.id = conversation_members.conversation_id
      and c.created_by = (select auth.uid())
  )
);

create policy "jianliao_members_insert"
on public.conversation_members for insert to authenticated
with check (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.conversations c
    where c.id = conversation_members.conversation_id
      and c.created_by = (select auth.uid())
  )
);

create policy "jianliao_members_delete"
on public.conversation_members for delete to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.conversations c
    where c.id = conversation_members.conversation_id
      and c.created_by = (select auth.uid())
  )
);
