import { Undo2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getTransactionFormOptions } from "@/app/app/lancamentos/form-data";
import { undoImport } from "@/app/app/lancamentos/importar/actions";
import { ReadOnlyNotice } from "@/components/layout/read-only-notice";
import { ImportWizard } from "@/components/organizers/import-wizard";
import { Alert } from "@/components/ui/alert";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/skeleton";
import { getImportBatches } from "@/lib/data/organizers";
import { formatDate } from "@/lib/format";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Importar extrato" };

const ImportView = async ({ searchParams }: Pick<PageProps<"/app/lancamentos/importar">, "searchParams">) => {
  const [params, session, options, batches] = await Promise.all([searchParams, getSession(), getTransactionFormOptions(), getImportBatches()]);
  if (!session.access.canWrite) return <Card><ReadOnlyNotice /></Card>;
  if (options.accounts.length === 0 && options.cards.length === 0) {
    return <Alert tone="error">Cadastre uma conta ou um cartão antes de importar um extrato.</Alert>;
  }
  const conta = typeof params.conta === "string" ? params.conta : "";
  const validSource =
    options.accounts.some((a) => a.id === conta) || options.cards.some((c) => `card:${c.id}` === conta)
      ? conta
      : (options.accounts[0]?.id ?? `card:${options.cards[0].id}`);
  const sourceName = (b: (typeof batches)[number]) =>
    (b.card_id ? options.cards.find((c) => c.id === b.card_id)?.name : options.accounts.find((a) => a.id === b.account_id)?.name) ?? "—";

  return (
    <div className="space-y-6">
      {params.aviso === "desfeito" && <Alert tone="success">Importação desfeita. Os lançamentos dela foram apagados.</Alert>}
      <Card>
        <ImportWizard accounts={options.accounts} cards={options.cards} categories={options.categories} defaultSource={validSource} />
      </Card>
      {batches.length > 0 && (
        <Card className="space-y-3">
          <div>
            <CardTitle className="text-base">Últimas importações</CardTitle>
            <CardDescription>Importou o arquivo errado? Desfaça e os lançamentos daquele arquivo somem.</CardDescription>
          </div>
          <ul className="divide-y rounded-xl border">
            {batches.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{b.file_name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatDate(b.created_at)} · {sourceName(b)} · {b.created_count} lançamentos
                  </span>
                </span>
                <form action={undoImport}>
                  <input type="hidden" name="id" value={b.id} />
                  <Button type="submit" variant="ghost" size="sm" className="text-destructive">
                    <Undo2 aria-hidden /> Desfazer
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};

export default function ImportPage({ searchParams }: PageProps<"/app/lancamentos/importar">) {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <BackLink href="/app/lancamentos">Lançamentos</BackLink>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Importar extrato</h1>
        <p className="text-muted-foreground">Traga as movimentações do banco ou do cartão sem digitar uma por uma.</p>
      </div>
      <Suspense fallback={<Card><FormSkeleton /></Card>}>
        <ImportView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
