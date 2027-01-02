-- 简聊朋友圈评论权限修复
-- 在 Supabase SQL Editor 中以项目管理员身份执行。

grant select, insert, update, delete on table public.post_comments to authenticated;
alter table public.post_comments enable row level security;

drop policy if exists "jianliao_post_comments_insert_own" on public.post_comments;
create policy "jianliao_post_comments_insert_own"
on public.post_comments
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.posts p
    where p.id = post_comments.post_id
  )
);

drop policy if exists "jianliao_post_comments_select_visible" on public.post_comments;
create policy "jianliao_post_comments_select_visible"
on public.post_comments
for select
to authenticated
using (
  exists (
    select 1
    from public.posts p
    where p.id = post_comments.post_id
  )
);

drop policy if exists "jianliao_post_comments_update_own" on public.post_comments;
create policy "jianliao_post_comments_update_own"
on public.post_comments
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "jianliao_post_comments_delete_own" on public.post_comments;
create policy "jianliao_post_comments_delete_own"
on public.post_comments
for delete
to authenticated
using (user_id = (select auth.uid()));
