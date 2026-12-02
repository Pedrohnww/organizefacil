"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { todayISO } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { buildSeries, defaultStatus, parseTags } from "@/lib/transactions";
import { toFieldErrors } from "@/lib/validation/auth";
import { splitSource, transactionSchema } from "@/lib/validation/transaction";

const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
const ATTACHMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"];

type Supabase = Awaited<ReturnType<typeof createClient>>;

const validateAttachment = (file: FormDataEntryValue | null): File | null | string => {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_ATTACHMENT_BYTES) return "O comprovante pode ter no máximo 4 MB.";
  if (!ATTACHMENT_TYPES.includes(file.type)) return "Envie o comprovante em JPG, PNG, WEBP, HEIC ou PDF.";
  return file;
};

const uploadAttachment = async (supabase: Supabase, householdId: string, transactionId: string, file: File) => {
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
  const path = `${householdId}/${transactionId}/${Date.now()}.${extension}`;
  const { error } = await supabase.storage.from("comprovantes").upload(path, file, { contentType: file.type });
  if (error) return null;
  await supabase.from("transactions").update({ attachment_path: path }).eq("id", transactionId);
  return path;
};

const syncTags = async (supabase: Supabase, transactionIds: string[], tagNames: string[]) => {
  await supabase.from("transaction_tags").delete().in("transaction_id", transactionIds);
  if (tagNames.length === 0) return;

  const { data: existing } = await supabase.from("tags").select("id, name");
  const byName = new Map((existing ?? []).map((t) => [t.name.toLocaleLowerCase("pt-BR"), t.id as string]));
  const missing = tagNames.filter((name) => !byName.has(name.toLocaleLowerCase("pt-BR")));
  if (missing.length > 0) {
    const { data: created } = await supabase
      .from("tags")
      .insert(missing.map((name) => ({ name })))
      .select("id, name");
    for (const tag of created ?? []) byName.set(tag.name.toLocaleLowerCase("pt-BR"), tag.id);
  }

  const links = transactionIds.flatMap((transactionId) =>
    tagNames.flatMap((name) => {
      const tagId = byName.get(name.toLocaleLowerCase("pt-BR"));
      return tagId ? [{ transaction_id: transactionId, tag_id: tagId }] : [];
    }),
  );
  if (links.length > 0) await supabase.from("transaction_tags").insert(links);
};

const afterChange = () => {
  revalidatePath("/app", "layout");
};

export const saveTransaction = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = transactionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const input = parsed.data;

  const attachment = validateAttachment(formData.get("attachment"));
  if (typeof attachment === "string") return { fieldErrors: { attachment } };

  const id = formData.get("id")?.toString() || null;
  const supabase = await createClient();
  const today = todayISO();
  const tags = parseTags(input.tags);

  const source = splitSource(input.accountId);
  const common = {
    kind: input.kind,
    description: input.description,
    notes: input.notes ?? null,
    account_id: source.accountId,
    card_id: source.cardId,
    to_account_id: input.kind === "transferencia" ? input.toAccountId : null,
    category_id: input.kind === "transferencia" ? null : (input.categoryId ?? null),
  };

  if (id) {
    // Edição: altera só este lançamento (parcelas e repetições seguem independentes).
    const { data, error } = await supabase
      .from("transactions")
      .update({
        ...common,
        amount_cents: input.amount,
        date: input.date,
        // No cartão, quem marca como pago é o pagamento da fatura.
        ...(source.cardId ? {} : { status: input.paid ? "pago" : "pendente" }),
      })
      .eq("id", id)
      .select("id, household_id")
      .maybeSingle();
    if (error || !data) return { error: friendlyDbError(error) || "Lançamento não encontrado." };
    await syncTags(supabase, [id], tags);
    if (attachment) await uploadAttachment(supabase, data.household_id, id, attachment);
    afterChange();
    redirect(`/app/lancamentos?mes=${input.date.slice(0, 7)}&aviso=salvo`);
  }

  const series = buildSeries({
    date: input.date,
    amountCents: input.amount,
    repeat: input.repeat,
    count: input.count,
    frequency: input.frequency,
  });
  const groupId = series.length > 1 ? crypto.randomUUID() : null;

  const rows = series.map((item) => ({
    ...common,
    amount_cents: item.amountCents,
    date: item.date,
    // O primeiro segue o que a pessoa marcou; os futuros ficam pendentes.
    status: source.cardId
      ? "pendente"
      : item.number === 1
        ? input.paid
          ? "pago"
          : "pendente"
        : defaultStatus(item.date, today),
    installment_group_id: input.repeat === "parcelado" ? groupId : null,
    installment_number: input.repeat === "parcelado" ? item.number : null,
    installment_total: input.repeat === "parcelado" ? item.total : null,
    recurrence_group_id: input.repeat === "recorrente" ? groupId : null,
  }));

  const { data, error } = await supabase.from("transactions").insert(rows).select("id, household_id, date").order("date");
  if (error || !data?.length) return { error: friendlyDbError(error) };

  await syncTags(supabase, data.map((row) => row.id), tags);
  if (attachment) await uploadAttachment(supabase, data[0].household_id, data[0].id, attachment);

  afterChange();
  redirect(`/app/lancamentos?mes=${input.date.slice(0, 7)}&aviso=${series.length > 1 ? "serie" : "criado"}`);
};

export const deleteTransaction = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const scope = formData.get("scope")?.toString();
  const month = formData.get("month")?.toString() ?? "";
  if (!id) return;

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("transactions")
    .select("id, date, installment_group_id, recurrence_group_id, attachment_path")
    .eq("id", id)
    .maybeSingle();
  if (!current) redirect("/app/lancamentos");

  const groupColumn = current.installment_group_id ? "installment_group_id" : "recurrence_group_id";
  const groupId = current.installment_group_id ?? current.recurrence_group_id;

  let query = supabase.from("transactions").delete();
  if (scope === "proximos" && groupId) {
    query = query.eq(groupColumn, groupId).gte("date", current.date);
  } else {
    query = query.eq("id", id);
  }
  const { data: removed, error } = await query.select("attachment_path");
  if (error) redirect(`/app/lancamentos/${id}?erro=excluir`);

  const paths = (removed ?? []).map((row) => row.attachment_path).filter(Boolean) as string[];
  if (paths.length) await supabase.storage.from("comprovantes").remove(paths);

  afterChange();
  redirect(`/app/lancamentos?mes=${month || current.date.slice(0, 7)}&aviso=excluido`);
};

export const toggleTransactionStatus = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  const next = formData.get("status")?.toString() === "pago" ? "pago" : "pendente";
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("transactions").update({ status: next }).eq("id", id);
  afterChange();
};

export const removeAttachment = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  if (!id) return;
  const supabase = await createClient();
  const { data } = await supabase.from("transactions").select("attachment_path").eq("id", id).maybeSingle();
  if (data?.attachment_path) {
    await supabase.storage.from("comprovantes").remove([data.attachment_path]);
    await supabase.from("transactions").update({ attachment_path: null }).eq("id", id);
  }
  afterChange();
  redirect(`/app/lancamentos/${id}`);
};
