// app/agro/culturas.tsx
//
// 🌾 MÓDULO AGRO. Consome exclusivamente GET
// /agro/terrenos/:id/culturas -- sem ranking arbitrário, sem
// transformar potencial (enquadramento ZARC) em garantia de
// produtividade. Cada cultura já vem com seus próprios motivos e
// pontos de atenção do Backend.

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
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../src/theme/colors";
import { agroStyles } from "../../src/theme/agroScreenStyles";
import { carregarSessao, limparSessao, sessaoExpirada } from "../../src/services/auth";
import { buscarCulturas } from "../../src/services/agro/culturasService";

type Cultura = {
  nome: string;
  compatibilidade: string;
  ciclo?: string | null;
  motivos: string[];
  pontos_atencao: string[];
};

type EstadoTela =
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "indisponivel"; motivo: string }
  | {
      tipo: "ok";
      matricula?: string;
      municipio?: string;
      uf?: string;
      culturas: Cultura[];
      fontes: { nome: string; referencia?: string | null }[];
    };

const MOTIVOS: Record<string, string> = {
  COORDENADAS_INDISPONIVEIS:
    "Esta propriedade não possui coordenadas geográficas suficientes para esta análise.",
  MUNICIPIO_NAO_IDENTIFICADO:
    "Não foi possível identificar o município desta propriedade.",
  // Falha TRANSITÓRIA do serviço de geocodificação (limite de
  // requisições, instabilidade, timeout) -- diferente de
  // MUNICIPIO_NAO_IDENTIFICADO, que significa que a consulta foi
  // concluída e não achou município. Tentar de novo em alguns minutos
  // tende a resolver.
  GEOCODIFICACAO_INDISPONIVEL:
    "Não foi possível obter a localização no momento (serviço externo indisponível). Tente novamente em alguns minutos.",
  DADOS_INSUFICIENTES:
    "Não há culturas com enquadramento no zoneamento agrícola (ZARC) para este município.",
  SERVICO_ZARC_INDISPONIVEL:
    "O serviço de zoneamento agrícola (ZARC/MAPA) está indisponível no momento.",
};

export default function Culturas() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const terrenoId = typeof params.terrenoId === "string" ? params.terrenoId : "";
  const matriculaParam = typeof params.matricula === "string" ? params.matricula : "";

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

    const resposta = await buscarCulturas(sessao.token, terrenoId);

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
      matricula: resposta.terreno?.matricula,
      municipio: resposta.localizacao?.municipio,
      uf: resposta.localizacao?.uf,
      culturas: resposta.culturas ?? [],
      fontes: resposta.fontes ?? [],
    });
  }, [terrenoId, encerrarSessao]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const matricula = estado.tipo === "ok" ? estado.matricula || matriculaParam : matriculaParam;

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
        <Text style={agroStyles.headerTitle}>Culturas</Text>
      </View>

      {estado.tipo === "carregando" && (
        <View style={agroStyles.centro}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={agroStyles.centroTexto}>Carregando culturas compatíveis...</Text>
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
          <Ionicons name="leaf-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTitulo}>Dados ainda não disponíveis</Text>
          <Text style={agroStyles.centroTexto}>{estado.motivo}</Text>
        </View>
      )}

      {estado.tipo === "ok" && (
        <ScrollView contentContainerStyle={agroStyles.conteudo}>
          {!!matricula && (
            <Text style={agroStyles.secaoTitulo}>Terreno {matricula}</Text>
          )}
          {!!(estado.municipio && estado.uf) && (
            <Text style={[agroStyles.secaoAviso, { marginBottom: 16 }]}>
              {estado.municipio} • {estado.uf}
            </Text>
          )}

          {estado.culturas.length === 0 && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.paragrafo}>
                Nenhuma cultura com enquadramento identificado para este município.
              </Text>
            </View>
          )}

          {estado.culturas.map((cultura, i) => (
            <View key={i} style={agroStyles.card}>
              <View style={[agroStyles.badge, { backgroundColor: colors.primary }]}>
                <Text style={agroStyles.badgeTexto}>Potencial</Text>
              </View>
              <Text style={agroStyles.cardTitulo}>{cultura.nome}</Text>
              {!!cultura.ciclo && (
                <Text style={[agroStyles.secaoAviso, { color: colors.medium, marginBottom: 8 }]}>
                  Ciclo de referência: {cultura.ciclo}
                </Text>
              )}

              {cultura.motivos.map((motivo, j) => (
                <View key={j} style={agroStyles.itemLista}>
                  <Text style={agroStyles.itemListaMarcador}>•</Text>
                  <Text style={agroStyles.itemListaTexto}>{motivo}</Text>
                </View>
              ))}

              {cultura.pontos_atencao.length > 0 && (
                <View style={{ marginTop: 10 }}>
                  <Text style={[agroStyles.linhaLabel, { marginBottom: 6 }]}>Pontos de atenção</Text>
                  {cultura.pontos_atencao.map((ponto, j) => (
                    <View key={j} style={agroStyles.itemLista}>
                      <Text style={agroStyles.itemListaMarcador}>•</Text>
                      <Text style={agroStyles.itemListaTexto}>{ponto}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}

          {estado.fontes.length > 0 && (
            <Text style={agroStyles.fonteTexto}>
              Fonte: {estado.fontes.map((f) => f.nome).join(" • ")}
            </Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}
