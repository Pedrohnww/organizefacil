-- Testes da etapa (f): depoimentos públicos com moderação.
begin;

insert into auth.users (id, email, raw_user_meta_data, created_at) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@teste.com', '{"full_name":"Ana"}', '2026-10-15'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@teste.com', '{"full_name":"Beto"}', now()),
  ('00000000-0000-0000-0000-00000000000c', 'admin@teste.com', '{"full_name":"Admin"}', now());
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-00000000000c';

do $$
begin
  assert (select count(*) from public.testimonials where is_seed and status = 'pendente'
          and body = '[DEPOIMENTO REAL A SER ENVIADO PELA PESSOA]') = 5, 'os 5 cards iniciais deveriam estar pendentes';
  assert (select string_agg(display_name, ',' order by display_name) from public.testimonials where is_seed)
    = 'Daniela,Izabela,Jonas,Lucas,Nayara', 'nomes dos cards iniciais errados';
end $$;

-- Visitante sem conta não vê pendentes e não escreve.
set local role anon;
do $$
begin
  assert (select count(*) from public.testimonials) = 0, 'anônimo viu depoimento pendente';
  begin
    insert into public.testimonials (display_name, rating, body, consent) values ('X', 5, 'Texto qualquer aqui', true);
    assert false, 'anônimo conseguiu enviar depoimento';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Ana envia o dela tentando já se aprovar: vira pendente, com selo e mês de início.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', true);
insert into public.testimonials (display_name, rating, body, consent, status, verified, is_seed)
  values ('Ana', 5, 'Parei de entrar no cheque especial.', true, 'aprovado', false, true);
do $$
declare r record;
begin
  select * into r from public.testimonials where user_id = '00000000-0000-0000-0000-00000000000a';
  assert r.status = 'pendente', 'Ana se aprovou sozinha';
  assert r.verified and not r.is_seed, 'selo ou seed errado';
  assert r.started_month = '2026-10-01', 'mês de início errado';
  assert (select count(*) from public.testimonials) = 1, 'Ana deveria ver só o dela';
  begin
    insert into public.testimonials (display_name, rating, body, consent) values ('Ana 2', 4, 'Segundo depoimento meu', true);
    assert false, 'Ana mandou dois depoimentos';
  exception when unique_violation then null;
  end;
  begin
    insert into public.testimonials (display_name, rating, body, consent) values ('Ana', 4, 'Sem autorização aqui', false);
    assert false, 'aceitou depoimento sem autorização';
  exception when insufficient_privilege or unique_violation then null;
  end;
end $$;

-- Beto não edita nem apaga o da Ana, nem os cards iniciais.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', true);
update public.testimonials set body = 'Hackeado pelo Beto!!' where display_name in ('Ana', 'Daniela');
delete from public.testimonials where display_name in ('Ana', 'Daniela');
reset role;
do $$
begin
  assert (select body from public.testimonials where display_name = 'Ana') = 'Parei de entrar no cheque especial.', 'Beto editou';
  assert (select count(*) from public.testimonials) = 6, 'Beto apagou';
end $$;

-- Admin não consegue publicar card com texto provisório, mas publica depois do texto real.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c"}', true);
do $$
begin
  begin
    update public.testimonials set status = 'aprovado', rating = 5, consent = true where display_name = 'Daniela';
    assert false, 'publicou o texto provisório';
  exception when check_violation then null;
  end;
  update public.testimonials set body = 'Texto real enviado pela Daniela.', rating = 5, consent = true, status = 'aprovado'
    where display_name = 'Daniela';
  update public.testimonials set status = 'aprovado' where display_name = 'Ana';
  assert (select approved_at is not null from public.testimonials where display_name = 'Daniela'), 'sem data de aprovação';
end $$;

-- Agora o visitante vê os dois aprovados, sem o user_id.
reset role;
set local role anon;
do $$
begin
  assert (select count(*) from public.testimonials) = 2, 'visitante deveria ver 2 aprovados';
  assert (select count(*) from public.testimonials where status = 'aprovado') = 2, 'visitante não consegue filtrar por status';
  begin
    perform user_id from public.testimonials;
    assert false, 'anônimo leu o user_id';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Ana edita o dela: volta para a moderação.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', true);
update public.testimonials set body = 'Parei de entrar no cheque especial e guardei.' where display_name = 'Ana';
reset role;
do $$
begin
  assert (select status from public.testimonials where display_name = 'Ana') = 'pendente', 'edição não voltou para moderação';
end $$;

select 'depoimentos_rls: todos os testes passaram' as resultado;
rollback;
