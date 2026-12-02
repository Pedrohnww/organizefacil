-- Etapa (e): histórico mês a mês para Relatórios e Minha evolução.
-- Só leitura: security invoker, então o RLS de cada tabela continua valendo.

-- Para cada um dos últimos N meses (até o atual): receitas e despesas do mês (pagas e
-- pendentes, sem transferências), patrimônio no fim do mês (soma das contas que entram
-- no total, só com o que já foi pago até aquele dia) e quantos orçamentos estouraram.
create or replace function public.monthly_history(p_months integer default 24)
returns table (
  month date,
  income_cents bigint,
  expense_cents bigint,
  net_worth_cents bigint,
  budgets integer,
  budgets_over integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with today as (
    select (now() at time zone 'America/Sao_Paulo')::date as d
  ),
  months as (
    select
      m::date as month,
      (m + interval '1 month')::date as next_month,
      least((m + interval '1 month - 1 day')::date, today.d) as balance_day
    from today,
      generate_series(
        date_trunc('month', today.d) - make_interval(months => least(greatest(p_months, 1), 60) - 1),
        date_trunc('month', today.d),
        interval '1 month'
      ) as m
  ),
  accts as (
    select a.id, a.initial_balance_cents
    from public.accounts a
    where a.household_id = public.current_household_id() and a.include_in_total and not a.archived
  ),
  tx as (
    select t.*
    from public.transactions t
    where t.household_id = public.current_household_id()
  )
  select
    m.month,
    coalesce((select sum(t.amount_cents) from tx t
      where t.kind = 'receita' and t.date >= m.month and t.date < m.next_month), 0)::bigint,
    coalesce((select sum(t.amount_cents) from tx t
      where t.kind = 'despesa' and t.date >= m.month and t.date < m.next_month), 0)::bigint,
    (coalesce((select sum(a.initial_balance_cents) from accts a), 0)
      + coalesce((
        select sum(
          case
            when t.kind = 'receita' and t.account_id in (select id from accts) then t.amount_cents
            when t.kind = 'despesa' and t.account_id in (select id from accts) then -t.amount_cents
            when t.kind = 'transferencia' then
              (case when t.account_id in (select id from accts) then -t.amount_cents else 0 end)
              + (case when t.to_account_id in (select id from accts) then t.amount_cents else 0 end)
            else 0
          end)
        from tx t
        where t.status = 'pago' and t.date <= m.balance_day
      ), 0))::bigint,
    (select count(*) from public.budgets b
      where b.household_id = public.current_household_id() and b.month = m.month)::integer,
    (select count(*) from public.budgets b
      join public.categories c on c.id = b.category_id
      where b.household_id = public.current_household_id() and b.month = m.month
        and b.amount_cents < coalesce((
          select sum(t.amount_cents) from tx t
          left join public.categories tc on tc.id = t.category_id
          where t.kind = 'despesa' and t.date >= m.month and t.date < m.next_month
            and (t.category_id = c.id or tc.parent_id = c.id)
        ), 0))::integer
  from months m
  order by m.month;
$$;

revoke execute on function public.monthly_history(integer) from public, anon;
grant execute on function public.monthly_history(integer) to authenticated;
