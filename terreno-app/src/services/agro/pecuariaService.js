// src/services/agro/pecuariaService.js
//
// 🐂 MÓDULO AGRO. Mesmo padrão de climaService.js. O App nunca mostra
// capacidade de lotação/cabeças por hectare -- só o status
// (POTENCIAL/ATENCAO/DADOS_INSUFICIENTES) e a observação que o
// Backend já devolveu para cada modalidade.

import { BACKEND_URL, sessaoExpirada } from "../auth";

/**
 * GET /agro/terrenos/:terrenoId/pecuaria
 *
 * Duas formas possíveis de resposta 200:
 *  - { disponivel: true, terreno_id, localizacao, pecuaria: { <modalidade>: {status, observacao, nivel_confianca} }, fatores, fontes, observacao_geral }
 *  - { disponivel: false, motivo }
 */
export async function buscarPecuaria(token, terrenoId) {
  const url = `${BACKEND_URL}/agro/terrenos/${terrenoId}/pecuaria`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    console.log(
      `[AGRO][PECUARIA] url=${url} status=${res.status} response=${JSON.stringify(data).slice(0, 500)}`
    );

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar a análise de pecuária.",
      };
    }

    return { ok: true, status: res.status, ...data };
  } catch (err) {
    console.log("Erro ao buscar pecuária:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}
