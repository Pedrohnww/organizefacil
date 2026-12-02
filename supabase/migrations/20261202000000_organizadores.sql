-- OrganizeFácil, etapa (c): cartões e faturas, orçamento, metas, dívidas,
-- assinaturas de serviços e importação de extratos. Valores em centavos.

-- ---------------------------------------------------------------------------
-- Cartões de crédito
-- ---------------------------------------------------------------------------

create table public.credit_cards (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  limit_cents bigint not null default 0 check (limit_cents >= 0),
  closing_day integer not null check (closing_day between 1 and 28),
  due_day integer not null check (due_day between 1 and 28),
  payment_account_id uuid references public.accounts (id) on delete set null,
  color text not null default '#8b5cf6',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index credit_cards_household_idx on public.credit_cards (household_id);
create index credit_cards_payment_account_idx on public.credit_cards (payment_account_id);
create trigger credit_cards_updated_at before update on public.credit_cards
  for each row execute function public.set_updated_at();

-- Mês da fatura (primeiro dia do mês em que ela vence) de uma compra feita em p_date.
-- Compra depois do fechamento vai para a fatura seguinte; se o vencimento cai antes
-- do dia de fechamento, a fatura vence no mês seguinte ao fechamento.
create or replace function public.statement_month_for(p_date date, p_closing integer, p_due integer)
returns date
language sql
immutable
set search_path = ''
as $$
  select (date_trunc('month', p_date)
    + make_interval(months => (case when extract(day from p_date) > p_closing then 1 else 0 end)
                            + (case when p_due <= p_closing then 1 else 0 end)))::date;
$$;

-- ---------------------------------------------------------------------------
-- Lançamentos: compras no cartão, pagamento de fatura e importação
-- ---------------------------------------------------------------------------

alter table public.transactions alter column account_id drop not null;
alter table public.transactions
  add column card_id uuid references public.credit_cards (id) on delete restrict,
  add column statement_month date,
  add column import_batch_id uuid,
  add column external_id text check (external_id is null or char_length(external_id) <= 120);

alter table public.transactions drop constraint transfer_has_destination;
alter table public.transactions add constraint transaction_source check (
  -- Transferência entre contas
  (kind = 'transferencia' and account_id is not null and to_account_id is not null
    and to_account_id <> account_id and card_id is null and category_id is null)
  -- Pagamento de fatura: sai de uma conta e abate a fatura do cartão
  or (kind = 'transferencia' and account_id is not null and to_account_id is null
    and card_id is not null and category_id is null and statement_month is not null)
  -- Receita ou despesa: numa conta ou num cartão, nunca nos dois
  or (kind <> 'transferencia' and to_account_id is null
    and ((account_id is not null and card_id is null) or (account_id is null and card_id is not null)))
);

create index transactions_card_statement_idx on public.transactions (card_id, statement_month) where card_id is not null;
create unique index transactions_external_idx
  on public.transactions (coalesce(account_id, card_id), external_id) where external_id is not null;

-- Conta, cartão, destino e categoria precisam ser do mesmo household; a categoria, do mesmo tipo.
create or replace function public.validate_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  category_kind text;
  card public.credit_cards;
begin
  if new.account_id is not null and not exists (
    select 1 from public.accounts a where a.id = new.account_id and a.household_id = new.household_id
  ) then
    raise exception 'Conta inválida.' using errcode = '23514';
  end if;
  if new.to_account_id is not null and not exists (
    select 1 from public.accounts a where a.id = new.to_account_id and a.household_id = new.household_id
  ) then
    raise exception 'Conta de destino inválida.' using errcode = '23514';
  end if;
  if new.card_id is not null then
    select * into card from public.credit_cards c where c.id = new.card_id and c.household_id = new.household_id;
    if card.id is null then
      raise exception 'Cartão inválido.' using errcode = '23514';
    end if;
    -- Compras e estornos entram na fatura calculada pela data; pagamentos informam a fatura.
    if new.kind <> 'transferencia' then
      new.statement_month := public.statement_month_for(new.date, card.closing_day, card.due_day);
    else
      new.statement_month := date_trunc('month', new.statement_month)::date;
    end if;
  else
    new.statement_month := null;
  end if;
  if new.category_id is not null then
    select c.kind into category_kind from public.categories c
    where c.id = new.category_id and c.household_id = new.household_id;
    if category_kind is null or category_kind <> new.kind then
      raise exception 'Categoria inválida para este tipo de lançamento.' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

-- Fatura por cartão e mês: compras menos estornos, e quanto já foi pago.
create or replace view public.card_statements
with (security_invoker = true) as
select
  t.card_id,
  t.household_id,
  t.statement_month,
  coalesce(sum(t.amount_cents) filter (where t.kind = 'despesa'), 0)::bigint
    - coalesce(sum(t.amount_cents) filter (where t.kind = 'receita'), 0)::bigint as total_cents,
  coalesce(sum(t.amount_cents) filter (where t.kind = 'transferencia'), 0)::bigint as paid_cents,
  count(*) filter (where t.kind <> 'transferencia') as purchases
from public.transactions t
where t.card_id is not null
group by t.card_id, t.household_id, t.statement_month;

-- ---------------------------------------------------------------------------
-- Orçamento por categoria principal de despesa
-- ---------------------------------------------------------------------------

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount_cents bigint not null check (amount_cents > 0),
  alert_percent integer not null default 80 check (alert_percent between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, category_id, month)
);

create index budgets_category_idx on public.budgets (category_id);
create trigger budgets_updated_at before update on public.budgets
  for each row execute function public.set_updated_at();

create or replace function public.validate_budget()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.categories c
    where c.id = new.category_id and c.household_id = new.household_id
      and c.kind = 'despesa' and c.parent_id is null
  ) then
    raise exception 'Escolha uma categoria principal de despesa.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger budgets_validate before insert or update on public.budgets
  for each row execute function public.validate_budget();

-- Planejado x realizado no mês (subcategorias somam na categoria principal).
create or replace function public.budget_progress(p_month date)
returns table (
  budget_id uuid,
  category_id uuid,
  name text,
  color text,
  planned_cents bigint,
  spent_cents bigint,
  alert_percent integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    b.id,
    c.id,
    c.name,
    c.color,
    b.amount_cents,
    coalesce((
      select sum(t.amount_cents)
      from public.transactions t
      left join public.categories tc on tc.id = t.category_id
      where t.household_id = b.household_id
        and t.kind = 'despesa'
        and t.date >= b.month
        and t.date < (b.month + interval '1 month')::date
        and (t.category_id = c.id or tc.parent_id = c.id)
    ), 0)::bigint,
    b.alert_percent
  from public.budgets b
  join public.categories c on c.id = b.category_id
  where b.household_id = public.current_household_id()
    and b.month = date_trunc('month', p_month)::date
  order by c.name;
$$;

-- ---------------------------------------------------------------------------
-- Metas (caixinhas) e aportes
-- ---------------------------------------------------------------------------

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  target_cents bigint not null check (target_cents > 0),
  deadline date,
  color text not null default '#059669',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index goals_household_idx on public.goals (household_id);
create trigger goals_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

create table public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  amount_cents bigint not null check (amount_cents <> 0),
  date date not null,
  note text check (note is null or char_length(note) <= 120),
  created_at timestamptz not null default now()
);

create index goal_contributions_goal_idx on public.goal_contributions (goal_id, date desc);
create index goal_contributions_household_idx on public.goal_contributions (household_id);

-- ---------------------------------------------------------------------------
-- Dívidas e pagamentos (juros ao mês em pontos-base: 199 = 1,99% a.m.)
-- ---------------------------------------------------------------------------

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  creditor text check (creditor is null or char_length(creditor) <= 60),
  balance_cents bigint not null check (balance_cents > 0),
  interest_rate_bps integer not null default 0 check (interest_rate_bps between 0 and 5000),
  min_payment_cents bigint not null default 0 check (min_payment_cents >= 0),
  due_day integer check (due_day between 1 and 31),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index debts_household_idx on public.debts (household_id);
create trigger debts_updated_at before update on public.debts
  for each row execute function public.set_updated_at();

create table public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  debt_id uuid not null references public.debts (id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  date date not null,
  note text check (note is null or char_length(note) <= 120),
  created_at timestamptz not null default now()
);

create index debt_payments_debt_idx on public.debt_payments (debt_id, date desc);
create index debt_payments_household_idx on public.debt_payments (household_id);

-- ---------------------------------------------------------------------------
-- Assinaturas de serviços (streaming, apps, academia...)
-- ---------------------------------------------------------------------------

create table public.service_subscriptions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  amount_cents bigint not null check (amount_cents > 0),
  cycle text not null default 'mensal' check (cycle in ('semanal', 'mensal', 'anual')),
  next_charge date not null,
  category_id uuid references public.categories (id) on delete set null,
  account_id uuid references public.accounts (id) on delete set null,
  card_id uuid references public.credit_cards (id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscription_one_source check (account_id is null or card_id is null)
);

create index service_subscriptions_household_idx on public.service_subscriptions (household_id, next_charge);
create index service_subscriptions_category_idx on public.service_subscriptions (category_id);
create index service_subscriptions_account_idx on public.service_subscriptions (account_id);
create index service_subscriptions_card_idx on public.service_subscriptions (card_id);
create trigger service_subscriptions_updated_at before update on public.service_subscriptions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Importação de extratos (OFX/CSV) e regras de categorização
-- ---------------------------------------------------------------------------

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete set null,
  card_id uuid references public.credit_cards (id) on delete set null,
  file_name text not null check (char_length(file_name) <= 200),
  format text not null check (format in ('ofx', 'csv')),
  created_count integer not null default 0,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index import_batches_household_idx on public.import_batches (household_id, created_at desc);
create index import_batches_account_idx on public.import_batches (account_id);
create index import_batches_card_idx on public.import_batches (card_id);
create index import_batches_created_by_idx on public.import_batches (created_by);

alter table public.transactions
  add constraint transactions_import_batch_fkey foreign key (import_batch_id)
  references public.import_batches (id) on delete set null;
create index transactions_import_batch_idx on public.transactions (import_batch_id) where import_batch_id is not null;

create table public.import_rules (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  pattern text not null check (char_length(pattern) between 2 and 60),
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (household_id, pattern)
);

create index import_rules_category_idx on public.import_rules (category_id);

-- ---------------------------------------------------------------------------
-- Referências entre tabelas precisam ser do mesmo household
-- ---------------------------------------------------------------------------

create or replace function public.validate_household_refs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_data jsonb := to_jsonb(new);
  ref record;
  ok integer;
begin
  for ref in
    select * from (values
      ('payment_account_id', 'accounts'),
      ('account_id', 'accounts'),
      ('card_id', 'credit_cards'),
      ('category_id', 'categories'),
      ('goal_id', 'goals'),
      ('debt_id', 'debts')
    ) as r(col, tbl)
  loop
    if row_data ? ref.col and row_data ->> ref.col is not null then
      ok := null;
      execute format('select 1 from public.%I where id = $1 and household_id = $2', ref.tbl)
        into ok
        using (row_data ->> ref.col)::uuid, new.household_id;
      if ok is null then
        raise exception 'Referência inválida.' using errcode = '23514';
      end if;
    end if;
  end loop;
  return new;
end;
$$;

create trigger credit_cards_refs before insert or update on public.credit_cards
  for each row execute function public.validate_household_refs();
create trigger goal_contributions_refs before insert or update on public.goal_contributions
  for each row execute function public.validate_household_refs();
create trigger debt_payments_refs before insert or update on public.debt_payments
  for each row execute function public.validate_household_refs();
create trigger service_subscriptions_refs before insert or update on public.service_subscriptions
  for each row execute function public.validate_household_refs();
create trigger import_batches_refs before insert or update on public.import_batches
  for each row execute function public.validate_household_refs();
create trigger import_rules_refs before insert or update on public.import_rules
  for each row execute function public.validate_household_refs();

-- ---------------------------------------------------------------------------
-- RLS: membros leem; escrevem com teste ou assinatura válidos
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'credit_cards', 'budgets', 'goals', 'goal_contributions', 'debts', 'debt_payments',
    'service_subscriptions', 'import_batches', 'import_rules'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "%1$s: membros leem" on public.%1$I for select to authenticated
         using (public.is_household_member(household_id))', t);
    execute format(
      'create policy "%1$s: membros criam" on public.%1$I for insert to authenticated
         with check (public.is_household_member(household_id) and public.can_write())', t);
    execute format(
      'create policy "%1$s: membros editam" on public.%1$I for update to authenticated
         using (public.is_household_member(household_id) and public.can_write())
         with check (public.is_household_member(household_id))', t);
    execute format(
      'create policy "%1$s: membros apagam" on public.%1$I for delete to authenticated
         using (public.is_household_member(household_id) and public.can_write())', t);
  end loop;
end $$;

revoke execute on function public.validate_budget() from public, anon, authenticated;
revoke execute on function public.validate_household_refs() from public, anon, authenticated;
revoke execute on function public.validate_transaction() from public, anon, authenticated;
