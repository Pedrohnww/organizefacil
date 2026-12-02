"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { debtPaymentSchema, debtSchema } from "@/lib/validation/organizers";

const done = () => revalidatePath("/app", "layout");

export const saveDebt = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = debtSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { name, creditor, balance, rate, minPayment, dueDay } = parsed.data;
  const row = {
    name,
    creditor: creditor ?? null,
    balance_cents: balance,
    interest_rate_bps: rate,
    min_payment_cents: minPayment,
    due_day: dueDay ?? null,
  };

  const id = formData.get("id")?.toString();
  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("debts").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("debts").insert(row).select("id").maybeSingle();
  if (error || !data) return { error: friendlyDbError(error) || "Dívida não encontrada." };

  done();
  redirect(`/app/dividas/${data.id}?aviso=salva`);
};

export const setDebtArchived = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const archived = formData.get("archived") === "true";
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("debts").update({ archived }).eq("id", id);
  done();
  redirect(archived ? "/app/dividas?aviso=arquivada" : `/app/dividas/${id}`);
};

export const deleteDebt = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("debts").delete().eq("id", id);
  if (error) redirect(`/app/dividas/${id}?erro=excluir`);
  done();
  redirect("/app/dividas?aviso=excluida");
};

/** Registra um pagamento. Se escolher a conta, também lança a despesa (paga) nela. */
export const addDebtPayment = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = debtPaymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { debtId, accountId, amount, date, note } = parsed.data;
  const supabase = await createClient();

  const { data: debt } = await supabase.from("debts").select("name").eq("id", debtId).maybeSingle();
  if (!debt) return { error: "Dívida não encontrada." };

  const { error } = await supabase.from("debt_payments").insert({ debt_id: debtId, amount_cents: amount, date, note: note ?? null });
  if (error) return { error: friendlyDbError(error) };

  if (accountId) {
    const { error: txError } = await supabase.from("transactions").insert({
      kind: "despesa",
      account_id: accountId,
      amount_cents: amount,
      date,
      description: `Pagamento ${debt.name}`.slice(0, 120),
      status: "pago",
    });
    if (txError) {
      done();
      redirect(`/app/dividas/${debtId}?aviso=pago-sem-lancamento`);
    }
  }

  done();
  redirect(`/app/dividas/${debtId}?aviso=pago`);
};

export const deleteDebtPayment = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const debtId = formData.get("debtId")?.toString();
  if (!id || !debtId) return;
  const supabase = await createClient();
  await supabase.from("debt_payments").delete().eq("id", id);
  done();
  redirect(`/app/dividas/${debtId}`);
};
