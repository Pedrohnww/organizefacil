import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/app/(auth)/auth-heading";
import { RecoverForm } from "@/components/auth/simple-forms";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function RecoverPage() {
  return (
    <>
      <AuthHeading
        title="Recuperar senha"
        description="Informe seu e-mail e enviaremos um link para você criar uma nova senha."
      />
      <div className="space-y-5">
        <RecoverForm />
        <p className="text-center text-sm">
          <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
            Voltar para o login
          </Link>
        </p>
      </div>
    </>
  );
}
