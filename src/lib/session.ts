import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAccessState } from "@/lib/subscription";
import { createClient } from "@/lib/supabase/server";

/** Usuário logado + perfil + estado da assinatura, uma vez por requisição. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");

  const [{ data: profile }, { data: subscription }] = await Promise.all([
    supabase.from("profiles").select("full_name, onboarding_done, is_admin").eq("id", claims.sub).maybeSingle(),
    supabase.from("subscriptions").select("status, trial_ends_at, current_period_end").maybeSingle(),
  ]);

  const access = getAccessState(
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
    isAdmin: profile?.is_admin ?? false,
    access,
  };
});
