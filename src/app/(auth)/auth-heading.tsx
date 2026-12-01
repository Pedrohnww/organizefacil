import type { ReactNode } from "react";

export const AuthHeading = ({ title, description }: { title: string; description?: ReactNode }) => (
  <div className="mb-6 space-y-2">
    <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
    {description && <p className="text-muted-foreground">{description}</p>}
  </div>
);
