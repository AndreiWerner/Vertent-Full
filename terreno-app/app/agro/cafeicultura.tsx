// app/agro/cafeicultura.tsx
//
// ☕ MÓDULO AGRO. Consome exclusivamente GET
// /agro/terrenos/:id/cafeicultura -- nenhuma regra de cafeicultura é
// recriada no App (a altitude/clima já vêm interpretados pelo
// Backend). POTENCIAL nunca é mostrado como "é indicado plantar café"
// (pedido, seção 6), e a regra ">800m = especial" não existe aqui --
// só a observação opcional que o próprio Backend já formula.
//
// Recarrega do zero sempre que `terrenoId` mudar, mesmo padrão de
// app/agro/clima.tsx.

import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../src/theme/colors";
import { agroStyles, corDoStatus, rotuloStatus } from "../../src/theme/agroScreenStyles";
import { carregarSessao, limparSessao, sessaoExpirada } from "../../src/services/auth";
import { buscarCafeicultura } from "../../src/services/agro/cafeiculturaService";

type Altitude = {
  min: number | null;
  max: number | null;
  media: number | null;
};

type CondicoesClimaticas = {
  disponivel: boolean;
  temperatura_min_c?: number | null;
  temperatura_max_c?: number | null;
  precipitacao_total_mm?: number | null;
};

type Analise = {
  status: string;
  titulo: string;
  fatores_favoraveis: string[];
  pontos_atencao: string[];
};

type EstadoTela =
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "indisponivel"; motivo: string }
  | {
      tipo: "ok";
      matricula?: string;
      altitude: Altitude;
      condicoesClimaticas: CondicoesClimaticas;
      analise: Analise;
      confianca: string;
      observacaoAltitude: string | null;
    };

const MOTIVOS: Record<string, string> = {
  COORDENADAS_INDISPONIVEIS:
    "Esta propriedade não possui coordenadas geográficas suficientes para esta análise.",
  DADOS_INSUFICIENTES:
    "É necessário ter a altitude (mínima e/ou máxima) cadastrada nesta propriedade para avaliar o potencial de cafeicultura.",
};

function formatarNumero(valor: number | null | undefined, sufixo = ""): string {
  if (typeof valor !== "number") return "-";
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}${sufixo}`;
}

export default function Cafeicultura() {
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
      setEstado({
        tipo: "erro",
        mensagem: "Propriedade não identificada para esta análise.",
      });
      return;
    }

    const sessao = await carregarSessao();
    if (!sessao?.token) {
      await encerrarSessao();
      return;
    }

    const resposta = await buscarCafeicultura(sessao.token, terrenoId);

    if (!resposta.ok) {
      if (sessaoExpirada(resposta.status)) {
        Alert.alert("", "Sua sessão expirou. Faça login novamente.");
        await encerrarSessao();
        return;
      }
      setEstado({
        tipo: "erro",
        mensagem: resposta.error ?? "Não foi possível carregar os dados.",
      });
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
      altitude: resposta.altitude,
      condicoesClimaticas: resposta.condicoes_climaticas ?? { disponivel: false },
      analise: resposta.analise,
      confianca: resposta.confianca,
      observacaoAltitude: resposta.observacao_altitude ?? null,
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
        <Text style={agroStyles.headerTitle}>Cafeicultura</Text>
      </View>

      {estado.tipo === "carregando" && (
        <View style={agroStyles.centro}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={agroStyles.centroTexto}>Carregando análise de cafeicultura...</Text>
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
          <Ionicons name="cafe-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTitulo}>Dados ainda não disponíveis</Text>
          <Text style={agroStyles.centroTexto}>{estado.motivo}</Text>
        </View>
      )}

      {estado.tipo === "ok" && (
        <ScrollView contentContainerStyle={agroStyles.conteudo}>
          {!!matricula && (
            <Text style={[agroStyles.secaoTitulo, { marginBottom: 12 }]}>
              Terreno {matricula}
            </Text>
          )}

          <View style={agroStyles.card}>
            <View
              style={[
                agroStyles.badge,
                { backgroundColor: corDoStatus(estado.analise.status) },
              ]}
            >
              <Text style={agroStyles.badgeTexto}>{rotuloStatus(estado.analise.status)}</Text>
            </View>
            <Text style={agroStyles.cardTitulo}>{estado.analise.titulo}</Text>

            <View style={[agroStyles.linha, { marginTop: 10 }]}>
              <Ionicons name="triangle-outline" size={18} color={colors.primary} />
              <Text style={agroStyles.linhaLabel}>Altitude</Text>
            </View>
            <Text style={agroStyles.linhaValor}>
              {formatarNumero(estado.altitude.min, " m")} – {formatarNumero(estado.altitude.max, " m")}
              {estado.altitude.media != null ? ` (média: ${formatarNumero(estado.altitude.media, " m")})` : ""}
            </Text>

            {estado.condicoesClimaticas.disponivel && (
              <>
                <View style={[agroStyles.linha, { marginTop: 14 }]}>
                  <Ionicons name="rainy-outline" size={18} color={colors.primary} />
                  <Text style={agroStyles.linhaLabel}>Clima (previsão)</Text>
                </View>
                <Text style={agroStyles.linhaValor}>
                  {formatarNumero(estado.condicoesClimaticas.temperatura_min_c, "°")} –{" "}
                  {formatarNumero(estado.condicoesClimaticas.temperatura_max_c, "°")} •{" "}
                  {formatarNumero(estado.condicoesClimaticas.precipitacao_total_mm, " mm")}
                </Text>
              </>
            )}
          </View>

          {estado.observacaoAltitude && (
            <View style={styles.infoBox}>
              <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
              <Text style={styles.infoBoxTexto}>{estado.observacaoAltitude}</Text>
            </View>
          )}

          {estado.analise.fatores_favoraveis.length > 0 && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.cardTitulo}>Fatores favoráveis</Text>
              {estado.analise.fatores_favoraveis.map((item, i) => (
                <View key={i} style={agroStyles.itemLista}>
                  <Text style={agroStyles.itemListaMarcador}>•</Text>
                  <Text style={agroStyles.itemListaTexto}>{item}</Text>
                </View>
              ))}
            </View>
          )}

          {estado.analise.pontos_atencao.length > 0 && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.cardTitulo}>Pontos de atenção</Text>
              {estado.analise.pontos_atencao.map((item, i) => (
                <View key={i} style={agroStyles.itemLista}>
                  <Text style={agroStyles.itemListaMarcador}>•</Text>
                  <Text style={agroStyles.itemListaTexto}>{item}</Text>
                </View>
              ))}
            </View>
          )}

          <Text style={agroStyles.fonteTexto}>
            Nível de confiança desta análise: {estado.confianca}
          </Text>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  infoBox: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  infoBoxTexto: {
    flex: 1,
    color: colors.white,
    fontSize: 12,
    lineHeight: 18,
  },
});
