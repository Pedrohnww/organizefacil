-- Ajustes apontados pelo Security Advisor do Supabase.
-- 1) Funções de trigger não devem ser chamáveis pela API (/rest/v1/rpc).
-- 2) Funções usadas pela RLS ficam só para quem está logado.
-- 3) set_updated_at com search_path fixo.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_new_household() from public, anon, authenticated;
revoke execute on function public.validate_category() from public, anon, authenticated;
revoke execute on function public.validate_transaction() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

revoke execute on function public.can_write() from public, anon;
revoke execute on function public.current_household_id() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_household_member(uuid) from public, anon;
grant execute on function public.can_write() to authenticated;
grant execute on function public.current_household_id() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_household_member(uuid) to authenticated;

-- Índices das chaves estrangeiras que o Performance Advisor apontou.
create index if not exists accounts_created_by_idx on public.accounts (created_by);
create index if not exists categories_parent_idx on public.categories (parent_id);
create index if not exists households_owner_idx on public.households (owner_id);
create index if not exists transactions_created_by_idx on public.transactions (created_by);
