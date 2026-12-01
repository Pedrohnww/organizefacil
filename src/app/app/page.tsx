import { ArrowDownCircle, ArrowUpCircle, PiggyBank, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCents } from "@/lib/format";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Painel" };

const cards = [
  { label: "Saldo atual", icon: Wallet, tone: "text-foreground" },
  { label: "Receitas do mês", icon: ArrowUpCircle, tone: "text-income" },
  { label: "Despesas do mês", icon: ArrowDownCircle, tone: "text-expense" },
  { label: "Sobra até o fim do mês", icon: PiggyBank, tone: "text-foreground" },
];

const Greeting = async ({ searchParams }: Pick<PageProps<"/app">, "searchParams">) => {
  const [session, params] = await Promise.all([getSession(), searchParams]);
  const firstName = session.name.split(" ")[0];
  return (
    <>
      {params.aviso === "senha-alterada" && <Alert tone="success">Sua senha foi alterada.</Alert>}
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {firstName ? `Olá, ${firstName}` : "Olá"}
      </h1>
    </>
  );
};

// Os números reais chegam na etapa (b), junto com lançamentos e contas.
export default function DashboardPage({ searchParams }: PageProps<"/app">) {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Suspense fallback={<Skeleton className="h-9 w-48" />}>
          <Greeting searchParams={searchParams} />
        </Suspense>
        <p className="text-muted-foreground">Aqui está o resumo do seu mês.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, icon: Icon, tone }) => (
          <Card key={label} className="p-5">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              {label}
              <Icon className={`size-5 ${tone}`} aria-hidden />
            </div>
            <p className={`mt-3 text-2xl font-bold tabular ${tone}`}>{formatCents(0)}</p>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col items-center py-12 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
          <Wallet className="size-7" aria-hidden />
        </div>
        <h2 className="mt-4 text-lg font-bold">Seu painel ganha vida com os primeiros lançamentos</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Em breve você vai poder cadastrar contas, receitas e despesas e ver gráficos por categoria aqui.
        </p>
      </Card>
    </div>
  );
}
