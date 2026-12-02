import "server-only";
import { createClient } from "@/lib/supabase/server";

export type TestimonialStatus = "pendente" | "aprovado" | "recusado";

export type PublicTestimonial = {
  id: string;
  display_name: string;
  city: string | null;
  rating: number;
  body: string;
  life_change: string | null;
  verified: boolean;
  started_month: string | null;
};

export type Testimonial = PublicTestimonial & {
  rating: number | null;
  consent: boolean;
  status: TestimonialStatus;
  is_seed: boolean;
  user_id: string | null;
  created_at: string;
  approved_at: string | null;
};

// Visitantes sem conta só podem ler estas colunas (ver a migração de depoimentos).
const publicColumns = "id, display_name, city, rating, body, life_change, verified, started_month";
const allColumns = `${publicColumns}, consent, status, is_seed, user_id, created_at, approved_at`;

export const getPublicTestimonials = async (limit = 60): Promise<PublicTestimonial[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select(publicColumns)
    .eq("status", "aprovado")
    .order("approved_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as PublicTestimonial[];
};

export const getMyTestimonial = async (userId: string): Promise<Testimonial | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("testimonials").select(allColumns).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data as Testimonial | null;
};

/** Todos os depoimentos (o RLS só libera para o admin). */
export const getAllTestimonials = async (): Promise<Testimonial[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select(allColumns)
    .order("status")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []) as Testimonial[];
};

export const getTestimonial = async (id: string): Promise<Testimonial | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("testimonials").select(allColumns).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Testimonial | null;
};
