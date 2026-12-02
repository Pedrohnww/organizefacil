-- Testes da etapa (e): histórico mês a mês (monthly_history).
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@teste.com', '{"full_name":"Ana"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@teste.com', '{"full_name":"Beto"}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', true);

-- Ana: conta com R$ 1.000 inicial, poupança fora do total e um cartão.
insert into public.accounts (id, name, type, initial_balance_cents) values
  ('10000000-0000-0000-0000-000000000001', 'Banco', 'corrente', 100000);
insert into public.accounts (id, name, type, initial_balance_cents, include_in_total) values
  ('10000000-0000-0000-0000-000000000002', 'Cofre', 'poupanca', 50000, false);
insert into public.credit_cards (id, name, limit_cents, closing_day, due_day) values
  ('20000000-0000-0000-0000-000000000001', 'Cartão', 500000, 5, 12);

do $$
declare
  this_month date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
  last_month date := (this_month - interval '1 month')::date;
  mercado uuid := (select id from public.categories where name = 'Alimentação' and parent_id is null and kind = 'despesa');
  salario uuid := (select id from public.categories where kind = 'receita' and parent_id is null limit 1);
  r record;
begin
  -- Mês passado: salário 3.000, mercado 500 na conta, 200 no cartão; orçamento de 600 no mercado (estourou).
  insert into public.transactions (kind, amount_cents, date, description, account_id, category_id)
    values ('receita', 300000, last_month + 4, 'Salário', '10000000-0000-0000-0000-000000000001', salario);
  insert into public.transactions (kind, amount_cents, date, description, account_id, category_id)
    values ('despesa', 50000, last_month + 9, 'Mercado', '10000000-0000-0000-0000-000000000001', mercado);
  insert into public.transactions (kind, amount_cents, date, description, card_id, category_id)
    values ('despesa', 20000, last_month + 10, 'Feira', '20000000-0000-0000-0000-000000000001', mercado);
  -- Transferência para a poupança fora do total reduz o patrimônio contado.
  insert into public.transactions (kind, amount_cents, date, description, account_id, to_account_id)
    values ('transferencia', 10000, last_month + 11, 'Guardar', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002');
  insert into public.budgets (category_id, month, amount_cents) values (mercado, last_month, 60000);
  -- Este mês: despesa pendente conta no mês mas não no patrimônio.
  insert into public.transactions (kind, amount_cents, date, description, account_id, category_id, status)
    values ('despesa', 7000, this_month, 'Luz', '10000000-0000-0000-0000-000000000001', null, 'pendente');

  select * into r from public.monthly_history(2) h where h.month = last_month;
  assert r.income_cents = 300000, 'receitas do mês passado erradas: ' || r.income_cents;
  assert r.expense_cents = 70000, 'despesas do mês passado (conta + cartão) erradas: ' || r.expense_cents;
  -- 1000 + 3000 - 500 - 100 (transferência para fora do total) = 3400
  assert r.net_worth_cents = 340000, 'patrimônio do mês passado errado: ' || r.net_worth_cents;
  assert r.budgets = 1 and r.budgets_over = 1, 'orçamento estourado não contado';

  select * into r from public.monthly_history(2) h where h.month = this_month;
  assert r.expense_cents = 7000, 'despesa pendente deveria contar no mês';
  assert r.net_worth_cents = 340000, 'pendente não deveria mexer no patrimônio';
  assert (select count(*) from public.monthly_history(2)) = 2, 'deveria devolver 2 meses';
end $$;

-- Beto não vê nada da Ana.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', true);
do $$
begin
  assert (select sum(income_cents + expense_cents + net_worth_cents) from public.monthly_history(3)) = 0,
    'Beto enxergou dados da Ana';
end $$;

reset role;
set local role anon;
do $$
begin
  perform public.monthly_history(1);
  assert false, 'anônimo conseguiu chamar monthly_history';
exception when insufficient_privilege then null;
end $$;

select 'relatorios_rls: todos os testes passaram' as resultado;
rollback;
