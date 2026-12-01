import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Select = ({ className, ...props }: ComponentProps<"select">) => (
  <div className="relative">
    <select
      className={cn(
        "h-11 w-full appearance-none rounded-xl border border-input bg-card pl-3.5 pr-10 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-[invalid=true]:border-destructive disabled:opacity-60 sm:text-sm",
        className,
      )}
      {...props}
    />
    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
  </div>
);

type SelectFieldProps = ComponentProps<"select"> & { name: string; label: string; error?: string };

export const SelectField = ({ name, label, error, id, children, ...props }: SelectFieldProps) => {
  const fieldId = id ?? name;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={fieldId}>{label}</Label>
      <Select
        id={fieldId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...props}
      >
        {children}
      </Select>
      {error && (
        <p id={`${fieldId}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
};
