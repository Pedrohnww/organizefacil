import { CheckCircle2, Circle, Paperclip, Plus, Receipt, Search, Upload, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { toggleTransactionStatus } from "@/app/app/lancamentos/actions";
import { Amount } from "@/components/finance/amount";
import { MonthNav } from "@/components/finance/month-nav";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccounts, getCategories, getTags, getTransactions, toCategoryTree, type Transaction } from "@/lib/data/finance";
import { getCards } from "@/lib/data/organizers";
import { dayLabel, parseMonth, todayISO } from "@/lib/dates";
import { formatCents } from "@/lib/format";
import { getSession } from "@/lib/session";
import type { TransactionKind } from "@/lib/transactions";

export const metadata: Metadata = { title: "Lançamentos" };

const notices: Record<string, string> = {
  criado: "Lançamento salvo.",
  serie: "Lançamentos criados. Os próximos aparecem nos meses seguintes como pendentes.",
  salvo: "Alterações salvas.",
  excluido: "Lançamento excluído.",
  importado: "Extrato importado.",
};

const uuid = z.uuid();
const pick = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
const pickId = (value: string | string[] | undefined) => {
  const v = pick(value);
  return v && uuid.safeParse(v).success ? v : undefined;
};

const groupByDate = (transactions: Transaction[]) => {
  const groups = new Map<string, Transaction[]>();
  for (const t of transactions) groups.set(t.date, [...(groups.get(t.date) ?? []), t]);
  return [...groups.entries()];
};

const TransactionsView = async ({ searchParams }: Pick<PageProps<"/app/lancamentos">, "searchParams">) => {
  const params = await searchParams;
  const month = parseMonth(pick(params.mes));
  const kindParam = pick(params.tipo);
  const kind = (["receita", "despesa", "transferencia"] as const).find((k) => k === kindParam) as TransactionKind | undefined;
  const statusParam = pick(params.status);
  const status = statusParam === "pago" || statusParam === "pendente" ? (statusParam as "pago" | "pendente") : undefined;
  const filters = {
    month,
    kind,
    status,
    accountId: pickId(params.conta),
    cardId: pickId(params.cartao),
    categoryId: pickId(params.categoria),
    tagId: pickId(params.tag),
    search: pick(params.busca)?.slice(0, 60),
  };

  const [session, accounts, cards, categories, tags, transactions] = await Promise.all([
    getSession(),
    getAccounts(),
    getCards(),
    getCategories(),
    getTags(),
    getTransactions(filters),
  ]);

  const accountName = new Map<string | null, string>(accounts.map((a) => [a.id, a.name]));
  const cardName = new Map<string | null, string>(cards.map((c) => [c.id, c.name]));
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const tree = toCategoryTree(categories);
  const income = transactions.filter((t) => t.kind === "receita").reduce((sum, t) => sum + t.amount_cents, 0);
  const expense = transactions.filter((t) => t.kind === "despesa").reduce((sum, t) => sum + t.amount_cents, 0);
  const hasFilters = Boolean(kind || status || filters.accountId || filters.cardId || filters.categoryId || filters.tagId || filters.search);
  const aviso = pick(params.aviso) ?? "";
  const imported = Number(pick(params.qtd) ?? "");
  const notice =
    aviso === "importado" && Number.isInteger(imported)
      ? imported === 0
        ? "Nada novo para importar: todos os lançamentos do arquivo já existiam."
        : `${imported} ${imported === 1 ? "lançamento importado" : "lançamentos importados"}.`
      : notices[aviso];

  const keep: Record<string, string> = {};
  for (const key of ["tipo", "status", "conta", "cartao", "categoria", "tag", "busca"]) {
    const v = pick(params[key]);
    if (v) keep[key] = v;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lançamentos"
        description="Receitas, despesas e transferências do mês."
        actions={
          session.access.canWrite && (
            <>
              <Button asChild variant="outline">
                <Link href="/app/lancamentos/importar">
                  <Upload aria-hidden /> Importar extrato
                </Link>
              </Button>
              <Button asChild>
                <Link href={month === todayISO().slice(0, 7) ? "/app/lancamentos/novo" : `/app/lancamentos/novo?data=${month}-01`}>
                  <Plus aria-hidden /> Novo lançamento
                </Link>
              </Button>
            </>
          )
        }
      />

      {notice && <Alert tone="success">{notice}</Alert>}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <MonthNav month={month} basePath="/app/lancamentos" params={keep} />
        <dl className="grid grid-cols-3 gap-2 text-sm sm:gap-6">
          <div>
            <dt className="text-muted-foreground">Receitas</dt>
            <dd className="font-semibold tabular text-income">{formatCents(income)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Despesas</dt>
            <dd className="font-semibold tabular text-expense">{formatCents(expense)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Resultado</dt>
            <dd className={`font-semibold tabular ${income - expense < 0 ? "text-expense" : ""}`}>
              {formatCents(income - expense)}
            </dd>
          </div>
        </dl>
      </div>

      <form method="get" className="grid gap-2 rounded-2xl border bg-card p-3 sm:grid-cols-2 lg:grid-cols-6" role="search">
        <input type="hidden" name="mes" value={month} />
        <div className="relative sm:col-span-2">
          <label htmlFor="busca" className="sr-only">Buscar</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input id="busca" name="busca" placeholder="Buscar descrição" defaultValue={filters.search} className="pl-9" />
        </div>
        <label className="sr-only" htmlFor="f-tipo">Tipo</label>
        <Select id="f-tipo" name="tipo" defaultValue={kind ?? ""}>
          <option value="">Todos os tipos</option>
          <option value="despesa">Despesas</option>
          <option value="receita">Receitas</option>
          <option value="transferencia">Transferências</option>
        </Select>
        <label className="sr-only" htmlFor="f-conta">Conta</label>
        <Select id="f-conta" name="conta" defaultValue={filters.accountId ?? ""}>
          <option value="">Todas as contas</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </Select>
        {cards.length > 0 && (
          <>
            <label className="sr-only" htmlFor="f-cartao">Cartão</label>
            <Select id="f-cartao" name="cartao" defaultValue={filters.cardId ?? ""}>
              <option value="">Todos os cartões</option>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </>
        )}
        <label className="sr-only" htmlFor="f-categoria">Categoria</label>
        <Select id="f-categoria" name="categoria" defaultValue={filters.categoryId ?? ""}>
          <option value="">Todas as categorias</option>
          {tree.map((group) => (
            <optgroup key={group.id} label={group.kind === "receita" ? `${group.name} (receita)` : group.name}>
              <option value={group.id}>{group.name} (tudo)</option>
              {group.children.map((child) => (
                <option key={child.id} value={child.id}>{child.name}</option>
              ))}
            </optgroup>
          ))}
        </Select>
        <div className="flex gap-2">
          {tags.length > 0 && (
            <>
              <label className="sr-only" htmlFor="f-tag">Tag</label>
              <Select id="f-tag" name="tag" defaultValue={filters.tagId ?? ""}>
                <option value="">Tags</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </Select>
            </>
          )}
          <Button type="submit" variant="secondary" className="shrink-0">Filtrar</Button>
        </div>
        {hasFilters && (
          <Link
            href={`/app/lancamentos?mes=${month}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary sm:col-span-2 lg:col-span-6"
          >
            <X className="size-4" aria-hidden /> Limpar filtros
          </Link>
        )}
      </form>

      {transactions.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={Receipt}
            title={hasFilters ? "Nada encontrado com esses filtros" : "Nenhum lançamento neste mês"}
            description={
              hasFilters
                ? "Tente outro período ou limpe os filtros."
                : "Registre receitas e despesas para ver para onde vai o seu dinheiro."
            }
            action={
              !hasFilters && session.access.canWrite ? (
                <Button asChild>
                  <Link href="/app/lancamentos/novo"><Plus aria-hidden /> Registrar o primeiro</Link>
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {groupByDate(transactions).map(([date, items]) => (
            <section key={date} aria-labelledby={`dia-${date}`}>
              <h2 id={`dia-${date}`} className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {dayLabel(date)}
              </h2>
              <Card className="divide-y p-0">
                {items.map((t) => {
                  const category = t.category_id ? categoryById.get(t.category_id) : undefined;
                  const parent = category?.parent_id ? categoryById.get(category.parent_id) : undefined;
                  const color = parent?.color ?? category?.color ?? "#94a3b8";
                  const meta = [
                    t.kind === "transferencia"
                      ? `${accountName.get(t.account_id)} → ${t.to_account_id ? accountName.get(t.to_account_id) : `fatura ${cardName.get(t.card_id) ?? ""}`}`
                      : [category?.name ?? "Sem categoria", t.card_id ? (cardName.get(t.card_id) ?? "Cartão") : accountName.get(t.account_id)].join(" · "),
                    t.installment_total ? `Parcela ${t.installment_number}/${t.installment_total}` : null,
                  ].filter(Boolean);
                  return (
                    <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                      {session.access.canWrite ? (
                        <form action={toggleTransactionStatus}>
                          <input type="hidden" name="id" value={t.id} />
                          <input type="hidden" name="status" value={t.status === "pago" ? "pendente" : "pago"} />
                          <button
                            type="submit"
                            className="grid size-8 place-items-center rounded-full hover:bg-muted"
                            aria-label={t.status === "pago" ? `Marcar "${t.description}" como pendente` : `Marcar "${t.description}" como pago`}
                          >
                            {t.status === "pago" ? (
                              <CheckCircle2 className="size-5 text-primary" aria-hidden />
                            ) : (
                              <Circle className="size-5 text-muted-foreground" aria-hidden />
                            )}
                          </button>
                        </form>
                      ) : (
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden />
                      )}
                      <Link href={`/app/lancamentos/${t.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg">
                        <span className="hidden size-2.5 shrink-0 rounded-full sm:block" style={{ background: color }} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate font-medium">{t.description}</span>
                            {t.attachment_path && <Paperclip className="size-3.5 shrink-0 text-muted-foreground" aria-label="Com comprovante" />}
                            {t.status === "pendente" && (
                              <span className="shrink-0 rounded-md bg-warning-soft px-1.5 py-0.5 text-[11px] font-semibold text-warning">
                                Pendente
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {meta.join(" · ")}
                            {t.tags.length > 0 && ` · ${t.tags.map((tag) => `#${tag.name}`).join(" ")}`}
                          </span>
                        </span>
                        <Amount cents={t.amount_cents} kind={t.kind} />
                      </Link>
                    </div>
                  );
                })}
              </Card>
            </section>
          ))}
          {transactions.length === 1000 && (
            <p className="text-center text-sm text-muted-foreground">Mostrando os 1.000 lançamentos mais recentes. Use os filtros para refinar.</p>
          )}
        </div>
      )}
    </div>
  );
};

const ListSkeleton = () => (
  <div className="space-y-6" role="status" aria-label="Carregando lançamentos">
    <Skeleton className="h-9 w-48" />
    <Skeleton className="h-11 w-72" />
    <Skeleton className="h-14 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

export default function TransactionsPage({ searchParams }: PageProps<"/app/lancamentos">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <TransactionsView searchParams={searchParams} />
    </Suspense>
  );
}
