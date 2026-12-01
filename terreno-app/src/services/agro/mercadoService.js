// src/services/agro/mercadoService.js
//
// 💰 MÓDULO AGRO. Mesmo padrão de climaService.js, mas este endpoint
// NÃO é por terreno (pedido, seção 10 -- indicador geral de mercado),
// por isso não recebe terrenoId. Continua atrás do JWT como os demais.
//
// O App nunca mostra um preço "hardcoded" nem chama CEPEA diretamente
// -- só exibe exatamente o que /agro/mercado/cafe devolveu, e mostra
// "Cotação indisponível no momento" quando disponivel === false.

import { BACKEND_URL, sessaoExpirada } from "../auth";

/**
 * GET /agro/mercado/cafe
 *
 * Duas formas possíveis de resposta 200:
 *  - { disponivel: true, fonte, atualizacao, produtos: [{tipo, valor, unidade, data, variacao}], de_cache? }
 *  - { disponivel: false, motivo, fonte, atualizacao, mensagem? }
 */
export async function buscarMercadoCafe(token) {
  try {
    const res = await fetch(`${BACKEND_URL}/agro/mercado/cafe`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar a cotação do café.",
      };
    }

    return { ok: true, status: res.status, ...data };
  } catch (err) {
    console.log("Erro ao buscar mercado do café:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}
