// src/services/agro/soloService.js
//
// 🌱 MÓDULO AGRO. Mesmo padrão de climaService.js. O App diferencia
// "dados disponíveis" / "estimativa regional" / "indisponível"
// exatamente como o Backend classificou -- nunca preenche campo
// ausente com valor fictício.
//
// Atenção ao formato: quando o Backend NÃO consegue montar a análise
// (coordenadas/município indisponível, etc.) a resposta vem achatada:
//   { disponivel: false, motivo, mensagem? }
// Quando consegue, a resposta NÃO tem um `disponivel` no nível raiz --
// o indicador fica em `solo.disponivel`:
//   { terreno_id, localizacao, solo: { disponivel, ... }, caracteristicas, ... }
// Por isso o service devolve os dois formatos tal como vieram; quem
// chama decide olhando primeiro `data.disponivel === false` e, se não
// for o caso, `data.solo?.disponivel`.

import { BACKEND_URL, sessaoExpirada } from "../auth";

/** GET /agro/terrenos/:terrenoId/solo */
export async function buscarSolo(token, terrenoId) {
  const url = `${BACKEND_URL}/agro/terrenos/${terrenoId}/solo`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    console.log(
      `[AGRO][SOLO] url=${url} status=${res.status} response=${JSON.stringify(data).slice(0, 500)}`
    );

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: sessaoExpirada(res.status)
          ? "Sua sessão expirou. Faça login novamente."
          : data.error || "Não foi possível carregar os dados de solo.",
      };
    }

    return { ok: true, status: res.status, ...data };
  } catch (err) {
    console.log("Erro ao buscar solo:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}
