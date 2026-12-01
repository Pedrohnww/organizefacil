"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { accountSchema } from "@/lib/validation/transaction";

export const saveAccount = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = accountSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { name, type, initialBalance, color, includeInTotal } = parsed.data;
  const negative = formData.get("initialNegative") === "on";
  const row = {
    name,
    type,
    initial_balance_cents: negative ? -initialBalance : initialBalance,
    color,
    include_in_total: includeInTotal,
  };

  const id = formData.get("id")?.toString();
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("accounts").update(row).eq("id", id)
    : await supabase.from("accounts").insert(row);
  if (error) return { error: friendlyDbError(error) };

  revalidatePath("/app", "layout");
  redirect("/app/contas?aviso=salva");
};

export const setAccountArchived = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const archived = formData.get("archived") === "true";
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("accounts").update({ archived }).eq("id", id);
  revalidatePath("/app", "layout");
  redirect(`/app/contas?aviso=${archived ? "arquivada" : "reativada"}`);
};

export const deleteAccount = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("accounts").delete().eq("id", id);
  // Contas com lançamentos não podem ser apagadas (on delete restrict): sugerimos arquivar.
  if (error) redirect(`/app/contas/${id}?erro=${error.code === "23503" ? "em-uso" : "excluir"}`);
  revalidatePath("/app", "layout");
  redirect("/app/contas?aviso=excluida");
};
