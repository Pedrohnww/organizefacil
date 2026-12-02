import { downloadReport } from "../download";

export const GET = async (_request: Request, { params }: RouteContext<"/app/relatorios/[mes]/pdf">) =>
  downloadReport((await params).mes, "pdf");
