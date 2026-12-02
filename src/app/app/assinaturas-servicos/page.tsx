import { Pencil, Plus, Receipt, Repeat } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { chargeServiceSubscription } from "@/app/app/assinaturas-servicos/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { daysBetween, todayISO } from "@/lib/dates";
import { getAccounts } from "@/lib/data/finance";
import { getCards, getServiceSubscriptions, type ServiceSubscription } from "@/lib/data/organizers";
import { formatCents, formatISODate } from "@/lib/format";
import { cycleLabels, monthlyEquivalent, yearlyCost } from "@/lib/service-subscriptions";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Assinaturas" };

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  salva: { tone: "success", text: "Assinatura salva." },
  excluida: { tone: "success", text: "Assinatura excluída." },
  lancada: { tone: "success", text: "Cobrança lançada e próxima data atualizada." },
  erro: { tone: "error", text: "Não foi possível lançar a cobrança. Confira a conta ou o cartão da assinatura." },
};

const SubscriptionRow = ({
  sub,
  source,
  today,
  canWrite,
}: {
  sub: ServiceSubscription;
  source: string | null;
  today: string;
  canWrite: boolean;
}) => {
  const days = daysBetween(today, sub.next_charge);
  const due = sub.active && days <= 0;
  return (
    <li className={cn("flex flex-wrap items-center gap-3 px-4 py-3", !sub.active && "opacity-60")}>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{sub.name}</p>
        <p className={cn("text-xs", due ? "font-semibold text-warning" : "text-muted-foreground")}>
          {cycleLabels[sub.cycle]}
          {source ? ` · ${source}` : ""}
          {sub.active ? ` · ${days < 0 ? "cobrança de" : "próxima em"} ${formatISODate(sub.next_charge)}` : " · pausada"}
        </p>
      </div>
      <p className="text-right">
        <span className="block font-semibold tabular">{formatCents(sub.amount_cents)}</span>
        {sub.cycle !== "mensal" && <span className="block text-xs text-muted-foreground tabular">{formatCents(monthlyEquivalent(sub.amount_cents, sub.cycle))}/mês</span>}
      </p>
      {canWrite && (
        <div className="flex gap-1">
          {sub.active && source && (
            <form action={chargeServiceSubscription}>
              <input type="hidden" name="id" value={sub.id} />
              <Button type="submit" size="sm" variant={due ? "default" : "outline"} aria-label={`Lançar cobrança de ${formatISODate(sub.next_charge)}: ${sub.name}`}>
                <Receipt aria-hidden /> <span className="hidden sm:inline">Lançar cobrança</span>
              </Button>
            </form>
          )}
          <Button asChild size="sm" variant="ghost">
            <Link href={`/app/assinaturas-servicos/${sub.id}`} aria-label={`Editar ${sub.name}`}><Pencil aria-hidden /></Link>
          </Button>
        </div>
      )}
    </li>
  );
};

const SubscriptionsView = async ({ searchParams }: Pick<PageProps<"/app/assinaturas-servicos">, "searchParams">) => {
  const [params, subs, accounts, cards, session] = await Promise.all([
    searchParams,
    getServiceSubscriptions(),
    getAccounts(),
    getCards(),
    getSession(),
  ]);
  const today = todayISO();
  const canWrite = session.access.canWrite;
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;
  const active = subs.filter((s) => s.active);
  const paused = subs.filter((s) => !s.active);
  const monthly = active.reduce((sum, s) => sum + monthlyEquivalent(s.amount_cents, s.cycle), 0);
  const yearly = active.reduce((sum, s) => sum + yearlyCost(s.amount_cents, s.cycle), 0);
  const sourceName = (s: ServiceSubscription) =>
    s.card_id ? (cards.find((c) => c.id === s.card_id)?.name ?? null) : s.account_id ? (accounts.find((a) => a.id === s.account_id)?.name ?? null) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assinaturas"
        description="Streaming, academia, apps: veja quanto as cobranças recorrentes pesam no mês e no ano."
        actions={
          canWrite && (
            <Button asChild>
              <Link href="/app/assinaturas-servicos/nova"><Plus aria-hidden /> Nova assinatura</Link>
            </Button>
          )
        }
      />
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {params.erro === "sem-conta" && <Alert tone="error">Escolha a conta ou o cartão da assinatura antes de lançar a cobrança.</Alert>}

      {subs.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={Repeat}
            title="Nenhuma assinatura cadastrada"
            description="Cadastre os serviços que cobram todo mês ou todo ano para não ser pego de surpresa."
            action={canWrite ? <Button asChild><Link href="/app/assinaturas-servicos/nova">Adicionar assinatura</Link></Button> : undefined}
          />
        </Card>
      ) : (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Card className="bg-secondary p-5 text-secondary-foreground">
              <dt className="text-sm opacity-80">Por mês</dt>
              <dd className="text-3xl font-extrabold tabular">{formatCents(monthly)}</dd>
              <dd className="text-xs opacity-70">{active.length} {active.length === 1 ? "assinatura ativa" : "assinaturas ativas"}</dd>
            </Card>
            <Card className="p-5">
              <dt className="text-sm text-muted-foreground">Em 12 meses</dt>
              <dd className="text-3xl font-extrabold tabular">{formatCents(yearly)}</dd>
            </Card>
          </dl>

          <Card className="p-0">
            <ul className="divide-y">
              {active.map((sub) => <SubscriptionRow key={sub.id} sub={sub} source={sourceName(sub)} today={today} canWrite={canWrite} />)}
            </ul>
          </Card>
          <p className="text-xs text-muted-foreground">
            “Lançar cobrança” cria a despesa na data da próxima cobrança e avança a data para o próximo ciclo.
          </p>

          {paused.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-muted-foreground">Pausadas ({paused.length})</summary>
              <Card className="mt-3 p-0">
                <ul className="divide-y">
                  {paused.map((sub) => <SubscriptionRow key={sub.id} sub={sub} source={sourceName(sub)} today={today} canWrite={canWrite} />)}
                </ul>
              </Card>
            </details>
          )}
        </>
      )}
    </div>
  );
};

export default function SubscriptionsPage({ searchParams }: PageProps<"/app/assinaturas-servicos">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando assinaturas">
          <Skeleton className="h-9 w-48" />
          <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
          <Skeleton className="h-60" />
        </div>
      }
    >
      <SubscriptionsView searchParams={searchParams} />
    </Suspense>
  );
}
