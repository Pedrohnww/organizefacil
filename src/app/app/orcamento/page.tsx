import { Copy, PiggyBank, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { copyPreviousBudgets, deleteBudget } from "@/app/app/orcamento/actions";
import { MonthNav } from "@/components/finance/month-nav";
import { BudgetForm } from "@/components/organizers/budget-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { monthLabel, parseMonth } from "@/lib/dates";
import { getCategories } from "@/lib/data/finance";
import { budgetPercent, getBudgetProgress } from "@/lib/data/organizers";
import { centsToInput, formatCents } from "@/lib/format";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Orçamento" };

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  salvo: { tone: "success", text: "Orçamento salvo." },
  removido: { tone: "success", text: "Categoria removida do orçamento." },
  copiado: { tone: "success", text: "Limites do mês anterior copiados." },
  "nada-para-copiar": { tone: "error", text: "O mês anterior não tem orçamento para copiar." },
  erro: { tone: "error", text: "Não foi possível salvar agora. Tente de novo." },
};

const BudgetView = async ({ searchParams }: Pick<PageProps<"/app/orcamento">, "searchParams">) => {
  const params = await searchParams;
  const month = parseMonth(typeof params.mes === "string" ? params.mes : undefined);
  const [budgets, categories, session] = await Promise.all([getBudgetProgress(month), getCategories(), getSession()]);
  const canWrite = session.access.canWrite;
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;

  const planned = budgets.reduce((sum, b) => sum + b.planned, 0);
  const spent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalPercent = planned > 0 ? Math.floor((spent * 100) / planned) : 0;
  const used = new Set(budgets.map((b) => b.categoryId));
  const available = categories
    .filter((c) => c.kind === "despesa" && !c.parent_id && !c.archived && !used.has(c.id))
    .map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="space-y-6">
      <PageHeader title="Orçamento" description="Defina limites por categoria e acompanhe o planejado x realizado." />
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthNav month={month} basePath="/app/orcamento" />
        {canWrite && budgets.length === 0 && (
          <form action={copyPreviousBudgets}>
            <input type="hidden" name="month" value={month} />
            <Button type="submit" variant="outline"><Copy aria-hidden /> Copiar do mês anterior</Button>
          </form>
        )}
      </div>

      {budgets.length > 0 && (
        <Card className="space-y-3 bg-secondary text-secondary-foreground">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-sm opacity-80">Gasto em <span className="capitalize">{monthLabel(month)}</span></p>
              <p className="text-3xl font-extrabold tabular">{formatCents(spent)}</p>
            </div>
            <p className="text-sm opacity-80">de {formatCents(planned)} planejados</p>
          </div>
          <Progress value={totalPercent} label="Orçamento total usado" tone={totalPercent >= 100 ? "danger" : totalPercent >= 80 ? "warning" : "primary"} className="bg-white/20" />
          <p className="text-xs opacity-70">
            {planned - spent >= 0 ? `Ainda cabem ${formatCents(planned - spent)} no orçamento do mês.` : `Passou ${formatCents(spent - planned)} do orçamento do mês.`}
          </p>
        </Card>
      )}

      {budgets.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={PiggyBank}
            title="Nenhum limite neste mês"
            description="Escolha as categorias que mais pesam (mercado, delivery, lazer) e defina quanto quer gastar em cada uma."
          />
        </Card>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {budgets.map((budget) => {
            const percent = budgetPercent(budget);
            const over = percent >= 100;
            const warn = percent >= budget.alertPercent;
            return (
              <li key={budget.budgetId}>
                <Card className="space-y-3 p-5">
                  <div className="flex items-center gap-3">
                    <span className="size-3 shrink-0 rounded-full" style={{ background: budget.color }} aria-hidden />
                    <span className="flex-1 font-semibold">{budget.name}</span>
                    <span className={cn("text-sm font-semibold tabular", over ? "text-destructive" : warn ? "text-warning" : "text-muted-foreground")}>
                      {percent}%
                    </span>
                  </div>
                  <Progress value={percent} label={`Orçamento de ${budget.name}`} tone={over ? "danger" : warn ? "warning" : "primary"} />
                  <p className="flex justify-between text-sm">
                    <span className="tabular">{formatCents(budget.spent)} de {formatCents(budget.planned)}</span>
                    <span className={cn("tabular", over ? "font-semibold text-destructive" : "text-muted-foreground")}>
                      {over ? `${formatCents(budget.spent - budget.planned)} acima` : `${formatCents(budget.planned - budget.spent)} livres`}
                    </span>
                  </p>
                  {canWrite && (
                    <details>
                      <summary className="cursor-pointer text-sm font-medium text-primary">Alterar limite</summary>
                      <div className="mt-3 space-y-3">
                        <BudgetForm
                          month={month}
                          fixedCategory={{ id: budget.categoryId, name: budget.name }}
                          amount={centsToInput(budget.planned)}
                          alertPercent={budget.alertPercent}
                          compact
                        />
                        <form action={deleteBudget}>
                          <input type="hidden" name="id" value={budget.budgetId} />
                          <input type="hidden" name="month" value={month} />
                          <Button type="submit" variant="ghost" size="sm" className="text-destructive">
                            <Trash2 aria-hidden /> Tirar do orçamento
                          </Button>
                        </form>
                      </div>
                    </details>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {canWrite && available.length > 0 && (
        <Card className="space-y-4">
          <div>
            <CardTitle className="text-base">Adicionar categoria ao orçamento</CardTitle>
            <CardDescription>Subcategorias somam na categoria principal. Você recebe um alerta no painel ao chegar no percentual escolhido.</CardDescription>
          </div>
          <BudgetForm month={month} categories={available} />
        </Card>
      )}
    </div>
  );
};

export default function BudgetPage({ searchParams }: PageProps<"/app/orcamento">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando orçamento">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-11 w-72" />
          <div className="grid gap-3 lg:grid-cols-2"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>
        </div>
      }
    >
      <BudgetView searchParams={searchParams} />
    </Suspense>
  );
}
