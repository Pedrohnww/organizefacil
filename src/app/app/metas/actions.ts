"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { contributionSchema, goalSchema } from "@/lib/validation/organizers";

const done = () => revalidatePath("/app", "layout");

export const saveGoal = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = goalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { name, target, deadline, color } = parsed.data;
  const row = { name, target_cents: target, deadline: deadline ?? null, color };

  const id = formData.get("id")?.toString();
  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("goals").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("goals").insert(row).select("id").maybeSingle();
  if (error || !data) return { error: friendlyDbError(error) || "Meta não encontrada." };

  done();
  redirect(`/app/metas/${data.id}?aviso=salva`);
};

export const setGoalArchived = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const archived = formData.get("archived") === "true";
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("goals").update({ archived }).eq("id", id);
  done();
  redirect(archived ? "/app/metas?aviso=arquivada" : `/app/metas/${id}`);
};

export const deleteGoal = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("goals").delete().eq("id", id);
  if (error) redirect(`/app/metas/${id}?erro=excluir`);
  done();
  redirect("/app/metas?aviso=excluida");
};

/** Aporte (guarda dinheiro) ou retirada (tira da meta). Retirada vira valor negativo. */
export const addContribution = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = contributionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { goalId, amount, direction, date, note } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("goal_contributions").insert({
    goal_id: goalId,
    amount_cents: direction === "retirada" ? -amount : amount,
    date,
    note: note ?? null,
  });
  if (error) return { error: friendlyDbError(error) };
  done();
  redirect(`/app/metas/${goalId}?aviso=${direction}`);
};

export const deleteContribution = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const goalId = formData.get("goalId")?.toString();
  if (!id || !goalId) return;
  const supabase = await createClient();
  await supabase.from("goal_contributions").delete().eq("id", id);
  done();
  redirect(`/app/metas/${goalId}`);
};
