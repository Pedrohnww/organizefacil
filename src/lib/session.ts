import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ADMIN_ACCESS, getAccessState } from "@/lib/subscription";
import { createClient } from "@/lib/supabase/server";

/** Usuário logado + perfil + estado da assinatura, uma vez por requisição. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");

  const [{ data: profile }, { data: subscription }] = await Promise.all([
    supabase.from("profiles").select("full_name, onboarding_done, is_admin").eq("id", claims.sub).maybeSingle(),
    supabase.from("subscriptions").select("status, trial_ends_at, current_period_end").eq("user_id", claims.sub).maybeSingle(),
  ]);

  const isAdmin = profile?.is_admin ?? false;
  // Admin sempre tem acesso completo, com ou sem assinatura própria (igual ao can_write() do banco).
  const access = isAdmin ? ADMIN_ACCESS : getAccessState(
    subscription
      ? {
          status: subscription.status,
          trialEndsAt: subscription.trial_ends_at,
          currentPeriodEnd: subscription.current_period_end,
        }
      : null,
  );

  return {
    userId: claims.sub,
    email: String(claims.email ?? ""),
    name: profile?.full_name ?? "",
    onboardingDone: profile?.onboarding_done ?? false,
    isAdmin,
    access,
  };
});
