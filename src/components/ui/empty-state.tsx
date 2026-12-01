import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) => (
  <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
    <div className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
      <Icon className="size-7" aria-hidden />
    </div>
    <h2 className="mt-4 text-lg font-bold">{title}</h2>
    {description && <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
