import { Archive, ArrowLeft, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteAccount, setAccountArchived } from "@/app/app/contas/actions";
import { AccountForm } from "@/components/finance/account-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/skeleton";
import { getAccounts } from "@/lib/data/finance";
import { formatCents } from "@/lib/format";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Editar conta" };

const centsToInput = (cents: number) =>
  cents === 0 ? "" : formatCents(Math.abs(cents)).replace(/^R\$\s?/, "").replace(/\s/g, "");

const EditAccount = async ({ params, searchParams }: Pick<PageProps<"/app/contas/[id]">, "params" | "searchParams">) => {
  const [{ id }, query, accounts, session] = await Promise.all([params, searchParams, getAccounts(), getSession()]);
  const account = accounts.find((a) => a.id === id);
  if (!account) notFound();

  return (
    <div className="space-y-4">
      {query.erro === "em-uso" && (
        <Alert tone="error">Essa conta tem lançamentos e não pode ser excluída. Você pode arquivá-la para tirá-la dos formulários.</Alert>
      )}
      <Card>
        <p className="mb-4 text-sm text-muted-foreground">
          Saldo atual: <strong className="tabular text-foreground">{formatCents(account.balance_cents)}</strong>
        </p>
        <AccountForm
          values={{
            id: account.id,
            name: account.name,
            type: account.type,
            initialBalance: centsToInput(account.initial_balance_cents),
            initialNegative: account.initial_balance_cents < 0,
            color: account.color,
            includeInTotal: account.include_in_total,
          }}
        />
      </Card>
      {session.access.canWrite && (
        <Card className="space-y-3">
          <div>
            <CardTitle className="text-base">Arquivar ou excluir</CardTitle>
            <CardDescription>Arquivar mantém o histórico. Excluir só é possível em contas sem lançamentos.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <form action={setAccountArchived}>
              <input type="hidden" name="id" value={account.id} />
              <input type="hidden" name="archived" value="true" />
              <Button type="submit" variant="outline"><Archive aria-hidden /> Arquivar</Button>
            </form>
            <form action={deleteAccount}>
              <input type="hidden" name="id" value={account.id} />
              <Button type="submit" variant="ghost" className="text-destructive"><Trash2 aria-hidden /> Excluir</Button>
            </form>
          </div>
        </Card>
      )}
    </div>
  );
};

export default function EditAccountPage({ params, searchParams }: PageProps<"/app/contas/[id]">) {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href="/app/contas" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Contas
      </Link>
      <h1 className="text-2xl font-extrabold tracking-tight">Editar conta</h1>
      <Suspense fallback={<Card><FormSkeleton /></Card>}>
        <EditAccount params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
