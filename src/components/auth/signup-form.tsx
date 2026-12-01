"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpAction, type FormState } from "@/app/(auth)/actions";
import { PasswordField } from "@/components/auth/password-field";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";

export const SignupForm = ({ submitLabel }: { submitLabel: string }) => {
  const [state, action] = useActionState<FormState, FormData>(signUpAction, {});
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <FormField
        name="fullName"
        label="Seu nome"
        autoComplete="name"
        defaultValue={state.values?.fullName}
        error={errors.fullName}
        required
      />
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
        autoComplete="new-password"
        hint="Mínimo de 8 caracteres, com letras e números."
        error={errors.password}
        required
      />
      <div className="space-y-1">
        <label className="flex items-start gap-2.5 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="acceptTerms"
            className="mt-0.5 size-4 rounded accent-[var(--primary)]"
            aria-invalid={Boolean(errors.acceptTerms)}
            aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined}
            required
          />
          <span>
            Li e aceito os{" "}
            <Link href="/termos" className="font-medium text-primary underline-offset-4 hover:underline">
              Termos de uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" className="font-medium text-primary underline-offset-4 hover:underline">
              Política de privacidade
            </Link>
            .
          </span>
        </label>
        {errors.acceptTerms && (
          <p id="acceptTerms-error" className="text-xs font-medium text-destructive">
            {errors.acceptTerms}
          </p>
        )}
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Criando sua conta…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
};
