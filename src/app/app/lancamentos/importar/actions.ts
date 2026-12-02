"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { friendlyDbError } from "@/lib/actions/form-state";
import { isISODate } from "@/lib/dates";
import { parseStatement, ruleFromDescription, suggestCategory } from "@/lib/importers";
import { createClient } from "@/lib/supabase/server";
import { paymentSource } from "@/lib/validation/organizers";

const MAX_BYTES = 1024 * 1024;

export type PreviewRow = {
  externalId: string;
  date: string;
  description: string;
  /** Valor com sinal como veio no arquivo. */
  amountCents: number;
  categoryId: string | null;
  duplicate: boolean;
};

export type ImportPreview = {
  source: string;
  fileName: string;
  format: "ofx" | "csv";
  /** Cartão em CSV costuma trazer compras positivas: aí invertemos o sinal por padrão. */
  invert: boolean;
  skipped: number;
  rows: PreviewRow[];
};

export type PreviewState = { error?: string; preview?: ImportPreview };

/** Lê o arquivo no servidor e devolve a prévia com categorias sugeridas e duplicados marcados. */
export const previewImport = async (_prev: PreviewState, formData: FormData): Promise<PreviewState> => {
  const sourceText = formData.get("source")?.toString() ?? "";
  const source = paymentSource.safeParse(sourceText);
  if (!source.success || (!source.data.accountId && !source.data.cardId)) return { error: "Escolha a conta ou o cartão do extrato." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Escolha o arquivo do extrato (OFX ou CSV)." };
  if (file.size > MAX_BYTES) return { error: "O arquivo passa de 1 MB. Exporte um período menor." };
  if (!/\.(ofx|csv|txt)$/i.test(file.name)) return { error: "Use um arquivo .ofx ou .csv exportado do seu banco." };

  const buffer = new Uint8Array(await file.arrayBuffer());
  // Bancos brasileiros ainda exportam em Latin-1; se o UTF-8 falhar, tentamos ele.
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    text = new TextDecoder("latin1").decode(buffer);
  }

  const parsed = parseStatement(file.name, text);
  if (parsed.rows.length === 0) {
    return { error: "Não encontramos lançamentos nesse arquivo. Confira se é o extrato em OFX ou CSV com colunas de data, descrição e valor." };
  }

  const supabase = await createClient();
  const { accountId, cardId } = source.data;
  const ids = parsed.rows.map((r) => r.externalId);
  let existingQuery = supabase.from("transactions").select("external_id").in("external_id", ids);
  existingQuery = cardId ? existingQuery.eq("card_id", cardId) : existingQuery.eq("account_id", accountId!);
  const [{ data: existing }, { data: rules }] = await Promise.all([
    existingQuery,
    supabase.from("import_rules").select("pattern, category_id"),
  ]);
  const seen = new Set((existing ?? []).map((row) => row.external_id as string));

  return {
    preview: {
      source: sourceText,
      fileName: file.name.slice(0, 200),
      format: parsed.format,
      invert: Boolean(cardId) && parsed.format === "csv",
      skipped: parsed.skipped,
      rows: parsed.rows.map((row) => ({
        ...row,
        categoryId: suggestCategory(row.description, rules ?? []) ?? null,
        duplicate: seen.has(row.externalId),
      })),
    },
  };
};

const confirmSchema = z.object({
  source: z.string(),
  fileName: z.string().min(1).max(200),
  format: z.enum(["ofx", "csv"]),
  rows: z
    .array(
      z.object({
        externalId: z.string().min(1).max(120),
        date: z.string().refine(isISODate),
        description: z.string().trim().min(1).max(120),
        amountCents: z.number().int().positive().max(99_999_999_99),
        kind: z.enum(["receita", "despesa"]),
        categoryId: z.uuid().nullable(),
      }),
    )
    .min(1, "Selecione ao menos um lançamento.")
    .max(1000),
});

export type ConfirmState = { error?: string };

/** Cria o lote, os lançamentos e aprende as regras de categoria escolhidas. */
export const confirmImport = async (_prev: ConfirmState, formData: FormData): Promise<ConfirmState> => {
  let payload: unknown;
  try {
    payload = JSON.parse(formData.get("payload")?.toString() ?? "");
  } catch {
    return { error: "Não foi possível ler a seleção. Envie o arquivo de novo." };
  }
  const parsed = confirmSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Seleção inválida." };
  const source = paymentSource.safeParse(parsed.data.source);
  if (!source.success || (!source.data.accountId && !source.data.cardId)) return { error: "Conta ou cartão inválido." };
  const { accountId, cardId } = source.data;
  const { fileName, format, rows } = parsed.data;

  const supabase = await createClient();
  const { data: batch, error: batchError } = await supabase
    .from("import_batches")
    .insert({ file_name: fileName, format, account_id: accountId ?? null, card_id: cardId ?? null })
    .select("id")
    .single();
  if (batchError || !batch) return { error: friendlyDbError(batchError) };

  // Duplicados podem ter sido importados em outra aba desde a prévia.
  let existingQuery = supabase.from("transactions").select("external_id").in("external_id", rows.map((r) => r.externalId));
  existingQuery = cardId ? existingQuery.eq("card_id", cardId) : existingQuery.eq("account_id", accountId!);
  const { data: existing } = await existingQuery;
  const seen = new Set((existing ?? []).map((row) => row.external_id as string));
  const fresh = rows.filter((r) => !seen.has(r.externalId));

  if (fresh.length > 0) {
    const { error } = await supabase.from("transactions").insert(
      fresh.map((row) => ({
        kind: row.kind,
        account_id: accountId ?? null,
        card_id: cardId ?? null,
        amount_cents: row.amountCents,
        date: row.date,
        description: row.description,
        category_id: row.categoryId,
        // Compras no cartão ficam pendentes até a fatura ser paga; extrato de conta já aconteceu.
        status: cardId ? "pendente" : "pago",
        external_id: row.externalId,
        import_batch_id: batch.id,
      })),
    );
    if (error) {
      await supabase.from("import_batches").delete().eq("id", batch.id);
      return { error: friendlyDbError(error) };
    }
  }
  await supabase.from("import_batches").update({ created_count: fresh.length }).eq("id", batch.id);

  // Aprende "descrição → categoria" para sugerir na próxima importação.
  const { data: household } = await supabase.rpc("current_household_id");
  const learned = new Map<string, string>();
  for (const row of fresh) {
    const pattern = row.categoryId ? ruleFromDescription(row.description) : null;
    if (pattern && row.categoryId) learned.set(pattern, row.categoryId);
  }
  if (learned.size > 0 && household) {
    await supabase.from("import_rules").upsert(
      [...learned].map(([pattern, category_id]) => ({ household_id: household, pattern, category_id })),
      { onConflict: "household_id,pattern" },
    );
  }

  revalidatePath("/app", "layout");
  const month = fresh[0]?.date.slice(0, 7);
  redirect(`/app/lancamentos?${month ? `mes=${month}&` : ""}aviso=importado&qtd=${fresh.length}`);
};

/** Desfaz uma importação inteira (apaga os lançamentos do lote). */
export const undoImport = async (formData: FormData) => {
  const id = formData.get("id")?.toString();
  if (!id || !z.uuid().safeParse(id).success) return;
  const supabase = await createClient();
  await supabase.from("transactions").delete().eq("import_batch_id", id);
  await supabase.from("import_batches").delete().eq("id", id);
  revalidatePath("/app", "layout");
  redirect("/app/lancamentos/importar?aviso=desfeito");
};
