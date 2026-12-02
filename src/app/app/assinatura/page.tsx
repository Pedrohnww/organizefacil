import { BadgeCheck, Check, Clock, Lock } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCents } from "@/lib/format";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Assinatura" };

const benefits = [
  "Lançamentos, contas e cartões sem limite",
  "Orçamento, metas, dívidas e assinaturas",
  "Importação de extrato OFX e CSV",
  "Seus dados guardados com segurança, mesmo se você parar de assinar",
];

const StatusCard = async () => {
  const { access } = await getSession();
  if (access.reason === "active") {
    return (
      <Alert tone="success">
        <span className="inline-flex items-center gap-1.5 font-semibold"><BadgeCheck className="size-4" aria-hidden /> Sua assinatura está ativa.</span>{" "}
        Obrigado por assinar o OrganizeFácil.
      </Alert>
    );
  }
  if (access.reason === "trial") {
    const days = access.trialDaysLeft ?? 0;
    return (
      <Card className="flex items-center gap-3 bg-primary-soft p-4 text-primary-soft-foreground">
        <Clock className="size-5 shrink-0" aria-hidden />
        <p className="text-sm font-medium">
          {days === 1 ? "Hoje é o último dia do seu teste grátis." : `Você ainda tem ${days} dias de teste grátis.`} Pode usar tudo à vontade até lá.
        </p>
      </Card>
    );
  }
  if (access.reason === "grace") {
    return <Alert tone="error">Não conseguimos processar seu último pagamento. Você ainda pode editar por alguns dias.</Alert>;
  }
  return (
    <Card className="flex items-center gap-3 bg-secondary p-4 text-secondary-foreground">
      <Lock className="size-5 shrink-0" aria-hidden />
      <p className="text-sm">
        {access.reason === "trial_ended" ? "Seu teste grátis terminou." : "Sua conta está em modo leitura."} Seus dados continuam salvos e você
        pode consultá-los. Assine para voltar a editar.
      </p>
    </Card>
  );
};

export default function SubscriptionPage() {
  const price = formatCents(Number(process.env.NEXT_PUBLIC_PLAN_PRICE_CENTS ?? 3500));
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Assinatura</h1>
        <p className="text-muted-foreground">Um plano só, com tudo liberado.</p>
      </div>

      <Suspense fallback={<Skeleton className="h-16 w-full" />}>
        <StatusCard />
      </Suspense>

      <Card className="space-y-5">
        <div className="space-y-1">
          <CardTitle>OrganizeFácil</CardTitle>
          <p>
            <span className="text-4xl font-extrabold tabular">{price}</span>
            <span className="text-muted-foreground"> por mês</span>
          </p>
          <CardDescription>Cancele quando quiser, sem multa.</CardDescription>
        </div>
        <ul className="space-y-2 text-sm">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {benefit}
            </li>
          ))}
        </ul>
        <div className="rounded-xl border border-dashed p-4 text-sm">
          <p className="font-semibold">Pagamento online em ativação</p>
          <p className="mt-1 text-muted-foreground">
            Estamos ligando o pagamento por cartão de crédito e Pix pelo Mercado Pago. Assim que estiver pronto, o botão de assinar aparece aqui.
            Enquanto isso, seu teste grátis continua valendo normalmente.
          </p>
        </div>
      </Card>
    </div>
  );
}
