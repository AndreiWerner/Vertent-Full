// app/agro/mercado.tsx
//
// 💰 MÓDULO AGRO. Consome exclusivamente GET /agro/mercado/cafe --
// nunca um preço hardcoded no App, nunca chama CEPEA diretamente,
// nunca chama o indicador de "tempo real" (o Backend já é explícito
// que é diário). Quando `disponivel === false` (hoje é sempre o
// caso -- a fonte CEPEA/ESALQ não tem API pública/automatizável
// disponível), mostra "Cotação indisponível no momento".

import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, shadow } from "../../src/theme/colors";
import { agroStyles } from "../../src/theme/agroScreenStyles";
import { carregarSessao, limparSessao, sessaoExpirada } from "../../src/services/auth";
import { buscarMercadoCafe } from "../../src/services/agro/mercadoService";

type Produto = {
  tipo: string;
  valor: number;
  unidade: string;
  data: string;
  variacao?: { "1d": number | null; "7d": number | null; "30d": number | null };
};

// "Outras Commodities" (Soja/Milho/Arroz/Trigo) -- campo NOVO e
// ADITIVO da mesma resposta de /agro/mercado/cafe (o Backend já
// devolve sempre as 4, cada uma com `disponivel` própria -- uma
// indisponível não esconde as demais). Opcional aqui de propósito:
// se o Backend em cache/versão antiga não mandar esse campo, a tela
// simplesmente não mostra a seção (compatibilidade retroativa).
type OutraCommodity = {
  id: string;
  nome: string;
  disponivel: boolean;
  valor?: number;
  unidade?: string;
  dataIndicador?: string;
};

type EstadoTela =
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "indisponivel"; mensagem: string; fonte?: string }
  | {
      tipo: "ok";
      fonte: string;
      atualizacao: string;
      produtos: Produto[];
      deCache?: boolean;
      outrasCommodities?: OutraCommodity[];
    };

const NOME_TIPO: Record<string, string> = {
  arabica: "Café Arábica",
  robusta: "Café Robusta",
  conilon: "Café Conilon",
};

// Emoji em vez de biblioteca de ícones -- sem dependência nova, e é
// exatamente o padrão visual pedido para "Outras Commodities".
const EMOJI_COMMODITY: Record<string, string> = {
  soja: "🌱",
  milho: "🌽",
  arroz: "🍚",
  trigo: "🌾",
};

function formatarData(iso: string): string {
  const partes = iso.split("-");
  if (partes.length !== 3) return iso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function formatarPreco(valor: number): string {
  return valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatarVariacao(valor: number | null | undefined): string | null {
  if (typeof valor !== "number") return null;
  const sinal = valor > 0 ? "+" : "";
  return `${sinal}${valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

export default function Mercado() {
  const router = useRouter();

  const [estado, setEstado] = useState<EstadoTela>({ tipo: "carregando" });

  const encerrarSessao = useCallback(async () => {
    await limparSessao();
    router.replace("/login");
  }, [router]);

  const carregar = useCallback(async () => {
    setEstado({ tipo: "carregando" });

    const sessao = await carregarSessao();
    if (!sessao?.token) {
      await encerrarSessao();
      return;
    }

    const resposta = await buscarMercadoCafe(sessao.token);

    if (!resposta.ok) {
      if (sessaoExpirada(resposta.status)) {
        Alert.alert("", "Sua sessão expirou. Faça login novamente.");
        await encerrarSessao();
        return;
      }
      setEstado({ tipo: "erro", mensagem: resposta.error ?? "Não foi possível carregar a cotação." });
      return;
    }

    if (!resposta.disponivel) {
      setEstado({
        tipo: "indisponivel",
        mensagem: resposta.mensagem || "Cotação indisponível no momento.",
        fonte: resposta.fonte,
      });
      return;
    }

    setEstado({
      tipo: "ok",
      fonte: resposta.fonte,
      atualizacao: resposta.atualizacao,
      produtos: resposta.produtos ?? [],
      deCache: !!resposta.de_cache,
      // Ausente/undefined em uma resposta antiga (cache de versão
      // anterior do Backend, por exemplo) -- fica undefined e a seção
      // simplesmente não renderiza (ver abaixo), nunca quebra a tela.
      outrasCommodities: Array.isArray(resposta.outrasCommodities)
        ? resposta.outrasCommodities
        : undefined,
    });
  }, [encerrarSessao]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return (
    <View style={agroStyles.container}>
      <View style={agroStyles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={agroStyles.voltar}
        >
          <Ionicons name="chevron-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={agroStyles.headerTitle}>Mercado do Café</Text>
      </View>

      {estado.tipo === "carregando" && (
        <View style={agroStyles.centro}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={agroStyles.centroTexto}>Carregando cotação do café...</Text>
        </View>
      )}

      {estado.tipo === "erro" && (
        <View style={agroStyles.centro}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTexto}>Não foi possível carregar os dados.</Text>
          <TouchableOpacity onPress={carregar} style={agroStyles.retryButton}>
            <Text style={agroStyles.retryButtonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      )}

      {estado.tipo === "indisponivel" && (
        <View style={agroStyles.centro}>
          <Ionicons name="cash-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTitulo}>Cotação indisponível no momento</Text>
          <Text style={agroStyles.centroTexto}>{estado.mensagem}</Text>
        </View>
      )}

      {estado.tipo === "ok" && (
        <ScrollView contentContainerStyle={agroStyles.conteudo}>
          {estado.produtos.length === 0 && (
            <View style={agroStyles.centro}>
              <Ionicons name="cash-outline" size={40} color={colors.medium} />
              <Text style={agroStyles.centroTitulo}>Cotação indisponível no momento</Text>
            </View>
          )}

          {estado.produtos.map((produto) => (
            <View key={produto.tipo} style={agroStyles.card}>
              <Text style={agroStyles.cardTitulo}>
                {NOME_TIPO[produto.tipo] || produto.tipo}
              </Text>
              <Text style={styles.preco}>
                R$ {formatarPreco(produto.valor)}{" "}
                <Text style={styles.precoUnidade}>/ {produto.unidade}</Text>
              </Text>
              <Text style={agroStyles.secaoAviso}>
                Data do indicador: {formatarData(produto.data)}
              </Text>

              {produto.variacao && (
                <View style={styles.variacaoLinha}>
                  {(["1d", "7d", "30d"] as const).map((chave) => {
                    const texto = formatarVariacao(produto.variacao?.[chave]);
                    if (!texto) return null;
                    return (
                      <View key={chave} style={styles.variacaoItem}>
                        <Text style={styles.variacaoLabel}>{chave}</Text>
                        <Text
                          style={[
                            styles.variacaoValor,
                            { color: (produto.variacao?.[chave] ?? 0) >= 0 ? colors.primary : colors.danger },
                          ]}
                        >
                          {texto}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          ))}

          {/* "Outras Commodities" -- só aparece quando o Backend manda
              o campo (compatibilidade retroativa, pedido seção 16/17:
              nunca hardcoded, sempre vindo de resposta.outrasCommodities). */}
          {estado.outrasCommodities && estado.outrasCommodities.length > 0 && (
            <>
              <Text style={styles.secaoOutrasTitulo}>Outras Commodities</Text>
              <View style={styles.gridOutras}>
                {estado.outrasCommodities.map((commodity) => (
                  <View key={commodity.id} style={styles.cardPequeno}>
                    <Text style={styles.cardPequenoTitulo}>
                      {EMOJI_COMMODITY[commodity.id] ? `${EMOJI_COMMODITY[commodity.id]} ` : ""}
                      {commodity.nome}
                    </Text>
                    {commodity.disponivel && typeof commodity.valor === "number" ? (
                      <>
                        <Text style={styles.precoPequeno}>R$ {formatarPreco(commodity.valor)}</Text>
                        {!!commodity.unidade && (
                          <Text style={styles.unidadePequena}>{commodity.unidade}</Text>
                        )}
                        {!!commodity.dataIndicador && (
                          <Text style={styles.dataPequena}>
                            {formatarData(commodity.dataIndicador)}
                          </Text>
                        )}
                      </>
                    ) : (
                      <Text style={styles.indisponivelPequeno}>Indisponível no momento</Text>
                    )}
                  </View>
                ))}
              </View>
            </>
          )}

          <Text style={agroStyles.fonteTexto}>
            Fonte: {estado.fonte} • Atualização {estado.atualizacao === "diaria" ? "diária" : estado.atualizacao}
            {estado.deCache ? " • último valor disponível" : ""}
          </Text>
        </ScrollView>
      )}
    </View>
  );
}

const styles = {
  preco: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: colors.ink,
    marginTop: 4,
  },
  precoUnidade: {
    fontSize: 13,
    fontWeight: "400" as const,
    color: colors.medium,
  },
  variacaoLinha: {
    flexDirection: "row" as const,
    gap: 18,
    marginTop: 10,
  },
  variacaoItem: {
    alignItems: "center" as const,
  },
  variacaoLabel: {
    fontSize: 11,
    color: colors.medium,
    textTransform: "uppercase" as const,
  },
  variacaoValor: {
    fontSize: 14,
    fontWeight: "700" as const,
    marginTop: 2,
  },
  secaoOutrasTitulo: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: colors.ink,
    marginTop: 4,
    marginBottom: 10,
  },
  // grid 2x2 via flexWrap -- "48%" (não 50%) deixa uma folga entre os
  // dois cards da linha, sem depender de `gap` (RN Web/versões mais
  // antigas variam no suporte a `gap` em View) e sem nunca ultrapassar
  // a largura da tela (pedido, seção 13: nunca overflow horizontal).
  gridOutras: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    justifyContent: "space-between" as const,
  },
  cardPequeno: {
    width: "48%" as const,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 14,
    ...shadow,
  },
  cardPequenoTitulo: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: colors.ink,
    marginBottom: 6,
  },
  precoPequeno: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: colors.ink,
  },
  unidadePequena: {
    fontSize: 11,
    color: colors.medium,
    marginTop: 2,
    flexWrap: "wrap" as const,
  },
  dataPequena: {
    fontSize: 10,
    color: colors.light,
    marginTop: 4,
  },
  indisponivelPequeno: {
    fontSize: 12,
    color: colors.medium,
    fontStyle: "italic" as const,
  },
};
