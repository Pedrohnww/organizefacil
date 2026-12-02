import { FileSpreadsheet, FileText } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { monthLabel } from "@/lib/dates";

/** Links de download (não usam <Link> para não pré-carregar os arquivos). */
export const DownloadLinks = ({ month, compact = false }: { month: string; compact?: boolean }) => {
  const label = monthLabel(month);
  return (
    <>
      <a
        href={`/app/relatorios/${month}/planilha`}
        download
        className={buttonVariants({ variant: "outline", size: "sm" })}
        aria-label={`Baixar planilha de ${label}`}
      >
        <FileSpreadsheet aria-hidden /> {compact ? "Planilha" : "Baixar planilha (.xlsx)"}
      </a>
      <a
        href={`/app/relatorios/${month}/pdf`}
        download
        className={buttonVariants({ variant: "outline", size: "sm" })}
        aria-label={`Baixar resumo em PDF de ${label}`}
      >
        <FileText aria-hidden /> {compact ? "PDF" : "Baixar resumo (PDF)"}
      </a>
    </>
  );
};
