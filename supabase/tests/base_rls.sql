-- Testes de RLS da migração base. Rode com psql contra um banco de teste:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/base_rls.sql
-- Tudo acontece numa transação desfeita no fim.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@teste.com', '{"full_name":"Ana","terms_version":"2026-12-01"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@teste.com', '{"full_name":"Beto"}');

-- Cadastro cria perfil, household, membro e teste de 7 dias.
do $$
begin
  assert (select count(*) from public.profiles) = 2, 'perfis não criados';
  assert (select count(*) from public.households) = 2, 'households não criados';
  assert (select count(*) from public.household_members where role = 'owner') = 2, 'membros não criados';
  assert (select count(*) from public.subscriptions where status = 'trialing'
          and trial_ends_at between now() + interval '6 days 23 hours' and now() + interval '7 days 1 hour') = 2,
         'teste de 7 dias não criado';
  assert (select count(*) from public.consents) = 2, 'consentimentos não registrados';
end $$;

-- Como Ana
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', true);

do $$
begin
  assert (select count(*) from public.profiles) = 1, 'Ana vê perfis de outros';
  assert (select count(*) from public.subscriptions) = 1, 'Ana vê assinaturas de outros';
  assert (select count(*) from public.households) = 1, 'Ana vê households de outros';
  assert public.can_write(), 'Ana em teste deveria poder escrever';
end $$;

-- Ana edita o próprio nome, mas não consegue virar admin nem mexer no perfil do Beto.
update public.profiles set full_name = 'Ana Souza';
do $$
begin
  assert (select full_name from public.profiles) = 'Ana Souza', 'Ana não conseguiu editar o nome';
  begin
    update public.profiles set is_admin = true;
    assert false, 'Ana conseguiu se promover a admin';
  exception when insufficient_privilege then null;
  end;
end $$;
update public.profiles set full_name = 'invadido' where id = '00000000-0000-0000-0000-00000000000b';

-- Ana não consegue alterar a própria assinatura.
update public.subscriptions set status = 'active';
do $$
begin
  assert (select status from public.subscriptions) = 'trialing', 'Ana alterou a própria assinatura';
end $$;

-- Volta para o dono do banco e confere o perfil do Beto.
reset role;
do $$
begin
  assert (select full_name from public.profiles where id = '00000000-0000-0000-0000-00000000000b') = 'Beto',
         'Ana alterou o perfil do Beto';
end $$;

-- Teste vencido: modo leitura. Carência de 5 dias em past_due.
update public.subscriptions set trial_ends_at = now() - interval '1 minute'
  where user_id = '00000000-0000-0000-0000-00000000000a';
set local role authenticated;
do $$ begin assert not public.can_write(), 'teste vencido ainda escreve'; end $$;

reset role;
update public.subscriptions set status = 'past_due', current_period_end = now() - interval '4 days'
  where user_id = '00000000-0000-0000-0000-00000000000a';
set local role authenticated;
do $$ begin assert public.can_write(), 'carência de 5 dias não respeitada'; end $$;

reset role;
update public.subscriptions set current_period_end = now() - interval '6 days'
  where user_id = '00000000-0000-0000-0000-00000000000a';
set local role authenticated;
do $$ begin assert not public.can_write(), 'escrita liberada depois da carência'; end $$;

-- Sem login, nada aparece.
reset role;
set local role anon;
select set_config('request.jwt.claims', '', true);
do $$ begin assert (select count(*) from public.profiles) = 0, 'anônimo vê perfis'; end $$;

reset role;
select 'base_rls: todos os testes passaram' as resultado;
rollback;
