import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const styles = {
  error: { box: "border-destructive/30 bg-destructive-soft text-destructive", Icon: AlertCircle },
  success: { box: "border-primary/30 bg-primary-soft text-primary-soft-foreground", Icon: CheckCircle2 },
  info: { box: "border-border bg-muted text-foreground", Icon: Info },
} as const;

type AlertProps = { tone?: keyof typeof styles; children: ReactNode; className?: string };

export const Alert = ({ tone = "info", children, className }: AlertProps) => {
  const { box, Icon } = styles[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm", box, className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
};
