import { BadgeCheck, Check, Clock, CreditCard, Lock } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { cancelSubscription, startCheckout } from "@/app/app/assinatura/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCents, formatDate } from "@/lib/format";
import { mercadoPagoEnabled } from "@/lib/mercadopago";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Assinatura" };

const benefits = [
  "Lançamentos, contas e cartões sem limite",
  "Orçamento, metas, dívidas e assinaturas",
  "Importação de extrato OFX e CSV",
  "Seus dados guardados com segurança, mesmo se você parar de assinar",
];

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  cancelada: { tone: "success", text: "Assinatura cancelada. Você continua com acesso completo até o fim do período já pago." },
  indisponivel: { tone: "error", text: "O pagamento online ainda está sendo ativado. Tente de novo em breve." },
  checkout: { tone: "error", text: "Não conseguimos abrir o pagamento agora. Tente de novo em alguns minutos." },
  cancelar: { tone: "error", text: "Não conseguimos cancelar agora. Tente de novo em alguns minutos." },
};

const paymentLabels: Record<string, string> = { aprovado: "Pago", recusado: "Recusado", pendente: "Pendente", estornado: "Estornado" };

const SubscriptionView = async ({ searchParams }: Pick<PageProps<"/app/assinatura">, "searchParams">) => {
  const [params, { access, userId }] = await Promise.all([searchParams, getSession()]);
  const supabase = await createClient();
  const [{ data: subscription }, { data: payments }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("status, gateway_subscription_id, card_brand, card_last4, cancel_at_period_end")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase.from("payments").select("id, amount_cents, status, paid_at, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(12),
  ]);
  const price = formatCents(Number(process.env.NEXT_PUBLIC_PLAN_PRICE_CENTS ?? 3500));
  const enabled = mercadoPagoEnabled();
  const key = typeof params.aviso === "string" ? params.aviso : typeof params.erro === "string" ? params.erro : "";
  const notice = notices[key];
  const returned = params.retorno === "mercadopago" && access.reason !== "active";
  const subscribed = access.reason === "active" || access.reason === "grace";
  const canSubscribe = !subscribed && !(access.reason === "trial" && subscription?.gateway_subscription_id);

  return (
    <>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {returned && (
        <Alert tone="success">
          Recebemos você de volta do Mercado Pago. Assim que o pagamento for confirmado, sua assinatura aparece como ativa aqui (pode levar alguns
          minutos).
        </Alert>
      )}

      {access.reason === "active" && (
        <Alert tone="success">
          <span className="inline-flex items-center gap-1.5 font-semibold"><BadgeCheck className="size-4" aria-hidden /> Assinatura ativa.</span>{" "}
          {access.periodEnd && `Próxima cobrança em ${formatDate(access.periodEnd)}.`}
        </Alert>
      )}
      {access.reason === "ending" && (
        <Alert tone="success">Assinatura cancelada. Você tem acesso completo até {access.periodEnd ? formatDate(access.periodEnd) : "o fim do período"}.</Alert>
      )}
      {access.reason === "trial" && (
        <Card className="flex items-center gap-3 bg-primary-soft p-4 text-primary-soft-foreground">
          <Clock className="size-5 shrink-0" aria-hidden />
          <p className="text-sm font-medium">
            {access.trialDaysLeft === 1 ? "Hoje é o último dia do seu teste grátis." : `Você ainda tem ${access.trialDaysLeft} dias de teste grátis.`}{" "}
            {subscription?.gateway_subscription_id
              ? "Sua assinatura já está cadastrada: a primeira cobrança acontece quando o teste acabar."
              : "Se assinar agora, a primeira cobrança só acontece quando o teste acabar."}
          </p>
        </Card>
      )}
      {access.reason === "grace" && (
        <Alert tone="error">Não conseguimos cobrar seu cartão. O Mercado Pago vai tentar de novo; se preferir, assine com outro cartão.</Alert>
      )}
      {!access.canWrite && (
        <Card className="flex items-center gap-3 bg-secondary p-4 text-secondary-foreground">
          <Lock className="size-5 shrink-0" aria-hidden />
          <p className="text-sm">
            {access.reason === "trial_ended" ? "Seu teste grátis terminou." : "Sua conta está em modo leitura."} Seus dados continuam salvos. Assine
            para voltar a editar.
          </p>
        </Card>
      )}

      <Card className="space-y-5">
        <div className="space-y-1">
          <CardTitle>OrganizeFácil</CardTitle>
          <p>
            <span className="text-4xl font-extrabold tabular">{price}</span>
            <span className="text-muted-foreground"> por mês</span>
          </p>
          <CardDescription>Cobrança mensal no cartão de crédito. Cancele quando quiser, sem multa.</CardDescription>
        </div>
        <ul className="space-y-2 text-sm">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {benefit}
            </li>
          ))}
        </ul>

        {canSubscribe &&
          (enabled ? (
            <form action={startCheckout} className="space-y-2">
              <SubmitButton size="lg" pendingText="Abrindo o Mercado Pago…">
                <CreditCard aria-hidden /> Assinar com cartão
              </SubmitButton>
              <p className="text-xs text-muted-foreground">
                Você vai para o Mercado Pago para informar o cartão. O OrganizeFácil não vê nem guarda os dados do seu cartão.
              </p>
            </form>
          ) : (
            <div className="rounded-xl border border-dashed p-4 text-sm">
              <p className="font-semibold">Pagamento online em ativação</p>
              <p className="mt-1 text-muted-foreground">
                Estamos ligando o pagamento pelo Mercado Pago. Assim que estiver pronto, o botão de assinar aparece aqui. Enquanto isso, seu teste
                grátis continua valendo normalmente.
              </p>
            </div>
          ))}

        {subscription?.card_last4 && (
          <p className="text-sm text-muted-foreground">
            Cartão: {subscription.card_brand ?? "cartão"} final {subscription.card_last4}
          </p>
        )}
      </Card>

      {(payments ?? []).length > 0 && (
        <Card className="space-y-3">
          <CardTitle className="text-base">Cobranças</CardTitle>
          <ul className="divide-y rounded-xl border">
            {(payments ?? []).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>{formatDate(p.paid_at ?? p.created_at)}</span>
                <span className="tabular">{formatCents(Number(p.amount_cents))}</span>
                <span className={cn("font-medium", p.status === "aprovado" ? "text-income" : p.status === "recusado" ? "text-destructive" : "text-muted-foreground")}>
                  {paymentLabels[p.status] ?? p.status}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {subscription?.gateway_subscription_id && (access.reason === "active" || access.reason === "grace" || access.reason === "trial") && (
        <details className="rounded-2xl border bg-card p-6">
          <summary className="cursor-pointer font-semibold">Cancelar assinatura</summary>
          <form action={cancelSubscription} className="mt-4 space-y-3">
            <p className="text-sm text-muted-foreground">
              Não haverá novas cobranças. Você continua editando até o fim do período já pago; depois, sua conta fica em modo leitura, com todos os
              dados guardados.
            </p>
            <SubmitButton variant="outline" className="text-destructive" pendingText="Cancelando…">
              Cancelar assinatura
            </SubmitButton>
          </form>
        </details>
      )}
    </>
  );
};

export default function SubscriptionPage({ searchParams }: PageProps<"/app/assinatura">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Assinatura</h1>
        <p className="text-muted-foreground">Um plano só, com tudo liberado.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SubscriptionView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
