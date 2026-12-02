-- Etapa (f), parte 2: painel do admin.
-- Números do negócio, lista de usuários e ações de suporte. Tudo passa por funções
-- security definer que recusam quem não é admin; o RLS das tabelas continua igual,
-- então nenhum usuário comum passa a ver dados de outra pessoa.

-- Registro do que o admin fez (para conferir depois quem mudou o quê).
create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users (id) on delete set null,
  target_user_id uuid references auth.users (id) on delete set null,
  action text not null check (action in ('estender_teste')),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index admin_actions_target_idx on public.admin_actions (target_user_id, created_at desc);

alter table public.admin_actions enable row level security;
create policy "ações do admin: só admin lê" on public.admin_actions
  for select to authenticated using (public.is_admin());
revoke all on public.admin_actions from anon;
revoke insert, update, delete on public.admin_actions from authenticated;

create index if not exists transactions_created_by_idx on public.transactions (created_by, created_at desc);
create index if not exists subscriptions_status_idx on public.subscriptions (status);
create index if not exists payments_paid_idx on public.payments (paid_at) where status = 'aprovado';

create or replace function public.assert_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Só o admin pode ver isto.' using errcode = '42501';
  end if;
end;
$$;

-- Situação de cada assinatura como o app enxerga: um teste vencido conta como expirado.
create or replace function public.effective_subscription_status(p_status text, p_trial_ends_at timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
  select case when p_status = 'trialing' and (p_trial_ends_at is null or p_trial_ends_at <= now()) then 'expired' else p_status end;
$$;

-- Cartões do topo do painel.
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
  month_start timestamptz := date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  prev_month_start timestamptz := (date_trunc('month', now() at time zone 'America/Sao_Paulo') - interval '1 month') at time zone 'America/Sao_Paulo';
begin
  perform public.assert_admin();

  with subs as (
    select s.*, public.effective_subscription_status(s.status, s.trial_ends_at) as eff
    from public.subscriptions s
  ),
  paid as (
    select p.* from public.payments p where p.status = 'aprovado' and p.paid_at is not null
  )
  select jsonb_build_object(
    'users_total', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users u where u.created_at > now() - interval '7 days'),
    'users_30d', (select count(*) from auth.users u where u.created_at > now() - interval '30 days'),
    'active_users_7d', (
      select count(distinct t.created_by) from public.transactions t
      where t.created_at > now() - interval '7 days' and not t.is_sample
    ),
    'trialing', (select count(*) from subs where eff = 'trialing'),
    'trials_ending_3d', (
      select count(*) from subs where eff = 'trialing' and trial_ends_at <= now() + interval '3 days'
    ),
    'expired', (select count(*) from subs where eff = 'expired'),
    'active', (select count(*) from subs where eff = 'active'),
    'past_due', (select count(*) from subs where eff = 'past_due'),
    'canceled', (select count(*) from subs where eff = 'canceled'),
    'canceled_30d', (select count(*) from subs where canceled_at > now() - interval '30 days'),
    'mrr_cents', (select coalesce(sum(price_cents), 0) from subs where eff = 'active'),
    'at_risk_cents', (select coalesce(sum(price_cents), 0) from subs where eff = 'past_due'),
    'revenue_month_cents', (select coalesce(sum(amount_cents), 0) from paid where paid_at >= month_start),
    'revenue_prev_month_cents', (
      select coalesce(sum(amount_cents), 0) from paid where paid_at >= prev_month_start and paid_at < month_start
    ),
    'revenue_total_cents', (select coalesce(sum(amount_cents), 0) from paid),
    'paying_ever', (select count(distinct user_id) from paid),
    'trials_finished', (select count(*) from subs where trial_ends_at <= now()),
    'payments_failed_30d', (
      select count(*) from public.payments p where p.status = 'recusado' and p.created_at > now() - interval '30 days'
    ),
    'webhook_errors_7d', (
      select count(*) from public.webhook_events w where w.error is not null and w.created_at > now() - interval '7 days'
    ),
    'testimonials_pending', (select count(*) from public.testimonials where status = 'pendente')
  ) into result;

  return result;
end;
$$;

-- Cadastros por dia (fuso de São Paulo), com zero nos dias sem cadastro.
create or replace function public.admin_signups_daily(p_days integer default 30)
returns table (day date, signups integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  with days as (
    select d::date as day
    from generate_series(
      (now() at time zone 'America/Sao_Paulo')::date - (least(greatest(p_days, 1), 180) - 1),
      (now() at time zone 'America/Sao_Paulo')::date,
      interval '1 day'
    ) as d
  )
  select days.day, count(u.id)::integer
  from days
  left join auth.users u on (u.created_at at time zone 'America/Sao_Paulo')::date = days.day
  group by days.day
  order by days.day;
end;
$$;

-- Receita recebida por mês (cobranças aprovadas).
create or replace function public.admin_revenue_monthly(p_months integer default 12)
returns table (month date, revenue_cents bigint, payments integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  with months as (
    select m::date as month
    from generate_series(
      date_trunc('month', now() at time zone 'America/Sao_Paulo') - make_interval(months => least(greatest(p_months, 1), 36) - 1),
      date_trunc('month', now() at time zone 'America/Sao_Paulo'),
      interval '1 month'
    ) as m
  )
  select months.month, coalesce(sum(p.amount_cents), 0)::bigint, count(p.id)::integer
  from months
  left join public.payments p
    on p.status = 'aprovado'
   and date_trunc('month', p.paid_at at time zone 'America/Sao_Paulo')::date = months.month
  group by months.month
  order by months.month;
end;
$$;

-- Lista de usuários com busca por nome ou e-mail e filtro pela situação da assinatura.
create or replace function public.admin_users(
  p_search text default null,
  p_status text default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  last_activity_at timestamptz,
  is_admin boolean,
  status text,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  paid_total_cents bigint,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  term text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform public.assert_admin();
  return query
  with base as (
    select
      u.id,
      u.email::text as email,
      coalesce(p.full_name, '') as full_name,
      u.created_at,
      u.last_sign_in_at,
      (select max(t.created_at) from public.transactions t where t.created_by = u.id) as last_activity_at,
      coalesce(p.is_admin, false) as is_admin,
      coalesce(public.effective_subscription_status(s.status, s.trial_ends_at), 'sem_assinatura') as status,
      s.trial_ends_at,
      s.current_period_end,
      (select coalesce(sum(pay.amount_cents), 0) from public.payments pay where pay.user_id = u.id and pay.status = 'aprovado')::bigint as paid_total_cents
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.subscriptions s on s.user_id = u.id
  ),
  filtered as (
    select * from base b
    where (term is null or b.email ilike '%' || term || '%' or b.full_name ilike '%' || term || '%')
      and (p_status is null or p_status = '' or b.status = p_status)
  )
  select f.*, count(*) over () as total_count
  from filtered f
  order by f.created_at desc
  limit least(greatest(p_limit, 1), 200)
  offset greatest(p_offset, 0);
end;
$$;

-- Ficha de um usuário: perfil, assinatura, cobranças, uso e o que o admin já fez com a conta.
create or replace function public.admin_user_detail(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform public.assert_admin();
  select jsonb_build_object(
    'id', u.id,
    'email', u.email,
    'full_name', coalesce(p.full_name, ''),
    'created_at', u.created_at,
    'last_sign_in_at', u.last_sign_in_at,
    'is_admin', coalesce(p.is_admin, false),
    'onboarding_done', coalesce(p.onboarding_done, false),
    'subscription', (
      select jsonb_build_object(
        'status', public.effective_subscription_status(s.status, s.trial_ends_at),
        'raw_status', s.status,
        'price_cents', s.price_cents,
        'trial_ends_at', s.trial_ends_at,
        'current_period_end', s.current_period_end,
        'payment_method', s.payment_method,
        'card_brand', s.card_brand,
        'card_last4', s.card_last4,
        'cancel_at_period_end', s.cancel_at_period_end,
        'canceled_at', s.canceled_at
      )
      from public.subscriptions s where s.user_id = u.id
    ),
    'payments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', pay.id, 'amount_cents', pay.amount_cents, 'status', pay.status,
        'status_detail', pay.status_detail, 'paid_at', pay.paid_at, 'created_at', pay.created_at
      ) order by pay.created_at desc)
      from (select * from public.payments x where x.user_id = u.id order by x.created_at desc limit 24) pay
    ), '[]'::jsonb),
    'usage', jsonb_build_object(
      'transactions', (select count(*) from public.transactions t where t.created_by = u.id and not t.is_sample),
      'transactions_30d', (
        select count(*) from public.transactions t
        where t.created_by = u.id and not t.is_sample and t.created_at > now() - interval '30 days'
      ),
      'last_activity_at', (select max(t.created_at) from public.transactions t where t.created_by = u.id),
      'accounts', (
        select count(*) from public.accounts a
        join public.household_members m on m.household_id = a.household_id
        where m.user_id = u.id and m.role = 'owner'
      ),
      'goals', (
        select count(*) from public.goals g
        join public.household_members m on m.household_id = g.household_id
        where m.user_id = u.id and m.role = 'owner'
      )
    ),
    'actions', coalesce((
      select jsonb_agg(jsonb_build_object('action', a.action, 'detail', a.detail, 'created_at', a.created_at) order by a.created_at desc)
      from public.admin_actions a where a.target_user_id = u.id
    ), '[]'::jsonb)
  ) into result
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id = p_user;

  return result;
end;
$$;

-- Suporte: dá mais dias de teste a quem ainda não assina (por exemplo, quem pediu mais tempo).
create or replace function public.admin_extend_trial(p_user uuid, p_days integer)
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  sub public.subscriptions;
  new_end timestamptz;
begin
  perform public.assert_admin();
  if p_days is null or p_days < 1 or p_days > 60 then
    raise exception 'Escolha de 1 a 60 dias.' using errcode = '22023';
  end if;

  select * into sub from public.subscriptions s where s.user_id = p_user for update;
  if not found then
    raise exception 'Usuário sem assinatura.' using errcode = 'P0002';
  end if;
  if sub.status not in ('trialing', 'expired') then
    raise exception 'Só dá para estender o teste de quem ainda não assina.' using errcode = '22023';
  end if;

  new_end := greatest(coalesce(sub.trial_ends_at, now()), now()) + make_interval(days => p_days);
  update public.subscriptions set status = 'trialing', trial_ends_at = new_end where user_id = p_user;

  insert into public.admin_actions (admin_id, target_user_id, action, detail)
  values (auth.uid(), p_user, 'estender_teste', jsonb_build_object('dias', p_days, 'teste_ate', new_end, 'antes', sub.trial_ends_at));

  return new_end;
end;
$$;

-- Avisos do Mercado Pago que deram erro (para saber quando um pagamento não foi registrado).
create or replace function public.admin_webhook_issues(p_limit integer default 20)
returns table (id uuid, topic text, resource_id text, error text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  select w.id, w.topic, w.resource_id, w.error, w.created_at
  from public.webhook_events w
  where w.error is not null
  order by w.created_at desc
  limit least(greatest(p_limit, 1), 100);
end;
$$;

-- Só usuários logados chamam (e as funções recusam quem não é admin).
revoke execute on function public.assert_admin() from public, anon;
revoke execute on function public.admin_overview() from public, anon;
revoke execute on function public.admin_signups_daily(integer) from public, anon;
revoke execute on function public.admin_revenue_monthly(integer) from public, anon;
revoke execute on function public.admin_users(text, text, integer, integer) from public, anon;
revoke execute on function public.admin_user_detail(uuid) from public, anon;
revoke execute on function public.admin_extend_trial(uuid, integer) from public, anon;
revoke execute on function public.admin_webhook_issues(integer) from public, anon;
grant execute on function public.assert_admin(), public.admin_overview(), public.admin_signups_daily(integer),
  public.admin_revenue_monthly(integer), public.admin_users(text, text, integer, integer),
  public.admin_user_detail(uuid), public.admin_extend_trial(uuid, integer), public.admin_webhook_issues(integer)
  to authenticated;
