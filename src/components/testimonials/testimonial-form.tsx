"use client";

import { Loader2, Star } from "lucide-react";
import { useState } from "react";
import { saveMyTestimonial } from "@/app/app/depoimento/actions";
import { saveTestimonialAdmin } from "@/app/app/admin/depoimentos/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useActionForm } from "@/hooks/use-action-form";
import { cn } from "@/lib/utils";

export type TestimonialFormValues = {
  id?: string;
  name: string;
  city: string;
  rating: number | null;
  body: string;
  lifeChange: string;
  consent: boolean;
  verified?: boolean;
  status?: "pendente" | "aprovado" | "recusado";
};

const RatingInput = ({ defaultValue, error }: { defaultValue: number | null; error?: string }) => {
  const [value, setValue] = useState(defaultValue ?? 0);
  return (
    <fieldset aria-describedby={error ? "rating-error" : undefined}>
      <legend className="mb-1.5 text-sm font-medium">Nota para o OrganizeFácil</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input
              type="radio"
              name="rating"
              value={n}
              defaultChecked={defaultValue === n}
              onChange={() => setValue(n)}
              className="peer sr-only"
            />
            <span className="sr-only">{n === 1 ? "1 estrela" : `${n} estrelas`}</span>
            <Star
              className={cn(
                "size-8 rounded-md p-0.5 text-amber-600 peer-focus-visible:outline-2 peer-focus-visible:outline-ring dark:text-amber-400",
                n <= value ? "fill-current" : "fill-none",
              )}
              aria-hidden
            />
          </label>
        ))}
      </div>
      {error && <p id="rating-error" className="mt-1 text-xs font-medium text-destructive">{error}</p>}
    </fieldset>
  );
};

const TextArea = ({ name, label, hint, error, defaultValue, maxLength, rows }: {
  name: string; label: string; hint?: string; error?: string; defaultValue: string; maxLength: number; rows: number;
}) => (
  <div className="space-y-1.5">
    <Label htmlFor={name}>{label}</Label>
    <Textarea
      id={name}
      name={name}
      rows={rows}
      maxLength={maxLength}
      defaultValue={defaultValue}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
    />
    {hint && !error && <p id={`${name}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    {error && <p id={`${name}-error`} className="text-xs font-medium text-destructive">{error}</p>}
  </div>
);

const Checkbox = ({ name, label, defaultChecked, error }: { name: string; label: string; defaultChecked: boolean; error?: string }) => (
  <div className="space-y-1">
    <label className="flex items-start gap-2.5 text-sm">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 accent-[var(--primary)]"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
      />
      <span>{label}</span>
    </label>
    {error && <p id={`${name}-error`} className="text-xs font-medium text-destructive">{error}</p>}
  </div>
);

/** Formulário do depoimento. `admin` mostra os campos de moderação. */
export const TestimonialForm = ({ values, admin = false }: { values: TestimonialFormValues; admin?: boolean }) => {
  const { state, errors, pending, onSubmit } = useActionForm(admin ? saveTestimonialAdmin : saveMyTestimonial);
  const isPlaceholder = values.body.startsWith("[DEPOIMENTO REAL");
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {state.success && <Alert tone="success">{state.success}</Alert>}
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="name" label={admin ? "Nome que aparece" : "Seu nome como vai aparecer"} defaultValue={values.name} error={errors.name} maxLength={60} required hint={admin ? undefined : "Pode ser só o primeiro nome."} />
        <FormField name="city" label="Cidade" defaultValue={values.city} error={errors.city} maxLength={60} hint="Opcional." />
      </div>
      <RatingInput defaultValue={values.rating} error={errors.rating} />
      <TextArea
        name="body"
        label={admin ? "Depoimento (palavras da pessoa)" : "Seu depoimento"}
        hint={admin && isPlaceholder ? "Apague o texto provisório e cole aqui exatamente o que a pessoa escreveu." : "Até 800 caracteres."}
        defaultValue={values.body}
        error={errors.body}
        maxLength={800}
        rows={5}
      />
      <TextArea
        name="lifeChange"
        label="O que mudou na sua vida financeira?"
        hint="Opcional. Até 400 caracteres."
        defaultValue={values.lifeChange}
        error={errors.lifeChange}
        maxLength={400}
        rows={3}
      />
      <Checkbox
        name="consent"
        label={admin ? "A pessoa autorizou mostrar este depoimento publicamente." : "Autorizo o OrganizeFácil a mostrar meu depoimento, com meu nome e cidade, na página pública de depoimentos."}
        defaultChecked={values.consent}
        error={errors.consent}
      />
      {admin && (
        <>
          <Checkbox name="verified" label="Mostrar o selo “Usuário verificado” (a pessoa usa o app)." defaultChecked={values.verified ?? false} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Situação</legend>
            <div className="inline-flex flex-wrap rounded-xl border bg-card p-1">
              {[
                { value: "pendente", label: "Pendente" },
                { value: "aprovado", label: "Publicado" },
                { value: "recusado", label: "Recusado" },
              ].map((option) => (
                <label key={option.value} className="cursor-pointer">
                  <input type="radio" name="status" value={option.value} defaultChecked={(values.status ?? "pendente") === option.value} className="peer sr-only" />
                  <span className="block rounded-lg px-4 py-2 text-sm font-medium peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Salvando…" : admin ? "Salvar" : values.id ? "Enviar alterações" : "Enviar depoimento"}
      </Button>
    </form>
  );
};
