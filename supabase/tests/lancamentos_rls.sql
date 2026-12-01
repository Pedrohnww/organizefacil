-- Testes da etapa (b): contas, categorias, lançamentos, saldos e funções do painel.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/lancamentos_rls.sql
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'ana@teste.com', '{"full_name":"Ana"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'beto@teste.com', '{"full_name":"Beto"}');

-- Household novo ganha categorias padrão e a conta Carteira.
do $$
declare h uuid;
begin
  select household_id into h from public.household_members where user_id = '00000000-0000-0000-0000-0000000000a1';
  assert (select count(*) from public.categories where household_id = h and parent_id is null) = 16, 'categorias padrão';
  assert (select count(*) from public.categories where household_id = h and parent_id is not null) > 20, 'subcategorias padrão';
  assert (select count(*) from public.accounts where household_id = h and name = 'Carteira') = 1, 'conta Carteira';
end $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', true);

-- Ana cria contas e lançamentos (household preenchido sozinho).
insert into public.accounts (id, name, type, initial_balance_cents) values
  ('10000000-0000-0000-0000-000000000001', 'Nubank', 'corrente', 100000),
  ('10000000-0000-0000-0000-000000000002', 'Poupança', 'poupanca', 0);

insert into public.transactions (kind, amount_cents, date, description, account_id, category_id, status)
select 'despesa', 25000, (now() at time zone 'America/Sao_Paulo')::date, 'Mercado do mês',
       '10000000-0000-0000-0000-000000000001', c.id, 'pago'
from public.categories c where c.name = 'Mercado';

insert into public.transactions (kind, amount_cents, date, description, account_id, category_id, status)
select 'despesa', 18000, (now() at time zone 'America/Sao_Paulo')::date + 2, 'Conta de luz',
       '10000000-0000-0000-0000-000000000001', c.id, 'pendente'
from public.categories c where c.name = 'Luz';

insert into public.transactions (kind, amount_cents, date, description, account_id, category_id, status)
select 'receita', 500000, date_trunc('month', now() at time zone 'America/Sao_Paulo')::date, 'Salário',
       '10000000-0000-0000-0000-000000000001', c.id, 'pago'
from public.categories c where c.name = 'Salário';

insert into public.transactions (kind, amount_cents, date, description, account_id, to_account_id) values
  ('transferencia', 30000, (now() at time zone 'America/Sao_Paulo')::date, 'Guardar',
   '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002');

do $$
declare s record;
begin
  -- Nubank: 1.000 + 5.000 - 250 - 300 (transferência) = 5.450; luz pendente não conta.
  assert (select balance_cents from public.account_balances where id = '10000000-0000-0000-0000-000000000001') = 545000,
    'saldo Nubank';
  assert (select balance_cents from public.account_balances where id = '10000000-0000-0000-0000-000000000002') = 30000,
    'saldo Poupança';

  select * into s from public.dashboard_summary((now() at time zone 'America/Sao_Paulo')::date);
  assert s.balance_cents = 575000, 'saldo total ' || s.balance_cents;
  assert s.income_paid_cents = 500000, 'receitas do mês';
  assert s.expense_paid_cents = 25000, 'despesas pagas';
  assert s.expense_pending_cents = 18000, 'despesas pendentes';
  assert s.leftover_cents = 575000 - 18000, 'sobra do mês';

  assert (select total_cents from public.spending_by_category((now() at time zone 'America/Sao_Paulo')::date)
          where name = 'Alimentação') = 25000, 'Mercado soma em Alimentação';
  assert (select count(*) from public.monthly_evolution((now() at time zone 'America/Sao_Paulo')::date, 6)) = 6,
    '6 meses na evolução';
end $$;

-- Categoria de receita num lançamento de despesa é recusada.
do $$
begin
  insert into public.transactions (kind, amount_cents, date, description, account_id, category_id)
  select 'despesa', 100, current_date, 'x', '10000000-0000-0000-0000-000000000001', c.id
  from public.categories c where c.name = 'Salário';
  assert false, 'aceitou categoria de receita em despesa';
exception when check_violation then null;
end $$;

-- Valor zero ou negativo é recusado.
do $$
begin
  insert into public.transactions (kind, amount_cents, date, description, account_id)
  values ('despesa', 0, current_date, 'x', '10000000-0000-0000-0000-000000000001');
  assert false, 'aceitou valor zero';
exception when check_violation then null;
end $$;

-- Beto não vê nada da Ana e não consegue usar a conta dela.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', true);
do $$
begin
  assert (select count(*) from public.transactions) = 0, 'Beto vê lançamentos da Ana';
  assert (select count(*) from public.accounts) = 1, 'Beto vê contas da Ana';
  assert (select balance_cents from public.dashboard_summary(current_date)) = 0, 'painel do Beto mistura dados';
  begin
    insert into public.transactions (kind, amount_cents, date, description, account_id)
    values ('despesa', 100, current_date, 'x', '10000000-0000-0000-0000-000000000001');
    assert false, 'Beto lançou na conta da Ana';
  exception when check_violation then null;
  end;
  begin
    insert into public.transactions (household_id, kind, amount_cents, date, description, account_id)
    select household_id, 'despesa', 100, current_date, 'x', id
    from public.accounts limit 1;
    -- a própria conta funciona
  end;
end $$;
update public.transactions set amount_cents = 1;  -- não enxerga, então não altera nada

-- Teste vencido: Ana lê, mas não escreve.
reset role;
update public.subscriptions set trial_ends_at = now() - interval '1 minute'
  where user_id = '00000000-0000-0000-0000-0000000000a1';
do $$ begin assert (select count(*) from public.transactions where amount_cents = 1 and account_id = '10000000-0000-0000-0000-000000000001') = 0, 'Beto alterou dados da Ana'; end $$;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', true);
do $$
begin
  assert (select count(*) from public.transactions) = 4, 'Ana perdeu acesso de leitura';
  begin
    insert into public.accounts (name, type) values ('Nova', 'corrente');
    assert false, 'escreveu com teste vencido';
  exception when insufficient_privilege then null;
  end;
end $$;
delete from public.transactions;
do $$ begin assert (select count(*) from public.transactions) = 4, 'apagou com teste vencido'; end $$;

reset role;
select 'lancamentos_rls: todos os testes passaram' as resultado;
rollback;
