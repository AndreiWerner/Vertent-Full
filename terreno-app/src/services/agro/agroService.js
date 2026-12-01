// src/services/agro/agroService.js
//
// 🌱 MÓDULO AGRO -- ETAPA 1. Reaproveita exatamente o mesmo padrão de
// src/services/auth.js: mesma BACKEND_URL (importada, não duplicada),
// mesmo formato de retorno { ok, ..., error, status } e o mesmo JWT já
// salvo pelo login -- nenhum token/sessão novo é criado aqui.

import { BACKEND_URL, sessaoExpirada } from "../auth";

/**
 * GET /agro/terrenos/:terrenoId/resumo
 *
 * Devolve os dados básicos da propriedade (matrícula, área, perímetro,
 * altitude, localização se disponível) exatamente como o Backend
 * calculou -- o App não recalcula nada disso.
 */
export async function buscarResumo(token, terrenoId) {
  try {
    const res = await fetch(`${BACKEND_URL}/agro/terrenos/${terrenoId}/resumo`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar os dados da propriedade.",
      };
    }

    return { ok: true, status: res.status, terreno: data.terreno };
  } catch (err) {
    console.log("Erro ao buscar resumo Agro:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}
