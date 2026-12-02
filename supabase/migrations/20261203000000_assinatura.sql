-- OrganizeFácil, etapa (d): cobranças do Mercado Pago e avisos (webhooks).

-- Cancelou: continua editando até o fim do período que já pagou.
create or replace function public.can_write()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = (select auth.uid())
      and (
        (s.status = 'trialing' and s.trial_ends_at > now())
        or s.status = 'active'
        or (s.status = 'past_due' and s.current_period_end + interval '5 days' > now())
        or (s.status = 'canceled' and s.current_period_end > now())
      )
  );
$$;

-- Histórico de cobranças da assinatura (só o webhook escreve).
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  gateway text not null default 'mercadopago',
  gateway_payment_id text not null,
  gateway_subscription_id text,
  amount_cents bigint not null check (amount_cents >= 0),
  status text not null check (status in ('aprovado', 'recusado', 'pendente', 'estornado')),
  status_detail text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gateway, gateway_payment_id)
);

create index payments_user_idx on public.payments (user_id, created_at desc);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

alter table public.payments enable row level security;
create policy "cobranças: dono lê" on public.payments
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

-- Registro dos avisos recebidos, para não processar o mesmo duas vezes e para auditoria.
create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  gateway text not null default 'mercadopago',
  event_key text not null,
  topic text not null,
  resource_id text not null,
  payload jsonb not null,
  processed_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  unique (gateway, event_key)
);

create index webhook_events_created_idx on public.webhook_events (created_at desc);

-- Sem políticas: só a chave secreta (webhook) lê e escreve.
alter table public.webhook_events enable row level security;
