"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { testimonialSchema } from "@/lib/validation/testimonials";

/** Cria ou edita o depoimento de quem está logado. Sempre volta para a moderação (o banco garante). */
export const saveMyTestimonial = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  const parsed = testimonialSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { name, city, rating, body, lifeChange } = parsed.data;
  const row = { display_name: name, city, rating, body, life_change: lifeChange, consent: true };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: existing } = await supabase.from("testimonials").select("id").eq("user_id", userId).maybeSingle();
  const { error } = existing
    ? await supabase.from("testimonials").update(row).eq("id", existing.id)
    : await supabase.from("testimonials").insert(row);
  if (error) return { error: friendlyDbError(error) };

  revalidatePath("/app/depoimento");
  redirect("/app/depoimento?aviso=enviado");
};

export const deleteMyTestimonial = async () => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");
  await supabase.from("testimonials").delete().eq("user_id", userId);
  revalidatePath("/depoimentos");
  redirect("/app/depoimento?aviso=excluido");
};
