// src/services/agro/culturasService.js
//
// 🌾 MÓDULO AGRO. Mesmo padrão de climaService.js/cafeiculturaService.js.
// O App não cria ranking nem transforma potencial em garantia -- só
// exibe as culturas e o enquadramento ZARC que o Backend já devolveu.

import { BACKEND_URL, sessaoExpirada } from "../auth";

/**
 * GET /agro/terrenos/:terrenoId/culturas
 *
 * Duas formas possíveis de resposta 200:
 *  - { disponivel: true, terreno, localizacao, condicoes_climaticas, culturas: [...], fontes }
 *  - { disponivel: false, motivo } -- município não identificado / sem
 *    enquadramento ZARC / dados insuficientes.
 */
export async function buscarCulturas(token, terrenoId) {
  const url = `${BACKEND_URL}/agro/terrenos/${terrenoId}/culturas`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    // Log temporário de diagnóstico (pedido explícito) -- confirma se
    // o app está batendo na URL/terrenoId certos e o que o Backend
    // respondeu de verdade, sem depender de suposição.
    console.log(
      `[AGRO][CULTURAS] url=${url} status=${res.status} response=${JSON.stringify(data).slice(0, 500)}`
    );

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar a análise de culturas.",
      };
    }

    return { ok: true, status: res.status, ...data };
  } catch (err) {
    console.log("Erro ao buscar culturas:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}
