-- O admin sempre pode criar e editar os próprios dados, com ou sem teste ou assinatura.
-- Só muda quem pode escrever; o RLS continua limitando cada pessoa à própria casa.
create or replace function public.can_write()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or exists (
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
