import { Archive, ChevronRight, Landmark, PiggyBank, Plus, TrendingUp, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { setAccountArchived } from "@/app/app/contas/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { accountTypeLabels, getAccounts, type AccountType } from "@/lib/data/finance";
import { formatCents } from "@/lib/format";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Contas e carteiras" };

const icons: Record<AccountType, typeof Wallet> = {
  corrente: Landmark,
  poupanca: PiggyBank,
  dinheiro: Wallet,
  investimento: TrendingUp,
  outro: Wallet,
};

const notices: Record<string, string> = {
  salva: "Conta salva.",
  arquivada: "Conta arquivada. Ela some dos formulários, mas o histórico continua.",
  reativada: "Conta reativada.",
  excluida: "Conta excluída.",
};

const AccountsView = async ({ searchParams }: Pick<PageProps<"/app/contas">, "searchParams">) => {
  const [params, accounts, session] = await Promise.all([searchParams, getAccounts(), getSession()]);
  const active = accounts.filter((a) => !a.archived);
  const archived = accounts.filter((a) => a.archived);
  const total = active.filter((a) => a.include_in_total).reduce((sum, a) => sum + a.balance_cents, 0);
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contas e carteiras"
        description="Conta corrente, poupança, dinheiro e investimentos."
        actions={
          session.access.canWrite && (
            <Button asChild>
              <Link href="/app/contas/nova"><Plus aria-hidden /> Nova conta</Link>
            </Button>
          )
        }
      />
      {notice && <Alert tone="success">{notice}</Alert>}

      <Card className="flex flex-col gap-1 bg-secondary text-secondary-foreground">
        <span className="text-sm opacity-80">Saldo total</span>
        <span className={cn("text-3xl font-extrabold tabular", total < 0 && "text-red-300")}>{formatCents(total)}</span>
        <span className="text-xs opacity-70">Soma das contas ativas marcadas para entrar no total. Considera só lançamentos pagos até hoje.</span>
      </Card>

      {active.length === 0 ? (
        <Card className="p-0">
          <EmptyState icon={Wallet} title="Nenhuma conta ainda" description="Cadastre onde seu dinheiro fica para acompanhar os saldos." />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {active.map((account) => {
            const Icon = icons[account.type];
            return (
              <Link key={account.id} href={`/app/contas/${account.id}`} className="group rounded-2xl">
                <Card className="flex items-center gap-4 p-5 transition-colors group-hover:bg-muted/50">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: account.color }}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{account.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {accountTypeLabels[account.type]}
                      {!account.include_in_total && " · fora do total"}
                    </span>
                  </span>
                  <span className={cn("font-bold tabular", account.balance_cents < 0 && "text-expense")}>
                    {formatCents(account.balance_cents)}
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {archived.length > 0 && (
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Archive className="size-4" aria-hidden /> Arquivadas
          </h2>
          <Card className="divide-y p-0">
            {archived.map((account) => (
              <div key={account.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="truncate">{account.name}</span>
                <span className="flex items-center gap-3">
                  <span className="tabular text-muted-foreground">{formatCents(account.balance_cents)}</span>
                  {session.access.canWrite && (
                    <form action={setAccountArchived}>
                      <input type="hidden" name="id" value={account.id} />
                      <input type="hidden" name="archived" value="false" />
                      <Button type="submit" size="sm" variant="ghost">Reativar</Button>
                    </form>
                  )}
                </span>
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
};

export default function AccountsPage({ searchParams }: PageProps<"/app/contas">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status" aria-label="Carregando contas">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-28 w-full" />
          <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
        </div>
      }
    >
      <AccountsView searchParams={searchParams} />
    </Suspense>
  );
}
