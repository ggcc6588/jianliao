-- 简聊：消息引用回复
-- 为消息增加可选的被引用消息 ID，不影响旧消息。
alter table public.messages
  add column if not exists reply_to uuid
  references public.messages(id) on delete set null;

create index if not exists messages_reply_to_idx
  on public.messages(reply_to);

