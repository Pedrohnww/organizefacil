import "server-only";
import { z } from "zod";
import { periodEndFrom, statusFromPreapproval } from "@/lib/billing";
import { getAuthorizedPayment, getPreapproval } from "@/lib/mercadopago";
import { createAdminClient } from "@/lib/supabase/admin";

const uuid = z.uuid();

type Admin = ReturnType<typeof createAdminClient>;

const findSubscription = async (admin: Admin, userId: string | null | undefined, preapprovalId: string) => {
  if (userId && uuid.safeParse(userId).success) {
    const { data } = await admin.from("subscriptions").select("*").eq("user_id", userId).maybeSingle();
    if (data) return data;
  }
  const { data } = await admin.from("subscriptions").select("*").eq("gateway_subscription_id", preapprovalId).maybeSingle();
  return data;
};

/** Lê a assinatura no Mercado Pago e atualiza a nossa. */
export const syncPreapproval = async (preapprovalId: string) => {
  const admin = createAdminClient();
  const preapproval = await getPreapproval(preapprovalId);
  const subscription = await findSubscription(admin, preapproval.external_reference, preapproval.id);
  if (!subscription) return "assinatura não encontrada";

  const status = statusFromPreapproval(preapproval.status);
  if (!status) return "checkout pendente";

  // Aviso de um checkout antigo, diferente do que está valendo: ignoramos.
  if (subscription.gateway_subscription_id && subscription.gateway_subscription_id !== preapproval.id && status !== "active") {
    return "outro checkout";
  }

  const now = new Date();
  if (status === "canceled") {
    // Cancelou ainda no teste: volta a ser só o teste, até o prazo dele.
    const trialActive = subscription.trial_ends_at && new Date(subscription.trial_ends_at) > now && !subscription.current_period_end;
    const { error } = await admin
      .from("subscriptions")
      .update(
        trialActive
          ? { status: "trialing", gateway_subscription_id: null, cancel_at_period_end: false }
          : { status: "canceled", cancel_at_period_end: true, canceled_at: subscription.canceled_at ?? now.toISOString() },
      )
      .eq("id", subscription.id);
    if (error) throw error;
    return trialActive ? "cancelada no teste" : "cancelada";
  }

  const { error } = await admin
    .from("subscriptions")
    .update({
      status,
      gateway_subscription_id: preapproval.id,
      payment_method: "card",
      cancel_at_period_end: false,
      canceled_at: null,
      ...(status === "active" ? { current_period_end: periodEndFrom(preapproval.next_payment_date, now) } : {}),
    })
    .eq("id", subscription.id);
  if (error) throw error;
  return status;
};

const paymentStatus = (status: string | undefined) => {
  if (status === "approved") return "aprovado";
  if (status === "rejected" || status === "cancelled") return "recusado";
  if (status === "refunded" || status === "charged_back") return "estornado";
  return "pendente";
};

/** Registra uma cobrança mensal e ajusta a assinatura (paga ou atrasada). */
export const syncAuthorizedPayment = async (authorizedPaymentId: string) => {
  const admin = createAdminClient();
  const charge = await getAuthorizedPayment(authorizedPaymentId);
  const subscription = await findSubscription(admin, charge.external_reference, charge.preapproval_id);
  if (!subscription) return "assinatura não encontrada";

  const status = paymentStatus(charge.payment?.status);
  const { error } = await admin.from("payments").upsert(
    {
      user_id: subscription.user_id,
      gateway_payment_id: String(charge.payment?.id ?? charge.id),
      gateway_subscription_id: charge.preapproval_id,
      amount_cents: Math.round(Number(charge.transaction_amount ?? 0) * 100),
      status,
      status_detail: charge.payment?.status_detail ?? charge.status,
      paid_at: status === "aprovado" ? (charge.debit_date ?? new Date().toISOString()) : null,
    },
    { onConflict: "gateway,gateway_payment_id" },
  );
  if (error) throw error;

  if (status === "aprovado") return syncPreapproval(charge.preapproval_id);
  if (status === "recusado" && subscription.status === "active") {
    // O Mercado Pago tenta de novo; até lá, conta a carência a partir do fim do período.
    const { error: updateError } = await admin.from("subscriptions").update({ status: "past_due" }).eq("id", subscription.id);
    if (updateError) throw updateError;
    return "atrasada";
  }
  return status;
};
