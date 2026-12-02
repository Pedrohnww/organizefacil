"use client";

import { Loader2 } from "lucide-react";
import { saveCard, payStatement } from "@/app/app/cartoes/actions";
import { MoneyInput } from "@/components/finance/money-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { SelectField } from "@/components/ui/select";
import { useActionForm } from "@/hooks/use-action-form";

const cardColors = ["#8b5cf6", "#0b2545", "#059669", "#0ea5e9", "#f59e0b", "#ef4444", "#ec4899", "#64748b"];

type Option = { id: string; name: string };

export type CardFormValues = {
  id?: string;
  name: string;
  limit: string;
  closingDay: string;
  dueDay: string;
  paymentAccountId: string;
  color: string;
};

export const ColorPicker = ({ colors, defaultValue }: { colors: string[]; defaultValue: string }) => (
  <fieldset>
    <legend className="mb-1.5 text-sm font-medium">Cor</legend>
    <div className="flex flex-wrap gap-2">
      {colors.map((color) => (
        <label key={color} className="cursor-pointer">
          <input type="radio" name="color" value={color} defaultChecked={defaultValue === color} className="peer sr-only" />
          <span
            className="block size-9 rounded-full ring-offset-2 ring-offset-card peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring"
            style={{ background: color }}
          />
          <span className="sr-only">{color}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

export const CardForm = ({ values, accounts }: { values: CardFormValues; accounts: Option[] }) => {
  const { state, errors, pending, onSubmit } = useActionForm(saveCard);
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <FormField name="name" label="Nome do cartão" placeholder="Ex.: Nubank, Inter Gold" defaultValue={values.name} error={errors.name} maxLength={40} required />
      <MoneyInput name="limit" label="Limite" defaultValue={values.limit} error={errors.limit} hint="Opcional. Usado para mostrar quanto do limite está livre." />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          name="closingDay"
          label="Dia de fechamento"
          type="number"
          min={1}
          max={28}
          defaultValue={values.closingDay}
          error={errors.closingDay}
          hint="Compras depois desse dia vão para a próxima fatura."
          required
        />
        <FormField name="dueDay" label="Dia de vencimento" type="number" min={1} max={28} defaultValue={values.dueDay} error={errors.dueDay} required />
      </div>
      <SelectField name="paymentAccountId" label="Conta que paga a fatura" defaultValue={values.paymentAccountId} error={errors.paymentAccountId}>
        <option value="">Escolher na hora de pagar</option>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </SelectField>
      <ColorPicker colors={cardColors} defaultValue={values.color} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Salvando…" : values.id ? "Salvar cartão" : "Criar cartão"}
      </Button>
    </form>
  );
};

export const PayStatementForm = ({
  cardId,
  month,
  amount,
  date,
  accountId,
  accounts,
}: {
  cardId: string;
  month: string;
  amount: string;
  date: string;
  accountId: string;
  accounts: Option[];
}) => {
  const { state, errors, pending, onSubmit } = useActionForm(payStatement);
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="cardId" value={cardId} />
      <input type="hidden" name="month" value={month} />
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput name="amount" label="Valor pago" defaultValue={amount} error={errors.amount} required />
        <FormField name="date" label="Data do pagamento" type="date" defaultValue={date} error={errors.date} required />
      </div>
      <SelectField name="accountId" label="Pago com a conta" defaultValue={accountId} error={errors.accountId} required>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </SelectField>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Registrando…" : "Registrar pagamento"}
      </Button>
    </form>
  );
};
