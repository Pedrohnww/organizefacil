import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const BackLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
    <ArrowLeft className="size-4" aria-hidden /> {children}
  </Link>
);
