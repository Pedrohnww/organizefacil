import { Award, Lock, PiggyBank, TrendingUp, Trophy, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { WealthChart } from "@/components/finance/charts";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { buildAchievements } from "@/lib/achievements";
import { getDebts, getGoals } from "@/lib/data/organizers";
import { getHistory, getLoggingDays } from "@/lib/data/reports";
import { monthLabel, shortMonthLabel, todayISO } from "@/lib/dates";
import { formatCents } from "@/lib/format";
import { activeHistory, buildTimeline } from "@/lib/reports";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Minha evolução" };

const Stat = ({ label, value, hint, icon: Icon }: { label: string; value: number; hint: string; icon: typeof Wallet }) => (
  <Card className="p-5">
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      {label}
      <Icon className="size-5" aria-hidden />
    </div>
    <p className={cn("mt-3 text-2xl font-bold tabular", value < 0 && "text-expense")}>{formatCents(value)}</p>
    <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
  </Card>
);

const Evolution = async () => {
  await connection();
  const today = todayISO();
  const currentMonth = today.slice(0, 7);
  const [history, goals, debts, loggingDays] = await Promise.all([getHistory(36), getGoals(), getDebts(), getLoggingDays()]);
  const timeline = buildTimeline(activeHistory(history));
  const achievements = buildAchievements({
    history,
    currentMonth,
    goals: goals.map((g) => ({ saved: g.saved_cents, target: g.target_cents })),
    debts: debts.map((d) => ({ balance: d.balance_cents, current: d.current_cents })),
    loggingDays,
    today,
  });
  const earned = achievements.filter((a) => a.earned).length;
  const hasData = timeline.some((m) => m.income + m.expense > 0);
  const now = timeline[timeline.length - 1];
  const first = timeline[0];
  const best = timeline.filter((m) => m.month < currentMonth && m.income + m.expense > 0).sort((a, b) => b.saved - a.saved)[0];

  return (
    <div className="space-y-6">
      {hasData ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              label="Patrimônio hoje"
              value={now.netWorth}
              icon={Wallet}
              hint={
                timeline.length > 1
                  ? `${now.netWorth >= first.netWorth ? "+" : "−"}${formatCents(Math.abs(now.netWorth - first.netWorth))} desde ${monthLabel(first.month)}`
                  : "Soma das contas que entram no total"
              }
            />
            <Stat label="Economia acumulada" value={now.accumulated} icon={PiggyBank} hint={`Receitas menos despesas desde ${monthLabel(first.month)}`} />
            <Stat
              label="Melhor mês"
              value={best?.saved ?? 0}
              icon={Trophy}
              hint={best ? `Sobrou mais em ${monthLabel(best.month)}` : "Aparece quando o primeiro mês fechar"}
            />
          </div>

          <Card className="space-y-4">
            <div>
              <CardTitle className="text-base">Linha do tempo</CardTitle>
              <CardDescription>Patrimônio no fim de cada mês e quanto você economizou somando todos os meses.</CardDescription>
            </div>
            <WealthChart
              data={timeline.map((m) => ({ label: shortMonthLabel(`${m.month}-01`), netWorth: m.netWorth, accumulated: m.accumulated }))}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Evolução mês a mês</caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-2 font-medium">Mês</th>
                    <th scope="col" className="py-2 text-right font-medium">Economia</th>
                    <th scope="col" className="py-2 text-right font-medium">Acumulada</th>
                    <th scope="col" className="py-2 text-right font-medium">Patrimônio</th>
                    <th scope="col" className="hidden py-2 text-right font-medium sm:table-cell">Orçamento</th>
                  </tr>
                </thead>
                <tbody>
                  {[...timeline].reverse().map((m) => (
                    <tr key={m.month} className="border-b last:border-0">
                      <th scope="row" className="py-2 text-left font-normal">
                        <Link href={`/app/relatorios/${m.month}`} className="capitalize hover:underline">
                          {monthLabel(m.month)}
                        </Link>
                        {m.month === currentMonth && <span className="ml-2 text-xs text-muted-foreground">(em andamento)</span>}
                      </th>
                      <td className={cn("py-2 text-right font-semibold tabular", m.saved < 0 ? "text-expense" : "text-income")}>
                        {formatCents(m.saved)}
                      </td>
                      <td className="py-2 text-right tabular">{formatCents(m.accumulated)}</td>
                      <td className="py-2 text-right tabular">{formatCents(m.netWorth)}</td>
                      <td className="hidden py-2 text-right text-muted-foreground sm:table-cell">
                        {m.budgets === 0 ? "—" : m.budgetsOver === 0 ? "Dentro" : `${m.budgetsOver} estourado${m.budgetsOver > 1 ? "s" : ""}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <Card className="p-0">
          <EmptyState
            icon={TrendingUp}
            title="Sua evolução começa agora"
            description="Conforme você registra os meses, aparecem aqui o patrimônio, a economia acumulada e as conquistas."
            action={<Link href="/app/lancamentos/novo" className={buttonVariants()}>Fazer um lançamento</Link>}
          />
        </Card>
      )}

      <section aria-labelledby="conquistas" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="conquistas" className="text-lg font-bold">Conquistas</h2>
          <p className="text-sm text-muted-foreground">
            {earned} de {achievements.length}
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {achievements.map((a) => (
            <li key={a.id}>
              <Card className={cn("flex h-full gap-3 p-4", !a.earned && "bg-muted/40")}>
                <div
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl",
                    a.earned ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground",
                  )}
                >
                  {a.earned ? <Award className="size-5" aria-hidden /> : <Lock className="size-4" aria-hidden />}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-semibold leading-tight">
                    {a.title}
                    <span className="sr-only">{a.earned ? " (conquistada)" : " (ainda não conquistada)"}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{a.description}</p>
                  {!a.earned && (
                    <>
                      <Progress value={a.percent} label={`Progresso: ${a.title}`} />
                      <p className="text-xs text-muted-foreground">{a.progress}</p>
                    </>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default function EvolutionPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Minha evolução" description="Seu patrimônio e sua economia mês a mês, e as conquistas pelo caminho." />
      <Suspense
        fallback={
          <div className="space-y-6" role="status" aria-label="Carregando evolução">
            <div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
            <Skeleton className="h-80" />
          </div>
        }
      >
        <Evolution />
      </Suspense>
    </div>
  );
}
