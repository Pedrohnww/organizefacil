import "server-only";
import { NextResponse } from "next/server";
import { getMonthlyReport } from "@/lib/data/reports";
import { todayISO } from "@/lib/dates";
import { buildPdf, buildWorkbook, reportFileName } from "@/lib/report-files";
import { createClient } from "@/lib/supabase/server";

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Gera a planilha ou o PDF do mês com os dados de quem está logado (o RLS filtra). */
export const downloadReport = async (mes: string, format: "xlsx" | "pdf") => {
  if (!MONTH_PATTERN.test(mes) || mes > todayISO().slice(0, 7)) {
    return NextResponse.json({ error: "Mês inválido." }, { status: 404 });
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });

  try {
    const report = await getMonthlyReport(mes);
    const body = format === "xlsx" ? await buildWorkbook(report) : await buildPdf(report);
    return new NextResponse(new Uint8Array(body), {
      headers: {
        "Content-Type":
          format === "xlsx" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/pdf",
        "Content-Disposition": `attachment; filename="${reportFileName(mes, format)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("relatório", format, mes, error);
    return NextResponse.json({ error: "Não foi possível gerar o arquivo agora." }, { status: 500 });
  }
};
