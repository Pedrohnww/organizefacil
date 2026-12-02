"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { shiftMonth } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { budgetSchema } from "@/lib/validation/organizers";

const validMonth = (value: FormDataEntryValue | null) => {
  const month = value?.toString() ?? "";
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : null;
};

/** Cria ou atualiza o limite de uma categoria no mês. */
export const saveBudget = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = budgetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { categoryId, month, amount, alertPercent } = parsed.data;

  const supabase = await createClient();
  const { data: household } = await supabase.rpc("current_household_id");
  const { error } = await supabase.from("budgets").upsert(
    { household_id: household, category_id: categoryId, month: `${month}-01`, amount_cents: amount, alert_percent: alertPercent },
    { onConflict: "household_id,category_id,month" },
  );
  if (error) return { error: friendlyDbError(error) };

  revalidatePath("/app", "layout");
  redirect(`/app/orcamento?mes=${month}&aviso=salvo`);
};

export const deleteBudget = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const month = validMonth(formData.get("month"));
  if (!id || !month) return;
  const supabase = await createClient();
  await supabase.from("budgets").delete().eq("id", id);
  revalidatePath("/app", "layout");
  redirect(`/app/orcamento?mes=${month}&aviso=removido`);
};

/** Copia os limites do mês anterior para o mês escolhido (sem sobrescrever os que já existem). */
export const copyPreviousBudgets = async (formData: FormData) => {
  const month = validMonth(formData.get("month"));
  if (!month) return;
  const supabase = await createClient();
  const { data: previous } = await supabase
    .from("budgets")
    .select("household_id, category_id, amount_cents, alert_percent")
    .eq("month", `${shiftMonth(month, -1)}-01`);
  if (!previous?.length) redirect(`/app/orcamento?mes=${month}&aviso=nada-para-copiar`);

  const { error } = await supabase.from("budgets").upsert(
    previous.map((b) => ({ ...b, month: `${month}-01` })),
    { onConflict: "household_id,category_id,month", ignoreDuplicates: true },
  );
  revalidatePath("/app", "layout");
  redirect(`/app/orcamento?mes=${month}&aviso=${error ? "erro" : "copiado"}`);
};
