// src/services/agro/cafeiculturaService.js
//
// ☕ MÓDULO AGRO. Reaproveita exatamente o mesmo padrão de
// climaService.js/agroService.js -- mesma BACKEND_URL, mesmo JWT já
// salvo pelo login, mesmo formato de retorno { ok, ..., error, status }.
// Nenhuma regra de cafeicultura é recalculada aqui: o App só exibe o
// que o Backend já decidiu (POTENCIAL/ATENCAO/DADOS_INSUFICIENTES).

import { BACKEND_URL, sessaoExpirada } from "../auth";

/**
 * GET /agro/terrenos/:terrenoId/cafeicultura
 *
 * Duas formas possíveis de resposta 200, ambas tratadas aqui:
 *  - { disponivel: true, terreno, altitude, condicoes_climaticas, analise, confianca, observacao_altitude? }
 *  - { disponivel: false, motivo } -- coordenadas ou altitude insuficientes
 * Erros HTTP (401/403/404/500) viram { ok: false, error, status }.
 */
export async function buscarCafeicultura(token, terrenoId) {
  try {
    const res = await fetch(`${BACKEND_URL}/agro/terrenos/${terrenoId}/cafeicultura`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar a análise de cafeicultura.",
      };
    }

    return { ok: true, status: res.status, ...data };
  } catch (err) {
    console.log("Erro ao buscar cafeicultura:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}
