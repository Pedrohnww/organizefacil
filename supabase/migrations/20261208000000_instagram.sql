-- Publicação automática no Instagram: um carrossel e um story por dia.
-- Só a chave secreta (rotina diária) lê e escreve. Nenhum usuário do app vê estas tabelas.

-- Registro de cada publicação. A data única por tipo impede postar duas vezes no mesmo dia.
create table public.instagram_publicacoes (
  id uuid primary key default gen_random_uuid(),
  dia date not null,
  tipo text not null check (tipo in ('carrossel', 'story')),
  indice_conteudo integer not null,
  tema text not null,
  status text not null default 'publicando' check (status in ('publicando', 'publicado', 'erro')),
  media_id text,
  comentario_id text,
  erro text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (dia, tipo)
);

alter table public.instagram_publicacoes enable row level security;
revoke all on public.instagram_publicacoes from anon, authenticated;

-- Token do Instagram renovado automaticamente (o token dura 60 dias).
create table public.instagram_credenciais (
  id smallint primary key default 1 check (id = 1),
  access_token text not null,
  renovado_em timestamptz not null default now()
);

alter table public.instagram_credenciais enable row level security;
revoke all on public.instagram_credenciais from anon, authenticated;
