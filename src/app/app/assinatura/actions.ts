"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { syncPreapproval } from "@/lib/billing-sync";
import { cancelPreapproval, createPreapproval, mercadoPagoEnabled } from "@/lib/mercadopago";
import { getSession } from "@/lib/session";
import { siteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

const page = "/app/assinatura";

/** Abre o checkout do Mercado Pago. No teste, a primeira cobrança fica para o fim do teste. */
export const startCheckout = async () => {
  if (!mercadoPagoEnabled()) redirect(`${page}?erro=indisponivel`);
  const session = await getSession();
  const supabase = await createClient();
  const { data: subscription } = await supabase.from("subscriptions").select("status, trial_ends_at").eq("user_id", session.userId).maybeSingle();
  if (subscription?.status === "active") redirect(page);

  const trialEnd = subscription?.status === "trialing" && subscription.trial_ends_at ? new Date(subscription.trial_ends_at) : null;
  const startDate = trialEnd && trialEnd.getTime() > Date.now() + 60 * 60 * 1000 ? trialEnd.toISOString() : undefined;

  let checkoutUrl: string | undefined;
  try {
    const preapproval = await createPreapproval({
      userId: session.userId,
      email: session.email,
      amountCents: Number(process.env.NEXT_PUBLIC_PLAN_PRICE_CENTS ?? 3500),
      backUrl: `${await siteUrl()}${page}?retorno=mercadopago`,
      startDate,
    });
    checkoutUrl = preapproval.init_point;
  } catch (error) {
    console.error("checkout Mercado Pago", error);
  }
  if (!checkoutUrl) redirect(`${page}?erro=checkout`);
  redirect(checkoutUrl);
};

/** Cancela a renovação. O acesso continua até o fim do período já pago. */
export const cancelSubscription = async () => {
  const session = await getSession();
  const supabase = await createClient();
  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("gateway_subscription_id")
    .eq("user_id", session.userId)
    .maybeSingle();
  const id = subscription?.gateway_subscription_id;
  if (!id || !mercadoPagoEnabled()) redirect(`${page}?erro=cancelar`);
  try {
    await cancelPreapproval(id);
    await syncPreapproval(id);
  } catch (error) {
    console.error("cancelar Mercado Pago", error);
    redirect(`${page}?erro=cancelar`);
  }
  revalidatePath("/app", "layout");
  redirect(`${page}?aviso=cancelada`);
};
