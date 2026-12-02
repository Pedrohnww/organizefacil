import { Plus, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { todayISO } from "@/lib/dates";
import { getGoals, type Goal } from "@/lib/data/organizers";
import { formatCents, formatISODate } from "@/lib/format";
import { goalPlan } from "@/lib/goals";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Metas" };

const notices: Record<string, string> = {
  arquivada: "Meta arquivada.",
  excluida: "Meta excluída.",
};

const GoalCard = ({ goal, today }: { goal: Goal; today: string }) => {
  const plan = goalPlan(goal, today);
  return (
    <Link href={`/app/metas/${goal.id}`} className="group rounded-2xl">
      <Card className={cn("space-y-3 p-5 transition-colors group-hover:bg-muted/50", goal.archived && "opacity-70")}>
        <div className="flex items-center gap-3">
          <span className="size-3 shrink-0 rounded-full" style={{ background: goal.color }} aria-hidden />
          <span className="flex-1 truncate font-semibold">{goal.name}</span>
          <span className="text-sm font-semibold tabular text-muted-foreground">{plan.percent}%</span>
        </div>
        <Progress value={plan.percent} label={`Progresso da meta ${goal.name}`} color={goal.color} />
        <p className="flex justify-between gap-2 text-sm">
          <span className="tabular">{formatCents(goal.saved_cents)} de {formatCents(goal.target_cents)}</span>
          {goal.deadline && <span className="text-muted-foreground">até {formatISODate(goal.deadline)}</span>}
        </p>
        <p className={cn("text-xs", plan.late ? "font-semibold text-destructive" : "text-muted-foreground")}>
          {plan.done
            ? "Meta alcançada!"
            : plan.late
              ? `O prazo passou. Faltam ${formatCents(plan.remaining)}.`
              : plan.perMonth
                ? `Guarde ${formatCents(plan.perMonth)} por mês para chegar no prazo.`
                : `Faltam ${formatCents(plan.remaining)}.`}
        </p>
      </Card>
    </Link>
  );
};

const GoalsView = async ({ searchParams }: Pick<PageProps<"/app/metas">, "searchParams">) => {
  const [params, goals, session] = await Promise.all([searchParams, getGoals(), getSession()]);
  const today = todayISO();
  const active = goals.filter((g) => !g.archived);
  const archived = goals.filter((g) => g.archived);
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;
  const saved = active.reduce((s, g) => s + g.saved_cents, 0);
  const target = active.reduce((s, g) => s + g.target_cents, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Metas"
        description="Junte dinheiro para o que importa e veja quanto falta."
        actions={
          session.access.canWrite && (
            <Button asChild>
              <Link href="/app/metas/nova"><Plus aria-hidden /> Nova meta</Link>
            </Button>
          )
        }
      />
      {notice && <Alert tone="success">{notice}</Alert>}

      {active.length > 0 && (
        <Card className="bg-secondary text-secondary-foreground">
          <p className="text-sm opacity-80">Guardado nas metas</p>
          <p className="text-3xl font-extrabold tabular">{formatCents(saved)}</p>
          <p className="text-sm opacity-80">de {formatCents(target)} somando todas</p>
        </Card>
      )}

      {active.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={Target}
            title="Nenhuma meta ainda"
            description="Reserva de emergência, viagem, troca do carro: crie uma meta e registre cada valor que guardar."
            action={session.access.canWrite ? <Button asChild><Link href="/app/metas/nova">Criar meta</Link></Button> : undefined}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {active.map((goal) => <GoalCard key={goal.id} goal={goal} today={today} />)}
        </div>
      )}

      {archived.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-muted-foreground">Arquivadas ({archived.length})</summary>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {archived.map((goal) => <GoalCard key={goal.id} goal={goal} today={today} />)}
          </div>
        </details>
      )}
    </div>
  );
};

export default function GoalsPage({ searchParams }: PageProps<"/app/metas">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando metas">
          <Skeleton className="h-9 w-48" />
          <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
        </div>
      }
    >
      <GoalsView searchParams={searchParams} />
    </Suspense>
  );
}
