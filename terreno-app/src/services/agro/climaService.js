// src/services/agro/climaService.js
//
// 🌧️ O App NUNCA fala com Open-Meteo (nem qualquer outra API
// climática) diretamente -- só com o Vertent Backend, que já faz essa
// consulta e normaliza a resposta (ver pedido, seção 8).

import { BACKEND_URL, sessaoExpirada } from "../auth";

/**
 * GET /agro/terrenos/:terrenoId/clima
 *
 * Três formatos possíveis de resposta, todos tratados aqui:
 *  - 200 { disponivel: true, fonte, atualizado_em, localizacao, previsao, totais }
 *  - 200 { disponivel: false, motivo } -- terreno sem coordenadas (resposta
 *    controlada do Backend, não é erro de rede)
 *  - erro HTTP (401/403/404/500/503) -- aí sim é falha de verdade.
 */
export async function buscarClima(token, terrenoId) {
  try {
    const res = await fetch(`${BACKEND_URL}/agro/terrenos/${terrenoId}/clima`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar os dados climáticos.",
      };
    }

    // disponivel:true (previsão) ou disponivel:false (sem coordenadas)
    // -- os dois são respostas 200 "de sucesso" do ponto de vista HTTP;
    // quem chama decide o que mostrar com base em `disponivel`.
    return { ok: true, status: res.status, ...data };
  } catch (err) {
    console.log("Erro ao buscar clima:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}
