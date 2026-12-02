import { ChevronLeft, ChevronRight, CreditCard, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deleteCard, setCardArchived } from "@/app/app/cartoes/actions";
import { Amount } from "@/components/finance/amount";
import { CardForm, PayStatementForm } from "@/components/organizers/card-form";
import { Alert } from "@/components/ui/alert";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { statementDates, statementStatus, statementStatusLabels } from "@/lib/cards";
import { monthLabel, shiftMonth, todayISO } from "@/lib/dates";
import { getAccounts } from "@/lib/data/finance";
import { cardUsage, getCard, getCardStatements } from "@/lib/data/organizers";
import { centsToInput, formatCents, formatISODate } from "@/lib/format";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Cartão de crédito" };

const statusTone = {
  aberta: "bg-muted text-foreground",
  fechada: "bg-warning-soft text-warning",
  vencida: "bg-destructive-soft text-destructive",
  paga: "bg-primary-soft text-primary-soft-foreground",
};

const CardDetail = async ({ params, searchParams }: Pick<PageProps<"/app/cartoes/[id]">, "params" | "searchParams">) => {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();

  const [card, statements, accounts, session] = await Promise.all([getCard(id), getCardStatements(), getAccounts(), getSession()]);
  if (!card) notFound();

  const today = todayISO();
  const usage = cardUsage(card, statements, today);
  const requested = typeof query.fatura === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(query.fatura) ? query.fatura : null;
  const month = requested ?? usage.current.month;
  const statement = statements.find((s) => s.card_id === card.id && s.month === month) ?? {
    total_cents: 0,
    paid_cents: 0,
  };
  const remaining = statement.total_cents - statement.paid_cents;
  const { closing, due } = statementDates(month, card.closing_day, card.due_day);
  const status = statementStatus({
    month,
    closingDay: card.closing_day,
    dueDay: card.due_day,
    totalCents: statement.total_cents,
    paidCents: statement.paid_cents,
    today,
  });

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("transactions")
    .select("id, kind, description, amount_cents, date, installment_number, installment_total")
    .eq("card_id", card.id)
    .eq("statement_month", `${month}-01`)
    .order("date", { ascending: false });
  const items = (rows ?? []).map((row) => ({ ...row, amount_cents: Number(row.amount_cents) }));
  const purchases = items.filter((t) => t.kind !== "transferencia");
  const payments = items.filter((t) => t.kind === "transferencia");

  const future = statements.filter((s) => s.card_id === card.id && s.month > usage.current.month && s.total_cents > 0).slice(0, 12);
  const activeAccounts = accounts.filter((a) => !a.archived).map((a) => ({ id: a.id, name: a.name }));
  const canWrite = session.access.canWrite;
  const aviso = typeof query.aviso === "string" ? query.aviso : "";

  return (
    <div className="space-y-6">
      <BackLink href="/app/cartoes">Cartões</BackLink>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-xl text-white" style={{ background: card.color }}>
            <CreditCard className="size-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{card.name}</h1>
            <p className="text-sm text-muted-foreground">
              Fecha dia {card.closing_day} · vence dia {card.due_day}
              {card.limit_cents > 0 && ` · disponível ${formatCents(usage.available)} de ${formatCents(card.limit_cents)}`}
            </p>
          </div>
        </div>
        {canWrite && !card.archived && (
          <Button asChild>
            <Link href={`/app/lancamentos/novo?conta=card:${card.id}`}><Plus aria-hidden /> Nova compra</Link>
          </Button>
        )}
      </div>

      {aviso === "salvo" && <Alert tone="success">Cartão salvo.</Alert>}
      {aviso === "paga" && <Alert tone="success">Fatura paga. As compras dela foram marcadas como pagas.</Alert>}
      {aviso.startsWith("parcial-") && (
        <Alert tone="success">Pagamento registrado. Ainda faltam {decodeURIComponent(aviso.slice(8))} nesta fatura.</Alert>
      )}
      {query.erro === "em-uso" && (
        <Alert tone="error">Este cartão tem lançamentos e não pode ser excluído. Arquive para tirá-lo dos formulários.</Alert>
      )}
      {query.erro === "excluir" && <Alert tone="error">Não foi possível excluir agora. Tente de novo.</Alert>}

      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl border bg-card p-1">
            <Link href={`/app/cartoes/${card.id}?fatura=${shiftMonth(month, -1)}`} className="grid size-9 place-items-center rounded-lg hover:bg-muted" aria-label="Fatura anterior">
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
            <span className="min-w-40 text-center text-sm font-semibold capitalize" aria-live="polite">
              Fatura de {monthLabel(month)}
            </span>
            <Link href={`/app/cartoes/${card.id}?fatura=${shiftMonth(month, 1)}`} className="grid size-9 place-items-center rounded-lg hover:bg-muted" aria-label="Próxima fatura">
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>
          <span className={cn("rounded-lg px-2.5 py-1 text-xs font-semibold", statusTone[status])}>{statementStatusLabels[status]}</span>
        </div>

        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">Total</dt>
            <dd className="text-lg font-bold tabular">{formatCents(statement.total_cents)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Pago</dt>
            <dd className="text-lg font-bold tabular">{formatCents(statement.paid_cents)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Fecha em</dt>
            <dd className="font-semibold tabular">{formatISODate(closing)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Vence em</dt>
            <dd className="font-semibold tabular">{formatISODate(due)}</dd>
          </div>
        </dl>

        {canWrite && remaining > 0 && activeAccounts.length > 0 && (
          <details className="rounded-xl border p-4" open={status === "fechada" || status === "vencida"}>
            <summary className="cursor-pointer text-sm font-semibold">Pagar fatura ({formatCents(remaining)})</summary>
            <div className="mt-4">
              <PayStatementForm
                cardId={card.id}
                month={month}
                amount={centsToInput(remaining)}
                date={today}
                accountId={card.payment_account_id ?? activeAccounts[0].id}
                accounts={activeAccounts}
              />
            </div>
          </details>
        )}

        {purchases.length === 0 ? (
          <EmptyState icon={CreditCard} title="Nenhuma compra nesta fatura" className="py-6" />
        ) : (
          <ul className="divide-y rounded-xl border">
            {purchases.map((t) => (
              <li key={t.id}>
                <Link href={`/app/lancamentos/${t.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{t.description}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatISODate(t.date)}
                      {t.installment_total ? ` · parcela ${t.installment_number}/${t.installment_total}` : ""}
                    </span>
                  </span>
                  <Amount cents={t.amount_cents} kind={t.kind === "receita" ? "receita" : "despesa"} />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {payments.length > 0 && (
          <div className="space-y-1 text-sm">
            <p className="font-semibold">Pagamentos</p>
            {payments.map((p) => (
              <p key={p.id} className="flex justify-between text-muted-foreground">
                <span>{formatISODate(p.date)}</span>
                <span className="tabular">{formatCents(p.amount_cents)}</span>
              </p>
            ))}
          </div>
        )}
      </Card>

      {future.length > 0 && (
        <Card className="space-y-3">
          <div>
            <CardTitle className="text-base">Próximas faturas</CardTitle>
            <CardDescription>Parcelas e compras que já caem nos próximos meses.</CardDescription>
          </div>
          <ul className="divide-y">
            {future.map((s) => (
              <li key={s.month}>
                <Link href={`/app/cartoes/${card.id}?fatura=${s.month}`} className="flex justify-between py-2.5 text-sm hover:underline">
                  <span className="capitalize">{monthLabel(s.month)}</span>
                  <span className="font-semibold tabular">{formatCents(s.total_cents)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {canWrite && (
        <details className="rounded-2xl border bg-card p-6">
          <summary className="cursor-pointer font-semibold">Editar cartão</summary>
          <div className="mt-5 space-y-6">
            <CardForm
              values={{
                id: card.id,
                name: card.name,
                limit: card.limit_cents ? centsToInput(card.limit_cents) : "",
                closingDay: String(card.closing_day),
                dueDay: String(card.due_day),
                paymentAccountId: card.payment_account_id ?? "",
                color: card.color,
              }}
              accounts={activeAccounts}
            />
            <p className="text-xs text-muted-foreground">
              Mudar o dia de fechamento vale para as próximas compras. As já lançadas continuam na fatura em que estavam.
            </p>
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <form action={setCardArchived}>
                <input type="hidden" name="id" value={card.id} />
                <input type="hidden" name="archived" value={card.archived ? "false" : "true"} />
                <Button type="submit" variant="outline">{card.archived ? "Reativar cartão" : "Arquivar cartão"}</Button>
              </form>
              <form action={deleteCard}>
                <input type="hidden" name="id" value={card.id} />
                <Button type="submit" variant="ghost" className="text-destructive">
                  <Trash2 aria-hidden /> Excluir
                </Button>
              </form>
            </div>
          </div>
        </details>
      )}
    </div>
  );
};

export default function CardPage({ params, searchParams }: PageProps<"/app/cartoes/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando cartão">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <CardDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
