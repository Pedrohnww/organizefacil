"use client";

import { Loader2 } from "lucide-react";
import { saveBudget } from "@/app/app/orcamento/actions";
import { MoneyInput } from "@/components/finance/money-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { SelectField } from "@/components/ui/select";
import { useActionForm } from "@/hooks/use-action-form";

type Option = { id: string; name: string };

/** Novo limite (com escolha da categoria) ou edição de um limite existente (categoria fixa). */
export const BudgetForm = ({
  month,
  categories,
  fixedCategory,
  amount = "",
  alertPercent = 80,
  compact = false,
}: {
  month: string;
  categories?: Option[];
  fixedCategory?: Option;
  amount?: string;
  alertPercent?: number;
  compact?: boolean;
}) => {
  const { state, errors, pending, onSubmit } = useActionForm(saveBudget);
  const idPrefix = fixedCategory ? `b-${fixedCategory.id}-` : "b-novo-";
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <input type="hidden" name="month" value={month} />
      {fixedCategory ? (
        <input type="hidden" name="categoryId" value={fixedCategory.id} />
      ) : (
        <SelectField id={`${idPrefix}category`} name="categoryId" label="Categoria" defaultValue="" error={errors.categoryId} required>
          <option value="" disabled>
            Escolha
          </option>
          {categories?.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
      )}
      <div className={compact ? "grid grid-cols-[1fr_7rem] gap-3" : "grid gap-4 sm:grid-cols-2"}>
        <MoneyInput id={`${idPrefix}amount`} name="amount" label="Limite no mês" defaultValue={amount} error={errors.amount} required />
        <FormField
          id={`${idPrefix}alert`}
          name="alertPercent"
          label="Avisar em (%)"
          type="number"
          min={1}
          max={100}
          defaultValue={alertPercent}
          error={errors.alertPercent}
        />
      </div>
      <Button type="submit" size={compact ? "sm" : "default"} disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Salvando…" : fixedCategory ? "Salvar limite" : "Adicionar ao orçamento"}
      </Button>
    </form>
  );
};
