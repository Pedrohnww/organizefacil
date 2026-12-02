import { Check, CreditCard, RotateCcw, Plus, CalendarClock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { toggleTransactionStatus } from "@/app/app/lancamentos/actions";
import { Amount } from "@/components/finance/amount";
import { MonthNav } from "@/components/finance/month-nav";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { statementDates } from "@/lib/cards";
import { dayLabel, monthRange, parseMonth, todayISO } from "@/lib/dates";
import { getAgenda, getCards, getCardStatements, type AgendaItem } from "@/lib/data/organizers";
import { formatCents, formatISODate } from "@/lib/format";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Contas a pagar e a receber" };

type Entry =
  | { type: "transaction"; item: AgendaItem }
  | { type: "invoice"; cardId: string; cardName: string; month: string; date: string; remaining: number };

const weekdays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const StatusButton = ({ item, canWrite }: { item: AgendaItem; canWrite: boolean }) => {
  if (!canWrite) return null;
  const paid = item.status === "pago";
  const label = item.kind === "receita" ? (paid ? "Desfazer recebido" : "Marcar recebido") : paid ? "Desfazer pago" : "Marcar pago";
  return (
    <form action={toggleTransactionStatus}>
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="status" value={paid ? "pendente" : "pago"} />
      <Button type="submit" size="sm" variant={paid ? "ghost" : "outline"} aria-label={`${label}: ${item.description}`}>
        {paid ? <RotateCcw aria-hidden /> : <Check aria-hidden />}
        <span className="hidden sm:inline">{label}</span>
      </Button>
    </form>
  );
};

const EntryRow = ({ entry, canWrite, today }: { entry: Entry; canWrite: boolean; today: string }) => {
  if (entry.type === "invoice") {
    return (
      <li className="flex items-center gap-3 px-4 py-3">
        <CreditCard className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Link href={`/app/cartoes/${entry.cardId}?fatura=${entry.month}`} className="min-w-0 flex-1 hover:underline">
          <span className="block truncate font-medium">Fatura {entry.cardName}</span>
          <span className={cn("block text-xs", entry.date < today ? "font-semibold text-destructive" : "text-muted-foreground")}>
            {entry.date < today ? "Vencida em " : "Vence em "}
            {formatISODate(entry.date)}
          </span>
        </Link>
        <Amount cents={entry.remaining} kind="despesa" />
      </li>
    );
  }
  const { item } = entry;
  const late = item.status === "pendente" && item.date < today;
  return (
    <li className={cn("flex items-center gap-3 px-4 py-3", item.status === "pago" && "opacity-60")}>
      <Link href={`/app/lancamentos/${item.id}`} className="min-w-0 flex-1 hover:underline">
        <span className={cn("block truncate font-medium", item.status === "pago" && "line-through")}>{item.description}</span>
        <span className={cn("block text-xs", late ? "font-semibold text-destructive" : "text-muted-foreground")}>
          {item.status === "pago"
            ? item.kind === "receita" ? "Recebido" : "Pago"
            : late
              ? `Atrasado desde ${formatISODate(item.date)}`
              : item.kind === "receita" ? "A receber" : "A pagar"}
        </span>
      </Link>
      <Amount cents={item.amount_cents} kind={item.kind} />
      <StatusButton item={item} canWrite={canWrite} />
    </li>
  );
};

const AgendaView = async ({ searchParams }: Pick<PageProps<"/app/agenda">, "searchParams">) => {
  const params = await searchParams;
  const month = parseMonth(typeof params.mes === "string" ? params.mes : undefined);
  const today = todayISO();
  const { first, last } = monthRange(month);
  const [{ items, overdue }, cards, statements, session] = await Promise.all([
    getAgenda(month),
    getCards(),
    getCardStatements(),
    getSession(),
  ]);
  const canWrite = session.access.canWrite;

  const invoices: Entry[] = [];
  for (const card of cards) {
    for (const s of statements.filter((st) => st.card_id === card.id)) {
      const remaining = s.total_cents - s.paid_cents;
      if (remaining <= 0) continue;
      const { due } = statementDates(s.month, card.closing_day, card.due_day);
      if (due >= first && due <= last) {
        invoices.push({ type: "invoice", cardId: card.id, cardName: card.name, month: s.month, date: due, remaining });
      }
    }
  }

  const entries: Entry[] = [...items.map((item) => ({ type: "transaction" as const, item })), ...invoices];
  const dateOf = (e: Entry) => (e.type === "invoice" ? e.date : e.item.date);
  const byDay = new Map<string, Entry[]>();
  for (const entry of entries.sort((a, b) => dateOf(a).localeCompare(dateOf(b)))) {
    const list = byDay.get(dateOf(entry)) ?? [];
    list.push(entry);
    byDay.set(dateOf(entry), list);
  }

  const pending = items.filter((i) => i.status === "pendente");
  const toPay = pending.filter((i) => i.kind === "despesa").reduce((s, i) => s + i.amount_cents, 0) + invoices.reduce((s, e) => s + (e.type === "invoice" ? e.remaining : 0), 0);
  const toReceive = pending.filter((i) => i.kind === "receita").reduce((s, i) => s + i.amount_cents, 0);
  const overdueTotal = overdue.filter((i) => i.kind === "despesa").reduce((s, i) => s + i.amount_cents, 0);

  // Calendário: começa no domingo da primeira semana.
  const firstWeekday = new Date(`${first}T00:00:00Z`).getUTCDay();
  const daysInMonth = Number(last.slice(8, 10));
  const cells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contas a pagar e a receber"
        description="Tudo o que vence no mês, dia a dia. Marque como pago quando acertar."
        actions={
          canWrite ? (
            <Button asChild>
              <Link href={`/app/lancamentos/novo?data=${today.slice(0, 7) === month ? today : first}`}><Plus aria-hidden /> Nova conta</Link>
            </Button>
          ) : undefined
        }
      />

      <MonthNav month={month} basePath="/app/agenda" />

      <dl className="grid gap-3 sm:grid-cols-3">
        <Card className="p-5">
          <dt className="text-sm text-muted-foreground">A pagar no mês</dt>
          <dd className="text-2xl font-extrabold tabular">{formatCents(toPay)}</dd>
        </Card>
        <Card className="p-5">
          <dt className="text-sm text-muted-foreground">A receber no mês</dt>
          <dd className="text-2xl font-extrabold tabular text-income">{formatCents(toReceive)}</dd>
        </Card>
        <Card className={cn("p-5", overdue.length > 0 && "border-destructive/40")}>
          <dt className="text-sm text-muted-foreground">Atrasadas de meses anteriores</dt>
          <dd className={cn("text-2xl font-extrabold tabular", overdue.length > 0 && "text-destructive")}>{formatCents(overdueTotal)}</dd>
        </Card>
      </dl>

      {overdue.length > 0 && (
        <Card className="space-y-3 border-destructive/40">
          <div>
            <CardTitle className="text-base text-destructive">Atrasadas</CardTitle>
            <CardDescription>Contas pendentes com data anterior a este mês.</CardDescription>
          </div>
          <ul className="divide-y rounded-xl border">
            {overdue.map((item) => (
              <EntryRow key={item.id} entry={{ type: "transaction", item }} canWrite={canWrite} today={today} />
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <Card className="h-fit p-4">
          <p className="mb-2 text-sm font-semibold">Calendário</p>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {weekdays.map((d) => (
              <span key={d} className="py-1 font-medium text-muted-foreground" aria-hidden>{d}</span>
            ))}
            {cells.map((date, index) => {
              if (!date) return <span key={`vazio-${index}`} aria-hidden />;
              const dayEntries = byDay.get(date) ?? [];
              const hasPending = dayEntries.some((e) => e.type === "invoice" || e.item.status === "pendente");
              const hasExpense = dayEntries.some((e) => e.type === "invoice" || e.item.kind === "despesa");
              const day = Number(date.slice(8));
              const content = (
                <>
                  <span>{day}</span>
                  {dayEntries.length > 0 && (
                    <span className={cn("mx-auto mt-0.5 block size-1.5 rounded-full", !hasPending ? "bg-muted-foreground/40" : hasExpense ? "bg-destructive" : "bg-primary")} aria-hidden />
                  )}
                </>
              );
              const base = cn("rounded-lg py-1.5 tabular", date === today && "ring-2 ring-primary");
              return dayEntries.length > 0 ? (
                <a key={date} href={`#dia-${date}`} className={cn(base, "font-semibold hover:bg-muted")} aria-label={`Dia ${day}: ${dayEntries.length} ${dayEntries.length === 1 ? "conta" : "contas"}`}>
                  {content}
                </a>
              ) : (
                <span key={date} className={cn(base, "text-muted-foreground")}>{content}</span>
              );
            })}
          </div>
          <p className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-destructive" aria-hidden /> a pagar</span>
            <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-primary" aria-hidden /> a receber</span>
            <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-muted-foreground/40" aria-hidden /> acertado</span>
          </p>
        </Card>

        {byDay.size === 0 ? (
          <Card className="p-0">
            <EmptyState
              icon={CalendarClock}
              title="Nada vencendo neste mês"
              description="Contas lançadas com data neste mês aparecem aqui. Use a recorrência para não esquecer as fixas, como aluguel e internet."
            />
          </Card>
        ) : (
          <div className="space-y-4">
            {[...byDay.entries()].map(([date, dayEntries]) => (
              <section key={date} id={`dia-${date}`} className="scroll-mt-20 space-y-2" aria-label={dayLabel(date)}>
                <h2 className={cn("text-sm font-semibold capitalize", date === today ? "text-primary" : "text-muted-foreground")}>
                  {date === today ? "Hoje · " : ""}
                  {dayLabel(date)}
                </h2>
                <ul className="divide-y rounded-xl border bg-card">
                  {dayEntries.map((entry) => (
                    <EntryRow
                      key={entry.type === "invoice" ? `fatura-${entry.cardId}-${entry.month}` : entry.item.id}
                      entry={entry}
                      canWrite={canWrite}
                      today={today}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default function AgendaPage({ searchParams }: PageProps<"/app/agenda">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando contas">
          <Skeleton className="h-9 w-72" />
          <div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
          <Skeleton className="h-80" />
        </div>
      }
    >
      <AgendaView searchParams={searchParams} />
    </Suspense>
  );
}
