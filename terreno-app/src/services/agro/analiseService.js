// src/services/agro/analiseService.js
//
// 🤖 MÓDULO AGRO. Mesmo padrão de climaService.js. Cobre a análise
// integrada (motor determinístico, ETAPA 7) e a interpretação por IA
// (ETAPA 8, camada de explicação em cima do MESMO resultado -- nunca
// um segundo cálculo). O App nunca chama IA diretamente: só o
// Backend, que decide se/como usa o provedor de IA.

import { BACKEND_URL, sessaoExpirada } from "../auth";

/**
 * GET /agro/terrenos/:terrenoId/analise
 *
 * Sempre 200 quando o terreno existe e pertence ao usuário -- os
 * módulos individuais que faltarem vêm com `disponivel: false` dentro
 * de `analise.<modulo>` (nunca quebram a resposta inteira).
 * Resposta: { terreno, analise: {clima, cafeicultura, culturas, solo, pecuaria, mercado}, resumo: {status_geral, pontos_favoraveis, pontos_atencao, dados_faltantes}, fontes, observacao }
 */
export async function buscarAnalise(token, terrenoId) {
  try {
    const res = await fetch(`${BACKEND_URL}/agro/terrenos/${terrenoId}/analise`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar a análise da propriedade.",
      };
    }

    return { ok: true, status: res.status, ...data };
  } catch (err) {
    console.log("Erro ao buscar análise da propriedade:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}

/**
 * GET /agro/terrenos/:terrenoId/analise/ia
 *
 * Carregada sob demanda (botão "Ver interpretação"), não junto com a
 * análise determinística -- evita gastar uma chamada de IA toda vez
 * que a tela de Análise é aberta.
 * Resposta: { disponivel: true, fonte: "IA", modelo, resumo, explicacao: {visao_geral, <modulo>: texto}, pontos_atencao, dados_faltantes, observacao }
 * ou { disponivel: false, motivo: "IA_INDISPONIVEL" | "IA_RESPOSTA_INVALIDA" }
 */
export async function buscarAnaliseIa(token, terrenoId) {
  try {
    const res = await fetch(`${BACKEND_URL}/agro/terrenos/${terrenoId}/analise/ia`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar a interpretação da análise.",
      };
    }

    return { ok: true, status: res.status, ...data };
  } catch (err) {
    console.log("Erro ao buscar interpretação de IA:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}
