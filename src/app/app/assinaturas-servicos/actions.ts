"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { todayISO } from "@/lib/dates";
import { nextChargeAfter, type BillingCycle } from "@/lib/service-subscriptions";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { serviceSubscriptionSchema } from "@/lib/validation/organizers";

const base = "/app/assinaturas-servicos";
const done = () => revalidatePath("/app", "layout");

export const saveServiceSubscription = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = serviceSubscriptionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { name, amount, cycle, nextCharge, categoryId, source, active } = parsed.data;
  const row = {
    name,
    amount_cents: amount,
    cycle,
    next_charge: nextCharge,
    category_id: categoryId ?? null,
    account_id: source.accountId ?? null,
    card_id: source.cardId ?? null,
    active: formData.has("id") ? active : true,
  };

  const id = formData.get("id")?.toString();
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("service_subscriptions").update(row).eq("id", id)
    : await supabase.from("service_subscriptions").insert(row);
  if (error) return { error: friendlyDbError(error) };

  done();
  redirect(`${base}?aviso=salva`);
};

export const deleteServiceSubscription = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("service_subscriptions").delete().eq("id", id);
  done();
  redirect(`${base}?aviso=excluida`);
};

/** Lança a cobrança da próxima data como despesa e avança a próxima cobrança. */
export const chargeServiceSubscription = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  if (!id) return;
  const supabase = await createClient();
  const { data: sub } = await supabase
    .from("service_subscriptions")
    .select("id, name, amount_cents, cycle, next_charge, category_id, account_id, card_id")
    .eq("id", id)
    .maybeSingle();
  if (!sub) redirect(base);
  if (!sub.account_id && !sub.card_id) redirect(`${base}/${id}?erro=sem-conta`);

  const date = String(sub.next_charge);
  const { error } = await supabase.from("transactions").insert({
    kind: "despesa",
    account_id: sub.account_id,
    card_id: sub.card_id,
    category_id: sub.category_id,
    amount_cents: Number(sub.amount_cents),
    date,
    description: sub.name,
    // Compras no cartão ficam pendentes até a fatura ser paga.
    status: sub.card_id || date > todayISO() ? "pendente" : "pago",
  });
  if (error) redirect(`${base}?aviso=erro`);

  await supabase
    .from("service_subscriptions")
    .update({ next_charge: nextChargeAfter(date, sub.cycle as BillingCycle) })
    .eq("id", id);
  done();
  redirect(`${base}?aviso=lancada`);
};
