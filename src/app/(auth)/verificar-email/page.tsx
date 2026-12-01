import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthHeading } from "@/app/(auth)/auth-heading";
import { ResendVerificationForm } from "@/components/auth/simple-forms";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Confirme seu e-mail" };

const VerifyContent = async ({ searchParams }: Pick<PageProps<"/verificar-email">, "searchParams">) => {
  const params = await searchParams;
  const email = typeof params.email === "string" ? params.email : "";
  return (
    <>
      <p className="text-muted-foreground">
        Enviamos um link de confirmação para <strong className="text-foreground">{email || "seu e-mail"}</strong>.
        Clique nele para ativar sua conta e começar o teste grátis.
      </p>
      {email && <ResendVerificationForm email={email} />}
    </>
  );
};

export default function VerifyEmailPage({ searchParams }: PageProps<"/verificar-email">) {
  return (
    <>
      <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
        <MailCheck className="size-7" aria-hidden />
      </div>
      <AuthHeading title="Confirme seu e-mail" />
      <div className="space-y-4">
        <Suspense fallback={<Skeleton className="h-24 w-full" />}>
          <VerifyContent searchParams={searchParams} />
        </Suspense>
        <p className="text-center text-sm text-muted-foreground">
          E-mail errado?{" "}
          <Link href="/teste" className="font-semibold text-primary underline-offset-4 hover:underline">
            Cadastrar de novo
          </Link>
        </p>
      </div>
    </>
  );
}
