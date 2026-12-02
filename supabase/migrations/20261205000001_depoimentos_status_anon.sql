-- A página pública filtra por status = 'aprovado'; o visitante sem conta precisa poder ler essa coluna.
grant select (status) on public.testimonials to anon;
