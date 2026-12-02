import { Archive, ChevronRight, CreditCard, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { setCardArchived } from "@/app/app/cartoes/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { statementDates, statementStatus, statementStatusLabels } from "@/lib/cards";
import { monthLabel, todayISO } from "@/lib/dates";
import { cardUsage, getCardStatements, getCards } from "@/lib/data/organizers";
import { formatCents, formatISODate } from "@/lib/format";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Cartões de crédito" };

const notices: Record<string, string> = {
  arquivado: "Cartão arquivado. Ele some dos formulários, mas as faturas continuam no histórico.",
  excluido: "Cartão excluído.",
};

const CardsView = async ({ searchParams }: Pick<PageProps<"/app/cartoes">, "searchParams">) => {
  const [params, cards, statements, session] = await Promise.all([searchParams, getCards(), getCardStatements(), getSession()]);
  const today = todayISO();
  const active = cards.filter((c) => !c.archived);
  const archived = cards.filter((c) => c.archived);
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cartões de crédito"
        description="Faturas, limite disponível e parcelas futuras."
        actions={
          session.access.canWrite && (
            <Button asChild>
              <Link href="/app/cartoes/novo"><Plus aria-hidden /> Novo cartão</Link>
            </Button>
          )
        }
      />
      {notice && <Alert tone="success">{notice}</Alert>}

      {active.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={CreditCard}
            title="Nenhum cartão cadastrado"
            description="Cadastre seus cartões para lançar compras parceladas e acompanhar cada fatura."
            action={
              session.access.canWrite ? (
                <Button asChild><Link href="/app/cartoes/novo">Cadastrar cartão</Link></Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {active.map((card) => {
            const { used, available, current } = cardUsage(card, statements, today);
            const remaining = current.total_cents - current.paid_cents;
            const status = statementStatus({
              month: current.month,
              closingDay: card.closing_day,
              dueDay: card.due_day,
              totalCents: current.total_cents,
              paidCents: current.paid_cents,
              today,
            });
            const { due } = statementDates(current.month, card.closing_day, card.due_day);
            const percent = card.limit_cents > 0 ? Math.floor((used * 100) / card.limit_cents) : 0;
            return (
              <Link key={card.id} href={`/app/cartoes/${card.id}`} className="group rounded-2xl">
                <Card className="space-y-4 p-5 transition-colors group-hover:bg-muted/50">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: card.color }}>
                      <CreditCard className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{card.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        Fecha dia {card.closing_day} · vence dia {card.due_day}
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Fatura de <span className="capitalize">{monthLabel(current.month)}</span> · {statementStatusLabels[status]}
                      </p>
                      <p className="text-2xl font-extrabold tabular">{formatCents(Math.max(0, remaining))}</p>
                    </div>
                    <p className="text-right text-xs text-muted-foreground">Vence em {formatISODate(due)}</p>
                  </div>
                  {card.limit_cents > 0 && (
                    <div className="space-y-1.5">
                      <Progress value={percent} label={`Limite usado de ${card.name}`} tone={percent >= 90 ? "danger" : percent >= 75 ? "warning" : "primary"} />
                      <p className="flex justify-between text-xs text-muted-foreground">
                        <span>Usado {formatCents(used)}</span>
                        <span>Disponível {formatCents(available)}</span>
                      </p>
                    </div>
                  )}
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {archived.length > 0 && (
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Archive className="size-4" aria-hidden /> Arquivados
          </h2>
          <Card className="divide-y p-0">
            {archived.map((card) => (
              <div key={card.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <Link href={`/app/cartoes/${card.id}`} className="truncate hover:underline">{card.name}</Link>
                {session.access.canWrite && (
                  <form action={setCardArchived}>
                    <input type="hidden" name="id" value={card.id} />
                    <input type="hidden" name="archived" value="false" />
                    <Button type="submit" size="sm" variant="ghost">Reativar</Button>
                  </form>
                )}
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
};

export default function CardsPage({ searchParams }: PageProps<"/app/cartoes">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando cartões">
          <Skeleton className="h-9 w-64" />
          <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-44" /><Skeleton className="h-44" /></div>
        </div>
      }
    >
      <CardsView searchParams={searchParams} />
    </Suspense>
  );
}
