"use client";

import { useState, type ComponentProps } from "react";
import { FormField } from "@/components/ui/form-field";

/** Converte o que é digitado em "1.234,56" (centavos a partir dos dígitos, sem float). */
export const maskBRL = (raw: string): string => {
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
  if (!digits) return "";
  const padded = digits.padStart(3, "0");
  const reais = padded.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${reais},${padded.slice(-2)}`;
};

type MoneyInputProps = Omit<ComponentProps<typeof FormField>, "value" | "onChange" | "defaultValue"> & {
  defaultValue?: string;
};

export const MoneyInput = ({ defaultValue = "", ...props }: MoneyInputProps) => {
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-[2.15rem] text-sm text-muted-foreground" aria-hidden>
        R$
      </span>
      <FormField
        {...props}
        inputMode="numeric"
        autoComplete="off"
        placeholder="0,00"
        value={value}
        onChange={(event) => setValue(maskBRL(event.target.value))}
        className="pl-10 text-lg font-semibold tabular"
      />
    </div>
  );
};
