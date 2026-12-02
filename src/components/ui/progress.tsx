import { cn } from "@/lib/utils";

/** Barra de progresso acessível. `value` em percentual (pode passar de 100). */
export const Progress = ({
  value,
  label,
  tone = "primary",
  color,
  className,
}: {
  value: number;
  label: string;
  tone?: "primary" | "warning" | "danger";
  color?: string;
  className?: string;
}) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.min(100, Math.max(0, value))}
    className={cn("h-2.5 w-full overflow-hidden rounded-full bg-muted", className)}
  >
    <div
      className={cn(
        "h-full rounded-full transition-[width]",
        !color && tone === "primary" && "bg-primary",
        tone === "warning" && "bg-warning",
        tone === "danger" && "bg-destructive",
      )}
      style={{ width: `${Math.min(100, Math.max(0, value))}%`, ...(color && tone === "primary" ? { background: color } : {}) }}
    />
  </div>
);
