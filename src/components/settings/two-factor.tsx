"use client";

import { Loader2, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { friendlyAuthError } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";

type Enrollment = { factorId: string; qrCode: string; secret: string };

export const TwoFactorSettings = () => {
  const [supabase] = useState(createClient);
  const [loading, setLoading] = useState(true);
  const [activeFactorId, setActiveFactorId] = useState<string | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const refresh = async () => {
    const { data } = await supabase.auth.mfa.listFactors();
    setActiveFactorId(data?.totp?.find((f) => f.status === "verified")?.id ?? null);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    supabase.auth.mfa.listFactors().then(({ data }) => {
      if (!active) return;
      setActiveFactorId(data?.totp?.find((f) => f.status === "verified")?.id ?? null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [supabase]);

  const start = async () => {
    setBusy(true);
    setError("");
    // Remove tentativas anteriores não concluídas antes de criar outra.
    const { data: factors } = await supabase.auth.mfa.listFactors();
    for (const factor of factors?.all ?? []) {
      if (factor.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `App autenticador ${new Date().toISOString().slice(0, 10)}`,
    });
    setBusy(false);
    if (enrollError || !data) return setError(friendlyAuthError(enrollError));
    setEnrollment({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
  };

  const confirm = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!enrollment) return;
    if (!/^\d{6}$/.test(code)) return setError("Digite os 6 números do app autenticador.");
    setBusy(true);
    setError("");
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
      factorId: enrollment.factorId,
      code,
    });
    setBusy(false);
    if (verifyError) return setError(friendlyAuthError(verifyError));
    setEnrollment(null);
    setCode("");
    setSuccess("Verificação em duas etapas ativada. Vamos pedir o código sempre que você entrar.");
    await refresh();
  };

  const disable = async () => {
    if (!activeFactorId) return;
    setBusy(true);
    setError("");
    const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId: activeFactorId });
    setBusy(false);
    if (unenrollError) return setError(friendlyAuthError(unenrollError));
    setSuccess("Verificação em duas etapas desativada.");
    await refresh();
  };

  if (loading) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Carregando…
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      {activeFactorId && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm font-medium text-primary">
            <ShieldCheck className="size-5" aria-hidden /> Ativada com app autenticador
          </p>
          <Button variant="outline" onClick={disable} disabled={busy}>
            Desativar
          </Button>
        </div>
      )}

      {!activeFactorId && !enrollment && (
        <Button onClick={start} disabled={busy}>
          {busy && <Loader2 className="animate-spin" aria-hidden />}
          Ativar verificação em duas etapas
        </Button>
      )}

      {enrollment && (
        <form onSubmit={confirm} className="space-y-4 rounded-xl border p-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Abra o Google Authenticator, Authy ou outro app autenticador.</li>
            <li>Escaneie o QR Code abaixo ou digite a chave manualmente.</li>
            <li>Digite o código de 6 números que aparecer no app.</li>
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={enrollment.qrCode}
            alt="QR Code para configurar o app autenticador"
            className="size-44 rounded-lg bg-white p-2"
          />
          <p className="text-xs text-muted-foreground">
            Chave manual: <code className="break-all rounded bg-muted px-1.5 py-0.5 text-foreground">{enrollment.secret}</code>
          </p>
          <FormField
            name="code"
            label="Código de 6 dígitos"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="max-w-44 text-center tracking-[0.3em] tabular"
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" aria-hidden />}
              Confirmar
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEnrollment(null)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
