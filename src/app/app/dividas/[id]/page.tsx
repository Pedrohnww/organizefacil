import { Landmark, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deleteDebt, deleteDebtPayment, setDebtArchived } from "@/app/app/dividas/actions";
import { DebtForm, DebtPaymentForm } from "@/components/organizers/debt-form";
import { Alert } from "@/components/ui/alert";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { todayISO } from "@/lib/dates";
import { getAccounts } from "@/lib/data/finance";
import { getDebtPayments, getDebts } from "@/lib/data/organizers";
import { monthlyInterest } from "@/lib/debts";
import { bpsToInput, centsToInput, formatCents, formatISODate } from "@/lib/format";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Dívida" };

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  salva: { tone: "success", text: "Dívida salva." },
  pago: { tone: "success", text: "Pagamento registrado." },
  "pago-sem-lancamento": { tone: "error", text: "Pagamento registrado, mas não foi possível lançar a despesa na conta. Lance em Lançamentos." },
};

const DebtDetail = async ({ params, searchParams }: Pick<PageProps<"/app/dividas/[id]">, "params" | "searchParams">) => {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const [debts, payments, accounts, session] = await Promise.all([getDebts(), getDebtPayments(id), getAccounts(), getSession()]);
  const debt = debts.find((d) => d.id === id);
  if (!debt) notFound();

  const canWrite = session.access.canWrite;
  const notice = typeof query.aviso === "string" ? notices[query.aviso] : undefined;
  const percent = Math.floor((Math.min(debt.paid_cents, debt.balance_cents) * 100) / debt.balance_cents);
  const interest = monthlyInterest(debt.current_cents, debt.interest_rate_bps);
  const activeAccounts = accounts.filter((a) => !a.archived).map((a) => ({ id: a.id, name: a.name }));

  return (
    <div className="space-y-6">
      <BackLink href="/app/dividas">Dívidas</BackLink>
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl bg-secondary text-secondary-foreground">
          <Landmark className="size-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{debt.name}</h1>
          <p className="text-sm text-muted-foreground">
            {[debt.creditor, debt.due_day ? `vence dia ${debt.due_day}` : null, debt.archived ? "arquivada" : null].filter(Boolean).join(" · ") || "Dívida"}
          </p>
        </div>
      </div>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {query.erro === "excluir" && <Alert tone="error">Não foi possível excluir agora. Tente de novo.</Alert>}

      <Card className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">Saldo devedor</p>
          <p className="text-3xl font-extrabold tabular">{formatCents(debt.current_cents)}</p>
        </div>
        <Progress value={percent} label="Quanto já foi pago" />
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Já pago</dt>
            <dd className="font-semibold tabular">{formatCents(debt.paid_cents)} ({percent}%)</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Juros ao mês</dt>
            <dd className="font-semibold tabular">
              {debt.interest_rate_bps > 0 ? `${bpsToInput(debt.interest_rate_bps)}% ≈ ${formatCents(interest)}` : "Sem juros"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Parcela mínima</dt>
            <dd className="font-semibold tabular">{debt.min_payment_cents > 0 ? formatCents(debt.min_payment_cents) : "Não informada"}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          O saldo é o valor do cadastro menos os pagamentos. Se o banco informar um saldo diferente (por causa dos juros), atualize em “Editar dívida”.
        </p>
      </Card>

      {canWrite && !debt.archived && debt.current_cents > 0 && (
        <Card className="space-y-4">
          <CardTitle className="text-base">Registrar pagamento</CardTitle>
          <DebtPaymentForm
            debtId={debt.id}
            date={todayISO()}
            amount={debt.min_payment_cents > 0 ? centsToInput(Math.min(debt.min_payment_cents, debt.current_cents)) : ""}
            accounts={activeAccounts}
          />
        </Card>
      )}

      <Card className="space-y-3">
        <CardTitle className="text-base">Pagamentos</CardTitle>
        {payments.length === 0 ? (
          <EmptyState icon={Landmark} title="Nenhum pagamento registrado" className="py-6" />
        ) : (
          <ul className="divide-y rounded-xl border">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{formatISODate(p.date)}</span>
                  {p.note && <span className="block truncate text-xs text-muted-foreground">{p.note}</span>}
                </span>
                <span className="font-semibold tabular">{formatCents(p.amount_cents)}</span>
                {canWrite && (
                  <form action={deleteDebtPayment}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="debtId" value={debt.id} />
                    <Button type="submit" variant="ghost" size="sm" aria-label={`Apagar pagamento de ${formatISODate(p.date)}`}>
                      <Trash2 aria-hidden />
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {canWrite && (
        <details className="rounded-2xl border bg-card p-6">
          <summary className="cursor-pointer font-semibold">Editar dívida</summary>
          <div className="mt-5 space-y-6">
            <DebtForm
              values={{
                id: debt.id,
                name: debt.name,
                creditor: debt.creditor ?? "",
                balance: centsToInput(debt.balance_cents),
                rate: debt.interest_rate_bps ? bpsToInput(debt.interest_rate_bps) : "",
                minPayment: debt.min_payment_cents ? centsToInput(debt.min_payment_cents) : "",
                dueDay: debt.due_day ? String(debt.due_day) : "",
              }}
            />
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <form action={setDebtArchived}>
                <input type="hidden" name="id" value={debt.id} />
                <input type="hidden" name="archived" value={debt.archived ? "false" : "true"} />
                <Button type="submit" variant="outline">{debt.archived ? "Reativar dívida" : "Arquivar dívida"}</Button>
              </form>
              <form action={deleteDebt}>
                <input type="hidden" name="id" value={debt.id} />
                <Button type="submit" variant="ghost" className="text-destructive">
                  <Trash2 aria-hidden /> Excluir dívida e pagamentos
                </Button>
              </form>
            </div>
          </div>
        </details>
      )}
    </div>
  );
};

export default function DebtPage({ params, searchParams }: PageProps<"/app/dividas/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando dívida">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-60 w-full" />
        </div>
      }
    >
      <DebtDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
