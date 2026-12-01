import { ArrowLeft, FileText, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deleteTransaction, removeAttachment } from "@/app/app/lancamentos/actions";
import { getTransactionFormOptions } from "@/app/app/lancamentos/form-data";
import { TransactionForm } from "@/components/finance/transaction-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/skeleton";
import { getTransaction } from "@/lib/data/finance";
import { formatCents } from "@/lib/format";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Editar lançamento" };

const centsToInput = (cents: number) => formatCents(cents).replace(/^R\$\s?/, "").replace(/\s/g, "");

const EditTransaction = async ({ params, searchParams }: Pick<PageProps<"/app/lancamentos/[id]">, "params" | "searchParams">) => {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();

  const [transaction, options, session] = await Promise.all([getTransaction(id), getTransactionFormOptions(), getSession()]);
  if (!transaction) notFound();

  let attachmentUrl: string | null = null;
  if (transaction.attachment_path) {
    const supabase = await createClient();
    const { data } = await supabase.storage.from("comprovantes").createSignedUrl(transaction.attachment_path, 300);
    attachmentUrl = data?.signedUrl ?? null;
  }

  const inGroup = Boolean(transaction.installment_group_id || transaction.recurrence_group_id);
  const canWrite = session.access.canWrite;

  return (
    <div className="space-y-4">
      {query.erro === "excluir" && <Alert tone="error">Não foi possível excluir agora. Tente de novo.</Alert>}
      <Card>
        <TransactionForm
          values={{
            id: transaction.id,
            kind: transaction.kind,
            amount: centsToInput(transaction.amount_cents),
            date: transaction.date,
            description: transaction.description,
            accountId: transaction.account_id,
            toAccountId: transaction.to_account_id ?? undefined,
            categoryId: transaction.category_id ?? undefined,
            paid: transaction.status === "pago",
            notes: transaction.notes ?? undefined,
            tags: transaction.tags.map((t) => t.name).join(", "),
            installmentLabel: transaction.installment_total
              ? `Parcela ${transaction.installment_number} de ${transaction.installment_total}`
              : transaction.recurrence_group_id
                ? "Lançamento recorrente"
                : undefined,
          }}
          accounts={options.accounts}
          categories={options.categories}
          tagSuggestions={options.tags}
        />
      </Card>

      {attachmentUrl && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <a href={attachmentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-primary underline-offset-4 hover:underline">
            <FileText className="size-4" aria-hidden /> Ver comprovante
          </a>
          {canWrite && (
            <form action={removeAttachment}>
              <input type="hidden" name="id" value={transaction.id} />
              <Button type="submit" variant="ghost" size="sm">Remover comprovante</Button>
            </form>
          )}
        </Card>
      )}

      {canWrite && (
        <Card className="space-y-3 border-destructive/30">
          <CardTitle className="text-base">Excluir lançamento</CardTitle>
          <div className="flex flex-wrap gap-2">
            <form action={deleteTransaction}>
              <input type="hidden" name="id" value={transaction.id} />
              <input type="hidden" name="month" value={transaction.date.slice(0, 7)} />
              <Button type="submit" variant="outline" className="text-destructive">
                <Trash2 aria-hidden /> {inGroup ? "Excluir só este" : "Excluir"}
              </Button>
            </form>
            {inGroup && (
              <form action={deleteTransaction}>
                <input type="hidden" name="id" value={transaction.id} />
                <input type="hidden" name="scope" value="proximos" />
                <input type="hidden" name="month" value={transaction.date.slice(0, 7)} />
                <Button type="submit" variant="destructive">
                  <Trash2 aria-hidden /> Excluir este e os próximos
                </Button>
              </form>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default function EditTransactionPage({ params, searchParams }: PageProps<"/app/lancamentos/[id]">) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/app/lancamentos" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Lançamentos
      </Link>
      <h1 className="text-2xl font-extrabold tracking-tight">Editar lançamento</h1>
      <Suspense fallback={<Card><FormSkeleton /></Card>}>
        <EditTransaction params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
