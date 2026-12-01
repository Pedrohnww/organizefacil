"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, type FormState } from "@/app/(auth)/actions";
import { PasswordField } from "@/components/auth/password-field";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";

export const LoginForm = ({ next }: { next?: string }) => {
  const [state, action] = useActionState<FormState, FormData>(signInAction, {});
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="next" value={next ?? "/app"} />
      <FormField
        name="email"
        label="E-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.values?.email}
        error={errors.email}
        required
      />
      <PasswordField
        name="password"
        label="Senha"
        autoComplete="current-password"
        error={errors.password}
        required
      />
      <div className="flex justify-end">
        <Link href="/recuperar-senha" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Esqueci minha senha
        </Link>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Entrando…">
        Entrar
      </SubmitButton>
    </form>
  );
};
