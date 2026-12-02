"use client";

import { Loader2 } from "lucide-react";
import { addDebtPayment, saveDebt } from "@/app/app/dividas/actions";
import { MoneyInput } from "@/components/finance/money-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { SelectField } from "@/components/ui/select";
import { useActionForm } from "@/hooks/use-action-form";

export type DebtFormValues = {
  id?: string;
  name: string;
  creditor: string;
  balance: string;
  rate: string;
  minPayment: string;
  dueDay: string;
};

export const DebtForm = ({ values }: { values: DebtFormValues }) => {
  const { state, errors, pending, onSubmit } = useActionForm(saveDebt);
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="name" label="Nome da dívida" placeholder="Ex.: Empréstimo pessoal" defaultValue={values.name} error={errors.name} maxLength={60} required />
        <FormField name="creditor" label="Com quem" placeholder="Ex.: Banco, loja, parente" defaultValue={values.creditor} error={errors.creditor} maxLength={60} />
      </div>
      <MoneyInput
        name="balance"
        label={values.id ? "Saldo devedor no cadastro" : "Quanto você deve hoje"}
        defaultValue={values.balance}
        error={errors.balance}
        hint={values.id ? "Os pagamentos registrados são descontados deste valor." : undefined}
        required
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField name="rate" label="Juros ao mês (%)" inputMode="decimal" placeholder="0,00" defaultValue={values.rate} error={errors.rate} hint="Veja no contrato. Ex.: 1,99" />
        <MoneyInput name="minPayment" label="Parcela mínima" defaultValue={values.minPayment} error={errors.minPayment} />
        <FormField name="dueDay" label="Dia de vencimento" type="number" min={1} max={31} defaultValue={values.dueDay} error={errors.dueDay} />
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Salvando…" : values.id ? "Salvar dívida" : "Cadastrar dívida"}
      </Button>
    </form>
  );
};

export const DebtPaymentForm = ({
  debtId,
  date,
  amount,
  accounts,
}: {
  debtId: string;
  date: string;
  amount: string;
  accounts: { id: string; name: string }[];
}) => {
  const { state, errors, pending, onSubmit } = useActionForm(addDebtPayment);
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="debtId" value={debtId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput name="amount" label="Valor pago" defaultValue={amount} error={errors.amount} required />
        <FormField name="date" label="Data" type="date" defaultValue={date} error={errors.date} required />
      </div>
      <SelectField name="accountId" label="Lançar a despesa na conta" defaultValue="" error={errors.accountId}>
        <option value="">Não lançar (só registrar aqui)</option>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </SelectField>
      <FormField name="note" label="Observação" placeholder="Opcional" maxLength={120} error={errors.note} />
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Registrando…" : "Registrar pagamento"}
      </Button>
    </form>
  );
};
