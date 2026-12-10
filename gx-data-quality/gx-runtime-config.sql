-- GX connection settings live in the existing encrypted Supabase Vault.
-- This grants no new business-table permissions and creates no business table.
create or replace function public.gx_runtime_config()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select decrypted_secret::jsonb
  from vault.decrypted_secrets
  where name = 'gx_runtime_v1'
  limit 1
$$;
revoke all on function public.gx_runtime_config() from public, anon, authenticated;
grant execute on function public.gx_runtime_config() to service_role;
comment on function public.gx_runtime_config() is 'GX service connection configuration; backend service role only';
