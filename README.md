# OrganizeFácil

SaaS de organização financeira pessoal. Promessa: "pare de perder dinheiro sem perceber e veja sua evolução mês a mês".

Stack: Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind 4, Supabase (Auth, Postgres com RLS, Storage), Mercado Pago, Vercel.

## Rodar localmente

1. Instale as dependências: `npm install`
2. Copie `.env.example` para `.env.local` e preencha as chaves do Supabase.
3. Aplique as migrações de `supabase/migrations/`, em ordem, no seu projeto Supabase (SQL Editor ou `supabase db push`). Elas também criam o bucket privado `comprovantes` no Storage.
4. `npm run dev` e abra http://localhost:3000

### Configuração do Supabase Auth

- **Authentication > URL Configuration**: Site URL = `NEXT_PUBLIC_SITE_URL`; adicione `http://localhost:3000/auth/callback` e `https://SEU-DOMINIO/auth/callback` em Redirect URLs.
- **Authentication > Providers > Email**: deixe "Confirm email" ligado.
- **Authentication > Providers > Google**: crie um OAuth Client no Google Cloud (tipo Web) com o redirect `https://SEU-PROJETO.supabase.co/auth/v1/callback` e cole o Client ID e o Secret.
- **Authentication > Multi-Factor**: deixe TOTP habilitado (padrão).

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção |
| `npm test` | testes unitários (Vitest) |
| `npm run typecheck` | gera os tipos das rotas e roda o TypeScript |
| `npm run lint` | ESLint |

Testes de RLS do banco (Postgres puro, sem Supabase):

```bash
psql "$DATABASE_URL" -f supabase/tests/stub_supabase_auth.sql   # só em banco de teste vazio
for f in supabase/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
for f in supabase/tests/*_rls.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
```

## Regras do projeto

- Dinheiro sempre em centavos (inteiro). Use `formatCents` e `parseBRLToCents` de `src/lib/format.ts`.
- Datas em dd/mm/aaaa, fuso America/Sao_Paulo.
- RLS em todas as tabelas. Escrita bloqueada fora do teste/assinatura em duas camadas: `src/lib/supabase/proxy.ts` e a função `can_write()` no banco.
- Carência de 5 dias quando o pagamento falha (`past_due`).
- Nunca armazenar dados de cartão: só tokens do gateway.

## Marca

Arquivos em `public/brand/`: `organizefacil-logo.svg` (completa), `organizefacil-simbolo.svg` (ícone de app e favicon) e `organizefacil-mono.svg` (monocromática). O componente `Logo` em `src/components/brand/logo.tsx` usa as cores do tema claro e escuro.

## Instagram automático

Todo dia às 12h (Brasília) a rotina da Vercel (`vercel.json` → `/api/instagram/publicar`) publica o carrossel e o story do dia e posta o comentário. O conteúdo de 30 dias fica em `src/lib/instagram/conteudo.ts` e as artes são geradas em `/api/instagram/arte`.

Variáveis na Vercel:

| Variável | Para quê |
| --- | --- |
| `INSTAGRAM_ACCESS_TOKEN` | Token gerado no app da Meta, "IG..." (login do Instagram) ou "EAA..." (login do Facebook, conta ligada a uma Página). Depois ele é renovado sozinho e salvo no banco; trocar aqui substitui o salvo se ele parar de valer. |
| `META_APP_ID` e `META_APP_SECRET` | Só para token "EAA...": necessários para renovar o token. |
| `CRON_SECRET` | Senha que a Vercel manda para a rotina diária. |
| `INSTAGRAM_PUBLICACAO` | `ligada` para publicar. Sem ela, a rotina não posta nada. |
| `SUPABASE_SECRET_KEY` | Já usada pelo app. |

A API do Instagram não fixa comentários: fixe pelo app.
