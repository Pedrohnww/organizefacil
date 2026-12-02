-- Etapa (f), parte 1: depoimentos públicos com moderação.
-- Qualquer pessoa (mesmo sem conta) lê os aprovados. Quem usa o app (teste ou assinatura
-- em dia) envia o seu, que entra como "pendente". Só o admin aprova, recusa ou edita.

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 60),
  city text check (city is null or char_length(city) <= 60),
  rating integer check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 800),
  life_change text check (life_change is null or char_length(life_change) <= 400),
  consent boolean not null default false,
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'recusado')),
  verified boolean not null default false,
  started_month date,
  is_seed boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Nunca publica sem nota, sem autorização ou com o texto provisório dos cards iniciais.
  constraint testimonial_publishable check (
    status <> 'aprovado'
    or (rating is not null and consent and body not like '[DEPOIMENTO REAL%')
  )
);

-- Um depoimento por pessoa.
create unique index testimonials_user_idx on public.testimonials (user_id) where user_id is not null;
create index testimonials_public_idx on public.testimonials (approved_at desc) where status = 'aprovado';

create trigger testimonials_updated_at before update on public.testimonials
  for each row execute function public.set_updated_at();

-- Quem não é admin não escolhe status, selo nem data de início: o banco preenche.
create or replace function public.guard_testimonial()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Sem usuário (migração, service role) passa direto; anônimos não têm permissão de escrita.
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.user_id := auth.uid();
      new.is_seed := false;
    else
      new.user_id := old.user_id;
      new.is_seed := old.is_seed;
    end if;
    -- Toda edição feita pela pessoa volta para a fila de moderação.
    new.status := 'pendente';
    new.approved_at := null;
    new.verified := new.user_id is not null;
    new.started_month := (
      select date_trunc('month', u.created_at)::date from auth.users u where u.id = new.user_id
    );
  end if;
  if new.status = 'aprovado' and (tg_op = 'INSERT' or old.status <> 'aprovado') then
    new.approved_at := now();
  elsif new.status <> 'aprovado' then
    new.approved_at := null;
  end if;
  return new;
end;
$$;

create trigger testimonials_guard before insert or update on public.testimonials
  for each row execute function public.guard_testimonial();

revoke execute on function public.guard_testimonial() from public, anon, authenticated;

alter table public.testimonials enable row level security;

create policy "depoimentos: aprovados são públicos" on public.testimonials
  for select to anon, authenticated using (status = 'aprovado');
create policy "depoimentos: dono e admin leem" on public.testimonials
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "depoimentos: quem usa o app envia" on public.testimonials
  for insert to authenticated
  with check (public.is_admin() or (user_id = (select auth.uid()) and consent and rating is not null and public.can_write()));
create policy "depoimentos: dono edita o seu" on public.testimonials
  for update to authenticated
  using (user_id = (select auth.uid()) and public.can_write())
  with check (user_id = (select auth.uid()) and consent and rating is not null);
create policy "depoimentos: admin edita" on public.testimonials
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "depoimentos: dono ou admin apaga" on public.testimonials
  for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin());

-- Os anônimos só leem; o nome é público, mas nunca o user_id.
revoke all on public.testimonials from anon;
grant select (id, display_name, city, rating, body, life_change, verified, started_month, approved_at)
  on public.testimonials to anon;

-- Cards iniciais pedidos pelo Pedro: ficam pendentes até ele colar as palavras reais
-- de cada pessoa e marcar a autorização. O texto não é inventado.
insert into public.testimonials (user_id, display_name, body, status, is_seed) values
  (null, 'Daniela', '[DEPOIMENTO REAL A SER ENVIADO PELA PESSOA]', 'pendente', true),
  (null, 'Jonas', '[DEPOIMENTO REAL A SER ENVIADO PELA PESSOA]', 'pendente', true),
  (null, 'Izabela', '[DEPOIMENTO REAL A SER ENVIADO PELA PESSOA]', 'pendente', true),
  (null, 'Nayara', '[DEPOIMENTO REAL A SER ENVIADO PELA PESSOA]', 'pendente', true),
  (null, 'Lucas', '[DEPOIMENTO REAL A SER ENVIADO PELA PESSOA]', 'pendente', true);
