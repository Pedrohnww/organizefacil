"use client";

import { Loader2 } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import { saveAccount } from "@/app/app/contas/actions";
import { MoneyInput } from "@/components/finance/money-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { SelectField } from "@/components/ui/select";
import type { ActionState } from "@/lib/actions/form-state";

export const accountColors = ["#059669", "#0b2545", "#0ea5e9", "#8b5cf6", "#f59e0b", "#ef4444", "#ec4899", "#64748b"];

export type AccountFormValues = {
  id?: string;
  name: string;
  type: string;
  initialBalance: string;
  initialNegative?: boolean;
  color: string;
  includeInTotal: boolean;
};

export const AccountForm = ({ values }: { values: AccountFormValues }) => {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveAccount, {});
  const errors = state.fieldErrors ?? {};

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <FormField name="name" label="Nome" placeholder="Ex.: Nubank, Carteira, Tesouro" defaultValue={values.name} error={errors.name} maxLength={60} required />
      <SelectField name="type" label="Tipo" defaultValue={values.type} error={errors.type}>
        <option value="corrente">Conta corrente</option>
        <option value="poupanca">Poupança</option>
        <option value="dinheiro">Dinheiro</option>
        <option value="investimento">Investimentos</option>
        <option value="outro">Outra</option>
      </SelectField>
      <MoneyInput
        name="initialBalance"
        label="Saldo inicial"
        defaultValue={values.initialBalance}
        hint="Quanto havia na conta antes do primeiro lançamento no OrganizeFácil."
        error={errors.initialBalance}
      />
      <label className="-mt-2 flex items-center gap-2.5 text-sm text-muted-foreground">
        <input type="checkbox" name="initialNegative" defaultChecked={values.initialNegative} className="size-4 accent-[var(--primary)]" />
        O saldo inicial é negativo (cheque especial)
      </label>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Cor</legend>
        <div className="flex flex-wrap gap-2">
          {accountColors.map((color) => (
            <label key={color} className="cursor-pointer">
              <input type="radio" name="color" value={color} defaultChecked={values.color === color} className="peer sr-only" />
              <span
                className="block size-9 rounded-full ring-offset-2 ring-offset-card peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring"
                style={{ background: color }}
              />
              <span className="sr-only">{color}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2.5 text-sm font-medium">
        <input type="checkbox" name="includeInTotal" defaultChecked={values.includeInTotal} className="size-4 accent-[var(--primary)]" />
        Somar no saldo total do painel
      </label>
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Salvando…" : values.id ? "Salvar conta" : "Criar conta"}
      </Button>
    </form>
  );
};
