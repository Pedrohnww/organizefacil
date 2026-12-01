-- OrganizeFácil: base de conta, household (família) e assinatura.
-- Etapa (a). As tabelas financeiras chegam nas próximas migrações e usam
-- is_household_member() e can_write() nas suas políticas.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Utilitários
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  monthly_income_cents bigint check (monthly_income_cents is null or monthly_income_cents >= 0),
  onboarding_done boolean not null default false,
  is_admin boolean not null default false,
  timezone text not null default 'America/Sao_Paulo',
  streak_days integer not null default 0,
  last_entry_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Households (modo família). Todo usuário tem um household próprio.
-- ---------------------------------------------------------------------------

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Minha casa',
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger households_updated_at before update on public.households
  for each row execute function public.set_updated_at();

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index household_members_user_idx on public.household_members (user_id);

-- ---------------------------------------------------------------------------
-- Assinatura. Escrita só pelo servidor (webhooks), com a chave secreta.
-- ---------------------------------------------------------------------------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  status text not null check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  plan text not null default 'mensal' check (plan in ('mensal')),
  price_cents bigint not null default 3500 check (price_cents >= 0),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  payment_method text check (payment_method in ('card', 'pix')),
  gateway text not null default 'mercadopago',
  gateway_customer_id text,
  gateway_subscription_id text unique,
  card_brand text,
  card_last4 text check (card_last4 is null or card_last4 ~ '^\d{4}$'),
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Consentimentos (LGPD)
-- ---------------------------------------------------------------------------

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('termos', 'privacidade', 'marketing')),
  version text not null,
  accepted_at timestamptz not null default now()
);

create index consents_user_idx on public.consents (user_id);

-- ---------------------------------------------------------------------------
-- Funções de acesso usadas pela RLS
-- ---------------------------------------------------------------------------

create or replace function public.is_household_member(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = target and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = (select auth.uid())), false);
$$;

-- Verdadeira quando o usuário pode criar, editar ou apagar dados:
-- teste dentro do prazo, assinatura ativa, ou pagamento atrasado dentro de 5 dias de carência.
-- Mesma regra de src/lib/subscription.ts.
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
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- Novo usuário: perfil, household próprio e teste de 7 dias
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_household uuid;
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.raw_user_meta_data ->> 'avatar_url'
  );

  insert into public.households (owner_id) values (new.id) returning id into new_household;
  insert into public.household_members (household_id, user_id, role)
  values (new_household, new.id, 'owner');

  insert into public.subscriptions (user_id, status, trial_ends_at)
  values (new.id, 'trialing', now() + interval '7 days');

  if new.raw_user_meta_data ->> 'terms_version' is not null then
    insert into public.consents (user_id, kind, version) values
      (new.id, 'termos', new.raw_user_meta_data ->> 'terms_version'),
      (new.id, 'privacidade', new.raw_user_meta_data ->> 'terms_version');
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.consents enable row level security;

-- Perfis: cada um lê e edita o seu; is_admin não pode ser alterado pelo usuário.
create policy "perfil: dono lê" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "perfil: dono edita" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Privilégio por coluna: o usuário não consegue se promover a admin nem mexer na sequência.
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url, monthly_income_cents, onboarding_done, timezone)
  on public.profiles to authenticated;

-- Households: membros leem; dono renomeia.
create policy "household: membros leem" on public.households
  for select to authenticated using (public.is_household_member(id));
create policy "household: dono edita" on public.households
  for update to authenticated
  using (owner_id = (select auth.uid()) and public.can_write())
  with check (owner_id = (select auth.uid()));

create policy "membros: membros leem" on public.household_members
  for select to authenticated using (public.is_household_member(household_id));

-- Assinatura: o usuário só lê. Inserções e mudanças vêm do trigger e dos webhooks.
create policy "assinatura: dono lê" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

-- Consentimentos: o usuário lê e registra os seus.
create policy "consentimento: dono lê" on public.consents
  for select to authenticated using (user_id = (select auth.uid()));
create policy "consentimento: dono registra" on public.consents
  for insert to authenticated with check (user_id = (select auth.uid()));
