import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Cliente com a chave secreta: ignora RLS. Use só em webhooks, jobs e admin. */
export const createAdminClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
