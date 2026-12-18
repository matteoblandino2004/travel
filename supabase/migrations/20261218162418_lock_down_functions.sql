-- Helper functions are only for row-level security and the sign-up trigger, not for direct API calls.
-- is_friend and can_see run inside policies, so signed-in users keep EXECUTE; visitors who aren't signed in lose it.
revoke execute on function public.is_friend(uuid) from public, anon;
revoke execute on function public.can_see(uuid) from public, anon;
grant execute on function public.is_friend(uuid) to authenticated, service_role;
grant execute on function public.can_see(uuid) to authenticated, service_role;

-- The sign-up trigger fires as the auth service; nobody needs to call it directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
