"use client";

import { Loader2 } from "lucide-react";
import { addContribution, saveGoal } from "@/app/app/metas/actions";
import { MoneyInput } from "@/components/finance/money-input";
import { ColorPicker } from "@/components/organizers/card-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { useActionForm } from "@/hooks/use-action-form";

const goalColors = ["#059669", "#0ea5e9", "#8b5cf6", "#f59e0b", "#ef4444", "#ec4899", "#0b2545", "#64748b"];

export type GoalFormValues = { id?: string; name: string; target: string; deadline: string; color: string };

export const GoalForm = ({ values }: { values: GoalFormValues }) => {
  const { state, errors, pending, onSubmit } = useActionForm(saveGoal);
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <FormField name="name" label="Nome da meta" placeholder="Ex.: Reserva de emergência, Viagem" defaultValue={values.name} error={errors.name} maxLength={60} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput name="target" label="Quanto quer juntar" defaultValue={values.target} error={errors.target} required />
        <FormField name="deadline" label="Prazo" type="date" defaultValue={values.deadline} error={errors.deadline} hint="Opcional. Com prazo, mostramos quanto guardar por mês." />
      </div>
      <ColorPicker colors={goalColors} defaultValue={values.color} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Salvando…" : values.id ? "Salvar meta" : "Criar meta"}
      </Button>
    </form>
  );
};

export const ContributionForm = ({ goalId, date, suggested }: { goalId: string; date: string; suggested?: string }) => {
  const { state, errors, pending, onSubmit } = useActionForm(addContribution);
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="goalId" value={goalId} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Movimento</legend>
        <div className="inline-flex rounded-xl border bg-card p-1">
          {[
            { value: "aporte", label: "Guardar" },
            { value: "retirada", label: "Retirar" },
          ].map((option) => (
            <label key={option.value} className="cursor-pointer">
              <input type="radio" name="direction" value={option.value} defaultChecked={option.value === "aporte"} className="peer sr-only" />
              <span className="block rounded-lg px-4 py-2 text-sm font-medium peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput name="amount" label="Valor" defaultValue={suggested ?? ""} error={errors.amount} required />
        <FormField name="date" label="Data" type="date" defaultValue={date} error={errors.date} required />
      </div>
      <FormField name="note" label="Observação" placeholder="Opcional" maxLength={120} error={errors.note} />
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Registrando…" : "Registrar"}
      </Button>
    </form>
  );
};
