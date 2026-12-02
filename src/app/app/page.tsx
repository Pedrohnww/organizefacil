import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, BellRing, PiggyBank, Plus, Target, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryDonut, EvolutionChart } from "@/components/finance/charts";
import { MonthNav } from "@/components/finance/month-nav";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { buildAlerts } from "@/lib/alerts";
import { statementDates } from "@/lib/cards";
import { getDashboard, getOverdueCount, getUpcomingBills } from "@/lib/data/finance";
import { budgetPercent, cardUsage, getBudgetProgress, getCardStatements, getCards } from "@/lib/data/organizers";
import { addDays, monthLabel, parseMonth, shortMonthLabel, todayISO } from "@/lib/dates";
import { formatCents } from "@/lib/format";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Painel" };

const StatCard = ({
  label,
  value,
  icon: Icon,
  tone,
  hint,
}: {
  label: string;
  value: number;
  icon: typeof Wallet;
  tone?: string;
  hint?: string;
}) => (
  <Card className="p-5">
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      {label}
      <Icon className={cn("size-5", tone)} aria-hidden />
    </div>
    <p className={cn("mt-3 text-2xl font-bold tabular", tone, value < 0 && "text-expense")}>{formatCents(value)}</p>
    {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
  </Card>
);

const alertStyles = {
  danger: "border-destructive/30 bg-destructive-soft text-destructive",
  warning: "border-warning/30 bg-warning-soft text-warning",
  info: "border-border bg-muted text-foreground",
};

const Dashboard = async ({ searchParams }: Pick<PageProps<"/app">, "searchParams">) => {
  const params = await searchParams;
  const today = todayISO();
  const month = parseMonth(typeof params.mes === "string" ? params.mes : undefined);
  const isCurrentMonth = month === today.slice(0, 7);

  const [session, dashboard, upcoming, overdueCount, budgets, cards, statements] = await Promise.all([
    getSession(),
    getDashboard(month),
    getUpcomingBills(today, addDays(today, 3)),
    getOverdueCount(today),
    getBudgetProgress(month),
    getCards(),
    getCardStatements(),
  ]);
  const { summary, byCategory, evolution } = dashboard;
  const firstName = session.name.split(" ")[0];
  const invoices = cards
    .filter((card) => !card.archived)
    .flatMap((card) => {
      // A fatura que vence agora é a anterior à que está aberta (ou a aberta, se já fechou).
      const { current } = cardUsage(card, statements, today);
      return statements
        .filter((s) => s.card_id === card.id && s.month <= current.month)
        .map((s) => ({
          cardId: card.id,
          cardName: card.name,
          due: statementDates(s.month, card.closing_day, card.due_day).due,
          remainingCents: s.total_cents - s.paid_cents,
        }))
        .filter((i) => i.remainingCents > 0 && i.due >= addDays(today, -30))
        .slice(-1);
    });
  const alerts = buildAlerts({
    today,
    upcoming,
    overdueCount,
    leftoverCents: summary.leftover,
    isCurrentMonth,
    budgets,
    invoices,
  });
  const topBudgets = [...budgets].sort((a, b) => budgetPercent(b) - budgetPercent(a)).slice(0, 5);
  const hasMonthData = summary.incomePaid + summary.expensePaid + summary.incomePending + summary.expensePending > 0;
  const hasHistory = evolution.some((p) => p.income + p.expense > 0);

  return (
    <div className="space-y-6">
      {params.aviso === "senha-alterada" && <Alert tone="success">Sua senha foi alterada.</Alert>}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{firstName ? `Olá, ${firstName}` : "Olá"}</h1>
          <p className="text-muted-foreground">
            Resumo de <span className="capitalize">{monthLabel(month)}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MonthNav month={month} basePath="/app" />
          {session.access.canWrite && (
            <Button asChild>
              <Link href="/app/lancamentos/novo"><Plus aria-hidden /> Lançar</Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Saldo atual" value={summary.balance} icon={Wallet} hint="Soma das suas contas hoje" />
        <StatCard
          label="Receitas do mês"
          value={summary.incomePaid}
          icon={ArrowUpCircle}
          tone="text-income"
          hint={summary.incomePending ? `+ ${formatCents(summary.incomePending)} a receber` : undefined}
        />
        <StatCard
          label="Despesas do mês"
          value={summary.expensePaid}
          icon={ArrowDownCircle}
          tone="text-expense"
          hint={summary.expensePending ? `+ ${formatCents(summary.expensePending)} a pagar` : undefined}
        />
        <StatCard
          label="Sobra até o fim do mês"
          value={summary.leftover}
          icon={PiggyBank}
          hint="Saldo + a receber − a pagar no mês"
        />
      </div>

      {alerts.length > 0 && (
        <section aria-labelledby="alertas" className="space-y-2">
          <h2 id="alertas" className="flex items-center gap-2 text-sm font-semibold">
            <BellRing className="size-4" aria-hidden /> Alertas
          </h2>
          <ul className="grid gap-2 lg:grid-cols-2">
            {alerts.map((alert) => (
              <li key={alert.id}>
                {alert.href ? (
                  <Link href={alert.href} className={cn("flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm font-medium hover:opacity-90", alertStyles[alert.tone])}>
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {alert.text}
                  </Link>
                ) : (
                  <p className={cn("flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm font-medium", alertStyles[alert.tone])}>
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {alert.text}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <div>
            <CardTitle className="text-base">Gastos por categoria</CardTitle>
            <CardDescription>Despesas de <span className="capitalize">{monthLabel(month)}</span>, pagas e a pagar.</CardDescription>
          </div>
          {byCategory.length > 0 ? (
            <CategoryDonut data={byCategory} />
          ) : (
            <EmptyState
              icon={Wallet}
              title="Sem despesas neste mês"
              description="Quando você registrar despesas, elas aparecem aqui divididas por categoria."
              className="py-6"
            />
          )}
        </Card>

        <Card className="space-y-4">
          <div>
            <CardTitle className="text-base">Evolução de 6 meses</CardTitle>
            <CardDescription>Receitas e despesas mês a mês.</CardDescription>
          </div>
          {hasHistory ? (
            <EvolutionChart
              data={evolution.map((p) => ({ label: shortMonthLabel(p.month), income: p.income, expense: p.expense }))}
            />
          ) : (
            <EmptyState icon={ArrowUpCircle} title="Seu histórico começa agora" description="A linha do tempo aparece conforme você registra os meses." className="py-6" />
          )}
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">Orçamento planejado x realizado</CardTitle>
            <CardDescription>As categorias mais perto do limite em <span className="capitalize">{monthLabel(month)}</span>.</CardDescription>
          </div>
          <Link href={`/app/orcamento?mes=${month}`} className="shrink-0 text-sm font-semibold text-primary hover:underline">
            {budgets.length > 0 ? "Ver tudo" : "Criar orçamento"}
          </Link>
        </div>
        {topBudgets.length > 0 ? (
          <ul className="space-y-3">
            {topBudgets.map((budget) => {
              const percent = budgetPercent(budget);
              return (
                <li key={budget.budgetId} className="space-y-1.5">
                  <p className="flex justify-between gap-3 text-sm">
                    <span className="font-medium">{budget.name}</span>
                    <span className="tabular text-muted-foreground">
                      {formatCents(budget.spent)} de {formatCents(budget.planned)}
                    </span>
                  </p>
                  <Progress
                    value={percent}
                    label={`Orçamento de ${budget.name}`}
                    tone={percent >= 100 ? "danger" : percent >= budget.alertPercent ? "warning" : "primary"}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon={Target}
            title="Sem orçamento neste mês"
            description="Defina limites por categoria e veja aqui quanto já gastou de cada um."
            className="py-6"
          />
        )}
      </Card>

      {!hasMonthData && session.access.canWrite && (
        <Card className="p-0">
          <EmptyState
            icon={Plus}
            title="Comece registrando seus gastos"
            description="Cadastre suas contas e lance receitas e despesas. Seu painel se monta sozinho."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild><Link href="/app/lancamentos/novo">Novo lançamento</Link></Button>
                <Button asChild variant="outline"><Link href="/app/contas">Minhas contas</Link></Button>
              </div>
            }
          />
        </Card>
      )}
    </div>
  );
};

const DashboardSkeleton = () => (
  <div className="space-y-6" role="status" aria-label="Carregando painel">
    <Skeleton className="h-9 w-56" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Skeleton className="h-72" />
      <Skeleton className="h-72" />
    </div>
  </div>
);

export default function DashboardPage({ searchParams }: PageProps<"/app">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}
