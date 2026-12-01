import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/app/(auth)/auth-heading";
import { Divider, GoogleButton } from "@/components/auth/google-button";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignupPage() {
  return (
    <>
      <AuthHeading
        title="Crie sua conta"
        description="Toda conta nova começa com 7 dias grátis, sem cartão."
      />
      <div className="space-y-5">
        <GoogleButton next="/app/boas-vindas" label="Criar conta com Google" />
        <Divider />
        <SignupForm submitLabel="Criar conta" />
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
