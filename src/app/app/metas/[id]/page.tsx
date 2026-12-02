import { Target, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deleteContribution, deleteGoal, setGoalArchived } from "@/app/app/metas/actions";
import { ContributionForm, GoalForm } from "@/components/organizers/goal-form";
import { Alert } from "@/components/ui/alert";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { todayISO } from "@/lib/dates";
import { getGoalContributions, getGoals } from "@/lib/data/organizers";
import { centsToInput, formatCents, formatISODate } from "@/lib/format";
import { goalPlan } from "@/lib/goals";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Meta" };

const notices: Record<string, string> = {
  salva: "Meta salva.",
  aporte: "Valor guardado na meta.",
  retirada: "Retirada registrada.",
};

const GoalDetail = async ({ params, searchParams }: Pick<PageProps<"/app/metas/[id]">, "params" | "searchParams">) => {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const [goals, contributions, session] = await Promise.all([getGoals(), getGoalContributions(id), getSession()]);
  const goal = goals.find((g) => g.id === id);
  if (!goal) notFound();

  const today = todayISO();
  const plan = goalPlan(goal, today);
  const canWrite = session.access.canWrite;
  const notice = typeof query.aviso === "string" ? notices[query.aviso] : undefined;

  return (
    <div className="space-y-6">
      <BackLink href="/app/metas">Metas</BackLink>
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl text-white" style={{ background: goal.color }}>
          <Target className="size-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{goal.name}</h1>
          <p className="text-sm text-muted-foreground">
            Objetivo de {formatCents(goal.target_cents)}
            {goal.deadline && ` até ${formatISODate(goal.deadline)}`}
            {goal.archived && " · arquivada"}
          </p>
        </div>
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {query.erro === "excluir" && <Alert tone="error">Não foi possível excluir agora. Tente de novo.</Alert>}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm text-muted-foreground">Guardado</p>
            <p className="text-3xl font-extrabold tabular">{formatCents(goal.saved_cents)}</p>
          </div>
          <p className="text-lg font-bold tabular">{plan.percent}%</p>
        </div>
        <Progress value={plan.percent} label="Progresso da meta" color={goal.color} />
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Falta</dt>
            <dd className="font-semibold tabular">{formatCents(plan.remaining)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Por mês até o prazo</dt>
            <dd className={cn("font-semibold tabular", plan.late && "text-destructive")}>
              {plan.done ? "Meta alcançada" : plan.late ? "Prazo vencido" : plan.perMonth ? `${formatCents(plan.perMonth)} (${plan.months} ${plan.months === 1 ? "mês" : "meses"})` : "Sem prazo"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Movimentos</dt>
            <dd className="font-semibold tabular">{contributions.length}</dd>
          </div>
        </dl>
      </Card>

      {canWrite && !goal.archived && (
        <Card className="space-y-4">
          <CardTitle className="text-base">Guardar ou retirar</CardTitle>
          <ContributionForm goalId={goal.id} date={today} suggested={plan.perMonth ? centsToInput(plan.perMonth) : undefined} />
        </Card>
      )}

      <Card className="space-y-3">
        <CardTitle className="text-base">Histórico</CardTitle>
        {contributions.length === 0 ? (
          <EmptyState icon={Target} title="Nenhum valor guardado ainda" className="py-6" />
        ) : (
          <ul className="divide-y rounded-xl border">
            {contributions.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{c.amount_cents < 0 ? "Retirada" : "Guardado"}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {formatISODate(c.date)}
                    {c.note ? ` · ${c.note}` : ""}
                  </span>
                </span>
                <span className={cn("font-semibold tabular", c.amount_cents < 0 ? "text-expense" : "text-income")}>
                  {c.amount_cents < 0 ? "− " : "+ "}
                  {formatCents(Math.abs(c.amount_cents))}
                </span>
                {canWrite && (
                  <form action={deleteContribution}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="goalId" value={goal.id} />
                    <Button type="submit" variant="ghost" size="sm" aria-label={`Apagar movimento de ${formatISODate(c.date)}`}>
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
          <summary className="cursor-pointer font-semibold">Editar meta</summary>
          <div className="mt-5 space-y-6">
            <GoalForm
              values={{
                id: goal.id,
                name: goal.name,
                target: centsToInput(goal.target_cents),
                deadline: goal.deadline ?? "",
                color: goal.color,
              }}
            />
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <form action={setGoalArchived}>
                <input type="hidden" name="id" value={goal.id} />
                <input type="hidden" name="archived" value={goal.archived ? "false" : "true"} />
                <Button type="submit" variant="outline">{goal.archived ? "Reativar meta" : "Arquivar meta"}</Button>
              </form>
              <form action={deleteGoal}>
                <input type="hidden" name="id" value={goal.id} />
                <Button type="submit" variant="ghost" className="text-destructive">
                  <Trash2 aria-hidden /> Excluir meta e histórico
                </Button>
              </form>
            </div>
          </div>
        </details>
      )}
    </div>
  );
};

export default function GoalPage({ params, searchParams }: PageProps<"/app/metas/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando meta">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-60 w-full" />
        </div>
      }
    >
      <GoalDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
