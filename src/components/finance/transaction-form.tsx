"use client";

import { ArrowLeftRight, Loader2, Minus, Paperclip, Plus } from "lucide-react";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { saveTransaction } from "@/app/app/lancamentos/actions";
import { MoneyInput } from "@/components/finance/money-input";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/actions/form-state";
import type { RepeatMode, TransactionKind } from "@/lib/transactions";
import { cn } from "@/lib/utils";

type Option = { id: string; name: string };
type CategoryGroup = Option & { kind: "receita" | "despesa"; children: Option[] };

export type TransactionFormValues = {
  id?: string;
  kind: TransactionKind;
  amount: string;
  date: string;
  description: string;
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  paid: boolean;
  notes?: string;
  tags?: string;
  installmentLabel?: string;
};

const kinds: { value: TransactionKind; label: string; icon: typeof Plus; active: string }[] = [
  { value: "despesa", label: "Despesa", icon: Minus, active: "bg-destructive-soft text-expense border-expense/40" },
  { value: "receita", label: "Receita", icon: Plus, active: "bg-primary-soft text-income border-income/40" },
  { value: "transferencia", label: "Transferência", icon: ArrowLeftRight, active: "bg-muted text-foreground border-foreground/30" },
];

export const TransactionForm = ({
  values,
  accounts,
  cards = [],
  categories,
  tagSuggestions,
}: {
  values: TransactionFormValues;
  accounts: Option[];
  cards?: Option[];
  categories: CategoryGroup[];
  tagSuggestions: string[];
}) => {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveTransaction, {});
  const [kind, setKind] = useState<TransactionKind>(values.kind);
  const [repeat, setRepeat] = useState<RepeatMode>("nao");
  const [source, setSource] = useState(values.accountId);
  const onCard = kind !== "transferencia" && source.startsWith("card:");
  const errors = state.fieldErrors ?? {};
  const isEdit = Boolean(values.id);
  const groups = categories.filter((group) => group.kind === kind);

  // Envio manual para o React não limpar o formulário quando há erro de validação.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate aria-busy={pending}>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Tipo</legend>
        <div className="grid grid-cols-3 gap-2">
          {kinds.map(({ value, label, icon: Icon, active }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                kind === value ? active : "border-input bg-card text-muted-foreground hover:bg-muted",
              )}
            >
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
                className="sr-only"
              />
              <Icon className="size-4" aria-hidden />
              <span className="truncate">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput
          name="amount"
          label={repeat === "parcelado" ? "Valor total da compra" : "Valor"}
          defaultValue={values.amount}
          error={errors.amount}
          required
        />
        <FormField name="date" label="Data" type="date" defaultValue={values.date} error={errors.date} required />
      </div>

      <FormField
        name="description"
        label="Descrição"
        placeholder={kind === "receita" ? "Ex.: Salário de dezembro" : "Ex.: Mercado da semana"}
        defaultValue={values.description}
        error={errors.description}
        maxLength={120}
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="accountId"
          label={kind === "transferencia" ? "Sai da conta" : cards.length > 0 ? "Conta ou cartão" : "Conta"}
          value={kind === "transferencia" && source.startsWith("card:") ? (accounts[0]?.id ?? "") : source}
          onChange={(event) => setSource(event.target.value)}
          error={errors.accountId}
          required
        >
          {kind !== "transferencia" && cards.length > 0 ? (
            <>
              <optgroup label="Contas">
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Cartões de crédito">
                {cards.map((card) => (
                  <option key={card.id} value={`card:${card.id}`}>
                    {card.name}
                  </option>
                ))}
              </optgroup>
            </>
          ) : (
            accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))
          )}
        </SelectField>

        {kind === "transferencia" ? (
          <SelectField name="toAccountId" label="Vai para a conta" defaultValue={values.toAccountId ?? ""} error={errors.toAccountId}>
            <option value="">Escolha</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </SelectField>
        ) : (
          <SelectField
            key={kind}
            name="categoryId"
            label="Categoria"
            defaultValue={values.kind === kind ? (values.categoryId ?? "") : ""}
            error={errors.categoryId}
          >
            <option value="">Sem categoria</option>
            {groups.map((group) =>
              group.children.length > 0 ? (
                <optgroup key={group.id} label={group.name}>
                  <option value={group.id}>{group.name} (geral)</option>
                  {group.children.map((child) => (
                    <option key={child.id} value={child.id}>
                      {child.name}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ),
            )}
          </SelectField>
        )}
      </div>

      {onCard ? (
        <p className="rounded-xl bg-muted px-3.5 py-2.5 text-sm text-muted-foreground">
          {kind === "despesa"
            ? "Compra no cartão: entra na fatura conforme o dia de fechamento e fica paga quando você pagar a fatura."
            : "Estorno no cartão: abate o valor da fatura."}
        </p>
      ) : (
        <label className="flex items-center gap-2.5 text-sm font-medium">
          <input type="checkbox" name="paid" defaultChecked={values.paid} className="size-4 accent-[var(--primary)]" />
          {kind === "receita" ? "Já recebi" : kind === "despesa" ? "Já paguei" : "Já foi feita"}
        </label>
      )}

      {!isEdit && kind !== "transferencia" && (
        <fieldset className="space-y-3 rounded-xl border p-4">
          <legend className="px-1 text-sm font-medium">Repetir</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["nao", "Não repetir"],
                ["parcelado", "Parcelado"],
                ["recorrente", "Fixo / recorrente"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  "cursor-pointer rounded-lg border px-3 py-1.5 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                  repeat === value ? "border-primary bg-primary-soft font-semibold text-primary-soft-foreground" : "border-input hover:bg-muted",
                )}
              >
                <input
                  type="radio"
                  name="repeat"
                  value={value}
                  checked={repeat === value}
                  onChange={() => setRepeat(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
          {repeat === "parcelado" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                name="count"
                label="Número de parcelas"
                type="number"
                min={2}
                max={72}
                defaultValue={2}
                error={errors.count}
                hint="O valor total é dividido igualmente, mês a mês."
              />
            </div>
          )}
          {repeat === "recorrente" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField name="frequency" label="Frequência" defaultValue="mensal">
                <option value="mensal">Todo mês</option>
                <option value="semanal">Toda semana</option>
                <option value="anual">Todo ano</option>
              </SelectField>
              <FormField
                name="count"
                label="Quantas vezes"
                type="number"
                min={1}
                max={60}
                defaultValue={12}
                error={errors.count}
                hint="Os próximos ficam como pendentes."
              />
            </div>
          )}
        </fieldset>
      )}
      {values.installmentLabel && (
        <p className="text-sm text-muted-foreground">
          {values.installmentLabel}. A alteração vale só para este lançamento.
        </p>
      )}

      <div className="space-y-1.5">
        <FormField
          name="tags"
          label="Tags (opcional)"
          placeholder="Ex.: viagem, trabalho"
          defaultValue={values.tags}
          list="tag-suggestions"
          hint="Separe por vírgula."
          error={errors.tags}
        />
        <datalist id="tag-suggestions">
          {tagSuggestions.map((tag) => (
            <option key={tag} value={tag} />
          ))}
        </datalist>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Observações (opcional)</Label>
        <Textarea id="notes" name="notes" defaultValue={values.notes} maxLength={1000} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="attachment" className="flex items-center gap-1.5">
          <Paperclip className="size-4" aria-hidden /> Comprovante (opcional)
        </Label>
        <input
          id="attachment"
          name="attachment"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
          aria-describedby={errors.attachment ? "attachment-error" : "attachment-hint"}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-semibold file:text-foreground"
        />
        {errors.attachment ? (
          <p id="attachment-error" className="text-xs font-medium text-destructive">
            {errors.attachment}
          </p>
        ) : (
          <p id="attachment-hint" className="text-xs text-muted-foreground">
            Foto ou PDF de até 4 MB.
          </p>
        )}
      </div>

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {pending ? "Salvando…" : isEdit ? "Salvar alterações" : "Salvar lançamento"}
      </Button>
    </form>
  );
};
