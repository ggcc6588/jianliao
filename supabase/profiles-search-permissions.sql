-- Allow signed-in Jianliao users to search and display public profile fields.
-- This does not grant permission to modify another user's profile.
grant select on table public.profiles to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
on public.profiles
for select
to authenticated
using (true);
