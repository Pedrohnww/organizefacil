import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthHeading } from "@/app/(auth)/auth-heading";
import { Divider, GoogleButton } from "@/components/auth/google-button";
import { LoginForm } from "@/components/auth/login-form";
import { Alert } from "@/components/ui/alert";
import { FormSkeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/routes";

export const metadata: Metadata = { title: "Entrar" };

const notices: Record<string, { tone: "error" | "success"; text: string }> = {
  link: { tone: "error", text: "Esse link expirou ou já foi usado. Entre com sua senha ou peça um novo link." },
  google: { tone: "error", text: "Não foi possível entrar com o Google agora. Tente de novo." },
};

const LoginContent = async ({ searchParams }: Pick<PageProps<"/login">, "searchParams">) => {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : undefined);
  const notice = typeof params.erro === "string" ? notices[params.erro] : undefined;
  return (
    <>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      <GoogleButton next={next} />
      <Divider />
      <LoginForm next={next} />
    </>
  );
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <AuthHeading title="Bem-vindo de volta" description="Entre para ver como está o seu mês." />
      <div className="space-y-5">
        <Suspense fallback={<FormSkeleton />}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
        <p className="text-center text-sm text-muted-foreground">
          Ainda não tem conta?{" "}
          <Link href="/teste" className="font-semibold text-primary underline-offset-4 hover:underline">
            Teste grátis por 7 dias
          </Link>
        </p>
      </div>
    </>
  );
}
