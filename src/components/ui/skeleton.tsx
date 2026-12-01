import { cn } from "@/lib/utils";

export const Skeleton = ({ className }: { className?: string }) => (
  <div className={cn("animate-pulse rounded-xl bg-muted", className)} aria-hidden />
);

/** Placeholder de formulário enquanto os dados da URL carregam. */
export const FormSkeleton = () => (
  <div className="space-y-4" role="status" aria-label="Carregando">
    <Skeleton className="h-11 w-full" />
    <Skeleton className="h-11 w-full" />
    <Skeleton className="h-11 w-full" />
    <Skeleton className="h-12 w-full" />
  </div>
);
