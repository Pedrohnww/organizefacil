import { Landmark, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MoneyInput } from "@/components/finance/money-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { addMonths, monthLabel, todayISO } from "@/lib/dates";
import { getDebts, type Debt } from "@/lib/data/organizers";
import { simulatePayoff, strategyDescriptions, strategyLabels, type DebtStrategy } from "@/lib/debts";
import { bpsToInput, centsToInput, formatCents, parseBRLToCents } from "@/lib/format";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dívidas" };

const notices: Record<string, string> = {
  arquivada: "Dívida arquivada.",
  excluida: "Dívida excluída.",
};

const DebtCard = ({ debt }: { debt: Debt }) => {
  const percent = debt.balance_cents > 0 ? Math.floor((Math.min(debt.paid_cents, debt.balance_cents) * 100) / debt.balance_cents) : 0;
  return (
    <Link href={`/app/dividas/${debt.id}`} className="group rounded-2xl">
      <Card className={cn("space-y-3 p-5 transition-colors group-hover:bg-muted/50", debt.archived && "opacity-70")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">{debt.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {[debt.creditor, debt.interest_rate_bps > 0 ? `${bpsToInput(debt.interest_rate_bps)}% a.m.` : "sem juros", debt.due_day ? `vence dia ${debt.due_day}` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <p className="text-right">
            <span className="block text-lg font-bold tabular">{formatCents(debt.current_cents)}</span>
            <span className="block text-xs text-muted-foreground">saldo devedor</span>
          </p>
        </div>
        <Progress value={percent} label={`Quanto já foi pago de ${debt.name}`} />
        <p className="text-xs text-muted-foreground">
          {debt.current_cents === 0 ? "Quitada!" : `${percent}% pago · ${formatCents(debt.paid_cents)} de ${formatCents(debt.balance_cents)}`}
        </p>
      </Card>
    </Link>
  );
};

const DebtsView = async ({ searchParams }: Pick<PageProps<"/app/dividas">, "searchParams">) => {
  const [params, debts, session] = await Promise.all([searchParams, getDebts(), getSession()]);
  const active = debts.filter((d) => !d.archived);
  const archived = debts.filter((d) => d.archived);
  const open = active.filter((d) => d.current_cents > 0);
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;

  const strategy: DebtStrategy = params.estrategia === "avalanche" ? "avalanche" : "bola_de_neve";
  const extraText = typeof params.extra === "string" ? params.extra : "";
  const extra = Math.max(0, parseBRLToCents(extraText) ?? 0);
  const inputs = open.map((d) => ({ id: d.id, name: d.name, balanceCents: d.current_cents, rateBps: d.interest_rate_bps, minPaymentCents: d.min_payment_cents }));
  const results = {
    bola_de_neve: simulatePayoff(inputs, "bola_de_neve", extra),
    avalanche: simulatePayoff(inputs, "avalanche", extra),
  };
  const chosen = results[strategy];
  const other = results[strategy === "avalanche" ? "bola_de_neve" : "avalanche"];
  const startMonth = todayISO().slice(0, 7);
  const monthOf = (n: number) => monthLabel(addMonths(`${startMonth}-01`, n).slice(0, 7));
  const totalOwed = open.reduce((s, d) => s + d.current_cents, 0);
  const totalMin = open.reduce((s, d) => s + d.min_payment_cents, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dívidas"
        description="Saiba quanto deve, em quanto tempo quita e qual dívida atacar primeiro."
        actions={
          session.access.canWrite && (
            <Button asChild>
              <Link href="/app/dividas/nova"><Plus aria-hidden /> Nova dívida</Link>
            </Button>
          )
        }
      />
      {notice && <Alert tone="success">{notice}</Alert>}

      {active.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={Landmark}
            title="Nenhuma dívida cadastrada"
            description="Cadastre empréstimos, financiamentos e acordos para montar um plano de quitação."
            action={session.access.canWrite ? <Button asChild><Link href="/app/dividas/nova">Cadastrar dívida</Link></Button> : undefined}
          />
        </Card>
      ) : (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Card className="bg-secondary p-5 text-secondary-foreground">
              <dt className="text-sm opacity-80">Total devido</dt>
              <dd className="text-3xl font-extrabold tabular">{formatCents(totalOwed)}</dd>
            </Card>
            <Card className="p-5">
              <dt className="text-sm text-muted-foreground">Parcelas mínimas por mês</dt>
              <dd className="text-3xl font-extrabold tabular">{formatCents(totalMin)}</dd>
            </Card>
          </dl>

          <div className="grid gap-4 md:grid-cols-2">
            {active.map((debt) => <DebtCard key={debt.id} debt={debt} />)}
          </div>
        </>
      )}

      {open.length > 0 && (
        <Card className="space-y-5">
          <div>
            <CardTitle className="text-base">Plano de quitação</CardTitle>
            <CardDescription>
              Simulação com as parcelas mínimas e um valor extra por mês. Quando uma dívida acaba, a parcela dela passa a reforçar a próxima.
            </CardDescription>
          </div>
          <form method="get" className="grid gap-4 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Estratégia</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(["bola_de_neve", "avalanche"] as const).map((value) => (
                  <label key={value} className="cursor-pointer">
                    <input type="radio" name="estrategia" value={value} defaultChecked={strategy === value} className="peer sr-only" />
                    <span className="block h-full rounded-xl border p-3 text-sm peer-checked:border-primary peer-checked:bg-primary-soft peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                      <span className="block font-semibold">{strategyLabels[value]}</span>
                      <span className="block text-xs text-muted-foreground">{strategyDescriptions[value]}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <MoneyInput id="extra" name="extra" label="Extra por mês" defaultValue={extra ? centsToInput(extra) : ""} />
            <Button type="submit" variant="outline">Simular</Button>
          </form>

          {chosen.neverEnds ? (
            <Alert tone="error">
              Com esse valor por mês as dívidas não acabam: os juros crescem mais rápido que os pagamentos. Aumente o extra ou cadastre as parcelas mínimas.
            </Alert>
          ) : (
            <div className="space-y-4">
              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">Livre de dívidas em</dt>
                  <dd className="text-lg font-bold capitalize">{monthOf(chosen.months)}</dd>
                  <dd className="text-xs text-muted-foreground">{chosen.months} {chosen.months === 1 ? "mês" : "meses"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Juros no caminho</dt>
                  <dd className="text-lg font-bold tabular">{formatCents(chosen.totalInterestCents)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Total pago</dt>
                  <dd className="text-lg font-bold tabular">{formatCents(chosen.totalPaidCents)}</dd>
                </div>
              </dl>
              {!other.neverEnds && other.totalInterestCents !== chosen.totalInterestCents && (
                <p className="rounded-xl bg-muted p-3 text-sm">
                  {other.totalInterestCents < chosen.totalInterestCents
                    ? `Na ${strategyLabels[strategy === "avalanche" ? "bola_de_neve" : "avalanche"].toLowerCase()} você pagaria ${formatCents(chosen.totalInterestCents - other.totalInterestCents)} a menos de juros.`
                    : `Essa estratégia economiza ${formatCents(other.totalInterestCents - chosen.totalInterestCents)} de juros em relação à outra.`}
                </p>
              )}
              <ol className="divide-y rounded-xl border">
                {chosen.order.map((item, index) => (
                  <li key={item.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary-soft-foreground">{index + 1}</span>
                    <span className="flex-1 font-medium">{item.name}</span>
                    <span className="capitalize text-muted-foreground">quitada em {monthOf(item.month)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </Card>
      )}

      {archived.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-muted-foreground">Arquivadas ({archived.length})</summary>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {archived.map((debt) => <DebtCard key={debt.id} debt={debt} />)}
          </div>
        </details>
      )}
    </div>
  );
};

export default function DebtsPage({ searchParams }: PageProps<"/app/dividas">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando dívidas">
          <Skeleton className="h-9 w-48" />
          <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>
        </div>
      }
    >
      <DebtsView searchParams={searchParams} />
    </Suspense>
  );
}
