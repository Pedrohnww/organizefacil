-- OrganizeFácil, etapa (b): contas, categorias, tags, lançamentos e funções do painel.
-- Valores sempre em centavos (bigint). Todas as tabelas com RLS por household.

-- ---------------------------------------------------------------------------
-- Household atual do usuário (o próprio; no modo família, o compartilhado)
-- ---------------------------------------------------------------------------

create or replace function public.current_household_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.household_id
  from public.household_members m
  where m.user_id = (select auth.uid())
  order by (m.role = 'member') desc, m.created_at
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Contas e carteiras
-- ---------------------------------------------------------------------------

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  type text not null check (type in ('corrente', 'poupanca', 'dinheiro', 'investimento', 'outro')),
  initial_balance_cents bigint not null default 0,
  color text not null default '#059669',
  include_in_total boolean not null default true,
  archived boolean not null default false,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index accounts_household_idx on public.accounts (household_id);
create trigger accounts_updated_at before update on public.accounts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Categorias e subcategorias
-- ---------------------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  parent_id uuid references public.categories (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('receita', 'despesa')),
  color text not null default '#64748b',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (household_id, parent_id, name)
);

create index categories_household_idx on public.categories (household_id);
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- Subcategoria herda o tipo da categoria-mãe e só tem um nível.
create or replace function public.validate_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent public.categories;
begin
  if new.parent_id is not null then
    select * into parent from public.categories where id = new.parent_id;
    if parent.id is null or parent.household_id <> new.household_id then
      raise exception 'Categoria-mãe inválida.' using errcode = '23514';
    end if;
    if parent.parent_id is not null then
      raise exception 'Subcategorias têm só um nível.' using errcode = '23514';
    end if;
    new.kind := parent.kind;
  end if;
  return new;
end;
$$;

create trigger categories_validate before insert or update on public.categories
  for each row execute function public.validate_category();

-- Categorias padrão de cada household novo.
create or replace function public.seed_default_categories(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  item record;
  parent uuid;
  sub text;
begin
  for item in
    select * from (values
      ('despesa', 'Moradia', '#0ea5e9', array['Aluguel', 'Condomínio', 'Luz', 'Água', 'Internet e telefone']),
      ('despesa', 'Alimentação', '#f59e0b', array['Mercado', 'Restaurante', 'Delivery', 'Padaria']),
      ('despesa', 'Transporte', '#6366f1', array['Combustível', 'App de transporte', 'Transporte público', 'Manutenção']),
      ('despesa', 'Saúde', '#ef4444', array['Farmácia', 'Plano de saúde', 'Consultas']),
      ('despesa', 'Educação', '#8b5cf6', array['Cursos', 'Livros', 'Escola']),
      ('despesa', 'Lazer', '#ec4899', array['Viagem', 'Passeios', 'Hobbies']),
      ('despesa', 'Compras', '#14b8a6', array['Roupas', 'Casa', 'Eletrônicos']),
      ('despesa', 'Assinaturas e serviços', '#a855f7', array['Streaming', 'Apps']),
      ('despesa', 'Cuidados pessoais', '#f472b6', array[]::text[]),
      ('despesa', 'Pets', '#84cc16', array[]::text[]),
      ('despesa', 'Impostos e taxas', '#64748b', array['Tarifas bancárias', 'Impostos']),
      ('despesa', 'Outras despesas', '#94a3b8', array[]::text[]),
      ('receita', 'Salário', '#059669', array[]::text[]),
      ('receita', 'Renda extra', '#10b981', array['Freelance', 'Vendas']),
      ('receita', 'Rendimentos', '#0d9488', array[]::text[]),
      ('receita', 'Outras receitas', '#34d399', array[]::text[])
    ) as t(kind, name, color, subs)
  loop
    insert into public.categories (household_id, name, kind, color)
    values (target, item.name, item.kind, item.color)
    on conflict do nothing
    returning id into parent;

    if parent is not null then
      foreach sub in array item.subs loop
        insert into public.categories (household_id, parent_id, name, kind, color)
        values (target, parent, sub, item.kind, item.color)
        on conflict do nothing;
      end loop;
    end if;
  end loop;
end;
$$;

revoke execute on function public.seed_default_categories(uuid) from public, anon, authenticated;

-- Cria categorias e uma conta "Carteira" quando o household nasce.
create or replace function public.handle_new_household()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.seed_default_categories(new.id);
  insert into public.accounts (household_id, name, type, color, created_by)
  values (new.id, 'Carteira', 'dinheiro', '#059669', new.owner_id);
  return new;
end;
$$;

create trigger on_household_created
  after insert on public.households
  for each row execute function public.handle_new_household();

-- Households que já existiam antes desta migração.
do $$
declare
  h record;
begin
  for h in select id from public.households loop
    perform public.seed_default_categories(h.id);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Tags
-- ---------------------------------------------------------------------------

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now()
);

create unique index tags_household_name_idx on public.tags (household_id, lower(name));

-- ---------------------------------------------------------------------------
-- Lançamentos
-- ---------------------------------------------------------------------------

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.current_household_id()
    references public.households (id) on delete cascade,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  kind text not null check (kind in ('receita', 'despesa', 'transferencia')),
  amount_cents bigint not null check (amount_cents > 0),
  date date not null,
  description text not null check (char_length(description) between 1 and 120),
  notes text check (notes is null or char_length(notes) <= 1000),
  account_id uuid not null references public.accounts (id) on delete restrict,
  to_account_id uuid references public.accounts (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  status text not null default 'pago' check (status in ('pago', 'pendente')),
  installment_group_id uuid,
  installment_number integer,
  installment_total integer,
  recurrence_group_id uuid,
  attachment_path text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transfer_has_destination check (
    (kind = 'transferencia' and to_account_id is not null and to_account_id <> account_id and category_id is null)
    or (kind <> 'transferencia' and to_account_id is null)
  ),
  constraint installment_fields check (
    (installment_group_id is null and installment_number is null and installment_total is null)
    or (installment_group_id is not null and installment_number between 1 and installment_total and installment_total between 2 and 72)
  )
);

create index transactions_household_date_idx on public.transactions (household_id, date desc);
create index transactions_account_idx on public.transactions (account_id);
create index transactions_to_account_idx on public.transactions (to_account_id) where to_account_id is not null;
create index transactions_category_idx on public.transactions (category_id);
create index transactions_installment_idx on public.transactions (installment_group_id) where installment_group_id is not null;
create index transactions_recurrence_idx on public.transactions (recurrence_group_id) where recurrence_group_id is not null;

create trigger transactions_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

-- Conta, conta de destino e categoria precisam ser do mesmo household; a categoria, do mesmo tipo.
create or replace function public.validate_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  category_kind text;
begin
  if not exists (select 1 from public.accounts a where a.id = new.account_id and a.household_id = new.household_id) then
    raise exception 'Conta inválida.' using errcode = '23514';
  end if;
  if new.to_account_id is not null and not exists (
    select 1 from public.accounts a where a.id = new.to_account_id and a.household_id = new.household_id
  ) then
    raise exception 'Conta de destino inválida.' using errcode = '23514';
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

create trigger transactions_validate before insert or update on public.transactions
  for each row execute function public.validate_transaction();

create table public.transaction_tags (
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (transaction_id, tag_id)
);

create index transaction_tags_tag_idx on public.transaction_tags (tag_id);

-- ---------------------------------------------------------------------------
-- RLS: membros do household leem; escrevem só com teste ou assinatura válidos
-- ---------------------------------------------------------------------------

alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_tags enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['accounts', 'categories', 'tags', 'transactions'] loop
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

create policy "transaction_tags: membros leem" on public.transaction_tags
  for select to authenticated using (
    exists (select 1 from public.transactions t where t.id = transaction_id and public.is_household_member(t.household_id))
  );
create policy "transaction_tags: membros gravam" on public.transaction_tags
  for insert to authenticated with check (
    public.can_write()
    and exists (select 1 from public.transactions t where t.id = transaction_id and public.is_household_member(t.household_id))
    and exists (
      select 1 from public.tags g join public.transactions t on t.household_id = g.household_id
      where g.id = tag_id and t.id = transaction_id
    )
  );
create policy "transaction_tags: membros apagam" on public.transaction_tags
  for delete to authenticated using (
    public.can_write()
    and exists (select 1 from public.transactions t where t.id = transaction_id and public.is_household_member(t.household_id))
  );

-- ---------------------------------------------------------------------------
-- Saldos e funções do painel (security invoker: a RLS de quem chama vale)
-- ---------------------------------------------------------------------------

-- Saldo atual = saldo inicial + lançamentos pagos até hoje.
create or replace view public.account_balances
with (security_invoker = true) as
select
  a.id,
  a.household_id,
  a.name,
  a.type,
  a.color,
  a.include_in_total,
  a.archived,
  a.initial_balance_cents,
  a.initial_balance_cents + coalesce((
    select sum(
      case
        when t.kind = 'receita' then t.amount_cents
        when t.kind = 'despesa' then -t.amount_cents
        when t.kind = 'transferencia' and t.account_id = a.id then -t.amount_cents
        when t.kind = 'transferencia' and t.to_account_id = a.id then t.amount_cents
        else 0
      end)
    from public.transactions t
    where (t.account_id = a.id or t.to_account_id = a.id)
      and t.status = 'pago'
      and t.date <= (now() at time zone 'America/Sao_Paulo')::date
  ), 0)::bigint as balance_cents
from public.accounts a;

-- Resumo do mês (p_month = qualquer dia do mês).
create or replace function public.dashboard_summary(p_month date)
returns table (
  balance_cents bigint,
  income_paid_cents bigint,
  expense_paid_cents bigint,
  income_pending_cents bigint,
  expense_pending_cents bigint,
  leftover_cents bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with bounds as (
    select date_trunc('month', p_month)::date as first_day,
           (date_trunc('month', p_month) + interval '1 month - 1 day')::date as last_day
  ),
  balance as (
    select coalesce(sum(b.balance_cents), 0)::bigint as total
    from public.account_balances b
    where b.household_id = public.current_household_id() and b.include_in_total and not b.archived
  ),
  month_tx as (
    select t.* from public.transactions t, bounds
    where t.household_id = public.current_household_id()
      and t.date between bounds.first_day and bounds.last_day
      and t.kind <> 'transferencia'
  )
  select
    balance.total,
    coalesce(sum(amount_cents) filter (where kind = 'receita' and status = 'pago'), 0)::bigint,
    coalesce(sum(amount_cents) filter (where kind = 'despesa' and status = 'pago'), 0)::bigint,
    coalesce(sum(amount_cents) filter (where kind = 'receita' and status = 'pendente'), 0)::bigint,
    coalesce(sum(amount_cents) filter (where kind = 'despesa' and status = 'pendente'), 0)::bigint,
    (balance.total
      + coalesce(sum(amount_cents) filter (where kind = 'receita' and status = 'pendente'), 0)
      - coalesce(sum(amount_cents) filter (where kind = 'despesa' and status = 'pendente'), 0))::bigint
  from balance left join month_tx on true
  group by balance.total;
$$;

-- Despesas do mês por categoria principal (subcategorias somam na mãe).
create or replace function public.spending_by_category(p_month date)
returns table (category_id uuid, name text, color text, total_cents bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce(parent.id, c.id) as category_id,
    coalesce(parent.name, c.name, 'Sem categoria') as name,
    coalesce(parent.color, c.color, '#94a3b8') as color,
    sum(t.amount_cents)::bigint as total_cents
  from public.transactions t
  left join public.categories c on c.id = t.category_id
  left join public.categories parent on parent.id = c.parent_id
  where t.household_id = public.current_household_id()
    and t.kind = 'despesa'
    and t.date >= date_trunc('month', p_month)::date
    and t.date < (date_trunc('month', p_month) + interval '1 month')::date
  group by 1, 2, 3
  order by total_cents desc;
$$;

-- Receitas e despesas dos últimos N meses, terminando em p_month.
create or replace function public.monthly_evolution(p_month date, p_months integer default 6)
returns table (month date, income_cents bigint, expense_cents bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.month::date,
    coalesce(sum(t.amount_cents) filter (where t.kind = 'receita'), 0)::bigint,
    coalesce(sum(t.amount_cents) filter (where t.kind = 'despesa'), 0)::bigint
  from generate_series(
    date_trunc('month', p_month) - make_interval(months => greatest(p_months, 1) - 1),
    date_trunc('month', p_month),
    interval '1 month'
  ) as m(month)
  left join public.transactions t
    on t.household_id = public.current_household_id()
   and t.date >= m.month::date
   and t.date < (m.month + interval '1 month')::date
  group by m.month
  order by m.month;
$$;

-- ---------------------------------------------------------------------------
-- Comprovantes (Supabase Storage): pasta = household_id
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprovantes', 'comprovantes', false, 4194304,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;

create policy "comprovantes: membros leem" on storage.objects
  for select to authenticated
  using (bucket_id = 'comprovantes' and public.is_household_member(((storage.foldername(name))[1])::uuid));

create policy "comprovantes: membros enviam" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'comprovantes'
    and public.is_household_member(((storage.foldername(name))[1])::uuid)
    and public.can_write()
  );

create policy "comprovantes: membros apagam" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'comprovantes'
    and public.is_household_member(((storage.foldername(name))[1])::uuid)
    and public.can_write()
  );
