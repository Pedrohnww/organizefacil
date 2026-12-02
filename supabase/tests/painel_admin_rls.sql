-- Testes do painel do admin: só o admin vê os números e a lista, e o suporte fica registrado.
begin;

insert into auth.users (id, email, raw_user_meta_data, created_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'ana@teste.com', '{"full_name":"Ana Souza"}', now() - interval '20 days'),
  ('00000000-0000-0000-0000-0000000000b1', 'beto@teste.com', '{"full_name":"Beto"}', now() - interval '2 days'),
  ('00000000-0000-0000-0000-0000000000c1', 'admin@teste.com', '{"full_name":"Admin"}', now() - interval '40 days');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000c1';

-- Ana assina e pagou; o teste do Beto segue valendo; o do admin já venceu.
update public.subscriptions set status = 'active', current_period_end = now() + interval '20 days'
  where user_id = '00000000-0000-0000-0000-0000000000a1';
update public.subscriptions set trial_ends_at = now() - interval '1 day'
  where user_id = '00000000-0000-0000-0000-0000000000c1';
insert into public.payments (user_id, gateway_payment_id, amount_cents, status, paid_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'p1', 3500, 'aprovado', now()),
  ('00000000-0000-0000-0000-0000000000a1', 'p0', 3500, 'recusado', null);

-- Usuário comum não chama nenhuma função de admin.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', true);
do $$
begin
  begin perform public.admin_overview(); assert false, 'Beto viu o painel';
  exception when insufficient_privilege then null; end;
  begin perform * from public.admin_users(); assert false, 'Beto viu a lista de usuários';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_user_detail('00000000-0000-0000-0000-0000000000a1'); assert false, 'Beto viu a ficha da Ana';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_extend_trial('00000000-0000-0000-0000-0000000000b1', 30); assert false, 'Beto estendeu o próprio teste';
  exception when insufficient_privilege then null; end;
  assert (select count(*) from public.admin_actions) = 0, 'Beto leu o registro do admin';
end $$;
reset role;

-- Visitante sem conta nem consegue chamar.
set local role anon;
do $$
begin
  begin perform public.admin_overview(); assert false, 'anônimo viu o painel';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Admin vê os números certos.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1"}', true);
do $$
declare o jsonb; n integer;
begin
  o := public.admin_overview();
  assert (o ->> 'users_total')::int = 3, 'total de usuários errado';
  assert (o ->> 'users_7d')::int = 1, 'novos em 7 dias errado';
  assert (o ->> 'active')::int = 1, 'assinantes errado';
  assert (o ->> 'trialing')::int = 1, 'em teste errado';
  assert (o ->> 'expired')::int = 1, 'teste vencido deveria contar como expirado';
  assert (o ->> 'mrr_cents')::int = 3500, 'MRR errado';
  assert (o ->> 'revenue_month_cents')::int = 3500, 'receita do mês errada';
  assert (o ->> 'payments_failed_30d')::int = 1, 'cobrança recusada não contou';

  select count(*) into n from public.admin_users('souza');
  assert n = 1, 'busca por nome falhou';
  select count(*) into n from public.admin_users(null, 'active');
  assert n = 1, 'filtro por situação falhou';
  assert (select paid_total_cents from public.admin_users('ana@')) = 3500, 'total pago errado';
  assert (select total_count from public.admin_users(null, null, 1, 0)) = 3, 'contagem total errada';

  assert (select count(*) from public.admin_signups_daily(30)) = 30, 'deveria ter 30 dias';
  assert (select sum(signups) from public.admin_signups_daily(30)) = 2, 'cadastros nos 30 dias errado';
  assert (select revenue_cents from public.admin_revenue_monthly(12) order by month desc limit 1) = 3500, 'receita mensal errada';

  o := public.admin_user_detail('00000000-0000-0000-0000-0000000000a1');
  assert o ->> 'email' = 'ana@teste.com', 'ficha errada';
  assert jsonb_array_length(o -> 'payments') = 2, 'cobranças da ficha erradas';

  -- Estende o teste vencido do admin (conta de teste) e não o da assinante.
  perform public.admin_extend_trial('00000000-0000-0000-0000-0000000000c1', 7);
  begin perform public.admin_extend_trial('00000000-0000-0000-0000-0000000000a1', 7); assert false, 'estendeu teste de assinante';
  exception when invalid_parameter_value then null; end;
  begin perform public.admin_extend_trial('00000000-0000-0000-0000-0000000000b1', 0); assert false, 'aceitou 0 dias';
  exception when invalid_parameter_value then null; end;
  assert (select count(*) from public.admin_actions) = 1, 'ação não ficou registrada';
  begin
    insert into public.admin_actions (action) values ('estender_teste');
    assert false, 'admin escreveu direto no registro';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

do $$
begin
  assert (select status = 'trialing' and trial_ends_at > now() + interval '6 days'
          from public.subscriptions where user_id = '00000000-0000-0000-0000-0000000000c1'), 'teste não foi estendido';
end $$;

-- Admin com teste vencido continua podendo escrever; usuário comum com teste vencido não.
update public.subscriptions set status = 'expired', trial_ends_at = now() - interval '1 day'
  where user_id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1"}', true);
do $$ begin assert public.can_write(), 'admin ficou em modo leitura'; end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', true);
do $$ begin assert not public.can_write(), 'usuário com teste vencido conseguiu escrever'; end $$;
reset role;

select 'painel_admin_rls: todos os testes passaram' as resultado;
rollback;
