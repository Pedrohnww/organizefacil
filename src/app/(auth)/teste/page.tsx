import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/app/(auth)/auth-heading";
import { Divider, GoogleButton } from "@/components/auth/google-button";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Teste grátis por 7 dias" };

export default function TrialPage() {
  return (
    <>
      <AuthHeading
        title="Teste grátis por 7 dias"
        description="Acesso completo, sem cartão de crédito. Se não gostar, é só não assinar."
      />
      <div className="space-y-5">
        <GoogleButton next="/app/boas-vindas" label="Começar com Google" />
        <Divider />
        <SignupForm submitLabel="Começar meu teste grátis" />
        <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-primary" aria-hidden />
          Seus dados nunca são apagados ao fim do teste.
        </p>
        <p className="text-center text-sm text-muted-foreground">
          Já tem conta?{" "}
          <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
            Entrar
          </Link>
        </p>
      </div>
    </>
  );
}
