import { describe, expect, it } from "vitest";
import { DIAS, PALAVRA_CHAVE, diaPorIndice, legendaDoDia } from "@/lib/instagram/conteudo";

describe("calendário do Instagram", () => {
  it("tem 30 dias com temas diferentes no carrossel e no story", () => {
    expect(DIAS).toHaveLength(30);
    expect(new Set(DIAS.map((d) => d.tema)).size).toBe(DIAS.length);
    expect(new Set(DIAS.map((d) => d.story.titulo)).size).toBe(DIAS.length);
  });

  it("recomeça o ciclo depois do último dia", () => {
    expect(diaPorIndice(0)).toBe(DIAS[0]);
    expect(diaPorIndice(DIAS.length)).toBe(DIAS[0]);
    expect(diaPorIndice(DIAS.length + 3)).toBe(DIAS[3]);
  });

  it("toda legenda e todo comentário pedem a palavra-chave", () => {
    for (const dia of DIAS) {
      expect(legendaDoDia(dia)).toContain(`Comenta ${PALAVRA_CHAVE}`);
      expect(legendaDoDia(dia)).toContain("7 dias grátis, sem cartão");
      expect(dia.comentario).toContain(PALAVRA_CHAVE);
    }
  });

  it("textos cabem nas artes", () => {
    for (const dia of DIAS) {
      expect(dia.capa.titulo.length, dia.tema).toBeLessThanOrEqual(46);
      expect(dia.story.titulo.length, dia.tema).toBeLessThanOrEqual(52);
      expect(dia.fechamento.titulo.length, dia.tema).toBeLessThanOrEqual(30);
      for (const dica of dia.dicas) {
        expect(dica.titulo.length, dica.titulo).toBeLessThanOrEqual(32);
        expect(dica.texto.length, dica.titulo).toBeLessThanOrEqual(110);
      }
      // O Instagram aceita até 2.200 caracteres na legenda.
      expect(legendaDoDia(dia).length).toBeLessThan(2200);
    }
  });
});
