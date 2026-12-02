import { statusLabel, type AdminStatus } from "@/lib/admin";
import { cn } from "@/lib/utils";

const tone: Record<AdminStatus, string> = {
  trialing: "bg-muted text-foreground",
  active: "bg-primary-soft text-primary-soft-foreground",
  past_due: "bg-warning-soft text-warning",
  canceled: "bg-destructive-soft text-destructive",
  expired: "bg-muted text-muted-foreground",
  sem_assinatura: "bg-muted text-muted-foreground",
};

export const StatusBadge = ({ status }: { status: AdminStatus }) => (
  <span className={cn("inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", tone[status])}>
    {statusLabel[status]}
  </span>
);
