import { downloadReport } from "../download";

export const GET = async (_request: Request, { params }: RouteContext<"/app/relatorios/[mes]/planilha">) =>
  downloadReport((await params).mes, "xlsx");
