-- Testes da etapa (c): cartões e faturas, orçamento, metas, dívidas, assinaturas e importação.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/organizadores_rls.sql
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a2', 'ana2@teste.com', '{"full_name":"Ana"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'beto2@teste.com', '{"full_name":"Beto"}');

-- Mês da fatura: fecha dia 5 e vence dia 12 (mesmo mês); fecha 25 e vence 5 (mês seguinte).
do $$
begin
  assert public.statement_month_for('2026-12-05', 5, 12) = '2026-12-01', 'compra no fechamento';
  assert public.statement_month_for('2026-12-06', 5, 12) = '2027-01-01', 'compra após o fechamento';
  assert public.statement_month_for('2026-12-20', 25, 5) = '2027-01-01', 'vencimento no mês seguinte';
  assert public.statement_month_for('2026-12-26', 25, 5) = '2027-02-01', 'após fechamento com vencimento no mês seguinte';
end $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2"}', true);

insert into public.accounts (id, name, type, initial_balance_cents) values
  ('20000000-0000-0000-0000-000000000001', 'Conta Ana', 'corrente', 300000);
insert into public.credit_cards (id, name, limit_cents, closing_day, due_day, payment_account_id) values
  ('20000000-0000-0000-0000-0000000000c1', 'Cartão Ana', 500000, 5, 12, '20000000-0000-0000-0000-000000000001');

-- Compra no cartão não mexe no saldo da conta; entra na fatura pela data.
insert into public.transactions (kind, amount_cents, date, description, card_id, category_id, status)
select 'despesa', 12000, '2026-12-03', 'Farmácia', '20000000-0000-0000-0000-0000000000c1', c.id, 'pendente'
from public.categories c where c.name = 'Farmácia';
insert into public.transactions (kind, amount_cents, date, description, card_id, status)
values ('despesa', 8000, '2026-12-10', 'Livro', '20000000-0000-0000-0000-0000000000c1', 'pendente');

do $$
begin
  assert (select statement_month from public.transactions where description = 'Farmácia') = '2026-12-01', 'fatura de dezembro';
  assert (select statement_month from public.transactions where description = 'Livro') = '2027-01-01', 'fatura de janeiro';
  assert (select balance_cents from public.account_balances where id = '20000000-0000-0000-0000-000000000001') = 300000,
    'compra no cartão alterou o saldo da conta';
  assert (select total_cents from public.card_statements where statement_month = '2026-12-01') = 12000, 'total da fatura';
end $$;

-- Pagar a fatura: sai da conta, abate a fatura e não conta como despesa.
insert into public.transactions (kind, amount_cents, date, description, account_id, card_id, statement_month, status)
values ('transferencia', 12000, '2026-12-12', 'Pagamento da fatura', '20000000-0000-0000-0000-000000000001',
        '20000000-0000-0000-0000-0000000000c1', '2026-12-15', 'pago');

do $$
begin
  assert (select statement_month from public.transactions where description = 'Pagamento da fatura') = '2026-12-01',
    'mês da fatura paga normalizado';
  assert (select paid_cents from public.card_statements where statement_month = '2026-12-01') = 12000, 'fatura paga';
  assert (select balance_cents from public.account_balances where id = '20000000-0000-0000-0000-000000000001')
    = 300000 - case when (now() at time zone 'America/Sao_Paulo')::date >= '2026-12-12' then 12000 else 0 end,
    'pagamento não saiu da conta';
end $$;

-- Lançamento não pode estar numa conta e num cartão ao mesmo tempo.
do $$
begin
  begin
    insert into public.transactions (kind, amount_cents, date, description, account_id, card_id)
    values ('despesa', 100, '2026-12-01', 'Errado', '20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-0000000000c1');
    assert false, 'aceitou conta e cartão juntos';
  exception when check_violation then null;
  end;
end $$;

-- Orçamento: só categoria principal de despesa; subcategoria soma na principal.
insert into public.budgets (category_id, month, amount_cents)
select c.id, '2026-12-01', 10000 from public.categories c where c.name = 'Saúde' and c.parent_id is null;

do $$
begin
  assert (select spent_cents from public.budget_progress('2026-12-15') where name = 'Saúde') = 12000, 'realizado do orçamento';
  begin
    insert into public.budgets (category_id, month, amount_cents)
    select c.id, '2026-12-01', 5000 from public.categories c where c.name = 'Farmácia';
    assert false, 'aceitou subcategoria no orçamento';
  exception when check_violation then null;
  end;
end $$;

-- Metas, dívidas, assinaturas e regras de importação.
insert into public.goals (id, name, target_cents) values ('20000000-0000-0000-0000-0000000000f1', 'Reserva', 1000000);
insert into public.goal_contributions (goal_id, amount_cents, date) values ('20000000-0000-0000-0000-0000000000f1', 50000, '2026-12-01');
insert into public.debts (id, name, balance_cents, interest_rate_bps, min_payment_cents)
values ('20000000-0000-0000-0000-0000000000d1', 'Empréstimo', 200000, 199, 20000);
insert into public.debt_payments (debt_id, amount_cents, date) values ('20000000-0000-0000-0000-0000000000d1', 20000, '2026-12-01');
insert into public.service_subscriptions (name, amount_cents, cycle, next_charge, card_id)
values ('Streaming', 3990, 'mensal', '2026-12-20', '20000000-0000-0000-0000-0000000000c1');
insert into public.import_rules (pattern, category_id)
select 'drogasil', c.id from public.categories c where c.name = 'Farmácia';

-- Beto não vê nada da Ana nem consegue usar os ids dela.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2"}', true);

do $$
begin
  assert (select count(*) from public.credit_cards) = 0, 'Beto vê cartões da Ana';
  assert (select count(*) from public.card_statements) = 0, 'Beto vê faturas da Ana';
  assert (select count(*) from public.budgets) = 0, 'Beto vê orçamentos da Ana';
  assert (select count(*) from public.goals) + (select count(*) from public.goal_contributions) = 0, 'Beto vê metas da Ana';
  assert (select count(*) from public.debts) + (select count(*) from public.debt_payments) = 0, 'Beto vê dívidas da Ana';
  assert (select count(*) from public.service_subscriptions) = 0, 'Beto vê assinaturas da Ana';
  assert (select count(*) from public.import_rules) = 0, 'Beto vê regras da Ana';
  assert (select count(*) from public.budget_progress('2026-12-01')) = 0, 'Beto vê progresso do orçamento da Ana';

  begin
    insert into public.goal_contributions (goal_id, amount_cents, date) values ('20000000-0000-0000-0000-0000000000f1', 100, '2026-12-01');
    assert false, 'Beto aportou na meta da Ana';
  exception when check_violation then null;
  end;
  begin
    insert into public.transactions (kind, amount_cents, date, description, card_id)
    values ('despesa', 100, '2026-12-01', 'Invasão', '20000000-0000-0000-0000-0000000000c1');
    assert false, 'Beto lançou no cartão da Ana';
  exception when check_violation then null;
  end;
  begin
    insert into public.service_subscriptions (name, amount_cents, next_charge, card_id)
    values ('Invasão', 100, '2026-12-01', '20000000-0000-0000-0000-0000000000c1');
    assert false, 'Beto usou o cartão da Ana numa assinatura';
  exception when check_violation then null;
  end;
end $$;

-- Teste vencido: modo leitura também nos organizadores.
reset role;
update public.subscriptions set trial_ends_at = now() - interval '1 minute'
  where user_id = '00000000-0000-0000-0000-0000000000a2';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2"}', true);

do $$
begin
  begin
    insert into public.goals (name, target_cents) values ('Viagem', 100);
    assert false, 'criou meta em modo leitura';
  exception when insufficient_privilege then null;
  end;
  assert (select count(*) from public.goals) = 1, 'Ana deixou de ver a meta em modo leitura';
end $$;

reset role;
select 'organizadores_rls: todos os testes passaram' as resultado;
rollback;
