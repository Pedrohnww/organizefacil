import { BarChart3 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DownloadLinks } from "@/components/reports/download-links";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { getHistory } from "@/lib/data/reports";
import { monthLabel, todayISO } from "@/lib/dates";
import { formatCents } from "@/lib/format";
import { activeHistory } from "@/lib/reports";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Relatórios" };

const ReportsList = async () => {
  await connection();
  const currentMonth = todayISO().slice(0, 7);
  const months = activeHistory(await getHistory(36)).reverse();
  const hasData = months.some((m) => m.income + m.expense > 0);

  if (!hasData) {
    return (
      <Card className="p-0">
        <EmptyState
          icon={BarChart3}
          title="Seu primeiro relatório aparece aqui"
          description="Registre receitas e despesas e, todo mês, o OrganizeFácil monta uma planilha completa e um resumo em PDF para você."
          action={<Link href="/app/lancamentos/novo" className={buttonVariants()}>Fazer um lançamento</Link>}
        />
      </Card>
    );
  }

  return (
    <ul className="space-y-3">
      {months.map((m) => {
        const saved = m.income - m.expense;
        const current = m.month === currentMonth;
        return (
          <li key={m.month}>
            <Card className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                <h2 className="flex flex-wrap items-center gap-2 font-semibold capitalize">
                  <Link href={`/app/relatorios/${m.month}`} className="hover:underline">
                    {monthLabel(m.month)}
                  </Link>
                  {current && (
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold normal-case text-primary">
                      Em andamento
                    </span>
                  )}
                </h2>
                <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <div className="flex gap-1">
                    <dt className="text-muted-foreground">Receitas</dt>
                    <dd className="font-medium tabular text-income">{formatCents(m.income)}</dd>
                  </div>
                  <div className="flex gap-1">
                    <dt className="text-muted-foreground">Despesas</dt>
                    <dd className="font-medium tabular text-expense">{formatCents(m.expense)}</dd>
                  </div>
                  <div className="flex gap-1">
                    <dt className="text-muted-foreground">{saved >= 0 ? "Sobrou" : "Faltou"}</dt>
                    <dd className={cn("font-semibold tabular", saved < 0 && "text-expense")}>{formatCents(Math.abs(saved))}</dd>
                  </div>
                </dl>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/app/relatorios/${m.month}`} className={buttonVariants({ size: "sm" })}>
                  Ver relatório
                </Link>
                <DownloadLinks month={m.month} compact />
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
};

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Relatórios"
        description="Um relatório por mês, com planilha completa e resumo em PDF. O mês atual vai se atualizando até o último dia."
      />
      <Suspense
        fallback={
          <div className="space-y-3" role="status" aria-label="Carregando relatórios">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        }
      >
        <ReportsList />
      </Suspense>
    </div>
  );
}
