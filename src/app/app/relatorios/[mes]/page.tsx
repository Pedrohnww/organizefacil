import { ArrowDownCircle, ArrowUpCircle, ChevronLeft, ChevronRight, PiggyBank } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DownloadLinks } from "@/components/reports/download-links";
import { BackLink } from "@/components/ui/back-link";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { getMonthlyReport } from "@/lib/data/reports";
import { monthLabel, shiftMonth, todayISO } from "@/lib/dates";
import { formatCents, formatISODate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Relatório do mês" };

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const Stat = ({ label, value, icon: Icon, tone, hint }: { label: string; value: number; icon: typeof PiggyBank; tone?: string; hint?: string }) => (
  <Card className="p-5">
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      {label}
      <Icon className={cn("size-5", tone)} aria-hidden />
    </div>
    <p className={cn("mt-3 text-2xl font-bold tabular", tone, value < 0 && "text-expense")}>{formatCents(value)}</p>
    {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
  </Card>
);

const Delta = ({ value, invert = false }: { value: number; invert?: boolean }) => {
  if (value === 0) return <span className="text-muted-foreground">sem mudança</span>;
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={cn("font-medium tabular", good ? "text-income" : "text-expense")}>
      {value > 0 ? "+" : "−"}
      {formatCents(Math.abs(value))}
    </span>
  );
};

const Report = async ({ params }: Pick<PageProps<"/app/relatorios/[mes]">, "params">) => {
  const { mes } = await params;
  const currentMonth = todayISO().slice(0, 7);
  if (!MONTH.test(mes) || mes > currentMonth) notFound();
  const report = await getMonthlyReport(mes);
  const label = monthLabel(mes);
  const prevLabel = monthLabel(report.previous.month);
  const savedDiff = report.saved - report.previous.saved;
  const next = shiftMonth(mes, 1);

  return (
    <div className="space-y-6">
      <BackLink href="/app/relatorios">Todos os relatórios</BackLink>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Relatório de <span className="capitalize">{label}</span>
          </h1>
          <p className="text-muted-foreground">
            {mes === currentMonth ? "Mês em andamento: os números mudam até o último dia." : `Comparado com ${prevLabel}.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DownloadLinks month={mes} />
        </div>
      </div>

      <nav aria-label="Outros meses" className="flex justify-between text-sm font-medium">
        <Link href={`/app/relatorios/${report.previous.month}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden /> <span className="capitalize">{prevLabel}</span>
        </Link>
        {next <= currentMonth && (
          <Link href={`/app/relatorios/${next}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            <span className="capitalize">{monthLabel(next)}</span> <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </nav>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Receitas" value={report.income} icon={ArrowUpCircle} tone="text-income" />
        <Stat label="Despesas" value={report.expense} icon={ArrowDownCircle} tone="text-expense" />
        <Stat
          label={report.saved >= 0 ? "Economia" : "Faltou"}
          value={report.saved}
          icon={PiggyBank}
          hint={report.savedPercent !== null && report.saved >= 0 ? `${report.savedPercent}% do que entrou` : undefined}
        />
      </div>

      <Card className="space-y-4">
        <CardTitle className="text-base">Destaques</CardTitle>
        <dl className="grid gap-4 text-sm md:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Quanto economizou</dt>
            <dd className="mt-0.5">
              {report.saved >= 0 ? (
                <>
                  <span className="font-semibold tabular">{formatCents(report.saved)}</span>, <Delta value={savedDiff} /> em relação a{" "}
                  {prevLabel}.
                </>
              ) : (
                <>Gastou <span className="font-semibold tabular text-expense">{formatCents(-report.saved)}</span> a mais do que recebeu.</>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Maior gasto</dt>
            <dd className="mt-0.5">
              {report.biggestExpense ? (
                <>
                  <span className="font-semibold">{report.biggestExpense.description}</span>:{" "}
                  <span className="tabular">{formatCents(report.biggestExpense.amount)}</span> em {formatISODate(report.biggestExpense.date)} (
                  {report.biggestExpense.category})
                </>
              ) : (
                "Nenhuma despesa registrada."
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Categoria que mais cresceu</dt>
            <dd className="mt-0.5">
              {report.fastestGrowing ? (
                <>
                  <span className="font-semibold">{report.fastestGrowing.name}</span>: <Delta value={report.fastestGrowing.delta} invert />
                  {report.fastestGrowing.deltaPercent !== null && ` (+${report.fastestGrowing.deltaPercent}%)`}
                </>
              ) : (
                "Nenhuma categoria gastou mais que no mês anterior."
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Orçamento</dt>
            <dd className="mt-0.5">
              {report.budgets.length === 0 ? (
                <>Sem limites definidos. <Link href={`/app/orcamento?mes=${mes}`} className="font-medium text-primary hover:underline">Criar orçamento</Link></>
              ) : report.budgetsOver === 0 ? (
                `Todos os ${report.budgets.length} limites respeitados.`
              ) : (
                `${report.budgets.length - report.budgetsOver} de ${report.budgets.length} categorias dentro do limite.`
              )}
            </dd>
          </div>
        </dl>
        {report.pendingCount > 0 && (
          <p className="text-xs text-muted-foreground">
            Inclui {report.pendingCount} {report.pendingCount === 1 ? "lançamento pendente" : "lançamentos pendentes"}.
          </p>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <div>
            <CardTitle className="text-base">Despesas por categoria</CardTitle>
            <CardDescription>Comparado com <span>{prevLabel}</span>.</CardDescription>
          </div>
          {report.categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem despesas neste mês nem no anterior.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Despesas por categoria em {label} e {prevLabel}</caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-2 font-medium">Categoria</th>
                    <th scope="col" className="py-2 text-right font-medium">Mês anterior</th>
                    <th scope="col" className="py-2 text-right font-medium">Este mês</th>
                    <th scope="col" className="py-2 text-right font-medium">Diferença</th>
                  </tr>
                </thead>
                <tbody>
                  {report.categories.map((c) => (
                    <tr key={c.id} className="border-b last:border-0">
                      <th scope="row" className="py-2 text-left font-normal">
                        <span className="flex items-center gap-2">
                          <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} aria-hidden />
                          {c.name}
                        </span>
                      </th>
                      <td className="py-2 text-right tabular text-muted-foreground">{formatCents(c.previous)}</td>
                      <td className="py-2 text-right font-semibold tabular">{formatCents(c.total)}</td>
                      <td className="py-2 text-right"><Delta value={c.delta} invert /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <div>
            <CardTitle className="text-base">Metas</CardTitle>
            <CardDescription>Quanto estava guardado no fim do mês.</CardDescription>
          </div>
          {report.goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma meta ainda. <Link href="/app/metas/nova" className="font-medium text-primary hover:underline">Criar meta</Link>
            </p>
          ) : (
            <ul className="space-y-4">
              {report.goals.map((g) => (
                <li key={g.name} className="space-y-1.5">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{g.name}</span>
                    <span className="tabular text-muted-foreground">{g.percent}%</span>
                  </div>
                  <Progress value={g.percent} label={`Progresso da meta ${g.name}`} />
                  <p className="text-xs text-muted-foreground">
                    {formatCents(g.saved)} de {formatCents(g.target)}
                    {g.monthContribution !== 0 && ` · ${g.monthContribution > 0 ? "guardou" : "retirou"} ${formatCents(Math.abs(g.monthContribution))} no mês`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <p className="text-sm text-muted-foreground">
        A planilha traz {report.transactions.length} {report.transactions.length === 1 ? "lançamento" : "lançamentos"} do mês, com abas de
        resumo, categorias, metas e comparativo.
      </p>
    </div>
  );
};

export default function ReportPage({ params }: PageProps<"/app/relatorios/[mes]">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando relatório">
          <Skeleton className="h-9 w-72" />
          <div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
          <Skeleton className="h-40" />
        </div>
      }
    >
      <Report params={params} />
    </Suspense>
  );
}
