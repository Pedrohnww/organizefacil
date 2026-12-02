import { Activity, BadgeCheck, CalendarClock, CircleDollarSign, Repeat, TrendingDown, UserPlus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { StatusBadge } from "@/components/admin/status-badge";
import { SimpleBarChart } from "@/components/finance/charts";
import { Alert } from "@/components/ui/alert";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_STATUSES, change, churnRate, conversionRate, formatChange, formatDateTime, formatPercent } from "@/lib/admin";
import { getAdminOverview, getRevenueMonthly, getSignupsDaily, getWebhookIssues } from "@/lib/data/admin";
import { formatISODate, formatCents } from "@/lib/format";
import { monthLabel, shortMonthLabel } from "@/lib/dates";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Painel admin" };

type KpiProps = { label: string; value: string; hint?: string; icon: typeof Users; href?: string; tone?: "default" | "warning" };

const Kpi = ({ label, value, hint, icon: Icon, href, tone = "default" }: KpiProps) => {
  const body = (
    <Card className={cn("h-full p-5", href && "transition-colors hover:border-primary/50")}>
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        {label}
        <Icon className={cn("size-5", tone === "warning" && "text-warning")} aria-hidden />
      </div>
      <p className="mt-3 text-2xl font-bold tabular">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
  return href ? (
    <Link href={href} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      {body}
    </Link>
  ) : (
    body
  );
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const Overview = async () => {
  const session = await getSession();
  if (!session.isAdmin) notFound();
  const [o, signups, revenue, issues] = await Promise.all([
    getAdminOverview(),
    getSignupsDaily(30),
    getRevenueMonthly(12),
    getWebhookIssues(5),
  ]);
  const revenueChange = formatChange(change(o.revenue_month_cents, o.revenue_prev_month_cents));
  const signups30 = signups.reduce((sum, d) => sum + d.signups, 0);

  const alerts = [
    o.webhook_errors_7d > 0 && {
      tone: "error" as const,
      text: `${plural(o.webhook_errors_7d, "aviso do Mercado Pago deu", "avisos do Mercado Pago deram")} erro nos últimos 7 dias. Algum pagamento pode não ter sido registrado; veja a lista no fim da página.`,
    },
    o.past_due > 0 && {
      tone: "info" as const,
      text: (
        <>
          {plural(o.past_due, "assinante está", "assinantes estão")} com pagamento atrasado.{" "}
          <Link href="/app/admin/usuarios?situacao=past_due" className="font-semibold underline">Ver quem é</Link>
        </>
      ),
    },
    o.testimonials_pending > 0 && {
      tone: "info" as const,
      text: (
        <>
          {plural(o.testimonials_pending, "depoimento esperando", "depoimentos esperando")} conferência.{" "}
          <Link href="/app/admin/depoimentos" className="font-semibold underline">Moderar</Link>
        </>
      ),
    },
  ].filter(Boolean) as { tone: "error" | "info"; text: React.ReactNode }[];

  return (
    <div className="space-y-6">
      {alerts.map((a, i) => (
        <Alert key={i} tone={a.tone}>{a.text}</Alert>
      ))}

      <section aria-labelledby="numeros" className="space-y-3">
        <h2 id="numeros" className="sr-only">Números principais</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Usuários" value={String(o.users_total)} icon={Users} href="/app/admin/usuarios"
            hint={`+${o.users_7d} nos últimos 7 dias · +${o.users_30d} em 30 dias`} />
          <Kpi label="Assinantes ativos" value={String(o.active)} icon={BadgeCheck} href="/app/admin/usuarios?situacao=active"
            hint={o.past_due > 0 ? `mais ${o.past_due} com pagamento atrasado` : "Nenhum pagamento atrasado"} />
          <Kpi label="Receita mensal recorrente" value={formatCents(o.mrr_cents)} icon={Repeat}
            hint={o.at_risk_cents > 0 ? `${formatCents(o.at_risk_cents)} em risco (atrasados)` : `${formatCents(o.mrr_cents * 12)} por ano`} />
          <Kpi label="Recebido neste mês" value={formatCents(o.revenue_month_cents)} icon={CircleDollarSign}
            hint={revenueChange ? `${revenueChange} contra o mês passado (${formatCents(o.revenue_prev_month_cents)})` : `Mês passado: ${formatCents(o.revenue_prev_month_cents)}`} />
          <Kpi label="Em teste grátis" value={String(o.trialing)} icon={CalendarClock} href="/app/admin/usuarios?situacao=trialing"
            hint={o.trials_ending_3d > 0 ? `${plural(o.trials_ending_3d, "termina", "terminam")} em até 3 dias` : "Nenhum termina nos próximos 3 dias"} />
          <Kpi label="Conversão do teste" value={formatPercent(conversionRate(o.paying_ever, o.trials_finished))} icon={UserPlus}
            hint={`${o.paying_ever} de ${o.trials_finished} que terminaram o teste pagaram`} />
          <Kpi label="Cancelamentos (30 dias)" value={String(o.canceled_30d)} icon={TrendingDown} href="/app/admin/usuarios?situacao=canceled"
            hint={`Churn de ${formatPercent(churnRate(o.canceled_30d, o.active))} · ${o.canceled} cancelados no total`} />
          <Kpi label="Usaram nos últimos 7 dias" value={String(o.active_users_7d)} icon={Activity}
            hint={`${formatPercent(o.users_total ? Math.round((o.active_users_7d / o.users_total) * 100) : null)} da base fez algum lançamento`} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <div>
            <CardTitle className="text-base">Cadastros por dia</CardTitle>
            <CardDescription>{plural(signups30, "cadastro", "cadastros")} nos últimos 30 dias.</CardDescription>
          </div>
          <SimpleBarChart name="Cadastros" data={signups.map((d) => ({ label: formatISODate(d.day).slice(0, 5), value: d.signups }))} />
          <table className="sr-only">
            <caption>Cadastros por dia</caption>
            <tbody>
              {signups.map((d) => (
                <tr key={d.day}><th scope="row">{formatISODate(d.day)}</th><td>{d.signups}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="space-y-3">
          <div>
            <CardTitle className="text-base">Receita por mês</CardTitle>
            <CardDescription>Cobranças aprovadas. Total desde o início: {formatCents(o.revenue_total_cents)}.</CardDescription>
          </div>
          <SimpleBarChart money name="Receita" data={revenue.map((r) => ({ label: shortMonthLabel(r.month), value: r.revenue_cents }))} />
          <table className="sr-only">
            <caption>Receita por mês</caption>
            <tbody>
              {revenue.map((r) => (
                <tr key={r.month}><th scope="row">{monthLabel(r.month.slice(0, 7))}</th><td>{formatCents(r.revenue_cents)}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card className="space-y-3">
        <CardTitle className="text-base">Situação das contas</CardTitle>
        <ul className="divide-y">
          {ADMIN_STATUSES.map((status) => {
            const count = o[status];
            return (
              <li key={status}>
                <Link href={`/app/admin/usuarios?situacao=${status}`} className="flex items-center justify-between gap-3 py-2.5 hover:underline">
                  <StatusBadge status={status} />
                  <span className="font-semibold tabular">{count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {o.payments_failed_30d > 0 && (
          <p className="text-sm text-muted-foreground">{plural(o.payments_failed_30d, "cobrança recusada", "cobranças recusadas")} nos últimos 30 dias.</p>
        )}
      </Card>

      {issues.length > 0 && (
        <Card className="space-y-3">
          <CardTitle className="text-base">Avisos do Mercado Pago com erro</CardTitle>
          <ul className="space-y-2 text-sm">
            {issues.map((w) => (
              <li key={w.id} className="rounded-xl bg-muted/50 p-3">
                <p className="font-medium">{w.topic} · {w.resource_id}</p>
                <p className="text-muted-foreground">{w.error}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(w.created_at)}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Painel admin" description="Como o OrganizeFácil está indo: usuários, assinaturas e receita." />
      <AdminTabs current="/app/admin" />
      <Suspense
        fallback={
          <div className="space-y-4" role="status" aria-label="Carregando painel">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-32" />)}
            </div>
            <Skeleton className="h-72" />
          </div>
        }
      >
        <Overview />
      </Suspense>
    </div>
  );
}
