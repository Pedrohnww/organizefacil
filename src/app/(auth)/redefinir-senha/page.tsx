import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthHeading } from "@/app/(auth)/auth-heading";
import { ResetPasswordForm } from "@/components/auth/simple-forms";
import { FormSkeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Nova senha" };

// A sessão vem do link de recuperação (via /auth/callback).
const RequireRecoverySession = async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login?erro=link");
  return <ResetPasswordForm />;
};

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading title="Crie uma nova senha" description="Escolha uma senha que você não usa em outros sites." />
      <Suspense fallback={<FormSkeleton />}>
        <RequireRecoverySession />
      </Suspense>
    </>
  );
}
