-- Jianliao web push subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

grant select, insert, update, delete on public.push_subscriptions to authenticated;

drop policy if exists push_subscriptions_read_own on public.push_subscriptions;
create policy push_subscriptions_read_own
on public.push_subscriptions for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists push_subscriptions_add_own on public.push_subscriptions;
create policy push_subscriptions_add_own
on public.push_subscriptions for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists push_subscriptions_update_own on public.push_subscriptions;
create policy push_subscriptions_update_own
on public.push_subscriptions for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists push_subscriptions_delete_own on public.push_subscriptions;
create policy push_subscriptions_delete_own
on public.push_subscriptions for delete
to authenticated
using (user_id = (select auth.uid()));

create index if not exists push_subscriptions_user_id_idx
on public.push_subscriptions (user_id);
