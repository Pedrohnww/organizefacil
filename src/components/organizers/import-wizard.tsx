"use client";

import { FileUp, Loader2 } from "lucide-react";
import { startTransition, useActionState, useMemo, useState, type FormEvent } from "react";
import { confirmImport, previewImport, type ImportPreview } from "@/app/app/lancamentos/importar/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectField } from "@/components/ui/select";
import { formatCents, formatISODate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Option = { id: string; name: string };
type CategoryGroup = Option & { kind: string; children: Option[] };

const CategoryOptions = ({ groups }: { groups: CategoryGroup[] }) => (
  <>
    <option value="">Sem categoria</option>
    {groups.map((group) =>
      group.children.length > 0 ? (
        <optgroup key={group.id} label={group.name}>
          <option value={group.id}>{group.name} (geral)</option>
          {group.children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}
        </optgroup>
      ) : (
        <option key={group.id} value={group.id}>{group.name}</option>
      ),
    )}
  </>
);

const Review = ({ preview, categories, onReset }: { preview: ImportPreview; categories: CategoryGroup[]; onReset: () => void }) => {
  const [invert, setInvert] = useState(preview.invert);
  const [selected, setSelected] = useState(() => new Set(preview.rows.filter((r) => !r.duplicate).map((r) => r.externalId)));
  const [chosen, setChosen] = useState<Record<string, string>>(() =>
    Object.fromEntries(preview.rows.map((r) => [r.externalId, r.categoryId ?? ""])),
  );
  const [state, dispatch, pending] = useActionState(confirmImport, {});

  const categoryKind = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of categories) {
      map.set(g.id, g.kind);
      for (const c of g.children) map.set(c.id, g.kind);
    }
    return map;
  }, [categories]);

  const rows = preview.rows.map((row) => {
    const signed = invert ? -row.amountCents : row.amountCents;
    return { ...row, kind: (signed < 0 ? "despesa" : "receita") as "despesa" | "receita", value: Math.abs(signed) };
  });
  const picked = rows.filter((r) => selected.has(r.externalId) && r.value > 0);
  const expense = picked.filter((r) => r.kind === "despesa").reduce((s, r) => s + r.value, 0);
  const income = picked.filter((r) => r.kind === "receita").reduce((s, r) => s + r.value, 0);
  const duplicates = rows.filter((r) => r.duplicate).length;
  const groupsFor = (kind: string) => categories.filter((c) => c.kind === kind);

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = {
      source: preview.source,
      fileName: preview.fileName,
      format: preview.format,
      rows: picked.map((r) => {
        const categoryId = chosen[r.externalId] || null;
        return {
          externalId: r.externalId,
          date: r.date,
          description: r.description,
          amountCents: r.value,
          kind: r.kind,
          // Categoria de receita não vale para despesa (e vice-versa) se o sinal foi invertido.
          categoryId: categoryId && categoryKind.get(categoryId) === r.kind ? categoryId : null,
        };
      }),
    };
    const formData = new FormData();
    formData.set("payload", JSON.stringify(payload));
    startTransition(() => dispatch(formData));
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{preview.fileName}</span> · {rows.length} lançamentos
          {duplicates > 0 && ` · ${duplicates} já importados (desmarcados)`}
          {preview.skipped > 0 && ` · ${preview.skipped} linhas ignoradas`}
        </p>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} className="size-4 accent-primary" />
          Inverter sinais (use se as compras aparecerem como receita)
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="w-10 px-3 py-2">
                <span className="sr-only">Importar</span>
                <input
                  type="checkbox"
                  aria-label="Marcar todos"
                  className="size-4 accent-primary"
                  checked={picked.length === rows.filter((r) => r.value > 0).length}
                  onChange={(e) => setSelected(e.target.checked ? new Set(rows.filter((r) => r.value > 0).map((r) => r.externalId)) : new Set())}
                />
              </th>
              <th scope="col" className="px-3 py-2">Data</th>
              <th scope="col" className="px-3 py-2">Descrição</th>
              <th scope="col" className="px-3 py-2 text-right">Valor</th>
              <th scope="col" className="px-3 py-2">Categoria</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => {
              const checked = selected.has(row.externalId);
              return (
                <tr key={row.externalId} className={cn(!checked && "opacity-55")}>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={row.value === 0}
                      onChange={() => toggle(row.externalId)}
                      aria-label={`Importar ${row.description}`}
                      className="size-4 accent-primary"
                    />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 tabular">{formatISODate(row.date)}</td>
                  <td className="px-3 py-2">
                    {row.description}
                    {row.duplicate && <span className="ml-2 rounded bg-warning-soft px-1.5 py-0.5 text-xs font-medium text-warning">já importado</span>}
                  </td>
                  <td className={cn("whitespace-nowrap px-3 py-2 text-right font-semibold tabular", row.kind === "receita" ? "text-income" : "text-expense")}>
                    {row.kind === "receita" ? "+ " : "− "}
                    {formatCents(row.value)}
                  </td>
                  <td className="px-3 py-2">
                    <Select
                      aria-label={`Categoria de ${row.description}`}
                      className="h-9 min-w-40"
                      value={categoryKind.get(chosen[row.externalId]) === row.kind ? chosen[row.externalId] : ""}
                      onChange={(e) => setChosen((c) => ({ ...c, [row.externalId]: e.target.value }))}
                    >
                      <CategoryOptions groups={groupsFor(row.kind)} />
                    </Select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          {picked.length} selecionados · <span className="text-expense">− {formatCents(expense)}</span> ·{" "}
          <span className="text-income">+ {formatCents(income)}</span>
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onReset}>Trocar arquivo</Button>
          <Button type="submit" disabled={pending || picked.length === 0}>
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            {pending ? "Importando…" : `Importar ${picked.length}`}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        As categorias que você escolher viram regras: na próxima importação, descrições parecidas já vêm categorizadas.
      </p>
    </form>
  );
};

export const ImportWizard = ({
  accounts,
  cards,
  categories,
  defaultSource,
}: {
  accounts: Option[];
  cards: Option[];
  categories: CategoryGroup[];
  defaultSource: string;
}) => {
  const [state, dispatch, pending] = useActionState(previewImport, {});
  const [dismissed, setDismissed] = useState<ImportPreview | null>(null);
  const preview = state.preview && state.preview !== dismissed ? state.preview : null;

  if (preview) return <Review key={preview.fileName + preview.rows.length} preview={preview} categories={categories} onReset={() => setDismissed(preview)} />;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <SelectField name="source" label="De qual conta ou cartão é o extrato?" defaultValue={defaultSource} required>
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
      <div className="space-y-1.5">
        <Label htmlFor="file">Arquivo do extrato</Label>
        <input
          id="file"
          name="file"
          type="file"
          accept=".ofx,.csv,.txt,text/csv,application/x-ofx"
          required
          aria-describedby="file-hint"
          className="block w-full rounded-xl border border-input bg-card p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium"
        />
        <p id="file-hint" className="text-xs text-muted-foreground">
          OFX ou CSV de até 1 MB, exportado no app ou site do banco. Nada é salvo antes de você revisar.
        </p>
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <FileUp aria-hidden />}
        {pending ? "Lendo arquivo…" : "Ver prévia"}
      </Button>
    </form>
  );
};
