"use client";

import { Loader2 } from "lucide-react";
import { saveServiceSubscription } from "@/app/app/assinaturas-servicos/actions";
import { MoneyInput } from "@/components/finance/money-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { SelectField } from "@/components/ui/select";
import { useActionForm } from "@/hooks/use-action-form";

type Option = { id: string; name: string };
type CategoryGroup = Option & { children: Option[] };

export type ServiceSubscriptionValues = {
  id?: string;
  name: string;
  amount: string;
  cycle: "semanal" | "mensal" | "anual";
  nextCharge: string;
  categoryId: string;
  source: string;
  active: boolean;
};

export const ServiceSubscriptionForm = ({
  values,
  accounts,
  cards,
  categories,
}: {
  values: ServiceSubscriptionValues;
  accounts: Option[];
  cards: Option[];
  categories: CategoryGroup[];
}) => {
  const { state, errors, pending, onSubmit } = useActionForm(saveServiceSubscription);
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <FormField name="name" label="Nome" placeholder="Ex.: Netflix, academia, Spotify" defaultValue={values.name} error={errors.name} maxLength={60} required />
      <div className="grid gap-4 sm:grid-cols-3">
        <MoneyInput name="amount" label="Valor cobrado" defaultValue={values.amount} error={errors.amount} required />
        <SelectField name="cycle" label="Frequência" defaultValue={values.cycle} error={errors.cycle} required>
          <option value="mensal">Mensal</option>
          <option value="anual">Anual</option>
          <option value="semanal">Semanal</option>
        </SelectField>
        <FormField name="nextCharge" label="Próxima cobrança" type="date" defaultValue={values.nextCharge} error={errors.nextCharge} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="source" label="Cobrado em" defaultValue={values.source} error={errors.source}>
          <option value="">Não informar</option>
          {accounts.length > 0 && (
            <optgroup label="Contas">
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </optgroup>
          )}
          {cards.length > 0 && (
            <optgroup label="Cartões de crédito">
              {cards.map((c) => <option key={c.id} value={`card:${c.id}`}>{c.name}</option>)}
            </optgroup>
          )}
        </SelectField>
        <SelectField name="categoryId" label="Categoria" defaultValue={values.categoryId} error={errors.categoryId}>
          <option value="">Sem categoria</option>
          {categories.map((group) =>
            group.children.length > 0 ? (
              <optgroup key={group.id} label={group.name}>
                <option value={group.id}>{group.name} (geral)</option>
                {group.children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}
              </optgroup>
            ) : (
              <option key={group.id} value={group.id}>{group.name}</option>
            ),
          )}
        </SelectField>
      </div>
      {values.id && (
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="active" defaultChecked={values.active} className="size-4 accent-primary" />
          Assinatura ativa
        </label>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Salvando…" : values.id ? "Salvar assinatura" : "Adicionar assinatura"}
      </Button>
    </form>
  );
};
