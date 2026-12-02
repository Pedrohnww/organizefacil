-- Testes da etapa (d): acesso após cancelar, cobranças e avisos do webhook.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@teste.com', '{"full_name":"Ana"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@teste.com', '{"full_name":"Beto"}');

insert into public.payments (user_id, gateway_payment_id, amount_cents, status, paid_at) values
  ('00000000-0000-0000-0000-00000000000a', 'p1', 3500, 'aprovado', now()),
  ('00000000-0000-0000-0000-00000000000b', 'p2', 3500, 'aprovado', now());
insert into public.webhook_events (event_key, topic, resource_id, payload)
  values ('subscription_preapproval:x:1', 'subscription_preapproval', 'x', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', true);

do $$
begin
  assert (select count(*) from public.payments) = 1, 'Ana vê cobranças de outros';
  assert (select count(*) from public.webhook_events) = 0, 'usuário não deveria ler os avisos do webhook';
  begin
    insert into public.payments (user_id, gateway_payment_id, amount_cents, status)
      values ('00000000-0000-0000-0000-00000000000a', 'falsa', 0, 'aprovado');
    assert false, 'usuário conseguiu registrar uma cobrança';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Ana não consegue se dar uma assinatura ativa.
update public.subscriptions set status = 'active';
reset role;
do $$
begin
  assert (select status from public.subscriptions where user_id = '00000000-0000-0000-0000-00000000000a') = 'trialing',
    'Ana mudou a própria assinatura';
end $$;

-- Cancelou com período pago restante: ainda edita. Período acabou: modo leitura.
update public.subscriptions set status = 'canceled', current_period_end = now() + interval '10 days'
  where user_id = '00000000-0000-0000-0000-00000000000a';
set local role authenticated;
do $$ begin assert public.can_write(), 'cancelada no período pago deveria editar'; end $$;
reset role;
update public.subscriptions set current_period_end = now() - interval '1 day'
  where user_id = '00000000-0000-0000-0000-00000000000a';
set local role authenticated;
do $$ begin assert not public.can_write(), 'cancelada e vencida não deveria editar'; end $$;

select 'assinatura_rls: todos os testes passaram' as resultado;
rollback;
