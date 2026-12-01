# OrganizeFácil

SaaS de organização financeira pessoal. Promessa: "pare de perder dinheiro sem perceber e veja sua evolução mês a mês".

Stack: Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind 4, Supabase (Auth, Postgres com RLS, Storage), Mercado Pago, Vercel.

## Rodar localmente

1. Instale as dependências: `npm install`
2. Copie `.env.example` para `.env.local` e preencha as chaves do Supabase.
3. Aplique a migração em `supabase/migrations/` no seu projeto Supabase (SQL Editor ou `supabase db push`).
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
psql "$DATABASE_URL" -f supabase/migrations/20261201000000_base.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/base_rls.sql
```

## Regras do projeto

- Dinheiro sempre em centavos (inteiro). Use `formatCents` e `parseBRLToCents` de `src/lib/format.ts`.
- Datas em dd/mm/aaaa, fuso America/Sao_Paulo.
- RLS em todas as tabelas. Escrita bloqueada fora do teste/assinatura em duas camadas: `src/lib/supabase/proxy.ts` e a função `can_write()` no banco.
- Carência de 5 dias quando o pagamento falha (`past_due`).
- Nunca armazenar dados de cartão: só tokens do gateway.

## Marca

Arquivos em `public/brand/`: `organizefacil-logo.svg` (completa), `organizefacil-simbolo.svg` (ícone de app e favicon) e `organizefacil-mono.svg` (monocromática). O componente `Logo` em `src/components/brand/logo.tsx` usa as cores do tema claro e escuro.
