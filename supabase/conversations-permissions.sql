-- 简聊：彻底解除 conversations 与 conversation_members 之间的 RLS 递归
-- 在 Supabase SQL Editor 中以项目管理员身份完整执行。

grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, delete on public.conversation_members to authenticated;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;

-- SECURITY DEFINER 函数读取底层关系，避免策略互相调用形成递归。
create or replace function public.jianliao_is_conversation_member(target_conversation_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = (select auth.uid())
  );
$$;

create or replace function public.jianliao_is_conversation_owner(target_conversation_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = target_conversation_id
      and c.created_by = (select auth.uid())
  );
$$;

grant execute on function public.jianliao_is_conversation_member(uuid) to authenticated;
grant execute on function public.jianliao_is_conversation_owner(uuid) to authenticated;

do $$
declare p record;
begin
  for p in select policyname from pg_policies
    where schemaname='public' and tablename='conversations'
  loop execute format('drop policy if exists %I on public.conversations',p.policyname); end loop;
  for p in select policyname from pg_policies
    where schemaname='public' and tablename='conversation_members'
  loop execute format('drop policy if exists %I on public.conversation_members',p.policyname); end loop;
end $$;

create policy "jianliao_conversations_select_access"
on public.conversations for select to authenticated
using (
  created_by = (select auth.uid())
  or public.jianliao_is_conversation_member(id)
);

create policy "jianliao_conversations_insert_creator"
on public.conversations for insert to authenticated
with check (created_by = (select auth.uid()));

create policy "jianliao_conversations_update_creator"
on public.conversations for update to authenticated
using (created_by = (select auth.uid()))
with check (created_by = (select auth.uid()));

create policy "jianliao_conversations_delete_creator"
on public.conversations for delete to authenticated
using (created_by = (select auth.uid()));

create policy "jianliao_members_select"
on public.conversation_members for select to authenticated
using (
  user_id = (select auth.uid())
  or public.jianliao_is_conversation_member(conversation_id)
  or public.jianliao_is_conversation_owner(conversation_id)
);

create policy "jianliao_members_insert"
on public.conversation_members for insert to authenticated
with check (
  user_id = (select auth.uid())
  or public.jianliao_is_conversation_owner(conversation_id)
);

create policy "jianliao_members_delete"
on public.conversation_members for delete to authenticated
using (
  user_id = (select auth.uid())
  or public.jianliao_is_conversation_owner(conversation_id)
);


-- 简聊消息表：允许会话成员读取和发送消息，避免 permission denied for table messages。
grant select, insert, update, delete on public.messages to authenticated;
alter table public.messages enable row level security;

do $$
declare p record;
begin
  for p in select policyname from pg_policies
    where schemaname='public' and tablename='messages'
  loop execute format('drop policy if exists %I on public.messages',p.policyname); end loop;
end $$;

create policy "jianliao_messages_select_members"
on public.messages for select to authenticated
using (public.jianliao_is_conversation_member(conversation_id));

create policy "jianliao_messages_insert_members"
on public.messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and public.jianliao_is_conversation_member(conversation_id)
);

create policy "jianliao_messages_update_own"
on public.messages for update to authenticated
using (
  sender_id = (select auth.uid())
  and public.jianliao_is_conversation_member(conversation_id)
)
with check (
  sender_id = (select auth.uid())
  and public.jianliao_is_conversation_member(conversation_id)
);

create policy "jianliao_messages_delete_own"
on public.messages for delete to authenticated
using (
  sender_id = (select auth.uid())
  and public.jianliao_is_conversation_member(conversation_id)
);
