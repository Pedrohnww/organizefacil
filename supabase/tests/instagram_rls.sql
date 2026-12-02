-- Testes do Instagram: nenhum usuário do app lê o token nem o registro de publicações.
begin;

insert into public.instagram_credenciais (access_token) values ('token-secreto');
insert into public.instagram_publicacoes (dia, tipo, indice_conteudo, tema) values (current_date, 'carrossel', 0, 'Teste');

set local role authenticated;
do $$
begin
  begin perform * from public.instagram_credenciais; assert false, 'usuário leu o token';
  exception when insufficient_privilege then null; end;
  begin perform * from public.instagram_publicacoes; assert false, 'usuário leu as publicações';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

set local role anon;
do $$
begin
  begin perform * from public.instagram_credenciais; assert false, 'visitante leu o token';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- O mesmo dia não pode ter dois carrosséis.
do $$
begin
  begin
    insert into public.instagram_publicacoes (dia, tipo, indice_conteudo, tema) values (current_date, 'carrossel', 1, 'Outro');
    assert false, 'publicou duas vezes no mesmo dia';
  exception when unique_violation then null; end;
end $$;

select 'instagram_rls: todos os testes passaram' as resultado;
rollback;
