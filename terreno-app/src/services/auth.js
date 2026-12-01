import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const BACKEND_URL = "https://vertent-backend-5.onrender.com";

// Chaves do expo-secure-store (Keychain no iOS, Keystore no Android —
// não é AsyncStorage puro, fica criptografado no dispositivo).
const CHAVE_CPF = "vertente_cpf";
const CHAVE_MATRICULA = "vertente_matricula";
// JWT devolvido por /auth/login (Fase 3A do Backend). Guardado no
// MESMO mecanismo que já era usado para CPF/matrícula -- nenhum
// sistema de armazenamento novo foi criado.
const CHAVE_TOKEN = "vertente_token";
// Modo demonstração (POST /auth/demo): sessão sem CPF, só token +
// matrícula do usuário demo. Ver entrarDemo() mais abaixo.
const CHAVE_DEMO = "vertente_demo";

// VERSÃO WEB -- o expo-secure-store não funciona no navegador (não há
// Keychain/Keystore). No celular nada muda: continua SecureStore. No
// navegador usa localStorage, que é o equivalente disponível lá.
const ehWeb = Platform.OS === "web";

const armazenamento = {
  async getItemAsync(chave) {
    if (!ehWeb) return SecureStore.getItemAsync(chave);
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(chave);
  },
  async setItemAsync(chave, valor) {
    if (!ehWeb) return SecureStore.setItemAsync(chave, valor);
    if (typeof window === "undefined") return;
    window.localStorage.setItem(chave, valor);
  },
  async deleteItemAsync(chave) {
    if (!ehWeb) return SecureStore.deleteItemAsync(chave);
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(chave);
  },
};

/**
 * Chama o Backend com CPF + matrícula.
 * Não lança erro — sempre devolve { ok, data, error } para quem chamar
 * decidir o que mostrar (mesmo padrão de tratamento amigável já usado
 * no restante do app).
 */
export async function login(cpf, matricula) {
  const cpfLimpo = cpf.replace(/\D/g, "");

  try {
    const res = await fetch(`${BACKEND_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cpf: cpfLimpo, matricula }),
    });

    const data = await res.json();

    if (!res.ok) {
      return { ok: false, error: data.error || "Erro no login", status: res.status };
    }

    if (!data.terreno) {
      return { ok: false, error: "Terreno não encontrado", status: res.status };
    }

    // [LOG TEMPORÁRIO DE DIAGNÓSTICO] Investigação: comparar a
    // estrutura de confrontantes que /auth/login devolve com a de
    // /terreno-publico/:matricula (usada de fato pela Web hoje). Sem
    // CPF/senha/token. Remover depois que o diagnóstico for
    // confirmado.
    console.log(
      `[APP] /auth/login -- data.terreno.confrontantes: ${
        Array.isArray(data.terreno.confrontantes)
          ? `${data.terreno.confrontantes.length} item(ns)`
          : typeof data.terreno.confrontantes
      }`
    );

    return { ok: true, data };
  } catch (err) {
    console.log("Erro ao conectar com servidor:", err);
    return { ok: false, error: "Erro ao conectar com servidor", status: null };
  }
}

/**
 * Monta os params usados pela tela /terreno a partir da resposta do
 * Backend. Compartilhado entre login manual (login.tsx) e login
 * automático (index.tsx) para os dois ficarem sempre em sincronia.
 */
export function buildTerrenoParams(data) {
  return {
    // Campo novo e opcional (ETAPA AGRO 1). Ausente = string vazia --
    // o módulo Agro fica indisponível para essa propriedade (mesmo
    // tratamento já dado a qualquer outro campo novo/opcional aqui),
    // mas nada do fluxo existente (WebView/Informações Técnicas) muda.
    id: data.terreno.id ?? "",
    url: data.terreno.url_terreno,
    matricula: data.usuario.matricula,
    area: data.terreno.area,
    // Campo novo e opcional (Etapa 1 do Backend). Ausente = string
    // vazia, e a tela exibe a área como sempre exibiu.
    area_unidade: data.terreno.area_unidade ?? "",
    perimetro: data.terreno.perimetro,
    altura_max: data.terreno.altura_max,
    altura_min: data.terreno.altura_min,
    planta_url: data.terreno.pdf_confrontantes_url ?? "",
    memorial_url: data.terreno.memorial_pdf_url ?? "",
    pontos: JSON.stringify(data.terreno.pontos ?? []),
    confrontantes: JSON.stringify(data.terreno.confrontantes ?? []),
  };
}

/**
 * Salva CPF + matrícula localmente (criptografado) após um login OK.
 * `token` é opcional: um Backend antigo, que ainda não devolve JWT,
 * simplesmente não salva nada nesse campo e o app segue no fluxo de
 * uma propriedade só (ver app/login.tsx).
 */
export async function salvarSessao(cpf, matricula, token) {
  try {
    await armazenamento.setItemAsync(CHAVE_CPF, cpf.replace(/\D/g, ""));
    await armazenamento.setItemAsync(CHAVE_MATRICULA, matricula);
    await armazenamento.deleteItemAsync(CHAVE_DEMO);
    if (token) {
      await armazenamento.setItemAsync(CHAVE_TOKEN, token);
    } else {
      // Sem token novo, não deixa um token velho para trás.
      await armazenamento.deleteItemAsync(CHAVE_TOKEN);
    }
  } catch (err) {
    // Não bloqueia o uso do app se o dispositivo não permitir salvar —
    // o usuário só vai precisar logar de novo na próxima abertura.
    console.log("Não foi possível salvar sessão:", err);
  }
}

/** Lê a sessão salva. Devolve null se não houver nenhuma. */
export async function carregarSessao() {
  try {
    const cpf = await armazenamento.getItemAsync(CHAVE_CPF);
    const matricula = await armazenamento.getItemAsync(CHAVE_MATRICULA);
    // Sessão de demonstração: não tem CPF, só token + matrícula.
    if (await armazenamento.getItemAsync(CHAVE_DEMO)) {
      const tokenDemo = await armazenamento.getItemAsync(CHAVE_TOKEN);
      if (!tokenDemo) return null;
      return { cpf: "", matricula: matricula ?? "", token: tokenDemo, demo: true };
    }
    if (!cpf || !matricula) return null;
    // `token` pode vir null (sessão salva antes desta versão) -- quem
    // chama trata isso refazendo o login, que devolve um token novo.
    const token = await armazenamento.getItemAsync(CHAVE_TOKEN);
    return { cpf, matricula, token };
  } catch (err) {
    console.log("Não foi possível ler sessão salva:", err);
    return null;
  }
}

/** Apaga a sessão salva (usado no logout). */
export async function limparSessao() {
  try {
    await armazenamento.deleteItemAsync(CHAVE_CPF);
    await armazenamento.deleteItemAsync(CHAVE_MATRICULA);
    // O token é só local: apagar aqui NÃO remove nada no Backend.
    await armazenamento.deleteItemAsync(CHAVE_TOKEN);
    await armazenamento.deleteItemAsync(CHAVE_DEMO);
  } catch (err) {
    console.log("Não foi possível limpar sessão:", err);
  }
}

// ===================================================================
// FASE 3B -- múltiplas propriedades
// ===================================================================

/**
 * Traduz o status HTTP numa mensagem que faz sentido para o usuário.
 * Centralizado aqui para a lista e o "adicionar propriedade" falarem
 * a mesma língua, e para nenhuma mensagem técnica do Backend vazar
 * direto para a tela.
 */
export function mensagemPorStatus(status, padrao) {
  if (status === 400) return "Informe uma matrícula.";
  if (status === 401 || status === 403)
    return "Sua sessão expirou. Faça login novamente.";
  if (status === 404) return "Nenhuma propriedade encontrada para essa matrícula.";
  if (status === 409) return "Essa propriedade já está associada à sua conta.";
  return padrao;
}

/** true quando o erro exige voltar para a tela de login. */
export function sessaoExpirada(status) {
  return status === 401 || status === 403;
}

/**
 * GET /users/me/terrenos
 *
 * O usuário é identificado pelo JWT -- nenhum id é enviado pelo app.
 * Devolve sempre { ok, terrenos, error, status }.
 */
export async function listarTerrenos(token) {
  try {
    const res = await fetch(`${BACKEND_URL}/users/me/terrenos`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        terrenos: [],
        status: res.status,
        error: mensagemPorStatus(
          res.status,
          "Não foi possível carregar suas propriedades."
        ),
      };
    }

    return { ok: true, terrenos: data.terrenos ?? [], status: res.status };
  } catch (err) {
    console.log("Erro ao listar propriedades:", err);
    return {
      ok: false,
      terrenos: [],
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}

/**
 * POST /users/me/terrenos  { matricula }
 *
 * 201 associa; 404/409/400 viram mensagem amigável (ver
 * mensagemPorStatus).
 */
export async function adicionarTerreno(token, matricula) {
  try {
    const res = await fetch(`${BACKEND_URL}/users/me/terrenos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ matricula }),
    });

    if (!res.ok) {
      // Modo demonstração: o Backend recusa com 403, mas isso NÃO é
      // sessão expirada -- não pode mandar o visitante para o login.
      if (res.status === 403) {
        const corpo = await res.json().catch(() => ({}));
        if (/demonstra/i.test(corpo.error ?? "")) {
          return {
            ok: false,
            status: null,
            error: "Adicionar propriedades não está disponível na demonstração.",
          };
        }
      }
      return {
        ok: false,
        status: res.status,
        error: mensagemPorStatus(
          res.status,
          "Não foi possível adicionar a propriedade."
        ),
      };
    }

    return { ok: true, status: res.status };
  } catch (err) {
    console.log("Erro ao adicionar propriedade:", err);
    return {
      ok: false,
      status: null,
      error: "Não foi possível conectar com o servidor.",
    };
  }
}

/**
 * Busca a URL do GLB de uma matrícula.
 *
 * `GET /users/me/terrenos` devolve os dados técnicos da propriedade
 * (área, perímetro, cotas), mas não a `url_terreno` -- e a WebView
 * precisa dela. Em vez de pedir um endpoint novo, isto reusa o
 * `GET /terreno-publico/:matricula`, que JÁ existe e JÁ é o endpoint
 * que o próprio Vertente Web consulta. Nada no Backend foi alterado.
 *
 * Só é chamado quando a lista não trouxer `url_terreno` -- se um dia
 * ela passar a trazer, esta chamada extra deixa de acontecer sozinha.
 */
export async function obterUrlTerreno(matricula) {
  try {
    const res = await fetch(
      `${BACKEND_URL}/terreno-publico/${encodeURIComponent(matricula)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.url_terreno ?? null;
  } catch (err) {
    console.log("Erro ao buscar modelo do terreno:", err);
    return null;
  }
}

/**
 * Monta os params da tela /terreno a partir de um item da lista de
 * propriedades.
 *
 * Deliberadamente produz as MESMAS chaves que `buildTerrenoParams()`
 * acima (url, matricula, area, perimetro, altura_max, altura_min) --
 * o mecanismo de abertura do terreno não mudou, só a origem dos
 * valores. É esta função que representa a "propriedade selecionada".
 */
export function buildTerrenoParamsDeLista(terreno, urlTerreno) {
  return {
    // Campo novo e opcional (ETAPA AGRO 1) -- ver buildTerrenoParams.
    id: terreno.id ?? "",
    url: urlTerreno ?? terreno.url_terreno ?? "",
    matricula: String(terreno.matricula ?? ""),
    area: terreno.area ?? "",
    area_unidade: terreno.area_unidade ?? "",
    perimetro: terreno.perimetro ?? "",
    altura_max: terreno.altura_max ?? "",
    altura_min: terreno.altura_min ?? "",
  };
}

// ===================================================================
// MODO DEMONSTRAÇÃO -- link público da entrega (sem login)
// ===================================================================

/**
 * true quando o link aberto no navegador pede a demonstração
 * (ex.: https://<app>/?demo=1). Sempre false no celular.
 */
export function linkPedeDemo() {
  if (!ehWeb || typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("demo") === "1";
  } catch {
    return false;
  }
}

// Acesso padrão da demonstração -- usuário de teste cadastrado no
// Admin. Usa o mesmo POST /auth/login de qualquer usuário, então
// funciona com o Backend que já está no ar (não depende de /auth/demo).
export const DEMO_CPF = "12345678910";
export const DEMO_MATRICULA = "12345678910";

/**
 * Entra com o acesso padrão da demonstração (DEMO_CPF/DEMO_MATRICULA)
 * pelo login normal e salva a sessão como um login comum.
 * Devolve { ok, nome, error } no mesmo padrão do login().
 */
export async function entrarDemo() {
  const resultado = await login(DEMO_CPF, DEMO_MATRICULA);

  if (!resultado.ok) {
    if (resultado.status === null) {
      return {
        ok: false,
        status: null,
        error: "Não foi possível conectar com o servidor. Ele pode estar iniciando -- tente de novo em alguns segundos.",
      };
    }
    return {
      ok: false,
      status: resultado.status,
      error:
        resultado.status === 401
          ? "A demonstração não está disponível no momento (usuário de demonstração não cadastrado)."
          : resultado.error || "Não foi possível abrir a demonstração.",
    };
  }

  await salvarSessao(DEMO_CPF, DEMO_MATRICULA, resultado.data.token);

  return { ok: true, status: 200, nome: resultado.data.usuario?.nome ?? "" };
}
