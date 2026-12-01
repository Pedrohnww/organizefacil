"use client";

import { useActionState } from "react";
import {
  recoverPasswordAction,
  resendVerificationAction,
  resetPasswordAction,
  verifyTotpAction,
  type FormState,
} from "@/app/(auth)/actions";
import { PasswordField } from "@/components/auth/password-field";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";

export const RecoverForm = () => {
  const [state, action] = useActionState<FormState, FormData>(recoverPasswordAction, {});
  if (state.success) return <Alert tone="success">{state.success}</Alert>;
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <FormField
        name="email"
        label="E-mail da sua conta"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <SubmitButton className="w-full" size="lg" pendingText="Enviando…">
        Enviar link de recuperação
      </SubmitButton>
    </form>
  );
};

export const ResetPasswordForm = () => {
  const [state, action] = useActionState<FormState, FormData>(resetPasswordAction, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <PasswordField
        name="password"
        label="Nova senha"
        autoComplete="new-password"
        hint="Mínimo de 8 caracteres, com letras e números."
        error={errors.password}
        required
      />
      <PasswordField
        name="confirmPassword"
        label="Repita a nova senha"
        autoComplete="new-password"
        error={errors.confirmPassword}
        required
      />
      <SubmitButton className="w-full" size="lg" pendingText="Salvando…">
        Salvar nova senha
      </SubmitButton>
    </form>
  );
};

export const TotpForm = ({ next }: { next?: string }) => {
  const [state, action] = useActionState<FormState, FormData>(verifyTotpAction, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="next" value={next ?? "/app"} />
      <FormField
        name="code"
        label="Código de 6 dígitos"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        pattern="\d{6}"
        className="text-center text-lg tracking-[0.4em] tabular"
        error={state.fieldErrors?.code}
        autoFocus
        required
      />
      <SubmitButton className="w-full" size="lg" pendingText="Verificando…">
        Verificar e entrar
      </SubmitButton>
    </form>
  );
};

export const ResendVerificationForm = ({ email }: { email: string }) => {
  const [state, action] = useActionState<FormState, FormData>(resendVerificationAction, {});
  return (
    <form action={action} className="space-y-3">
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {state.success && <Alert tone="success">{state.success}</Alert>}
      <input type="hidden" name="email" value={email} />
      <SubmitButton variant="outline" className="w-full" pendingText="Reenviando…">
        Reenviar e-mail de confirmação
      </SubmitButton>
    </form>
  );
};
