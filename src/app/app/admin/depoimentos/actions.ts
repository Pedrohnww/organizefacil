"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { friendlyDbError, type ActionState } from "@/lib/actions/form-state";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { adminTestimonialSchema } from "@/lib/validation/testimonials";

const requireAdmin = async () => {
  const session = await getSession();
  if (!session.isAdmin) notFound();
};

const refresh = () => {
  revalidatePath("/depoimentos");
  revalidatePath("/app/admin/depoimentos", "layout");
};

export const saveTestimonialAdmin = async (_prev: ActionState, formData: FormData): Promise<ActionState> => {
  await requireAdmin();
  const parsed = adminTestimonialSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { name, city, rating, body, lifeChange, consent, verified, status } = parsed.data;
  const row = {
    display_name: name,
    city,
    rating: rating ?? null,
    body,
    life_change: lifeChange,
    consent,
    verified,
    status,
  };

  const id = formData.get("id")?.toString();
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("testimonials").update(row).eq("id", id)
    : await supabase.from("testimonials").insert({ ...row, user_id: null, is_seed: true });
  if (error) return { error: friendlyDbError(error) };

  refresh();
  redirect(`/app/admin/depoimentos?aviso=${status === "aprovado" ? "publicado" : "salvo"}`);
};

/** Aprovar ou recusar direto da lista. */
export const setTestimonialStatus = async (formData: FormData) => {
  await requireAdmin();
  const id = formData.get("id")?.toString();
  const status = formData.get("status")?.toString();
  if (!id || !["aprovado", "recusado", "pendente"].includes(status ?? "")) return;
  const supabase = await createClient();
  const { error } = await supabase.from("testimonials").update({ status }).eq("id", id);
  refresh();
  redirect(`/app/admin/depoimentos?aviso=${error ? "incompleto" : status === "aprovado" ? "publicado" : "salvo"}`);
};

export const deleteTestimonial = async (formData: FormData) => {
  await requireAdmin();
  const id = formData.get("id")?.toString();
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("testimonials").delete().eq("id", id);
  refresh();
  redirect("/app/admin/depoimentos?aviso=excluido");
};
