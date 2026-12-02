import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import sharp from "sharp";
import { PALAVRA_CHAVE, TELAS_DO_CARROSSEL, type DiaDeConteudo } from "./conteudo";

const pastaFontes = join(process.cwd(), "src/lib/instagram/fontes");
const fontes = Promise.all([
  readFile(join(pastaFontes, "PlusJakartaSans-Medium.ttf")),
  readFile(join(pastaFontes, "PlusJakartaSans-Bold.ttf")),
  readFile(join(pastaFontes, "PlusJakartaSans-ExtraBold.ttf")),
]).then(([medium, bold, extraBold]) => [
  { name: "Jakarta", data: medium, weight: 500 as const, style: "normal" as const },
  { name: "Jakarta", data: bold, weight: 700 as const, style: "normal" as const },
  { name: "Jakarta", data: extraBold, weight: 800 as const, style: "normal" as const },
]);

export const CARROSSEL = { width: 1080, height: 1350 };
export const STORY = { width: 1080, height: 1920 };

const cor = {
  branco: "#ffffff",
  menta: "#a7f3d0",
  mentaClaro: "#d1fae5",
  texto: "#0b1b2e",
  textoSuave: "#475569",
  verde: "#047857",
};

const fundo = "radial-gradient(circle at 100% 0%, #10b981 0%, #047857 40%, #064e3b 100%)";

const Simbolo = ({ tamanho, opaco = false }: { tamanho: number; opaco?: boolean }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" style={{ opacity: opaco ? 0.22 : 1 }}>
    <path d="M53.25 26.31A22 22 0 1 1 37.69 10.75" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
    <path d="M19 41 L28 31 L35 37 L50 20" fill="none" stroke={opaco ? "#ffffff" : "#6ee7b7"} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M42 18.5 H51.5 V28" fill="none" stroke={opaco ? "#ffffff" : "#6ee7b7"} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Marca = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
    <Simbolo tamanho={76} />
    <div style={{ display: "flex", fontSize: 46, fontWeight: 800, color: cor.branco, letterSpacing: -1 }}>OrganizeFácil</div>
  </div>
);

const Chamada = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: cor.menta, letterSpacing: 4, textTransform: "uppercase" }}>
    {children}
  </div>
);

const Pontos = ({ atual }: { atual: number }) => (
  <div style={{ display: "flex", gap: 14, justifyContent: "center", alignItems: "center" }}>
    {Array.from({ length: TELAS_DO_CARROSSEL }, (_, i) => (
      <div
        key={i}
        style={{
          display: "flex",
          width: i === atual ? 54 : 20,
          height: 20,
          borderRadius: 10,
          background: i === atual ? cor.branco : "rgba(255,255,255,0.35)",
        }}
      />
    ))}
  </div>
);

const Pagina = ({ children, padding }: { children: ReactNode; padding: string }) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      padding,
      background: fundo,
      fontFamily: "Jakarta",
      color: cor.branco,
      position: "relative",
    }}
  >
    {children}
  </div>
);

const SimboloDeFundo = ({ tamanho, right, bottom }: { tamanho: number; right: number; bottom: number }) => (
  <div style={{ display: "flex", position: "absolute", right, bottom }}>
    <Simbolo tamanho={tamanho} opaco />
  </div>
);

const Capa = ({ dia }: { dia: DiaDeConteudo }) => (
  <Pagina padding="96px 80px 60px">
    <SimboloDeFundo tamanho={300} right={90} bottom={130} />
    <Marca />
    <div style={{ display: "flex", flexDirection: "column", gap: 30, marginTop: 110 }}>
      <Chamada>{dia.capa.chamada}</Chamada>
      <div style={{ display: "flex", fontSize: 96, fontWeight: 800, lineHeight: 1.04, letterSpacing: -3 }}>{dia.capa.titulo}</div>
      <div style={{ display: "flex", fontSize: 42, fontWeight: 500, lineHeight: 1.35, color: cor.mentaClaro, maxWidth: 900 }}>
        {dia.capa.subtitulo}
      </div>
    </div>
    <div style={{ display: "flex", flexGrow: 1 }} />
    <Pontos atual={0} />
  </Pagina>
);

const Dica = ({ dia, numero }: { dia: DiaDeConteudo; numero: 1 | 2 | 3 }) => {
  const dica = dia.dicas[numero - 1];
  return (
    <Pagina padding="96px 80px 60px">
      <Marca />
      <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 80 }}>
        <Chamada>{`Dica ${numero} de 3`}</Chamada>
        <div style={{ display: "flex", fontSize: 54, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.1 }}>{dia.tema}</div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 28,
          marginTop: 56,
          padding: "60px 56px",
          borderRadius: 48,
          background: cor.branco,
          color: cor.texto,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 110,
            height: 110,
            borderRadius: 30,
            background: cor.mentaClaro,
            color: cor.verde,
            fontSize: 64,
            fontWeight: 800,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {String(numero)}
        </div>
        <div style={{ display: "flex", fontSize: 60, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.1 }}>{dica.titulo}</div>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 500, lineHeight: 1.4, color: cor.textoSuave }}>{dica.texto}</div>
      </div>
      <div style={{ display: "flex", flexGrow: 1 }} />
      <Pontos atual={numero} />
    </Pagina>
  );
};

const Botao = ({ children, grande = false }: { children: ReactNode; grande?: boolean }) => (
  <div
    style={{
      display: "flex",
      alignSelf: "flex-start",
      padding: grande ? "30px 46px" : "24px 38px",
      borderRadius: 999,
      background: cor.branco,
      color: cor.verde,
      fontSize: grande ? 46 : 40,
      fontWeight: 800,
    }}
  >
    {children}
  </div>
);

const Fechamento = ({ dia }: { dia: DiaDeConteudo }) => (
  <Pagina padding="96px 80px 60px">
    <SimboloDeFundo tamanho={260} right={80} bottom={140} />
    <Marca />
    <div style={{ display: "flex", flexDirection: "column", gap: 30, marginTop: 110 }}>
      <Chamada>No OrganizeFácil</Chamada>
      <div style={{ display: "flex", fontSize: 88, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>{dia.fechamento.titulo}</div>
      <div style={{ display: "flex", fontSize: 42, fontWeight: 500, lineHeight: 1.35, color: cor.mentaClaro, maxWidth: 900 }}>
        {dia.fechamento.texto}
      </div>
      <div style={{ display: "flex", marginTop: 20 }}>
        <Botao>{`Comenta ${PALAVRA_CHAVE}`}</Botao>
      </div>
      <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: cor.menta }}>7 dias grátis, sem cartão</div>
    </div>
    <div style={{ display: "flex", flexGrow: 1 }} />
    <Pontos atual={4} />
  </Pagina>
);

const Story = ({ dia }: { dia: DiaDeConteudo }) => (
  <Pagina padding="250px 90px 200px">
    <SimboloDeFundo tamanho={420} right={110} bottom={330} />
    <Marca />
    <div style={{ display: "flex", flexDirection: "column", gap: 34, marginTop: 130 }}>
      <Chamada>{dia.story.chamada}</Chamada>
      <div style={{ display: "flex", fontSize: 100, fontWeight: 800, lineHeight: 1.04, letterSpacing: -3 }}>{dia.story.titulo}</div>
      <div style={{ display: "flex", fontSize: 46, fontWeight: 500, lineHeight: 1.35, color: cor.mentaClaro, maxWidth: 900 }}>
        {dia.story.texto}
      </div>
    </div>
    <div style={{ display: "flex", flexGrow: 1 }} />
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <Botao grande>Link na bio</Botao>
      <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: cor.menta }}>7 dias grátis, sem cartão</div>
    </div>
  </Pagina>
);

const paraJpeg = async (imagem: ImageResponse) => {
  const png = Buffer.from(await imagem.arrayBuffer());
  // O Instagram só aceita JPEG na publicação pela API.
  return sharp(png).jpeg({ quality: 92, mozjpeg: true }).toBuffer();
};

/** Tela do carrossel (0 = capa, 1 a 3 = dicas, 4 = fechamento) em JPEG. */
export const gerarTelaDoCarrossel = async (dia: DiaDeConteudo, tela: number) => {
  const conteudo =
    tela === 0 ? <Capa dia={dia} /> : tela === 4 ? <Fechamento dia={dia} /> : <Dica dia={dia} numero={tela as 1 | 2 | 3} />;
  return paraJpeg(new ImageResponse(conteudo, { ...CARROSSEL, fonts: await fontes }));
};

export const gerarStory = async (dia: DiaDeConteudo) =>
  paraJpeg(new ImageResponse(<Story dia={dia} />, { ...STORY, fonts: await fontes }));
