import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading } from "@/app/(auth)/auth-heading";
import { TotpForm } from "@/components/auth/simple-forms";
import { FormSkeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/routes";

export const metadata: Metadata = { title: "Verificação em duas etapas" };

const TotpContent = async ({ searchParams }: Pick<PageProps<"/login/2fa">, "searchParams">) => {
  const params = await searchParams;
  return <TotpForm next={safeNextPath(typeof params.next === "string" ? params.next : undefined)} />;
};

export default function TwoFactorPage({ searchParams }: PageProps<"/login/2fa">) {
  return (
    <>
      <AuthHeading
        title="Verificação em duas etapas"
        description="Abra seu app autenticador (Google Authenticator, Authy ou similar) e digite o código do OrganizeFácil."
      />
      <Suspense fallback={<FormSkeleton />}>
        <TotpContent searchParams={searchParams} />
      </Suspense>
      <form action="/auth/sair" method="post" className="mt-4 text-center">
        <button className="text-sm font-medium text-muted-foreground underline-offset-4 hover:underline">
          Entrar com outra conta
        </button>
      </form>
    </>
  );
}
