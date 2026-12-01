// app/agro/pecuaria.tsx
//
// 🐂 MÓDULO AGRO. Consome exclusivamente GET
// /agro/terrenos/:id/pecuaria. Mostra o status e a observação de cada
// modalidade EXATAMENTE como o Backend devolveu -- nunca inventa
// capacidade de lotação nem quantidade de animais por hectare, e
// nunca elege uma modalidade como "melhor" (o Backend não faz
// ranking, só avalia cada uma independentemente).

import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "../../src/theme/colors";
import { agroStyles, corDoStatus, rotuloStatus } from "../../src/theme/agroScreenStyles";
import { carregarSessao, limparSessao, sessaoExpirada } from "../../src/services/auth";
import { buscarPecuaria } from "../../src/services/agro/pecuariaService";

type Modalidade = {
  status: string;
  observacao: string;
  nivel_confianca: string;
};

type EstadoTela =
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "indisponivel"; motivo: string }
  | {
      tipo: "ok";
      municipio?: string;
      uf?: string;
      modalidades: Record<string, Modalidade>;
      observacaoGeral?: string;
    };

const MOTIVOS: Record<string, string> = {
  COORDENADAS_INDISPONIVEIS:
    "Esta propriedade não possui coordenadas geográficas suficientes para esta análise.",
  MUNICIPIO_NAO_IDENTIFICADO:
    "Não foi possível identificar o município desta propriedade.",
  GEOCODIFICACAO_INDISPONIVEL:
    "Não foi possível obter a localização no momento (serviço externo indisponível). Tente novamente em alguns minutos.",
};

// Ícone coerente com cada modalidade -- usando a mesma biblioteca já
// presente no projeto (@expo/vector-icons). Bovinos usam o ícone de
// gado ("cow"), como já definido para a área de Pecuária; caprinos
// não têm um ícone dedicado na biblioteca, então seguem com a pata
// (mesmo ícone genérico de animal usado antes).
const ROTULOS_MODALIDADE: Record<
  string,
  { titulo: string; icone: string; lib: "ion" | "mci" }
> = {
  bovinos_corte: { titulo: "Bovinocultura de corte", icone: "cow", lib: "mci" },
  bovinos_leite: { titulo: "Bovinocultura leiteira", icone: "cow", lib: "mci" },
  ovinos: { titulo: "Ovinos", icone: "sheep", lib: "mci" },
  caprinos: { titulo: "Caprinos", icone: "paw-outline", lib: "ion" },
  equinos: { titulo: "Equinos", icone: "horse-variant", lib: "mci" },
};

export default function Pecuaria() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const terrenoId = typeof params.terrenoId === "string" ? params.terrenoId : "";

  const [estado, setEstado] = useState<EstadoTela>({ tipo: "carregando" });

  const encerrarSessao = useCallback(async () => {
    await limparSessao();
    router.replace("/login");
  }, [router]);

  const carregar = useCallback(async () => {
    setEstado({ tipo: "carregando" });

    if (!terrenoId) {
      setEstado({ tipo: "erro", mensagem: "Propriedade não identificada para esta análise." });
      return;
    }

    const sessao = await carregarSessao();
    if (!sessao?.token) {
      await encerrarSessao();
      return;
    }

    const resposta = await buscarPecuaria(sessao.token, terrenoId);

    if (!resposta.ok) {
      if (sessaoExpirada(resposta.status)) {
        Alert.alert("", "Sua sessão expirou. Faça login novamente.");
        await encerrarSessao();
        return;
      }
      setEstado({ tipo: "erro", mensagem: resposta.error ?? "Não foi possível carregar os dados." });
      return;
    }

    if (!resposta.disponivel) {
      setEstado({
        tipo: "indisponivel",
        motivo: MOTIVOS[resposta.motivo] ?? "Dados insuficientes para esta análise.",
      });
      return;
    }

    setEstado({
      tipo: "ok",
      municipio: resposta.localizacao?.municipio,
      uf: resposta.localizacao?.uf,
      modalidades: resposta.pecuaria ?? {},
      observacaoGeral: resposta.observacao_geral,
    });
  }, [terrenoId, encerrarSessao]);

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
        <View style={[agroStyles.linha, { flex: 1 }]}>
          <MaterialCommunityIcons name="cow" size={18} color={colors.white} />
          <Text style={agroStyles.headerTitle}>Pecuária</Text>
        </View>
      </View>

      {estado.tipo === "carregando" && (
        <View style={agroStyles.centro}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={agroStyles.centroTexto}>Carregando análise de pecuária...</Text>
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
          <Ionicons name="paw-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTitulo}>Dados ainda não disponíveis</Text>
          <Text style={agroStyles.centroTexto}>{estado.motivo}</Text>
        </View>
      )}

      {estado.tipo === "ok" && (
        <ScrollView contentContainerStyle={agroStyles.conteudo}>
          {!!(estado.municipio && estado.uf) && (
            <Text style={[agroStyles.secaoTitulo, { marginBottom: 16 }]}>
              {estado.municipio} • {estado.uf}
            </Text>
          )}

          {Object.entries(estado.modalidades).map(([chave, modalidade]) => {
            const rotulo = ROTULOS_MODALIDADE[chave] ?? { titulo: chave, icone: "paw-outline", lib: "ion" as const };
            return (
              <View key={chave} style={agroStyles.card}>
                <View style={agroStyles.linha}>
                  {rotulo.lib === "mci" ? (
                    <MaterialCommunityIcons name={rotulo.icone as any} size={20} color={colors.primary} />
                  ) : (
                    <Ionicons name={rotulo.icone as any} size={20} color={colors.primary} />
                  )}
                  <Text style={agroStyles.cardTitulo}>{rotulo.titulo}</Text>
                </View>
                <View
                  style={[
                    agroStyles.badge,
                    { backgroundColor: corDoStatus(modalidade.status), marginTop: 8 },
                  ]}
                >
                  <Text style={agroStyles.badgeTexto}>{rotuloStatus(modalidade.status)}</Text>
                </View>
                <Text style={agroStyles.paragrafo}>{modalidade.observacao}</Text>
              </View>
            );
          })}

          {!!estado.observacaoGeral && (
            <Text style={[agroStyles.secaoAviso, { marginTop: 6 }]}>{estado.observacaoGeral}</Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}
