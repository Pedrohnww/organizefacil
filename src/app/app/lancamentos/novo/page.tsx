import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getTransactionFormOptions } from "@/app/app/lancamentos/form-data";
import { TransactionForm } from "@/components/finance/transaction-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSkeleton } from "@/components/ui/skeleton";
import { isISODate, todayISO } from "@/lib/dates";
import { getSession } from "@/lib/session";
import type { TransactionKind } from "@/lib/transactions";

export const metadata: Metadata = { title: "Novo lançamento" };

const NewTransaction = async ({ searchParams }: Pick<PageProps<"/app/lancamentos/novo">, "searchParams">) => {
  const [params, session, options] = await Promise.all([searchParams, getSession(), getTransactionFormOptions()]);

  if (!session.access.canWrite) {
    return (
      <EmptyState
        icon={Lock}
        title="Sua conta está em modo leitura"
        description="Seus dados continuam salvos. Assine para voltar a registrar lançamentos."
        action={<Button asChild><Link href="/app/assinatura">Assinar</Link></Button>}
      />
    );
  }

  const tipo = typeof params.tipo === "string" ? params.tipo : "";
  const kind: TransactionKind = tipo === "receita" || tipo === "transferencia" ? tipo : "despesa";
  const date = typeof params.data === "string" && isISODate(params.data) ? params.data : todayISO();
  const conta = typeof params.conta === "string" ? params.conta : "";
  const validSource =
    options.accounts.some((a) => a.id === conta) || options.cards.some((c) => `card:${c.id}` === conta) ? conta : "";

  return (
    <TransactionForm
      values={{ kind, amount: "", date, description: "", accountId: validSource || options.accounts[0]?.id || "", paid: date <= todayISO() }}
      accounts={options.accounts}
      cards={options.cards}
      categories={options.categories}
      tagSuggestions={options.tags}
    />
  );
};

export default function NewTransactionPage({ searchParams }: PageProps<"/app/lancamentos/novo">) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/app/lancamentos" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Lançamentos
      </Link>
      <h1 className="text-2xl font-extrabold tracking-tight">Novo lançamento</h1>
      <Card>
        <Suspense fallback={<FormSkeleton />}>
          <NewTransaction searchParams={searchParams} />
        </Suspense>
      </Card>
    </div>
  );
}
