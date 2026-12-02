"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { formatCents } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { cardSchema, payStatementSchema } from "@/lib/validation/organizers";

export const saveCard = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = cardSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { name, limit, closingDay, dueDay, paymentAccountId, color } = parsed.data;
  const row = {
    name,
    limit_cents: limit,
    closing_day: closingDay,
    due_day: dueDay,
    payment_account_id: paymentAccountId ?? null,
    color,
  };

  const id = formData.get("id")?.toString();
  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("credit_cards").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("credit_cards").insert(row).select("id").maybeSingle();
  if (error || !data) return { error: friendlyDbError(error) || "Cartão não encontrado." };

  revalidatePath("/app", "layout");
  redirect(`/app/cartoes/${data.id}?aviso=salvo`);
};

export const setCardArchived = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const archived = formData.get("archived") === "true";
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("credit_cards").update({ archived }).eq("id", id);
  revalidatePath("/app", "layout");
  redirect(archived ? "/app/cartoes?aviso=arquivado" : `/app/cartoes/${id}`);
};

export const deleteCard = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("credit_cards").delete().eq("id", id);
  // Cartões com lançamentos não podem ser apagados (on delete restrict): sugerimos arquivar.
  if (error) redirect(`/app/cartoes/${id}?erro=${error.code === "23503" ? "em-uso" : "excluir"}`);
  revalidatePath("/app", "layout");
  redirect("/app/cartoes?aviso=excluido");
};

/** Registra o pagamento da fatura e, se ela ficar quitada, marca as compras como pagas. */
export const payStatement = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = payStatementSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { cardId, month, accountId, amount, date } = parsed.data;

  const supabase = await createClient();
  const { data: card } = await supabase.from("credit_cards").select("name").eq("id", cardId).maybeSingle();
  if (!card) return { error: "Cartão não encontrado." };

  const { error } = await supabase.from("transactions").insert({
    kind: "transferencia",
    amount_cents: amount,
    date,
    description: `Pagamento da fatura ${card.name}`,
    account_id: accountId,
    card_id: cardId,
    statement_month: `${month}-01`,
    status: "pago",
  });
  if (error) return { error: friendlyDbError(error) };

  const { data: statement } = await supabase
    .from("card_statements")
    .select("total_cents, paid_cents")
    .eq("card_id", cardId)
    .eq("statement_month", `${month}-01`)
    .maybeSingle();
  const remaining = statement ? Number(statement.total_cents) - Number(statement.paid_cents) : 0;
  if (remaining <= 0) {
    await supabase
      .from("transactions")
      .update({ status: "pago" })
      .eq("card_id", cardId)
      .eq("statement_month", `${month}-01`)
      .neq("kind", "transferencia");
  }

  revalidatePath("/app", "layout");
  redirect(
    `/app/cartoes/${cardId}?fatura=${month}&aviso=${remaining <= 0 ? "paga" : `parcial-${encodeURIComponent(formatCents(remaining))}`}`,
  );
};
