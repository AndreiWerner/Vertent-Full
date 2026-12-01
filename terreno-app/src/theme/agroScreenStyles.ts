// src/theme/agroScreenStyles.ts
//
// Estilos comuns às telas do módulo Agro (cafeicultura, culturas,
// solo, pecuária, mercado, análise). Mesma paleta/estrutura visual já
// usada em app/agro/clima.tsx -- só extraída para um lugar só, para
// as novas telas não duplicarem o mesmo StyleSheet inteiro.
// Cada tela ainda pode ter estilos próprios além destes.

import { StyleSheet } from "react-native";
import { colors, shadow, radius } from "./colors";

export const warningColor = "#B45300";

export type StatusAgro = "POTENCIAL" | "ATENCAO" | "DADOS_INSUFICIENTES";

/** Cor associada a cada status (mesmo princípio em todas as telas Agro). */
export function corDoStatus(status?: string | null): string {
  if (status === "POTENCIAL") return colors.primary;
  if (status === "ATENCAO") return warningColor;
  return colors.medium;
}

/** Texto amigável para o status -- nunca vira nota/ranking, só um rótulo. */
export function rotuloStatus(status?: string | null): string {
  if (status === "POTENCIAL") return "Potencial";
  if (status === "ATENCAO") return "Atenção";
  if (status === "DADOS_INSUFICIENTES") return "Dados insuficientes";
  return "Indisponível";
}

export const agroStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
  },
  voltar: {
    marginLeft: -6,
  },
  headerTitle: {
    flex: 1,
    color: colors.white,
    fontSize: 17,
    fontWeight: "600",
  },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    gap: 6,
  },
  centroTitulo: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
    marginTop: 6,
    textAlign: "center",
  },
  centroTexto: {
    color: colors.white,
    fontSize: 14,
    marginTop: 4,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  retryButtonText: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  conteudo: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 18,
    marginBottom: 16,
    ...shadow,
  },
  cardTitulo: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.ink,
    marginBottom: 6,
  },
  secaoTitulo: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 4,
    marginTop: 6,
  },
  secaoAviso: {
    color: colors.light,
    fontSize: 12,
    marginBottom: 14,
  },
  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  linhaLabel: {
    fontSize: 12,
    color: colors.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  linhaValor: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
    marginTop: 2,
  },
  paragrafo: {
    fontSize: 14,
    color: colors.ink,
    lineHeight: 20,
    marginBottom: 4,
  },
  itemLista: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 6,
  },
  itemListaMarcador: {
    fontSize: 14,
    color: colors.medium,
  },
  itemListaTexto: {
    flex: 1,
    fontSize: 13,
    color: colors.ink,
    lineHeight: 19,
  },
  badge: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    marginBottom: 10,
  },
  badgeTexto: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  fonteTexto: {
    color: colors.light,
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
  },
  botaoSecundario: {
    marginTop: 4,
    marginBottom: 16,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
  },
  botaoSecundarioTexto: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  // Grade de atalhos do hub do Agro (app/agro/index.tsx) -- reaproveita
  // a mesma paleta/raio/sombra dos cards das telas de módulo, só num
  // arranjo de 2 colunas em vez de lista.
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  gridCard: {
    width: "48%",
    minHeight: 128,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 20,
    paddingHorizontal: 10,
    marginBottom: 14,
    alignItems: "center",
    justifyContent: "center",
    ...shadow,
  },
  gridIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  gridTitulo: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
    textAlign: "center",
  },
});
