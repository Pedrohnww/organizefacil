"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

const extendSchema = z.object({
  id: z.uuid(),
  days: z.coerce.number().int().min(1).max(60),
});

/** Suporte: mais dias de teste para quem ainda não assina. */
export const extendTrial = async (formData: FormData) => {
  const session = await getSession();
  if (!session.isAdmin) notFound();
  const parsed = extendSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) notFound();
  const { id, days } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_extend_trial", { p_user: id, p_days: days });
  revalidatePath("/app/admin", "layout");
  redirect(`/app/admin/usuarios/${id}?aviso=${error ? "erro" : "estendido"}`);
};
