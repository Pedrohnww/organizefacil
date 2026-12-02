import { ImageResponse } from "next/og";

export const alt = "OrganizeFácil: pare de perder dinheiro sem perceber";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Imagem que aparece quando alguém compartilha o link no WhatsApp, Instagram etc.
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #ecfdf5 0%, #ffffff 55%, #e6edf5 100%)",
          color: "#0b1b2e",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="72" height="72" viewBox="0 0 64 64">
            <path d="M53.25 26.31A22 22 0 1 1 37.69 10.75" fill="none" stroke="#059669" strokeWidth="7" strokeLinecap="round" />
            <path d="M19 41 L28 31 L35 37 L50 20" fill="none" stroke="#0b2545" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M42 18.5 H51.5 V28" fill="none" stroke="#0b2545" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: "#0b2545" }}>
            Organize<span style={{ color: "#047857" }}>Fácil</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, maxWidth: 950 }}>Pare de perder dinheiro sem perceber</div>
          <div style={{ fontSize: 34, color: "#526173" }}>Finanças pessoais organizadas, mês a mês.</div>
        </div>
        <div style={{ display: "flex" }}>
          <div style={{ display: "flex", background: "#047857", color: "#ffffff", fontSize: 30, fontWeight: 700, padding: "16px 28px", borderRadius: 18 }}>
            7 dias grátis, sem cartão
          </div>
        </div>
      </div>
    ),
    size,
  );
}
