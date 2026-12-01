"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { friendlyDbError } from "@/lib/actions/form-state";
import { createClient } from "@/lib/supabase/server";
import { categorySchema } from "@/lib/validation/transaction";

const back = (kind: string, aviso: string) => redirect(`/app/configuracoes/categorias?tipo=${kind}&${aviso}`);

export const createCategory = async (formData: FormData) => {
  const parsed = categorySchema.safeParse(Object.fromEntries(formData));
  const kind = formData.get("kind")?.toString() === "receita" ? "receita" : "despesa";
  if (!parsed.success) back(kind, `erro=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Dados inválidos.")}`);
  const data = parsed.data!;

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({
    name: data.name,
    kind: data.kind,
    parent_id: data.parentId ?? null,
    color: data.color,
  });
  if (error) back(kind, `erro=${encodeURIComponent(friendlyDbError(error))}`);
  revalidatePath("/app", "layout");
  back(kind, "aviso=criada");
};

const renameSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1, "Dê um nome para a categoria.").max(40, "Use até 40 caracteres."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const updateCategory = async (formData: FormData) => {
  const kind = formData.get("kind")?.toString() === "receita" ? "receita" : "despesa";
  const parsed = renameSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) back(kind, `erro=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Dados inválidos.")}`);
  const { id, name, color } = parsed.data!;

  const supabase = await createClient();
  const { error } = await supabase.from("categories").update(color ? { name, color } : { name }).eq("id", id);
  if (error) back(kind, `erro=${encodeURIComponent(friendlyDbError(error))}`);
  revalidatePath("/app", "layout");
  back(kind, "aviso=salva");
};

export const setCategoryArchived = async (formData: FormData) => {
  const kind = formData.get("kind")?.toString() === "receita" ? "receita" : "despesa";
  const parsedId = z.uuid().safeParse(formData.get("id")?.toString());
  const archived = formData.get("archived") === "true";
  if (!parsedId.success) return;
  const id = parsedId.data;
  const supabase = await createClient();
  // Arquivar a categoria-mãe arquiva as subcategorias junto.
  await supabase.from("categories").update({ archived }).or(`id.eq.${id},parent_id.eq.${id}`);
  revalidatePath("/app", "layout");
  back(kind, `aviso=${archived ? "arquivada" : "reativada"}`);
};
