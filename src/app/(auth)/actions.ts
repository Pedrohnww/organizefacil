"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { friendlyAuthError } from "@/lib/auth-errors";
import { safeNextPath } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";
import {
  recoverSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  toFieldErrors,
  totpSchema,
  type FieldErrors,
} from "@/lib/validation/auth";

export type FormState = {
  error?: string;
  success?: string;
  fieldErrors?: FieldErrors;
  values?: Record<string, string>;
};

const TERMS_VERSION = "2026-12-01";

const siteUrl = async () => {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
};

const callbackUrl = async (next: string) =>
  `${await siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`;

export const signUpAction = async (_prev: FormState, formData: FormData): Promise<FormState> => {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = signUpSchema.safeParse(raw);
  const values = { fullName: raw.fullName ?? "", email: raw.email ?? "" };
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: await callbackUrl("/app/boas-vindas"),
      data: { full_name: parsed.data.fullName, terms_version: TERMS_VERSION },
    },
  });
  if (error) return { error: friendlyAuthError(error), values };

  // Com confirmação de e-mail ligada, não há sessão até a pessoa clicar no link.
  if (!data.session) {
    redirect(`/verificar-email?email=${encodeURIComponent(parsed.data.email)}`);
  }
  redirect("/app/boas-vindas");
};

export const signInAction = async (_prev: FormState, formData: FormData): Promise<FormState> => {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = signInSchema.safeParse(raw);
  const values = { email: raw.email ?? "" };
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: friendlyAuthError(error), values };

  const next = safeNextPath(raw.next);
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    redirect(`/login/2fa?next=${encodeURIComponent(next)}`);
  }
  redirect(next);
};

export const googleSignInAction = async (formData: FormData) => {
  const next = safeNextPath(formData.get("next")?.toString());
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await callbackUrl(next) },
  });
  if (error || !data.url) redirect("/login?erro=google");
  redirect(data.url);
};

export const recoverPasswordAction = async (
  _prev: FormState,
  formData: FormData,
): Promise<FormState> => {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = recoverSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values: { email: raw.email ?? "" } };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: await callbackUrl("/redefinir-senha"),
  });
  // Resposta igual com ou sem conta, para não revelar quais e-mails estão cadastrados.
  if (error && error.code?.startsWith("over_")) return { error: friendlyAuthError(error) };
  return {
    success: "Se existir uma conta com esse e-mail, você vai receber um link para criar uma nova senha em alguns minutos.",
  };
};

export const resetPasswordAction = async (
  _prev: FormState,
  formData: FormData,
): Promise<FormState> => {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: friendlyAuthError(error) };
  redirect("/app?aviso=senha-alterada");
};

export const verifyTotpAction = async (_prev: FormState, formData: FormData): Promise<FormState> => {
  const parsed = totpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.find((f) => f.status === "verified");
  if (listError || !factor) return { error: "Não encontramos seu app autenticador. Entre novamente." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: parsed.data.code,
  });
  if (error) return { error: friendlyAuthError(error) };
  redirect(safeNextPath(formData.get("next")?.toString()));
};

export const resendVerificationAction = async (
  _prev: FormState,
  formData: FormData,
): Promise<FormState> => {
  const parsed = recoverSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "E-mail inválido. Faça o cadastro novamente." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: await callbackUrl("/app/boas-vindas") },
  });
  if (error) return { error: friendlyAuthError(error) };
  return { success: "Enviamos um novo link. Confira também a caixa de spam." };
};
